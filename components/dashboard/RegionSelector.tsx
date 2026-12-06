'use client'

import { useState, useRef, useEffect } from 'react'
import { MapPin, Navigation, X, ChevronDown } from 'lucide-react'

interface Region {
  city: string
  state: string
}

interface RegionSelectorProps {
  current: Region
  onChange: (region: Region) => void
}

export default function RegionSelector({ current, onChange }: RegionSelectorProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Region[]>([])
  const [loadingGps, setLoadingGps] = useState(false)
  const [error, setError] = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    clearTimeout(debounceRef.current)
    if (query.length < 2) { setSuggestions([]); return }
    let cancelled = false
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://servicodados.ibge.gov.br/api/v1/localidades/municipios?nome=${encodeURIComponent(query)}&orderBy=nome`
        )
        const data = await res.json()
        if (cancelled) return
        setSuggestions(
          data.slice(0, 8).map((m: { nome: string; microrregiao: { mesorregiao: { UF: { sigla: string } } } }) => ({
            city: m.nome,
            state: m.microrregiao.mesorregiao.UF.sigla,
          }))
        )
      } catch {}
    }, 300)
    return () => { cancelled = true; clearTimeout(debounceRef.current) }
  }, [query])

  async function handleGps() {
    if (!navigator.geolocation) { setError('GPS não disponível'); return }
    setLoadingGps(true)
    setError('')
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`,
            { headers: { 'Accept-Language': 'pt-BR' } }
          )
          const data = await res.json()
          const city = data.address?.city || data.address?.town || data.address?.village || ''
          const state = data.address?.['ISO3166-2-lvl4']?.replace('BR-', '') || ''
          if (city && state) {
            onChange({ city, state })
            setOpen(false)
          } else {
            setError('Cidade não identificada pelo GPS')
          }
        } catch {
          setError('Erro ao obter localização')
        }
        setLoadingGps(false)
      },
      () => { setError('Permissão de GPS negada'); setLoadingGps(false) }
    )
  }

  function select(region: Region) {
    onChange(region)
    setOpen(false)
    setQuery('')
    setSuggestions([])
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-green-900/30 border border-green-800/50 text-green-300 text-sm rounded-full hover:border-green-600 transition-colors"
      >
        <MapPin size={13} />
        <span className="font-medium">{current.city} – {current.state}</span>
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full right-0 sm:left-0 sm:right-auto mt-2 w-72 sm:w-80 bg-[#1a2f1a] border border-green-900/40 rounded-xl shadow-2xl z-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#7a9878] font-semibold">Sua região</span>
            <button onClick={() => setOpen(false)}><X size={14} className="text-gray-500" /></button>
          </div>

          <button
            onClick={handleGps}
            disabled={loadingGps}
            className="w-full flex items-center justify-center gap-2 py-2 bg-green-900/30 border border-green-800/50 text-green-400 text-sm rounded-lg hover:border-green-600 transition-colors disabled:opacity-50"
          >
            <Navigation size={14} />
            {loadingGps ? 'Detectando...' : 'Usar GPS'}
          </button>

          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar cidade..."
              className="w-full px-3 py-2 bg-[#0f1f0f] border border-green-900/30 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:border-green-500"
            />
          </div>

          {error && <p className="text-red-400 text-xs">{error}</p>}

          {suggestions.length > 0 && (
            <div className="space-y-0.5 max-h-48 overflow-y-auto">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => select(s)}
                  className="w-full text-left px-3 py-2 text-sm text-white hover:bg-green-900/20 rounded-lg transition-colors flex items-center justify-between"
                >
                  <span>{s.city}</span>
                  <span className="text-gray-400 text-xs">{s.state}</span>
                </button>
              ))}
            </div>
          )}

          <div className="pt-1 border-t border-green-900/20">
            <p className="text-xs text-gray-500">Preços mais próximos dessa cidade.</p>
          </div>
        </div>
      )}
    </div>
  )
}
