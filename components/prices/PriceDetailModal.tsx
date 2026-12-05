'use client'

import { X, Share2, Lock, MapPin, Phone } from 'lucide-react'
import { Price } from '@/types'

interface Props {
  price: Price
  onClose: () => void
}

const PAYMENT_LABELS: Record<string, string> = {
  a_vista: 'À vista',
  a_prazo: 'A prazo',
  safra: 'Safra',
}

const FREIGHT_LABELS: Record<string, string> = {
  cif: 'Por conta do vendedor (CIF)',
  fob: 'Por conta do comprador (FOB)',
  sem_frete: 'Sem frete',
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(dateStr: string) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('pt-BR')
}

function daysAgo(dateStr: string) {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000)
}

function isPremium(price: Price) {
  return price.supplier_name !== null && price.supplier_cnpj !== '**masked**'
}

export default function PriceDetailModal({ price, onClose }: Props) {
  const premium = isPremium(price)

  return (
    <div
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#1a2f1a] border border-green-900/40 rounded-2xl w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-green-900/20">
          <span className="text-[#f0ebe2] font-semibold">Detalhes do preço</span>
          <button onClick={onClose} className="text-[#7a9878] hover:text-[#f0ebe2] transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Fornecedor resumido no topo */}
          <p className="text-white font-semibold">
            {premium ? price.supplier_name : price.supplier_city + ' – ' + price.supplier_state}
          </p>

          {/* Preço */}
          <div className="text-green-400 text-3xl font-bold">
            {formatPrice(price.price_per_unit)}
            <span className="text-lg text-gray-400 font-normal">/{price.unit}</span>
          </div>

          {/* NF-e description */}
          <div>
            <span className="text-xs text-[#7a9878]">Escrito na nota</span>
            <p className="text-[#f0ebe2] text-sm bg-[#0f1f0f] rounded-lg p-3 mt-1 font-mono">
              {price.nfe_description}
            </p>
          </div>

          {/* Grid de detalhes */}
          <div className="grid grid-cols-2 gap-4">
            <Detail label="Cidade" value={`${price.supplier_city} – ${price.supplier_state}${price.distance_km ? ' · ' + Math.round(price.distance_km) + ' km' : ''}`} />
            <Detail label="Data NF-e" value={`${formatDate(price.nfe_date)} (${daysAgo(price.nfe_date)}d)`} />
            <Detail
              label="Pagamento"
              value={PAYMENT_LABELS[price.payment_type] || price.payment_type}
            />
            <Detail label="Frete" value={FREIGHT_LABELS[price.freight_type] || price.freight_type} />
            {(price.quantity_min || price.quantity_max) && (
              <Detail
                label="Porte"
                value={`${price.quantity_min ?? ''} a ${price.quantity_max ?? ''} ${price.unit}`}
              />
            )}
          </div>

          {/* Dados do fornecedor — bloqueados no free */}
          <div className={`rounded-xl border p-4 space-y-3 ${premium ? 'border-green-900/30 bg-[#0f1f0f]' : 'border-yellow-900/30 bg-yellow-900/5'}`}>
            <p className="text-xs text-[#7a9878] font-semibold uppercase tracking-wide">Fornecedor</p>
            {premium ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-white">
                  <MapPin size={13} className="text-[#7a9878] shrink-0" />
                  <span>
                    {price.supplier_address
                      ? `${price.supplier_address}, ${price.supplier_city}/${price.supplier_state}`
                      : `${price.supplier_city}/${price.supplier_state}`}
                  </span>
                </div>
                {price.supplier_phone ? (
                  <a
                    href={`tel:${price.supplier_phone.replace(/\D/g, '')}`}
                    className="flex items-center gap-2 text-sm text-green-400 hover:text-green-300 transition-colors"
                  >
                    <Phone size={13} className="shrink-0" />
                    {price.supplier_phone}
                  </a>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Phone size={13} className="shrink-0" />
                    <span>Telefone não cadastrado</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-start gap-3">
                <Lock size={15} className="text-yellow-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-yellow-400 text-sm font-medium">Dados do fornecedor no Premium</p>
                  <p className="text-gray-500 text-xs mt-0.5">Nome, telefone e endereço completo da revenda que emitiu esta NF-e.</p>
                </div>
              </div>
            )}
          </div>

          {/* Ações */}
          <div className="pt-1">
            <button className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#0f1f0f] border border-green-900/40 text-green-400 rounded-lg text-sm hover:border-green-500 transition-colors">
              <Share2 size={15} /> Compartilhar preço
            </button>
          </div>

          {/* CTA Premium */}
          {!premium && (
            <div className="pt-2 space-y-2">
              <p className="text-xs text-gray-400 text-center">
                Dados do fornecedor desta NF-e. Tendência, melhor janela e sazonalidade ficam no Premium.
              </p>
              <button className="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-xl transition-colors">
                Conhecer o Premium
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <span className="text-xs text-[#7a9878]">{label}</span>
      {value ? (
        <p className="text-white text-sm mt-0.5">{value}</p>
      ) : (
        <p className="text-gray-500 text-sm mt-0.5">—</p>
      )}
    </div>
  )
}
