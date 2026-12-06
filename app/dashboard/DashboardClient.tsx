'use client'

import { useState, useEffect } from 'react'
import SearchBar from '@/components/search/SearchBar'
import PriceTable from '@/components/prices/PriceTable'
import PriceDetailModal from '@/components/prices/PriceDetailModal'
import ConsultationCounter from '@/components/dashboard/ConsultationCounter'
import CommodityStrip from '@/components/dashboard/CommodityStrip'
import RegionSelector from '@/components/dashboard/RegionSelector'
import { SearchAutocompleteItem, Price } from '@/types'
import Link from 'next/link'
import { logout } from '../login/actions'

interface Props {
  userId: string
  name: string
  city: string
  state: string
  plan: string
  consultationsUsed: number
  consultationsLimit: number
}

function getGreeting(h: number) {
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

export default function DashboardClient({ name, city, state: initialState, plan, consultationsUsed, consultationsLimit }: Props) {
  const [region, setRegion] = useState({ city: city || 'São Paulo', state: initialState || 'SP' })
  const [selectedProduct, setSelectedProduct] = useState<SearchAutocompleteItem | null>(null)
  const [selectedPrice, setSelectedPrice] = useState<Price | null>(null)
  const [consultations, setConsultations] = useState(consultationsUsed)
  const [greeting, setGreeting] = useState('')

  useEffect(() => {
    setGreeting(getGreeting(new Date().getHours()))
  }, [])

  return (
    <div className="min-h-dvh bg-[#071a0d] text-[#f0ebe2] pb-16">
      {/* Nav — sem barra de fundo separada, integrado ao body */}
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between sm:justify-start sm:gap-5">
          <span className="font-heading text-xl text-[#f0ebe2]">AgroCompare</span>
          {greeting && (
            <span className="text-[#4a6a4a] text-sm hidden md:block">
              {greeting}, {name.split(' ')[0]}
            </span>
          )}
          <form action={logout} className="sm:hidden">
            <button type="submit" className="text-[#4a6a4a] hover:text-[#7a9878] text-xs transition-colors">
              Sair
            </button>
          </form>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <RegionSelector current={region} onChange={setRegion} />
          <ConsultationCounter used={consultations} limit={consultationsLimit} plan={plan} />
          <Link
            href="/upload"
            className="text-[#4a6a4a] hover:text-[#3dba5a] text-xs transition-colors hidden sm:block"
          >
            Enviar NF-e
          </Link>
          <form action={logout} className="hidden sm:block">
            <button type="submit" className="text-[#4a6a4a] hover:text-[#7a9878] text-xs transition-colors">
              Sair
            </button>
          </form>
        </div>
      </nav>

      <CommodityStrip />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className={selectedProduct ? 'pt-4 sm:pt-8' : 'pt-8 sm:pt-20'}>
          <SearchBar
            city={region.city}
            state={region.state}
            onSelect={(product) => {
              setSelectedProduct(product)
              setSelectedPrice(null)
            }}
          />
        </div>

        {selectedProduct && (
          <PriceTable
            product={selectedProduct}
            city={region.city}
            state={region.state}
            onPriceClick={setSelectedPrice}
            onConsultation={() => setConsultations(prev => prev + 1)}
          />
        )}
      </main>

      {selectedPrice && (
        <PriceDetailModal price={selectedPrice} onClose={() => setSelectedPrice(null)} />
      )}
    </div>
  )
}
