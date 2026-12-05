import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()
  const city = searchParams.get('city') || ''
  const state = searchParams.get('state') || ''

  if (!q || q.length < 2) {
    return NextResponse.json({ results: [] })
  }

  const supabase = await createClient()

  // Busca produtos com pg_trgm
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, brand, category, active_ingredients')
    .or(`name.ilike.%${q}%,brand.ilike.%${q}%,active_ingredients.cs.{${q}}`)
    .limit(10)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!products?.length) {
    return NextResponse.json({ results: [] })
  }

  // Para cada produto, verifica se tem preço na região
  const productIds = products.map(p => p.id)
  const ninetyDaysAgo = new Date()
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

  const { data: priceCounts } = await supabase
    .from('prices')
    .select('product_id')
    .in('product_id', productIds)
    .eq('buyer_state', state)
    .gte('nfe_date', ninetyDaysAgo.toISOString().split('T')[0])

  const countsMap = new Map<string, number>()
  priceCounts?.forEach(p => {
    countsMap.set(p.product_id, (countsMap.get(p.product_id) || 0) + 1)
  })

  const results = products.map(p => ({
    product_id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    record_count: countsMap.get(p.id) || 0,
    has_prices_in_region: (countsMap.get(p.id) || 0) > 0,
  }))

  // Ordena: com preço na região primeiro
  results.sort((a, b) => {
    if (a.has_prices_in_region && !b.has_prices_in_region) return -1
    if (!a.has_prices_in_region && b.has_prices_in_region) return 1
    return b.record_count - a.record_count
  })

  return NextResponse.json({ results })
}
