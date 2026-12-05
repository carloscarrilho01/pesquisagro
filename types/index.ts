export type ProductCategory =
  | 'fungicida'
  | 'herbicida'
  | 'inseticida'
  | 'fertilizante'
  | 'acaricida'
  | 'nematicida'
  | 'adjuvante'
  | 'inoculante'
  | 'semente'
  | 'outro'

export type PaymentType = 'a_vista' | 'a_prazo' | 'safra'
export type FreightType = 'cif' | 'fob' | 'sem_frete'
export type Plan = 'free' | 'premium'

export interface Product {
  id: string
  name: string
  brand: string
  active_ingredients: string[]
  category: ProductCategory
  mapa_registration: string | null
  formulation: string | null
  created_at: string
}

export interface Price {
  id: string
  product_id: string
  product?: Product
  price_per_unit: number
  unit: string
  nfe_description: string
  supplier_cnpj: string
  supplier_name: string
  supplier_city: string
  supplier_state: string
  buyer_city: string
  buyer_state: string
  distance_km: number | null
  payment_type: PaymentType
  payment_days: number | null
  freight_type: FreightType
  quantity_min: number | null
  quantity_max: number | null
  nfe_date: string
  source: 'upload' | 'cooperativa' | 'erp'
  supplier_phone: string | null
  supplier_address: string | null
  created_at: string
}

export interface PriceWithDistance extends Price {
  distance_km: number
}

export interface SearchResult {
  product: Product
  price_count: number
  min_price: number
  max_price: number
  avg_price: number
  has_prices_in_region: boolean
}

export interface SearchAutocompleteItem {
  product_id: string
  name: string
  brand: string
  category: ProductCategory
  record_count: number
  has_prices_in_region: boolean
}

export interface PriceAlert {
  id: string
  user_id: string
  product_id: string
  product?: Product
  city: string
  state: string
  max_price: number
  unit: string
  notify_whatsapp: boolean
  notify_email: boolean
  is_active: boolean
  created_at: string
}

export interface User {
  id: string
  email: string
  name: string
  city: string
  state: string
  plan: Plan
  consultations_used: number
  consultations_limit: number
  whatsapp: string | null
  created_at: string
}

export interface NfeUpload {
  id: string
  user_id: string
  xml_path: string
  status: 'pending' | 'processing' | 'done' | 'error'
  prices_extracted: number
  error_message: string | null
  processed_at: string | null
  created_at: string
}

export interface CommodityPrice {
  name: string
  price: number
  unit: string
  change_pct: number
  source: string
}
