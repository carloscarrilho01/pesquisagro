import type { SupabaseClient } from '@supabase/supabase-js'

/** Nome normalizado: sem acento, minúsculo, só letras/números/%. */
export function normalizeName(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim()
}

/**
 * Nomes (normalizados) de todos os produtos já cadastrados.
 * Usado pelas fontes "complementares" (SIPEAGRO), que não trazem marca nem
 * princípio ativo: se o produto já existe com dados completos, não criamos
 * uma cópia "Genérico".
 */
export async function loadExistingNames(supabase: SupabaseClient): Promise<Set<string>> {
  const names = new Set<string>()
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('products')
      .select('name')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(`products: ${error.message}`)
    for (const p of data ?? []) names.add(normalizeName(p.name))
    if (!data || data.length < PAGE) break
  }
  return names
}
