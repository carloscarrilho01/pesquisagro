'use client'

import { useEffect, useState } from 'react'
import { Eye, Share2, Bell } from 'lucide-react'
import { SearchAutocompleteItem, Price } from '@/types'
import { Badge } from '@/components/ui/badge'

interface PriceTableProps {
  product: SearchAutocompleteItem
  city: string
  state: string
  onPriceClick: (price: Price) => void
  onConsultation: () => void
}

interface PriceResponse {
  prices: Price[]
  stats: { min: number; max: number; avg: number; count: number } | null
  is_premium: boolean
  consultations: { used: number; limit: number }
  error?: string
  code?: string
}

const PAYMENT_LABELS: Record<string, string> = {
  a_vista: 'À vista',
  a_prazo: 'A prazo',
  safra: 'Safra',
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function daysAgo(dateStr: string) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000)
  return `${diff}d`
}

export default function PriceTable({ product, city, state, onPriceClick, onConsultation }: PriceTableProps) {
  const [data, setData] = useState<PriceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [radiusKm, setRadiusKm] = useState(200)
  const [days, setDays] = useState(90)
  const [paymentType, setPaymentType] = useState('')

  useEffect(() => {
    fetchPrices()
  }, [product.product_id, radiusKm, days, paymentType])

  async function fetchPrices() {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        product_id: product.product_id,
        city,
        state,
        radius: radiusKm.toString(),
        days: days.toString(),
        ...(paymentType && { payment_type: paymentType }),
      })
      const res = await fetch(`/api/prices?${params}`)
      const json = await res.json()
      setData(json)
      if (!json.error) onConsultation()
    } catch {}
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="bg-[#1a2f1a] rounded-xl p-8 text-center">
        <div className="animate-spin w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full mx-auto" />
        <p className="text-gray-400 mt-3 text-sm">Buscando preços na sua região...</p>
      </div>
    )
  }

  if (data?.code === 'LIMIT_REACHED') {
    return (
      <div className="bg-[#1a2f1a] rounded-xl p-8 text-center space-y-4">
        <p className="text-white font-semibold">Você atingiu o limite de {data.consultations?.limit} consultas este mês</p>
        <p className="text-gray-400 text-sm">Faça upgrade para Premium ou suba uma NF-e para ganhar +2 consultas</p>
        <button className="px-6 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-lg">
          Conhecer o Premium
        </button>
      </div>
    )
  }

  const prices = data?.prices || []
  const stats = data?.stats

  return (
    <div className="space-y-4">
      {/* Header do produto */}
      <div className="bg-[#1a2f1a] rounded-xl p-4 sm:p-5 border border-green-900/30">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-white text-lg sm:text-xl font-bold truncate">{product.name}</h2>
            <span className="text-xs text-[#7a9878]">
              {city} – {state} · {prices.length} preços · {days} dias
            </span>
          </div>
          <div className="flex gap-2 shrink-0">
            <button className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 bg-[#0f1f0f] border border-green-900/40 text-green-400 text-xs sm:text-sm rounded-lg hover:border-green-500 transition-colors">
              <Share2 size={13} /> <span className="hidden sm:inline">Compartilhar</span>
            </button>
            <button className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 bg-[#0f1f0f] border border-green-900/40 text-green-400 text-xs sm:text-sm rounded-lg hover:border-green-500 transition-colors">
              <Bell size={13} /> <span className="hidden sm:inline">Alerta de preço</span>
            </button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-green-900/20">
            <div>
              <span className="text-xs text-gray-400">Menor preço</span>
              <p className="text-green-400 font-bold text-lg">{formatPrice(stats.min)}</p>
            </div>
            <div>
              <span className="text-xs text-gray-400">Média regional</span>
              <p className="text-white font-bold text-lg">{formatPrice(stats.avg)}</p>
            </div>
            <div>
              <span className="text-xs text-gray-400">Maior preço</span>
              <p className="text-red-400 font-bold text-lg">{formatPrice(stats.max)}</p>
            </div>
          </div>
        )}
      </div>

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        <FilterPill label="Distância" value={`${radiusKm}km`} />
        <FilterPill label="Período" value={`${days} dias`} />
        <select
          value={paymentType}
          onChange={e => setPaymentType(e.target.value)}
          className="px-3 py-1.5 bg-[#1a2f1a] border border-green-900/40 text-gray-300 text-sm rounded-lg"
        >
          <option value="">Pagamento: todos</option>
          <option value="a_vista">À vista</option>
          <option value="a_prazo">A prazo</option>
          <option value="safra">Safra</option>
        </select>
      </div>

      {/* Tabela */}
      {prices.length === 0 ? (
        <div className="bg-[#1a2f1a] rounded-xl p-8 text-center text-gray-500">
          Nenhum preço encontrado para esta região no período selecionado.
        </div>
      ) : (
        <div className="bg-[#1a2f1a] rounded-xl border border-green-900/30 overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="border-b border-green-900/20">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Preço/Un.</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Fornecedor</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium hidden sm:table-cell">Distância</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium hidden sm:table-cell">Data</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Pagamento</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {prices.map((price, i) => (
                <tr
                  key={price.id}
                  className={`border-b border-green-900/10 hover:bg-green-900/10 cursor-pointer transition-colors ${i === 0 ? 'bg-green-900/10' : ''}`}
                  onClick={() => onPriceClick(price)}
                >
                  <td className="px-4 py-3">
                    <span className={`font-bold ${i === 0 ? 'text-green-400' : 'text-white'}`}>
                      {formatPrice(price.price_per_unit)}
                    </span>
                    <span className="text-gray-400 text-xs">/{price.unit}</span>
                  </td>
                  <td className="px-4 py-3">
                    {price.supplier_name ? (
                      <span className="text-white">{price.supplier_name}</span>
                    ) : (
                      <PixelBlock />
                    )}
                    <span className="block text-gray-400 text-xs">{price.supplier_city}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-300 hidden sm:table-cell">
                    {price.distance_km ? `${Math.round(price.distance_km)} km` : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-300 hidden sm:table-cell">{daysAgo(price.nfe_date)}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs border-green-900 text-green-400">
                      {PAYMENT_LABELS[price.payment_type] || price.payment_type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Eye size={16} className="text-gray-500" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function FilterPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a2f1a] border border-green-900/40 text-sm rounded-lg text-gray-300">
      <span className="text-gray-500">{label}:</span>
      <span className="text-white">{value}</span>
    </div>
  )
}

function PixelBlock() {
  return (
    <div className="inline-block w-28 h-4 rounded overflow-hidden">
      <div className="w-full h-full bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 opacity-40 animate-pulse" />
    </div>
  )
}
