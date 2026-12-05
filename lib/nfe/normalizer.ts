/**
 * Normalizador de produtos
 * Faz o match entre descrição bruta da NF-e e o catálogo de produtos
 */

import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export interface MatchResult {
  product_id: string | null
  confidence: number
  method: 'rma_direct' | 'fuzzy_name' | 'no_match'
}

// Extrai número de registro RMA/MAPA do texto da NF-e
function extractRma(description: string): string | null {
  const patterns = [
    /RMA\s*[\-:\s]?\s*(\d{4,6})/i,
    /REGISTRO\s*[\-:\s]?\s*(\d{4,6})/i,
    /N[°º]\s*(\d{4,6})/i,
    /MAPA\s*[\-:\s]?\s*(\d{4,6})/i,
  ]
  for (const pattern of patterns) {
    const match = description.match(pattern)
    if (match) return match[1]
  }
  return null
}

// Limpa o texto para comparação
function cleanText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove acentos
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function matchProduct(description: string): Promise<MatchResult> {
  // 1. Tenta match direto pelo número RMA
  const rma = extractRma(description)
  if (rma) {
    const { data } = await supabase
      .from('products')
      .select('id')
      .eq('mapa_registration', rma)
      .single()

    if (data) {
      return { product_id: data.id, confidence: 1.0, method: 'rma_direct' }
    }
  }

  // 2. Fuzzy match pelo nome (via pg_trgm no Supabase)
  const cleanDesc = cleanText(description)
  const words = cleanDesc.split(' ').filter(w => w.length > 3).slice(0, 5).join(' ')

  if (words.length > 0) {
    const { data } = await supabase
      .rpc('fuzzy_match_product', { search_text: words })
      .single<{ id: string; name: string; similarity: number }>()

    if (data && data.similarity > 0.3) {
      return {
        product_id: data.id,
        confidence: data.similarity,
        method: 'fuzzy_name',
      }
    }
  }

  return { product_id: null, confidence: 0, method: 'no_match' }
}

// Adiciona ao Supabase a função de fuzzy match (rodar uma vez no banco)
export const FUZZY_MATCH_SQL = `
CREATE OR REPLACE FUNCTION fuzzy_match_product(search_text TEXT)
RETURNS TABLE (id UUID, name TEXT, similarity REAL) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.name,
    GREATEST(
      similarity(lower(p.name), lower(search_text)),
      similarity(lower(p.brand), lower(search_text))
    ) AS sim
  FROM products p
  WHERE
    lower(p.name) % lower(search_text)
    OR lower(p.brand) % lower(search_text)
  ORDER BY sim DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;
`
