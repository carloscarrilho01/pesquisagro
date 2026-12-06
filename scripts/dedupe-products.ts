/**
 * Limpeza do catálogo de produtos:
 *   1. Corrige textos com encoding quebrado (ex.: "Gen�rico", "GenÃ©rico" → "Genérico")
 *   2. Junta produtos repetidos (mesmo nome) quando um deles é cópia "Genérico"/"outro"
 *      ou quando têm a mesma marca. Produtos com o mesmo nome e marcas reais
 *      diferentes continuam separados.
 *   3. Move preços, alertas, consultas e fila de normalização para o produto mantido,
 *      completa campos vazios dele com os dados das cópias e apaga as cópias.
 *
 * Por padrão roda em modo SIMULAÇÃO (só relatório). Para gravar: --apply
 *
 * Uso: npx tsx --env-file=.env.local scripts/dedupe-products.ts [--apply]
 */

import { createClient } from '@supabase/supabase-js'
import { writeFileSync } from 'fs'

const APPLY = process.argv.includes('--apply')

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)

interface Product {
  id: string
  name: string
  brand: string
  category: string
  active_ingredients: string[] | null
  mapa_registration: string | null
  formulation: string | null
  manufacturer: string | null
  created_at: string
}

// ── Encoding ────────────────────────────────────────────────────────────────

const REPLACEMENT_FIXES: [RegExp, string][] = [
  [/Gen�rico/g, 'Genérico'],
  [/gen�rico/g, 'genérico'],
  [/Nitrog�nio/g, 'Nitrogênio'],
  [/F�sforo/g, 'Fósforo'],
  [/Pot�ssio/g, 'Potássio'],
  [/Cloreto de Pot�ssio/g, 'Cloreto de Potássio'],
  [/Qu�mica/g, 'Química'],
  [/Biol�gico/g, 'Biológico'],
  [/Monoam�nico/g, 'Monoamônico'],
  [/Diam�nico/g, 'Diamônico'],
  [/Am�nio/g, 'Amônio'],
  [/C�lcio/g, 'Cálcio'],
  [/Magn�sio/g, 'Magnésio'],
]

/** Conserta texto UTF-8 lido como Latin-1 ("GenÃ©rico") e casos conhecidos de "�". */
function fixEncoding(s: string): string {
  let out = s
  if (/[ÃÂ][\u0080-ÿ]/.test(out)) {
    const decoded = Buffer.from(out, 'latin1').toString('utf8')
    if (!decoded.includes('�')) out = decoded
  }
  for (const [re, rep] of REPLACEMENT_FIXES) out = out.replace(re, rep)
  return out
}

// ── Agrupamento ─────────────────────────────────────────────────────────────

function normalize(s: string) {
  return fixEncoding(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim()
}

// Mesma empresa com nomes diferentes nas fontes do MAPA
const BRAND_ALIASES: Record<string, string> = {
  'ctva protecao': 'corteva',
  'dow': 'corteva',
  'dow agrosciences': 'corteva',
  'dupont': 'corteva',
  'arysta': 'upl',
  'monsanto': 'bayer',
}

function brandKey(brand: string) {
  const b = normalize(brand)
  return BRAND_ALIASES[b] ?? b
}

/** Uma cópia genérica só é juntada se não for de outra categoria (ex.: semente "Calypso" ≠ inseticida "Calypso"). */
function compatibleCategory(copy: Product, keep: Product) {
  return copy.category === 'outro' || copy.category === keep.category
}

function isGenericBrand(brand: string) {
  const b = normalize(brand)
  return b === '' || b === 'generico'
}

/** Quanto maior, melhor candidato a ser o produto mantido. */
function quality(p: Product, priceCount: number) {
  let score = 0
  if (!isGenericBrand(p.brand)) score += 8
  if (p.category !== 'outro') score += 4
  if ((p.active_ingredients ?? []).length > 0) score += 4
  if (p.mapa_registration && !p.mapa_registration.startsWith('TEC-')) score += 2
  if (priceCount > 0) score += 1
  if (!p.name.includes('�') && !p.brand.includes('�')) score += 1
  return score
}

// ── Banco ───────────────────────────────────────────────────────────────────

async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as T[]))
    if (!data || data.length < PAGE) break
  }
  return rows
}

async function main() {
  console.log(APPLY ? '⚠️  MODO APLICAR — alterações serão gravadas\n' : '🔎 MODO SIMULAÇÃO — nada será gravado\n')

  const products = await fetchAll<Product>(
    'products',
    'id, name, brand, category, active_ingredients, mapa_registration, formulation, manufacturer, created_at'
  )
  const prices = await fetchAll<{ product_id: string }>('prices', 'product_id')
  const priceCount = new Map<string, number>()
  for (const p of prices) priceCount.set(p.product_id, (priceCount.get(p.product_id) || 0) + 1)

  console.log(`Produtos no banco: ${products.length}`)
  console.log(`Preços no banco:   ${prices.length}\n`)

  const originals = new Map(products.map(p => [p.id, {
    name: p.name, brand: p.brand, active_ingredients: p.active_ingredients,
  }]))

  // 1) Encoding
  const encodingFixes: { p: Product; name: string; brand: string; ingredients: string[] }[] = []
  for (const p of products) {
    const name = fixEncoding(p.name)
    const brand = fixEncoding(p.brand)
    const ingredients = (p.active_ingredients ?? []).map(fixEncoding)
    const changed =
      name !== p.name || brand !== p.brand ||
      ingredients.some((ing, i) => ing !== (p.active_ingredients ?? [])[i])
    if (changed) encodingFixes.push({ p, name, brand, ingredients })
  }
  const stillBroken = products.filter(p => {
    const fix = encodingFixes.find(f => f.p.id === p.id)
    return (fix ? fix.name + fix.brand : p.name + p.brand).includes('�')
  })

  console.log(`── Encoding: ${encodingFixes.length} produtos a corrigir`)
  for (const f of encodingFixes.slice(0, 15)) {
    console.log(`   "${f.p.name}" / "${f.p.brand}"  →  "${f.name}" / "${f.brand}"`)
  }
  if (stillBroken.length) {
    console.log(`   ⚠ ${stillBroken.length} ainda com "�" sem correção automática:`)
    for (const p of stillBroken.slice(0, 15)) console.log(`     ${p.id}  "${p.name}" / "${p.brand}"`)
  }

  // Aplica a correção em memória para o agrupamento usar os textos certos
  for (const f of encodingFixes) {
    f.p.name = f.name
    f.p.brand = f.brand
    f.p.active_ingredients = f.ingredients
  }

  // 2) Duplicados
  const byName = new Map<string, Product[]>()
  for (const p of products) {
    const key = normalize(p.name)
    if (!key) continue
    const list = byName.get(key) ?? []
    list.push(p)
    byName.set(key, list)
  }

  interface Merge { keep: Product; remove: Product[] }
  const merges: Merge[] = []

  for (const group of byName.values()) {
    if (group.length < 2) continue
    const sorted = [...group].sort((a, b) =>
      quality(b, priceCount.get(b.id) || 0) - quality(a, priceCount.get(a.id) || 0) ||
      (priceCount.get(b.id) || 0) - (priceCount.get(a.id) || 0) ||
      a.created_at.localeCompare(b.created_at)
    )

    // Cada marca real fica com um produto; cópias genéricas vão para o melhor deles.
    const keepers = new Map<string, Merge>()
    const generics: Product[] = []
    for (const p of sorted) {
      if (isGenericBrand(p.brand)) { generics.push(p); continue }
      const key = brandKey(p.brand)
      const m = keepers.get(key)
      if (m) m.remove.push(p)
      else keepers.set(key, { keep: p, remove: [] })
    }

    const realBrands = [...keepers.values()]
    if (realBrands.length === 1) {
      const keep = realBrands[0].keep
      const ok = generics.filter(g => compatibleCategory(g, keep))
      realBrands[0].remove.push(...ok)
      const skipped = generics.filter(g => !compatibleCategory(g, keep))
      if (skipped.length) {
        console.log(`   ↷ mantido separado (categoria diferente): "${keep.name}" ${keep.category} ≠ ${skipped.map(g => g.category).join(', ')}`)
      }
    } else if (realBrands.length === 0 && generics.length > 1) {
      // Só cópias genéricas: junta as de mesma categoria (ou "outro") com a melhor
      const keep = generics[0]
      const rest = generics.slice(1).filter(g => compatibleCategory(g, keep) || keep.category === 'outro' && g.category === 'outro')
      if (rest.length) realBrands.push({ keep, remove: rest })
    } else if (generics.length) {
      // Várias marcas reais com o mesmo nome: não dá para saber de qual a cópia é
      console.log(`   ↷ ignorado (marcas diferentes): "${group[0].name}" — ${[...keepers.keys()].join(', ')}`)
    }

    for (const m of realBrands) if (m.remove.length) merges.push(m)
  }

  const removeCount = merges.reduce((n, m) => n + m.remove.length, 0)
  const pricesMoved = merges.reduce(
    (n, m) => n + m.remove.reduce((k, r) => k + (priceCount.get(r.id) || 0), 0), 0
  )
  console.log(`\n── Duplicados: ${merges.length} grupos, ${removeCount} cópias a remover, ${pricesMoved} preços a mover`)
  for (const m of merges.slice(0, 40)) {
    const kp = priceCount.get(m.keep.id) || 0
    console.log(`   MANTÉM "${m.keep.name}" / ${m.keep.brand} / ${m.keep.category} (${kp} preços)`)
    for (const r of m.remove) {
      console.log(`     remove "${r.name}" / ${r.brand} / ${r.category} (${priceCount.get(r.id) || 0} preços)`)
    }
  }
  if (merges.length > 40) console.log(`   … e mais ${merges.length - 40} grupos`)

  if (!APPLY) {
    console.log('\nSimulação concluída. Rode com --apply para gravar.')
    return
  }

  // ── Gravação ──────────────────────────────────────────────────────────────
  // Backup de tudo que será alterado/apagado, para poder desfazer
  const removedIds = merges.flatMap(m => m.remove.map(r => r.id))
  const priceRefs: { id: string; product_id: string }[] = []
  for (let i = 0; i < removedIds.length; i += 200) {
    const { data, error } = await supabase.from('prices').select('id, product_id')
      .in('product_id', removedIds.slice(i, i + 200))
    if (error) throw new Error(`backup prices: ${error.message}`)
    priceRefs.push(...(data ?? []))
  }
  writeFileSync('dedupe-backup.json', JSON.stringify({
    created_at: new Date().toISOString(),
    encoding_fixes: encodingFixes.map(f => ({ id: f.p.id, before: originals.get(f.p.id) })),
    merges: merges.map(m => ({ keep: m.keep, removed: m.remove })),
    moved_prices: priceRefs,
  }, null, 2))
  console.log(`Backup salvo em dedupe-backup.json (${removedIds.length} produtos, ${priceRefs.length} preços)`)

  console.log('\nGravando correções de encoding...')
  let done = 0
  for (const f of encodingFixes) {
    const { error } = await supabase.from('products')
      .update({ name: f.name, brand: f.brand, active_ingredients: f.ingredients })
      .eq('id', f.p.id)
    if (error) console.error(`   erro em ${f.p.id}: ${error.message}`)
    else done++
  }
  console.log(`   ${done}/${encodingFixes.length} ok`)

  console.log('Juntando duplicados...')
  const target = new Map<string, string>()  // id da cópia -> id do produto mantido
  for (const m of merges) for (const r of m.remove) target.set(r.id, m.keep.id)

  // 1) Move referências: busca só as linhas que apontam para cópias e
  //    atualiza agrupando pelo produto de destino.
  const refs: [string, string][] = [
    ['prices', 'product_id'],
    ['price_alerts', 'product_id'],
    ['consultations', 'product_id'],
    ['normalization_queue', 'suggested_product_id'],
  ]
  for (const [table, column] of refs) {
    const rows: { id: string; ref: string }[] = []
    for (let i = 0; i < removedIds.length; i += 200) {
      const { data, error } = await supabase.from(table).select(`id, ${column}`)
        .in(column, removedIds.slice(i, i + 200))
      if (error) throw new Error(`${table}: ${error.message}`)
      for (const r of (data ?? []) as unknown as Record<string, string>[]) rows.push({ id: r.id, ref: r[column] })
    }
    const byTarget = new Map<string, string[]>()
    for (const r of rows) {
      const t = target.get(r.ref)!
      byTarget.set(t, [...(byTarget.get(t) ?? []), r.id])
    }
    for (const [to, ids] of byTarget) {
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await supabase.from(table).update({ [column]: to }).in('id', ids.slice(i, i + 200))
        if (error) throw new Error(`${table} update: ${error.message}`)
      }
    }
    console.log(`   ${table}: ${rows.length} linhas movidas`)
  }

  // 2) Completa campos vazios do produto mantido com os dados das cópias
  let patched = 0
  for (const m of merges) {
    const patch: Partial<Product> = {}
    const donors = m.remove
    if (m.keep.category === 'outro') {
      const c = donors.find(d => d.category !== 'outro')?.category
      if (c) patch.category = c
    }
    if (!(m.keep.active_ingredients ?? []).length) {
      const a = donors.find(d => (d.active_ingredients ?? []).length)?.active_ingredients
      if (a) patch.active_ingredients = a
    }
    if (!m.keep.formulation) {
      const f = donors.find(d => d.formulation)?.formulation
      if (f) patch.formulation = f
    }
    if (!m.keep.manufacturer) {
      const f = donors.find(d => d.manufacturer)?.manufacturer
      if (f) patch.manufacturer = f
    }
    if (!Object.keys(patch).length) continue
    const { error } = await supabase.from('products').update(patch).eq('id', m.keep.id)
    if (error) console.error(`   erro ao completar "${m.keep.name}": ${error.message}`)
    else patched++
  }
  console.log(`   ${patched} produtos mantidos completados com dados das cópias`)

  // 3) Apaga as cópias em lotes
  let deleted = 0
  for (let i = 0; i < removedIds.length; i += 200) {
    const { error } = await supabase.from('products').delete().in('id', removedIds.slice(i, i + 200))
    if (error) console.error(`   erro ao apagar lote ${i / 200 + 1}: ${error.message}`)
    else deleted += Math.min(200, removedIds.length - i)
  }
  console.log(`   ✅ ${deleted}/${removedIds.length} cópias apagadas`)


  const { count } = await supabase.from('products').select('id', { count: 'exact', head: true })
  console.log(`\nProdutos no banco agora: ${count}`)
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
