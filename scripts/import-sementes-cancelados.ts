/**
 * Importador de duas fontes restantes para máximo de produtos:
 *   1. SIGEF Sementes   — 13.082 cultivares únicos (soja, milho, trigo, etc.)
 *   2. SIPEAGRO Cancel. — 2.737 agrotóxicos cancelados/históricos
 *
 * Uso: npx tsx --env-file=.env.local scripts/import-sementes-cancelados.ts
 */

import https from 'https'
import http from 'http'
import { createClient } from '@supabase/supabase-js'
import { parse } from 'csv-parse'
import { Writable } from 'stream'
import { loadExistingNames, normalizeName } from './lib/existing-names'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const URLS = {
  sigef: 'https://dados.agricultura.gov.br/dataset/dados-referentes-ao-controle-da-producao-de-sementes-sigef/resource/6ab20c11-73a0-4ab0-8e13-2420d48dd6f5/download/sigef_sementes.csv',
  sipeagro: 'https://dados.agricultura.gov.br/dataset/52a01565-72d6-410e-b21b-64035831a7be/resource/237885bf-7adc-45ab-b528-fa9f54f1232c/download/agrotoxicos.csv',
}

function downloadStream(url: string, hops = 5): Promise<NodeJS.ReadableStream> {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http
    mod.get(url, { headers: { 'User-Agent': 'AgroCompare/1.0' } }, res => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location)
        return hops > 0 ? resolve(downloadStream(res.headers.location, hops - 1)) : reject(new Error('Muitos redirects'))
      res.statusCode === 200 ? resolve(res) : reject(new Error(`HTTP ${res.statusCode}`))
    }).on('error', reject)
  })
}

// ── Mapeamentos ───────────────────────────────────────────────────────────────

const SPECIES_MAP: Record<string, string> = {
  'glycine max':              'Soja',
  'zea mays':                 'Milho',
  'oryza sativa':             'Arroz',
  'sorghum bicolor':          'Sorgo',
  'triticum aestivum':        'Trigo',
  'helianthus annuus':        'Girassol',
  'gossypium hirsutum':       'Algodão',
  'solanum lycopersicum':     'Tomate',
  'lycopersicon esculentum':  'Tomate',
  'capsicum annuum':          'Pimentão',
  'lactuca sativa':           'Alface',
  'brassica oleracea':        'Couve/Brócolis',
  'phaseolus vulgaris':       'Feijão',
  'avena sativa':             'Aveia',
  'coffea arabica':           'Café',
  'coffea canephora':         'Café Robusta',
  'saccharum officinarum':    'Cana-de-açúcar',
  'solanum tuberosum':        'Batata',
  'cucumis sativus':          'Pepino',
  'cucurbita pepo':           'Abobrinha',
  'cucumis melo':             'Melão',
  'citrullus lanatus':        'Melancia',
  'manihot esculenta':        'Mandioca',
  'arachis hypogaea':         'Amendoim',
  'vigna unguiculata':        'Feijão-caupi',
  'urochloa':                 'Braquiária',
  'brachiaria':               'Braquiária',
  'panicum maximum':          'Capim-colonião',
  'megathyrsus maximus':      'Panicum',
  'pennisetum glaucum':       'Milheto',
  'cenchrus americanus':      'Milheto',
  'ipomoea batatas':          'Batata-doce',
  'secale cereale':           'Centeio',
  'hordeum vulgare':          'Cevada',
}

function speciesCommon(sci: string): string {
  const lower = sci.toLowerCase()
  for (const [k, v] of Object.entries(SPECIES_MAP)) {
    if (lower.startsWith(k)) return v
  }
  return sci.split(/\s+/).slice(0, 2).join(' ')
}

function cultivarBrand(name: string): string {
  const n = name.trim()
  if (/^BRS[\s-]|^BRB\s|^BRSGO|^BRSMG|^BRM\s|^BRA\s|^BRQ\s|^EMBRAPA/i.test(n)) return 'Embrapa'
  if (/^DKB/.test(n)) return 'Bayer'
  if (/^NK\s|^NK\d|^SYN|^Syn/.test(n)) return 'Syngenta'
  if (/^NS\s|^NS\d/.test(n)) return 'Bayer'
  if (/^P\d{4}/.test(n)) return 'Corteva'
  if (/^TMG/.test(n)) return 'TMG'
  if (/^CD\s|^CDX|^FPS\s/.test(n)) return 'Coodetec'
  if (/^IAC[\s-]/.test(n)) return 'IAC'
  if (/^AG\s|^AG\d/.test(n)) return 'Agroceres'
  if (/^2A\d|^2B\d|^2D\d/.test(n)) return 'Don Mario'
  if (/^GNZ/.test(n)) return 'Geneze'
  if (/^FTR|^FTH/.test(n)) return 'Ftech'
  if (/^MONSOY/i.test(n)) return 'Bayer'
  if (/^WI\s|^WDL/.test(n)) return 'Genérico'
  if (/^RK\d/.test(n)) return 'Rijk Zwaan'
  if (/^HM\d|^HMX/.test(n)) return 'Harris Moran'
  if (/^SG\d/.test(n)) return 'Seminis'
  return 'Genérico'
}

// ── Fase 1: SIGEF Sementes ────────────────────────────────────────────────────

async function importSigef() {
  console.log('\n🌱 FASE 1 — SIGEF Sementes (cultivares únicos)')

  // Carrega nomes já existentes em 'semente' para dedup eficiente
  const existing = new Set<string>()
  let page = 0
  while (true) {
    const { data } = await supabase
      .from('products')
      .select('name')
      .eq('category', 'semente')
      .range(page * 1000, page * 1000 + 999)
    if (!data?.length) break
    data.forEach(p => existing.add(p.name))
    if (data.length < 1000) break
    page++
  }
  console.log(`   ${existing.size} cultivares já no banco`)

  // Parseia CSV coletando cultivares únicos (cultivar + espécie)
  const stream = await downloadStream(URLS.sigef)
  const seen = new Map<string, { especie: string; sci: string }>()
  let rows = 0

  const parser = parse({
    delimiter: ';', columns: true, skip_empty_lines: true,
    trim: true, bom: true, relax_quotes: true, relax_column_count: true,
  })

  await new Promise<void>((resolve, reject) => {
    const writer = new Writable({
      objectMode: true,
      write(row: Record<string, string>, _, cb) {
        rows++
        const cultivar = (row['Cultivar'] ?? row['CULTIVAR'] ?? '').trim()
        const sci = (row['Especie'] ?? row['ESPECIE'] ?? '').trim()
        if (!cultivar || cultivar.length < 2) return cb()
        if (!seen.has(cultivar)) {
          seen.set(cultivar, { especie: speciesCommon(sci), sci })
        }
        cb()
      },
    })
    stream.pipe(parser).pipe(writer)
    writer.on('finish', resolve)
    writer.on('error', reject)
    parser.on('error', reject)
  })

  console.log(`   ${rows.toLocaleString()} linhas lidas → ${seen.size.toLocaleString()} cultivares únicos`)

  // Monta registros apenas para os que não existem ainda
  const toInsert: object[] = []
  for (const [cultivar, { especie, sci }] of seen) {
    if (existing.has(cultivar)) continue
    toInsert.push({
      name: cultivar,
      brand: cultivarBrand(cultivar),
      active_ingredients: especie !== sci ? [especie, sci] : [sci],
      category: 'semente',
      mapa_registration: null,
      formulation: null,
    })
  }

  console.log(`   ${toInsert.length.toLocaleString()} novos a inserir`)

  let ok = 0, err = 0
  const BATCH = 200
  for (let i = 0; i < toInsert.length; i += BATCH) {
    const batch = toInsert.slice(i, i + BATCH)
    // Dedup por nome+brand antes de inserir
    const names = batch.map((r: any) => r.name)
    const { data: dup } = await supabase.from('products').select('name').in('name', names).eq('category', 'semente')
    const dupSet = new Set(dup?.map(d => d.name) ?? [])
    const clean = batch.filter((r: any) => !dupSet.has(r.name))

    if (clean.length) {
      const { error } = await supabase.from('products').insert(clean)
      if (error) { err += clean.length }
      else { ok += clean.length }
    }
    if (i % 2000 === 0) process.stdout.write(`   ${ok.toLocaleString()} inseridos...\r`)
    await new Promise(r => setTimeout(r, 200))
  }
  console.log(`   ✅ ${ok.toLocaleString()} inseridos, ${err} erros          `)
  return ok
}

// ── Fase 2: SIPEAGRO Cancelados ───────────────────────────────────────────────

async function importCancelados() {
  console.log('\n📦 FASE 2 — SIPEAGRO Cancelados (histórico)')

  // Carrega registros TEC já existentes
  const existing = new Set<string>()
  let page = 0
  while (true) {
    const { data } = await supabase
      .from('products')
      .select('mapa_registration')
      .like('mapa_registration', 'TEC-%')
      .range(page * 1000, page * 1000 + 999)
    if (!data?.length) break
    data.forEach(p => { if (p.mapa_registration) existing.add(p.mapa_registration) })
    if (data.length < 1000) break
    page++
  }
  console.log(`   ${existing.size.toLocaleString()} registros TEC já no banco`)

  const existingNames = await loadExistingNames(supabase)
  console.log(`   ${existingNames.size.toLocaleString()} nomes de produtos já no banco`)

  const stream = await downloadStream(URLS.sipeagro)
  const rows: object[] = []
  let read = 0, skipped = 0

  const parser = parse({
    delimiter: ';', columns: true, skip_empty_lines: true,
    trim: true, bom: true, relax_quotes: true, relax_column_count: true,
  })

  await new Promise<void>((resolve, reject) => {
    const writer = new Writable({
      objectMode: true,
      write(row: Record<string, string>, _, cb) {
        read++
        const situacao = (row['SITUACAO'] ?? '').trim()
        if (situacao !== 'Cancelado') return cb()

        const id = (row['IDENTIFICADOR_REGISTRO'] ?? '').trim()
        const name = (row['NOME'] ?? '').trim()
        if (!name || name.length < 3) return cb()

        const mapaReg = id && id !== 'Cancelado' ? `TEC-${id}` : null
        if (mapaReg && existing.has(mapaReg)) { skipped++; return cb() }
        // Já existe produto com esse nome (ex.: formulado do AGROFIT): não cria cópia "Genérico"
        const key = normalizeName(name)
        if (existingNames.has(key)) { skipped++; return cb() }
        existingNames.add(key)

        rows.push({
          name,
          brand: 'Genérico',
          active_ingredients: [],
          category: 'outro',
          mapa_registration: mapaReg,
          formulation: null,
        })
        cb()
      },
    })
    stream.pipe(parser).pipe(writer)
    writer.on('finish', resolve)
    writer.on('error', reject)
    parser.on('error', reject)
  })

  console.log(`   ${rows.length} cancelados novos (${skipped} já existiam)`)

  let ok = 0, err = 0
  const BATCH = 200
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    const withReg = batch.filter((r: any) => r.mapa_registration)
    const noReg   = batch.filter((r: any) => !r.mapa_registration)

    if (withReg.length) {
      const { error } = await supabase.from('products')
        .upsert(withReg, { onConflict: 'mapa_registration', ignoreDuplicates: true })
      if (error) err += withReg.length; else ok += withReg.length
    }
    for (const p of noReg as any[]) {
      const { data: ex } = await supabase.from('products').select('id')
        .eq('name', p.name).maybeSingle()
      if (!ex) { const { error } = await supabase.from('products').insert(p); if (!error) ok++ }
    }
    await new Promise(r => setTimeout(r, 200))
  }
  console.log(`   ✅ ${ok} inseridos, ${err} erros`)
  return ok
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌾 Importador Final — Sementes + Cancelados\n')

  const { count: antes } = await supabase
    .from('products').select('*', { count: 'exact', head: true })
  console.log(`Produtos antes: ${antes?.toLocaleString()}`)

  const p1 = await importSigef()
  const p2 = await importCancelados()

  const { count: depois } = await supabase
    .from('products').select('*', { count: 'exact', head: true })

  console.log(`\n${'─'.repeat(50)}`)
  console.log(`SIGEF Cultivares inseridos  : ${p1.toLocaleString()}`)
  console.log(`SIPEAGRO Cancelados         : ${p2}`)
  console.log(`Antes                       : ${antes?.toLocaleString()}`)
  console.log(`Depois                      : ${depois?.toLocaleString()}`)
  console.log(`${'─'.repeat(50)}`)
  console.log(`🎉 +${((depois ?? 0) - (antes ?? 0)).toLocaleString()} produtos adicionados`)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
