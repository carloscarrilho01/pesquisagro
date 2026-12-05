/**
 * Importador oficial do AGROFIT (Dados Abertos do MAPA)
 * Fonte: dados.agricultura.gov.br — Produtos Formulados
 *
 * O CSV tem 282 mil linhas: cada linha = produto × cultura × praga.
 * Deduplicamos por NR_REGISTRO para obter o catálogo único de produtos.
 *
 * Uso: npx tsx --env-file=.env.local scripts/import-agrofit-csv.ts
 */

import https from 'https'
import http from 'http'
import { createClient } from '@supabase/supabase-js'
import { parse } from 'csv-parse'
import { Writable } from 'stream'

const CSV_URL =
  'https://dados.agricultura.gov.br/dataset/6c913699-e82e-4da3-a0a1-fb6c431e367f/resource/d30b30d7-e256-484e-9ab8-cd40974e1238/download/agrofitprodutosformulados.csv'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// ── Normalização ──────────────────────────────────────────────────────────────

const BRAND_MAP: [RegExp, string][] = [
  [/syngenta/i, 'Syngenta'],
  [/bayer/i, 'Bayer'],
  [/monsanto/i, 'Bayer'],
  [/basf/i, 'BASF'],
  [/corteva/i, 'Corteva'],
  [/dow agro/i, 'Corteva'],
  [/dupont/i, 'Corteva'],
  [/fmc/i, 'FMC'],
  [/nufarm/i, 'Nufarm'],
  [/sumitomo/i, 'Sumitomo'],
  [/arysta/i, 'Arysta'],
  [/adama/i, 'Adama'],
  [/\bupl\b/i, 'UPL'],
  [/rotam/i, 'Rotam'],
  [/sipcam/i, 'Sipcam'],
  [/koppert/i, 'Koppert'],
  [/helm/i, 'Helm'],
  [/cheminova/i, 'Cheminova'],
  [/chemtura/i, 'Chemtura'],
  [/oxon/i, 'Oxon'],
  [/ihara/i, 'Ihara'],
  [/nortox/i, 'Nortox'],
  [/ccab/i, 'CCAB'],
  [/milenia/i, 'Milenia'],
  [/agripec/i, 'Agripec'],
  [/nitrobakter/i, 'Nitrobakter'],
  [/embrapa/i, 'Embrapa'],
]

function extractBrand(titular: string): string {
  const t = titular.trim()
  for (const [pattern, brand] of BRAND_MAP) {
    if (pattern.test(t)) return brand
  }
  // Fallback: primeira palavra significativa antes de sufixo jurídico
  const cleaned = t
    .replace(/\s*[-–]\s*[\w]+\/\w+\s*$/, '')  // remove " - Cidade/UF"
    .replace(/\s+(S\.A\.?|Ltda\.?|EIRELI|ME|EPP)\.?\s*$/i, '')
    .replace(/\s+(do|da|de|para)\s+Brasil.*/i, '')
    .trim()
  return cleaned.split(/\s+/).slice(0, 2).join(' ') || t
}

function parseIngredients(raw: string): string[] {
  return raw
    .split(/\s*\+\s*/)
    .map(part =>
      part
        .replace(/\s*\([^)]*\)/g, '')  // remove "(200 g/L)", "(Biológico)" etc.
        .trim()
    )
    .filter(s => s.length > 2)
    .slice(0, 6)  // máx 6 IAs por produto
}

function extractFormulation(raw: string): string | null {
  const m = raw.match(/^([A-Z]{1,5})\s*[-–]/)
  return m ? m[1] : (raw.length <= 6 ? raw.trim() || null : null)
}

function normalizeCategory(classe: string): string {
  const t = classe.toLowerCase()
  if (t.includes('fungi')) return 'fungicida'
  if (t.includes('herbi')) return 'herbicida'
  if (t.includes('inset')) return 'inseticida'
  if (t.includes('fertili') || t.includes('adubo')) return 'fertilizante'
  if (t.includes('nemati')) return 'nematicida'
  if (t.includes('acari')) return 'acaricida'
  if (t.includes('adjuv')) return 'adjuvante'
  if (t.includes('inocul') || t.includes('biofertil') || t.includes('fixador')) return 'inoculante'
  if (t.includes('sement') || t.includes('tratamento de sem')) return 'semente'
  return 'outro'
}

// ── Download com suporte a redirect ──────────────────────────────────────────

function downloadStream(url: string, maxRedirects = 5): Promise<NodeJS.ReadableStream> {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http
    protocol.get(url, { headers: { 'User-Agent': 'AgroCompare/1.0' } }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        if (maxRedirects <= 0) return reject(new Error('Muitos redirecionamentos'))
        resolve(downloadStream(res.headers.location, maxRedirects - 1))
      } else if (res.statusCode === 200) {
        resolve(res)
      } else {
        reject(new Error(`HTTP ${res.statusCode} ao baixar CSV`))
      }
    }).on('error', reject)
  })
}

// ── Main ──────────────────────────────────────────────────────────────────────

interface ProductRow {
  name: string
  brand: string
  active_ingredients: string[]
  category: string
  mapa_registration: string | null
  formulation: string | null
}

async function main() {
  console.log('⬇  Baixando CSV do AGROFIT (Dados Abertos MAPA)…')
  console.log(`   Fonte: ${CSV_URL}\n`)

  const stream = await downloadStream(CSV_URL)

  const products = new Map<string, ProductRow>()
  let rowsRead = 0
  let skippedInactive = 0
  let skippedNoName = 0

  const parser = parse({
    delimiter: ';',
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    relax_quotes: true,
    relax_column_count: true,
    encoding: 'utf8',
  })

  await new Promise<void>((resolve, reject) => {
    const writer = new Writable({
      objectMode: true,
      write(row: Record<string, string>, _enc, cb) {
        rowsRead++
        if (rowsRead % 50000 === 0) process.stdout.write(`   ${rowsRead.toLocaleString()} linhas lidas…\r`)

        const situacao = (row['SITUACAO'] ?? row['situacao'] ?? '').trim().toUpperCase()
        if (situacao === 'FALSE') { skippedInactive++; return cb() }

        const mapaReg = (row['NR_REGISTRO'] ?? '').replace(/\D/g, '').trim() || null
        const key = mapaReg ?? `noReg_${(row['MARCA_COMERCIAL'] ?? '').trim()}`

        if (products.has(key)) return cb()  // já processamos este produto

        const name = (row['MARCA_COMERCIAL'] ?? '').trim()
        if (!name || name.length < 2) { skippedNoName++; return cb() }

        products.set(key, {
          name,
          brand: extractBrand(row['TITULAR_DE_REGISTRO'] ?? ''),
          active_ingredients: parseIngredients(row['INGREDIENTE_ATIVO'] ?? ''),
          category: normalizeCategory(row['CLASSE'] ?? ''),
          mapa_registration: mapaReg,
          formulation: extractFormulation(row['FORMULACAO'] ?? ''),
        })

        cb()
      },
    })

    stream.pipe(parser).pipe(writer)
    writer.on('finish', resolve)
    writer.on('error', reject)
    parser.on('error', reject)
  })

  console.log(`\n✅ Parse concluído: ${rowsRead.toLocaleString()} linhas lidas`)
  console.log(`   Produtos únicos encontrados : ${products.size.toLocaleString()}`)
  console.log(`   Inativos ignorados          : ${skippedInactive.toLocaleString()}`)
  console.log(`   Sem nome (ignorados)        : ${skippedNoName.toLocaleString()}`)

  const allProducts = [...products.values()]

  // Estatísticas por categoria
  const byCat: Record<string, number> = {}
  allProducts.forEach(p => { byCat[p.category] = (byCat[p.category] || 0) + 1 })
  console.log('\n📊 Por categoria:')
  Object.entries(byCat).sort((a, b) => b[1] - a[1]).forEach(([cat, n]) =>
    console.log(`   ${cat.padEnd(15)} ${n.toLocaleString()}`)
  )

  // ── Upsert no Supabase ──────────────────────────────────────────────────────
  console.log('\n⬆  Enviando para o Supabase…')

  const BATCH = 200
  const DELAY = 300  // ms entre lotes
  let upserted = 0
  let errors = 0

  // Separar produtos com e sem mapa_registration
  const withReg = allProducts.filter(p => p.mapa_registration)
  const withoutReg = allProducts.filter(p => !p.mapa_registration)

  // Com registro: upsert em lotes por mapa_registration
  for (let i = 0; i < withReg.length; i += BATCH) {
    const batch = withReg.slice(i, i + BATCH)
    const { error } = await supabase
      .from('products')
      .upsert(batch, { onConflict: 'mapa_registration', ignoreDuplicates: true })

    if (error) { console.error(`\n  Erro lote ${Math.floor(i/BATCH)+1}:`, error.message); errors++ }
    else upserted += batch.length

    if ((i / BATCH) % 10 === 0)
      process.stdout.write(`   ${upserted.toLocaleString()} / ${withReg.length.toLocaleString()} (com registro)\r`)

    await new Promise(r => setTimeout(r, DELAY))
  }

  // Sem registro: insert individual se não existir pelo nome
  let insertedNoReg = 0
  for (const p of withoutReg) {
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('name', p.name)
      .eq('brand', p.brand)
      .maybeSingle()

    if (!existing) {
      const { error } = await supabase.from('products').insert(p)
      if (!error) insertedNoReg++
    }
    await new Promise(r => setTimeout(r, 50))
  }

  console.log(`\n\n✅ Importação concluída!`)
  console.log(`   Produtos com registro upsertados : ${upserted.toLocaleString()}`)
  console.log(`   Produtos sem registro inseridos  : ${insertedNoReg}`)
  console.log(`   Lotes com erro                   : ${errors}`)

  // Contagem final no banco
  const { count } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })

  console.log(`\n🌾 Total no banco agora: ${count?.toLocaleString()} produtos`)
}

main().catch(err => { console.error('\n❌', err.message); process.exit(1) })
