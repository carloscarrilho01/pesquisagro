import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parseNfe, isAgroItem } from '@/lib/nfe/parser'
import { matchProduct } from '@/lib/nfe/normalizer'

const CONSULTATIONS_PER_NFE = 2 // bonus por upload

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File | null

  if (!file) {
    return NextResponse.json({ error: 'Arquivo não enviado' }, { status: 400 })
  }

  if (!file.name.toLowerCase().endsWith('.xml')) {
    return NextResponse.json({ error: 'Apenas arquivos XML de NF-e são aceitos' }, { status: 400 })
  }

  if (file.size > 2 * 1024 * 1024) {
    return NextResponse.json({ error: 'Arquivo muito grande (máx 2MB)' }, { status: 400 })
  }

  const xmlText = await file.text()

  // Parse do XML
  const parsed = parseNfe(xmlText)
  if (!parsed) {
    return NextResponse.json({ error: 'XML de NF-e inválido ou não reconhecido' }, { status: 400 })
  }

  // Verifica chave duplicada
  const { data: existing } = await supabase
    .from('prices')
    .select('id')
    .eq('nfe_key', parsed.key)
    .limit(1)
    .single()

  if (existing) {
    return NextResponse.json({ error: 'Esta NF-e já foi processada anteriormente' }, { status: 409 })
  }

  // Filtra apenas itens de insumos agrícolas
  const agroItems = parsed.items.filter(isAgroItem)

  if (agroItems.length === 0) {
    return NextResponse.json({ error: 'Nenhum insumo agrícola encontrado nesta NF-e' }, { status: 422 })
  }

  // Faz o upload do XML para storage
  const xmlPath = `nfe/${user.id}/${Date.now()}_${file.name}`
  await supabase.storage.from('nfe-uploads').upload(xmlPath, xmlText, {
    contentType: 'application/xml',
  })

  // Registra o upload
  const { data: upload } = await supabase
    .from('nfe_uploads')
    .insert({
      user_id: user.id,
      xml_path: xmlPath,
      status: 'processing',
    })
    .select('id')
    .single()

  // Processa cada item agro
  let pricesInserted = 0
  const queueItems: { nfe_description: string; product_id: string | null; confidence: number }[] = []

  for (const item of agroItems) {
    const match = await matchProduct(item.description)

    if (match.product_id && match.confidence >= 0.85) {
      // Match confiante → insere direto
      await supabase.from('prices').insert({
        product_id: match.product_id,
        price_per_unit: item.unit_price,
        unit: item.unit,
        nfe_description: item.description,
        supplier_cnpj: parsed.emitter.cnpj,
        supplier_name: parsed.emitter.name,
        supplier_city: parsed.emitter.city,
        supplier_state: parsed.emitter.state,
        buyer_city: parsed.receiver.city,
        buyer_state: parsed.receiver.state,
        payment_type: parsed.payment_type,
        payment_days: parsed.payment_days,
        freight_type: parsed.freight_type,
        quantity_min: item.quantity,
        quantity_max: item.quantity,
        nfe_date: parsed.issue_date,
        nfe_key: parsed.key,
        nfe_item_id: `${parsed.key}_${item.description.substring(0, 20)}`,
        source: 'upload',
      })
      pricesInserted++
    } else {
      // Match incerto → fila de revisão
      queueItems.push({
        nfe_description: item.description,
        product_id: match.product_id,
        confidence: match.confidence,
      })
    }
  }

  // Insere itens na fila de revisão
  if (queueItems.length > 0) {
    await supabase.from('normalization_queue').insert(
      queueItems.map(qi => ({
        nfe_description: qi.nfe_description,
        suggested_product_id: qi.product_id,
        confidence: qi.confidence,
        status: 'pending',
      }))
    )
  }

  // Atualiza status do upload
  await supabase
    .from('nfe_uploads')
    .update({
      status: 'done',
      prices_extracted: pricesInserted,
      consultations_earned: CONSULTATIONS_PER_NFE,
      processed_at: new Date().toISOString(),
    })
    .eq('id', upload?.id)

  // Bônus de consultas pelo upload
  await supabase
    .from('users')
    .update({
      consultations_limit: supabase.rpc('increment', {
        row_id: user.id,
        amount: CONSULTATIONS_PER_NFE,
      }),
    })
    .eq('id', user.id)

  return NextResponse.json({
    success: true,
    prices_extracted: pricesInserted,
    items_in_review: queueItems.length,
    consultations_earned: CONSULTATIONS_PER_NFE,
  })
}
