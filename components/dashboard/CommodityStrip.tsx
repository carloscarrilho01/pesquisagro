'use client'

const COMMODITIES = [
  { name: 'Soja', price: 142.50, unit: 'sc', change: +1.2, location: 'Paranaguá/PR' },
  { name: 'Milho', price: 54.00, unit: 'sc', change: 0.0, location: 'Campinas/SP' },
  { name: 'Café arábica', price: 1582, unit: '10kg', change: -0.1, location: 'Bolsa' },
  { name: 'Trigo', price: 78.20, unit: 'sc', change: +0.8, location: 'Paraná/PR' },
]

export default function CommodityStrip() {
  return (
    <div className="border-y border-white/5 overflow-x-auto">
      <div className="flex items-center gap-10 px-6 py-2.5 min-w-max max-w-6xl mx-auto">
        {COMMODITIES.map(c => (
          <div key={c.name} className="flex items-baseline gap-2">
            <span className="text-[#7a9878] text-xs">{c.name}</span>
            <span className="text-[#f0ebe2] text-sm font-semibold tabular-nums">
              R$ {c.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              <span className="text-[#4a6a4a] font-normal text-xs">/{c.unit}</span>
            </span>
            <span className={`text-xs font-medium tabular-nums ${
              c.change > 0 ? 'text-[#3dba5a]' : c.change < 0 ? 'text-[#e06060]' : 'text-[#4a6a4a]'
            }`}>
              {c.change > 0 ? '+' : ''}{c.change.toFixed(1)}%
            </span>
            <span className="text-[#2a4a2a] text-[11px]">{c.location}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
