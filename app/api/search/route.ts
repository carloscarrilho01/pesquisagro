import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface ProductRow {
  id: string
  name: string
  brand: string
  category: string
  active_ingredients: string[] | null
}

const PRODUCT_FIELDS = 'id, name, brand, category, active_ingredients'

function normalize(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

// "ureia" -> "_r__a": casa "ureia", "uréia", "URÉIA"… (ilike já ignora caixa)
function accentLoosePattern(q: string) {
  if (normalize(q).replace(/[^a-z0-9]/g, '').length < 4) return q
  return q.replace(/[aeioucnáàâãéêíóôõúüçñ]/gi, '_')
}

function matchesTerm(p: ProductRow, qNorm: string) {
  return (
    normalize(p.name).includes(qNorm) ||
    normalize(p.brand).includes(qNorm) ||
    (p.active_ingredients ?? []).some(a => normalize(a).includes(qNorm))
  )
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())
}

// Pontua o quanto o produto casa com o termo buscado (maior = melhor)
function matchScore(p: ProductRow, q: string) {
  const term = normalize(q)
  const name = normalize(p.name)
  const brand = normalize(p.brand)
  if (name === term || brand === term) return 4
  if (name.startsWith(term) || brand.startsWith(term)) return 3
  if (p.active_ingredients?.some(a => normalize(a).includes(term))) return 2
  if (new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(name)) return 1
  return 0
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  // Remove só o que não pode ir dentro de um valor entre aspas do PostgREST
  const q = searchParams.get('q')?.replace(/["\\%*]/g, ' ').replace(/\s+/g, ' ').trim()
  const state = searchParams.get('state') || ''

  if (!q || q.length < 2) {
    return NextResponse.json({ results: [] })
  }

  const supabase = await createClient()
  // Valores entre aspas permitem vírgula/parênteses no termo (ex.: "2,4-D").
  // Letras que podem ter acento viram "_" (curinga de 1 caractere) para a busca
  // ignorar acentos; o resultado é refinado depois, em JS, com o termo normalizado.
  const pattern = accentLoosePattern(q)
  const nameFilter = `name.ilike."%${pattern}%",brand.ilike."%${pattern}%"`

  // Princípio ativo: o filtro de array do Postgres diferencia maiúsculas e exige o
  // texto exato ("Glifosato" ≠ "glifosato"). Então descobrimos como o ingrediente
  // está gravado olhando produtos cujo nome contém o termo, e somamos variações
  // de caixa do próprio termo.
  const { data: nameMatches } = await supabase
    .from('products')
    .select('active_ingredients')
    .or(nameFilter)
    .limit(300)

  const qNorm = normalize(q)
  const ingredientSpellings = new Set<string>([q, q.toLowerCase(), q.toUpperCase(), titleCase(q)])
  for (const row of (nameMatches ?? []) as { active_ingredients: string[] | null }[]) {
    for (const ing of row.active_ingredients ?? []) {
      if (normalize(ing).includes(qNorm)) ingredientSpellings.add(ing)
    }
  }
  const ingredientList = [...ingredientSpellings]
    .filter(s => s && !/["\\{}]/.test(s))
    .slice(0, 40)
    .map(s => `"${s}"`)
    .join(',')
  const productFilter = `${nameFilter},active_ingredients.ov.{${ingredientList}}`

  const ninetyDaysAgo = new Date()
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)
  const since = ninetyDaysAgo.toISOString().split('T')[0]

  // 1) Preços na região de produtos que casam com o termo (nome, marca ou princípio ativo)
  const pricedQuery = supabase
    .from('prices')
    .select(`product_id, products!inner(${PRODUCT_FIELDS})`)
    .eq('buyer_state', state)
    .gte('nfe_date', since)
    .or(productFilter, { referencedTable: 'products' })
    .limit(1000)

  // 2) Produtos do catálogo que casam com o termo (para mostrar mesmo sem preço)
  const catalogQuery = supabase
    .from('products')
    .select(PRODUCT_FIELDS)
    .or(productFilter)
    .limit(300)

  const [{ data: priced, error: pricedError }, { data: catalog, error: catalogError }] =
    await Promise.all([pricedQuery, catalogQuery])

  if (catalogError) {
    return NextResponse.json({ error: catalogError.message }, { status: 500 })
  }
  if (pricedError) console.error('search: erro ao buscar preços', pricedError.message)

  const products = new Map<string, ProductRow>()
  const counts = new Map<string, number>()

  for (const row of (priced ?? []) as unknown as { product_id: string; products: ProductRow | ProductRow[] }[]) {
    const product = Array.isArray(row.products) ? row.products[0] : row.products
    if (!product || !matchesTerm(product, qNorm)) continue
    products.set(product.id, product)
    counts.set(product.id, (counts.get(product.id) || 0) + 1)
  }
  for (const p of (catalog ?? []) as ProductRow[]) {
    if (!products.has(p.id) && matchesTerm(p, qNorm)) products.set(p.id, p)
  }

  const results = [...products.values()]
    .map(p => ({
      product_id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      record_count: counts.get(p.id) || 0,
      has_prices_in_region: (counts.get(p.id) || 0) > 0,
      score: matchScore(p, q),
    }))
    .sort((a, b) => {
      // Com preço na região primeiro, depois mais registros, depois melhor correspondência e nome mais curto
      if (a.has_prices_in_region !== b.has_prices_in_region) return a.has_prices_in_region ? -1 : 1
      if (a.record_count !== b.record_count) return b.record_count - a.record_count
      if (a.score !== b.score) return b.score - a.score
      return a.name.length - b.name.length
    })
    .slice(0, 10)
    .map(({ score: _score, ...r }) => r)

  return NextResponse.json({ results })
}
