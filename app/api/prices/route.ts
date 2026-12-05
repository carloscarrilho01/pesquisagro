import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const FREE_LIMIT = 5

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const productId = searchParams.get('product_id')
  const city = searchParams.get('city') || ''
  const state = searchParams.get('state') || ''
  const radiusKm = parseInt(searchParams.get('radius') || '200')
  const days = parseInt(searchParams.get('days') || '90')
  const paymentType = searchParams.get('payment_type')
  const freightType = searchParams.get('freight_type')

  if (!productId) {
    return NextResponse.json({ error: 'product_id obrigatório' }, { status: 400 })
  }

  const supabase = await createClient()

  // Verifica autenticação
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  // Verifica limite de consultas (freemium)
  const { data: profile } = await supabase
    .from('users')
    .select('plan, consultations_used, consultations_limit')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return NextResponse.json({ error: 'Perfil não encontrado' }, { status: 404 })
  }

  if (profile.plan === 'free' && profile.consultations_used >= profile.consultations_limit) {
    return NextResponse.json({
      error: 'Limite de consultas atingido',
      code: 'LIMIT_REACHED',
      used: profile.consultations_used,
      limit: profile.consultations_limit,
    }, { status: 403 })
  }

  // Busca preços
  const nDaysAgo = new Date()
  nDaysAgo.setDate(nDaysAgo.getDate() - days)

  let query = supabase
    .from('prices')
    .select(`
      id, price_per_unit, unit, nfe_description,
      supplier_cnpj, supplier_name, supplier_city, supplier_state,
      distance_km, payment_type, payment_days, freight_type,
      quantity_min, quantity_max, nfe_date, source
    `)
    .eq('product_id', productId)
    .eq('buyer_state', state)
    .gte('nfe_date', nDaysAgo.toISOString().split('T')[0])
    .or(`distance_km.is.null,distance_km.lte.${radiusKm}`)
    .order('price_per_unit', { ascending: true })
    .limit(50)

  if (paymentType) query = query.eq('payment_type', paymentType)
  if (freightType) query = query.eq('freight_type', freightType)

  const { data: prices, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Busca contatos dos fornecedores
  const cnpjs = [...new Set((prices || []).map(p => p.supplier_cnpj).filter(Boolean))]
  const { data: supplierRows } = cnpjs.length > 0
    ? await supabase.from('suppliers').select('cnpj, phone, address').in('cnpj', cnpjs)
    : { data: [] }
  const contactByCnpj: Record<string, { phone: string | null; address: string | null }> =
    Object.fromEntries((supplierRows || []).map(s => [s.cnpj, { phone: s.phone, address: s.address }]))

  // Mascara dados sensíveis para usuários free
  const isPremium = profile.plan === 'premium'
  const maskedPrices = prices?.map(price => {
    const contact = contactByCnpj[price.supplier_cnpj] ?? null
    return {
      ...price,
      supplier_cnpj: isPremium ? price.supplier_cnpj : '**masked**',
      supplier_name: isPremium ? price.supplier_name : null,
      supplier_phone: isPremium ? (contact?.phone ?? null) : null,
      supplier_address: isPremium ? (contact?.address ?? null) : null,
    }
  })

  // Registra a consulta (incrementa contador)
  await supabase.from('consultations').insert({
    user_id: user.id,
    product_id: productId,
    city,
    state,
  })

  // Estatísticas
  const allPrices = prices?.map(p => p.price_per_unit) || []
  const stats = allPrices.length > 0 ? {
    min: Math.min(...allPrices),
    max: Math.max(...allPrices),
    avg: allPrices.reduce((a, b) => a + b, 0) / allPrices.length,
    count: allPrices.length,
  } : null

  return NextResponse.json({
    prices: maskedPrices,
    stats,
    is_premium: isPremium,
    consultations: {
      used: profile.consultations_used + 1,
      limit: profile.consultations_limit,
    },
  })
}
