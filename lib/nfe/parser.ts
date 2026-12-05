/**
 * Parser de NF-e XML
 * Extrai itens relevantes de XMLs de Nota Fiscal Eletrônica
 */

export interface NfeItem {
  description: string
  unit: string
  quantity: number
  unit_price: number
  total_price: number
  ncm: string
  cfop: string
}

export interface NfeParsed {
  key: string
  issue_date: string
  emitter: {
    cnpj: string
    name: string
    city: string
    state: string
  }
  receiver: {
    cnpj: string
    name: string
    city: string
    state: string
  }
  payment_type: 'a_vista' | 'a_prazo' | 'safra'
  payment_days: number | null
  freight_type: 'cif' | 'fob' | 'sem_frete'
  items: NfeItem[]
}

function getTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([^<]*)<\/${tag}>`, 'i'))
  return match ? match[1].trim() : ''
}

function getAllTags(xml: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\/${tag}>`, 'gi')
  const results: string[] = []
  let match
  while ((match = regex.exec(xml)) !== null) {
    results.push(match[1])
  }
  return results
}

function inferPaymentType(xml: string): 'a_vista' | 'a_prazo' | 'safra' {
  const detPag = xml.toLowerCase()
  if (detPag.includes('safra') || detPag.includes('colheita')) return 'safra'
  const tPag = getTag(xml, 'tPag')
  if (tPag === '01') return 'a_vista' // dinheiro
  if (tPag === '15' || tPag === '16') return 'a_vista' // boleto à vista
  return 'a_prazo'
}

function inferPaymentDays(xml: string): number | null {
  const dupls = getAllTags(xml, 'dup')
  if (dupls.length === 0) return null
  const firstDup = dupls[0]
  const dVenc = getTag(firstDup, 'dVenc')
  const dEmi = getTag(xml, 'dEmi')
  if (!dVenc || !dEmi) return null
  const diff = (new Date(dVenc).getTime() - new Date(dEmi).getTime()) / (1000 * 60 * 60 * 24)
  return Math.round(diff)
}

function inferFreight(xml: string): 'cif' | 'fob' | 'sem_frete' {
  const modFrete = getTag(xml, 'modFrete')
  if (modFrete === '0') return 'cif'
  if (modFrete === '1') return 'fob'
  return 'sem_frete'
}

function parseItems(xml: string): NfeItem[] {
  const detItems = getAllTags(xml, 'det')
  return detItems.map(det => {
    const prod = getAllTags(det, 'prod')[0] || ''
    return {
      description: getTag(prod, 'xProd'),
      unit: getTag(prod, 'uCom'),
      quantity: parseFloat(getTag(prod, 'qCom') || '0'),
      unit_price: parseFloat(getTag(prod, 'vUnCom') || '0'),
      total_price: parseFloat(getTag(prod, 'vProd') || '0'),
      ncm: getTag(prod, 'NCM'),
      cfop: getTag(prod, 'CFOP'),
    }
  }).filter(item => item.description && item.unit_price > 0)
}

export function parseNfe(xmlString: string): NfeParsed | null {
  try {
    const infNFe = getAllTags(xmlString, 'infNFe')[0]
    if (!infNFe) return null

    const emit = getAllTags(infNFe, 'emit')[0] || ''
    const dest = getAllTags(infNFe, 'dest')[0] || ''
    const enderEmit = getAllTags(emit, 'enderEmit')[0] || ''
    const enderDest = getAllTags(dest, 'enderDest')[0] || ''

    return {
      key: getTag(infNFe, 'Id').replace('NFe', '') || getTag(xmlString, 'chNFe'),
      issue_date: getTag(infNFe, 'dEmi') || getTag(getAllTags(infNFe, 'ide')[0] || '', 'dhEmi').split('T')[0],
      emitter: {
        cnpj: getTag(emit, 'CNPJ'),
        name: getTag(emit, 'xNome'),
        city: getTag(enderEmit, 'xMun'),
        state: getTag(enderEmit, 'UF'),
      },
      receiver: {
        cnpj: getTag(dest, 'CNPJ') || getTag(dest, 'CPF'),
        name: getTag(dest, 'xNome'),
        city: getTag(enderDest, 'xMun'),
        state: getTag(enderDest, 'UF'),
      },
      payment_type: inferPaymentType(infNFe),
      payment_days: inferPaymentDays(infNFe),
      freight_type: inferFreight(infNFe),
      items: parseItems(infNFe),
    }
  } catch (err) {
    console.error('Erro ao parsear NF-e:', err)
    return null
  }
}

// NCMs relacionados a insumos agrícolas (filtro rápido)
const AGRO_NCMS = new Set([
  '3808', // agrotóxicos
  '3105', // fertilizantes
  '3101', '3102', '3103', '3104', // nitrogênio, fosfato, potássio
  '1209', // sementes
  '3002', '3006', // inoculantes/biológicos
])

export function isAgroItem(item: NfeItem): boolean {
  const ncm4 = item.ncm.substring(0, 4)
  if (AGRO_NCMS.has(ncm4)) return true

  // fallback: tenta detectar pelo texto da descrição
  const desc = item.description.toLowerCase()
  const keywords = [
    'fungicida', 'herbicida', 'inseticida', 'fertilizante', 'ureia',
    'glifosato', 'defensivo', 'agrotóxico', 'nematicida', 'acaricida',
    'adjuvante', 'inoculante', 'semente', 'map ', 'kcl', 'ureico',
    'nitrogênio', 'fósforo', 'potássio', 'npk', 'fung ', 'herb ',
  ]
  return keywords.some(kw => desc.includes(kw))
}
