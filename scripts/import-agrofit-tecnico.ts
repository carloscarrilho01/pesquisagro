/**
 * Importador de duas fontes complementares de agrotóxicos:
 *   1. AGROFIT Produto Técnico  — ~3.086 produtos com dados completos
 *   2. SIPEAGRO Agrotóxicos     — ~7.480 registros, preenche os que faltam
 *
 * Uso: npx tsx --env-file=.env.local scripts/import-agrofit-tecnico.ts
 *
 * Registros técnicos são prefixados com "TEC-" no campo mapa_registration
 * para não colidir com os formulados (namespace separado no MAPA).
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
  tecnico:   'https://dados.agricultura.gov.br/dataset/6c913699-e82e-4da3-a0a1-fb6c431e367f/resource/a200c70b-e025-4a9a-be1b-ec7275d7921f/download/agrofitprodutostecnicos.csv',
  sipeagro:  'https://dados.agricultura.gov.br/dataset/52a01565-72d6-410e-b21b-64035831a7be/resource/237885bf-7adc-45ab-b528-fa9f54f1232c/download/agrotoxicos.csv',
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const BRAND_MAP: [RegExp, string][] = [
  [/syngenta/i, 'Syngenta'],
  [/bayer/i, 'Bayer'],    [/monsanto/i, 'Bayer'],
  [/basf/i, 'BASF'],
  [/corteva/i, 'Corteva'], [/dow agro/i, 'Corteva'], [/dupont/i, 'Corteva'],
  [/fmc/i, 'FMC'],
  [/nufarm/i, 'Nufarm'],
  [/sumitomo/i, 'Sumitomo'],
  [/arysta/i, 'Arysta'],
  [/adama/i, 'Adama'],
  [/\bupl\b/i, 'UPL'],
  [/rotam/i, 'Rotam'],
  [/sipcam/i, 'Sipcam'],
  [/koppert/i, 'Koppert'],
  [/ihara/i, 'Ihara'],
  [/nortox/i, 'Nortox'],
  [/albaugh/i, 'Albaugh'],
  [/helm/i, 'Helm'],
  [/ascenza/i, 'Ascenza'],
  [/oxon/i, 'Oxon'],
  [/ccab/i, 'CCAB'],
  [/meghmani/i, 'Meghmani'],
  [/lemma/i, 'Lemma'],
  [/wynca/i, 'Wynca'],
]

function extractBrand(titular: string): string {
  const t = titular.trim()
  for (const [pat, brand] of BRAND_MAP) if (pat.test(t)) return brand
  return t
    .replace(/\s*[-–]\s*[\w]+\/\w+\s*$/, '')
    .replace(/\s+(S\.A\.?|Ltda\.?|EIRELI|ME|EPP|Inc\.?)\.?\s*$/i, '')
    .replace(/\s+(do|da|de|para)\s+Brasil.*/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ') || t
}

function parseIngredients(raw: string): string[] {
  return raw
    .split(/\s*\+\s*/)
    .map(p => p.replace(/\s*\([^)]*\)/g, '').trim())
    .filter(s => s.length > 2)
    .slice(0, 6)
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
  if (t.includes('inocul') || t.includes('biofertil')) return 'inoculante'
  if (t.includes('regulador')) return 'outro'
  return 'outro'
}

function downloadStream(url: string, hops = 5): Promise<NodeJS.ReadableStream> {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http
    mod.get(url, { headers: { 'User-Agent': 'AgroCompare/1.0' } }, res => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        if (hops <= 0) return reject(new Error('Muitos redirects'))
        resolve(downloadStream(res.headers.location, hops - 1))
      } else if (res.statusCode === 200) {
        resolve(res)
      } else {
        reject(new Error(`HTTP ${res.statusCode}`))
      }
    }).on('error', reject)
  })
}

async function upsertBatch(rows: object[]): Promise<{ ok: number; err: number }> {
  const withReg  = rows.filter((r: any) => r.mapa_registration)
  const noReg    = rows.filter((r: any) => !r.mapa_registration)
  let ok = 0, err = 0

  if (withReg.length) {
    const { error } = await supabase
      .from('products')
      .upsert(withReg, { onConflict: 'mapa_registration', ignoreDuplicates: true })
    if (error) { console.error('  upsert err:', error.message); err += withReg.length }
    else ok += withReg.length
  }
  for (const p of noReg as any[]) {
    const { data: ex } = await supabase.from('products').select('id')
      .eq('name', p.name).eq('brand', p.brand).maybeSingle()
    if (!ex) {
      const { error } = await supabase.from('products').insert(p)
      if (error) err++; else ok++
    }
  }
  return { ok, err }
}

// ── Fase 1: AGROFIT Produto Técnico ──────────────────────────────────────────

async function importTecnico() {
  console.log('\n📦 FASE 1 — AGROFIT Produto Técnico')
  const stream = await downloadStream(URLS.tecnico)

  const rows: object[] = []
  let read = 0

  const parser = parse({
    delimiter: ';', columns: true, skip_empty_lines: true,
    trim: true, bom: true, relax_quotes: true, relax_column_count: true,
  })

  await new Promise<void>((resolve, reject) => {
    const writer = new Writable({
      objectMode: true,
      write(row: Record<string, string>, _, cb) {
        read++
        const reg = (row['NUMERO_REGISTRO'] ?? '').trim()
        const name = (row['PRODUTO_TECNICO_MARCA_COMERCIAL'] ?? '').trim()
        if (!name) return cb()

        // Prefixo TEC- para não colidir com formulados
        const mapaReg = reg ? `TEC-${reg}` : null

        rows.push({
          name,
          brand: extractBrand(row['TITULAR_REGISTRO'] ?? ''),
          active_ingredients: parseIngredients(
            row['INGREDIENTE_ATIVO(GRUPO_QUIMICI)(CONCENTRACAO)'] ?? ''
          ),
          category: normalizeCategory(row['CLASSE'] ?? ''),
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

  console.log(`   ${read} linhas → ${rows.length} produtos`)

  let ok = 0, err = 0
  const BATCH = 200
  for (let i = 0; i < rows.length; i += BATCH) {
    const r = await upsertBatch(rows.slice(i, i + BATCH))
    ok += r.ok; err += r.err
    await new Promise(r => setTimeout(r, 250))
  }
  console.log(`   ✅ ${ok} inseridos, ${err} erros`)
  return ok
}

// ── Fase 2: SIPEAGRO Agrotóxicos (complemento) ───────────────────────────────

async function importSipeagro() {
  console.log('\n📦 FASE 2 — SIPEAGRO Agrotóxicos (complemento)')

  // Carrega registros TEC já existentes para evitar duplicatas
  const { data: existing } = await supabase
    .from('products')
    .select('mapa_registration')
    .like('mapa_registration', 'TEC-%')

  const existingRegs = new Set((existing ?? []).map(p => p.mapa_registration))
  console.log(`   ${existingRegs.size} registros TEC já no banco`)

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
        if (situacao !== 'Registrado') return cb()

        const id  = (row['IDENTIFICADOR_REGISTRO'] ?? '').trim()
        const name = (row['NOME'] ?? '').trim()
        if (!name || name.length < 3) return cb()

        const mapaReg = id ? `TEC-${id}` : null

        // Pula se já importamos via AGROFIT Técnico
        if (mapaReg && existingRegs.has(mapaReg)) { skipped++; return cb() }
        // Já existe produto com esse nome (ex.: formulado do AGROFIT): não cria cópia "Genérico"
        const key = normalizeName(name)
        if (existingNames.has(key)) { skipped++; return cb() }
        existingNames.add(key)

        rows.push({
          name,
          brand: 'Genérico',       // SIPEAGRO não tem titular nesta coluna
          active_ingredients: [],
          category: 'outro',        // sem categoria no SIPEAGRO Agrotóxicos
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

  console.log(`   ${read} linhas → ${rows.length} novos, ${skipped} já existiam`)

  let ok = 0, err = 0
  const BATCH = 200
  for (let i = 0; i < rows.length; i += BATCH) {
    const r = await upsertBatch(rows.slice(i, i + BATCH))
    ok += r.ok; err += r.err
    await new Promise(r => setTimeout(r, 250))
  }
  console.log(`   ✅ ${ok} inseridos, ${err} erros`)
  return ok
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌾 Importador de Produtos Técnicos + SIPEAGRO\n')

  const { count: antes } = await supabase
    .from('products').select('*', { count: 'exact', head: true })
  console.log(`Produtos antes: ${antes?.toLocaleString()}`)

  const p1 = await importTecnico()
  const p2 = await importSipeagro()

  const { count: depois } = await supabase
    .from('products').select('*', { count: 'exact', head: true })

  console.log(`\n${'─'.repeat(50)}`)
  console.log(`AGROFIT Técnico importados : ${p1.toLocaleString()}`)
  console.log(`SIPEAGRO novos             : ${p2.toLocaleString()}`)
  console.log(`Produtos antes             : ${antes?.toLocaleString()}`)
  console.log(`Produtos depois            : ${depois?.toLocaleString()}`)
  console.log(`${'─'.repeat(50)}`)
  console.log(`🎉 +${((depois ?? 0) - (antes ?? 0)).toLocaleString()} produtos adicionados`)
}

main().catch(err => { console.error('❌', err.message); process.exit(1) })
