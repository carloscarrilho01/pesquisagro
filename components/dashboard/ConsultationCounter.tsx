'use client'

interface Props {
  used: number
  limit: number
  plan?: string
}

export default function ConsultationCounter({ used, limit }: Props) {
  const remaining = limit - used
  const pct = Math.min((used / limit) * 100, 100)

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <span className="text-xs text-[#7a9878] hidden sm:inline">Este mês</span>
      <span className="text-white font-bold text-sm tabular-nums">{used}/{limit}</span>
      <div className="w-14 sm:w-20 h-1.5 bg-green-900/40 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${pct >= 80 ? 'bg-yellow-400' : 'bg-[#3dba5a]'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {remaining <= 1 && (
        <button className="text-xs text-yellow-400 font-semibold hover:text-yellow-300 whitespace-nowrap transition-colors">
          Quero mais →
        </button>
      )}
    </div>
  )
}
