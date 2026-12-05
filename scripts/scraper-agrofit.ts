/**
 * Scraper do AGROFIT (MAPA)
 * Extrai catálogo completo de produtos registrados e salva no Supabase.
 *
 * Uso: npx tsx scripts/scraper-agrofit.ts
 *
 * Estratégia:
 * - Acessa lista de Produtos Formulados por letra (A-Z)
 * - Extrai: nome, registro RMA, ingrediente ativo, empresa, categoria
 * - Delay de 1.5s entre requisições para não sobrecarregar o servidor
 * - Salva em lote no Supabase a cada 50 produtos
 */

import { chromium, Page } from 'playwright'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const BASE_URL = 'https://agrofit.agricultura.gov.br/agrofit_cons'
const DELAY_MS = 1500
const BATCH_SIZE = 50

interface RawProduct {
  name: string
  brand: string
  mapa_registration: string | null
  active_ingredients: string[]
  category: string
  formulation: string | null
  manufacturer: string | null
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function normalizeCategory(text: string): string {
  const t = text.toLowerCase()
  if (t.includes('fungi')) return 'fungicida'
  if (t.includes('herbi')) return 'herbicida'
  if (t.includes('inset')) return 'inseticida'
  if (t.includes('fertili')) return 'fertilizante'
  if (t.includes('acari')) return 'acaricida'
  if (t.includes('nemati')) return 'nematicida'
  if (t.includes('adjuv')) return 'adjuvante'
  if (t.includes('inocul')) return 'inoculante'
  if (t.includes('sement')) return 'semente'
  return 'outro'
}

async function extractProductDetail(page: Page, url: string): Promise<Partial<RawProduct>> {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })
  await sleep(DELAY_MS)

  const data: Partial<RawProduct> = {}

  try {
    const rows = await page.$$eval('table tr', rows =>
      rows.map(row => {
        const cells = row.querySelectorAll('td')
        if (cells.length >= 2) {
          return {
            label: cells[0].textContent?.trim() || '',
            value: cells[1].textContent?.trim() || '',
          }
        }
        return null
      }).filter(Boolean)
    )

    for (const row of rows as { label: string; value: string }[]) {
      const label = row.label.toLowerCase()
      if (label.includes('nome') && label.includes('produto')) data.name = row.value
      if (label.includes('marca') || label.includes('nome comercial')) data.brand = row.value
      if (label.includes('registro') || label.includes('n°')) data.mapa_registration = row.value.match(/\d+/)?.[0] || null
      if (label.includes('ingrediente') || label.includes('princípio')) {
        data.active_ingredients = row.value.split(/[,;+]/).map(s => s.trim()).filter(Boolean)
      }
      if (label.includes('classe') || label.includes('tipo')) data.category = normalizeCategory(row.value)
      if (label.includes('formulação') || label.includes('formula')) data.formulation = row.value
      if (label.includes('empresa') || label.includes('titular') || label.includes('fabricante')) data.manufacturer = row.value
    }
  } catch (err) {
    console.error(`Erro ao extrair detalhe: ${url}`, err)
  }

  return data
}

async function scrapeProductList(page: Page, letter: string): Promise<string[]> {
  const urls: string[] = []

  try {
    await page.goto(`${BASE_URL}/principal_agrofit_cons`, { waitUntil: 'networkidle' })
    await sleep(DELAY_MS)

    // Navega para seção de Produtos Formulados
    const prodFormLink = await page.$('a:has-text("Produtos Formulados")')
    if (prodFormLink) await prodFormLink.click()
    await sleep(DELAY_MS)

    // Preenche campo de busca por letra
    const searchInput = await page.$('input[name*="nome"], input[type="text"]')
    if (searchInput) {
      await searchInput.fill(letter)
      const submitBtn = await page.$('input[type="submit"], button[type="submit"]')
      if (submitBtn) await submitBtn.click()
      await sleep(DELAY_MS)
    }

    // Extrai links dos produtos
    const links = await page.$$eval('a[href*="produto"]', anchors =>
      anchors.map(a => (a as HTMLAnchorElement).href)
    )
    urls.push(...links)
  } catch (err) {
    console.error(`Erro ao listar letra ${letter}:`, err)
  }

  return [...new Set(urls)]
}

async function saveProducts(products: RawProduct[]) {
  if (products.length === 0) return

  const { error } = await supabase
    .from('products')
    .upsert(
      products.map(p => ({
        name: p.name,
        brand: p.brand || p.name,
        active_ingredients: p.active_ingredients,
        category: p.category || 'outro',
        mapa_registration: p.mapa_registration,
        formulation: p.formulation,
        manufacturer: p.manufacturer,
      })),
      { onConflict: 'mapa_registration', ignoreDuplicates: true }
    )

  if (error) console.error('Erro ao salvar:', error)
  else console.log(`✓ ${products.length} produtos salvos`)
}

async function main() {
  console.log('🌱 Iniciando scraper do AGROFIT...')

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (compatible; AgroCompare/1.0; +https://agrocompare.com.br)',
    locale: 'pt-BR',
  })
  const page = await context.newPage()

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  let totalProcessed = 0
  let batch: RawProduct[] = []

  for (const letter of letters) {
    console.log(`\n📋 Buscando produtos com letra: ${letter}`)

    const productUrls = await scrapeProductList(page, letter)
    console.log(`   Encontrados ${productUrls.length} links`)

    for (const url of productUrls) {
      const detail = await extractProductDetail(page, url)

      if (detail.name) {
        batch.push({
          name: detail.name,
          brand: detail.brand || detail.name,
          active_ingredients: detail.active_ingredients || [],
          category: detail.category || 'outro',
          mapa_registration: detail.mapa_registration || null,
          formulation: detail.formulation || null,
          manufacturer: detail.manufacturer || null,
        })
        totalProcessed++
      }

      if (batch.length >= BATCH_SIZE) {
        await saveProducts(batch)
        batch = []
      }

      await sleep(DELAY_MS)
    }
  }

  if (batch.length > 0) await saveProducts(batch)

  await browser.close()
  console.log(`\n✅ Concluído! ${totalProcessed} produtos processados.`)
}

main().catch(console.error)
