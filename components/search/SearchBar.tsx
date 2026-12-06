'use client'

import { useState, useRef, useEffect } from 'react'
import { Search } from 'lucide-react'
import { SearchAutocompleteItem } from '@/types'

const POPULAR_TAGS = ['Glifosato', 'Miravis Duo', 'Fox Xpro', 'Ureia', 'Roundup']

interface SearchBarProps {
  city: string
  state: string
  onSelect: (product: SearchAutocompleteItem) => void
}

export default function SearchBar({ city, state, onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchAutocompleteItem[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const inputRef = useRef<HTMLInputElement>(null)
  // Ignora a próxima mudança de query quando ela vem de uma seleção (não de digitação)
  const skipNextFetchRef = useRef(false)
  // Identifica a requisição mais recente para descartar respostas atrasadas
  const requestIdRef = useRef(0)

  useEffect(() => {
    clearTimeout(debounceRef.current)

    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false
      return
    }

    if (query.length < 2) {
      requestIdRef.current++
      setResults([])
      setOpen(false)
      return
    }

    debounceRef.current = setTimeout(async () => {
      const requestId = ++requestIdRef.current
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&city=${city}&state=${state}`)
        const data = await res.json()
        if (requestId !== requestIdRef.current) return
        setResults(data.results || [])
        setOpen(true)
      } catch {
      } finally {
        if (requestId === requestIdRef.current) setLoading(false)
      }
    }, 300)

    return () => clearTimeout(debounceRef.current)
  }, [query, city, state])

  function handleSelect(item: SearchAutocompleteItem) {
    // Cancela qualquer busca pendente ou em andamento para que as sugestões não reapareçam
    clearTimeout(debounceRef.current)
    requestIdRef.current++
    if (item.name !== query) skipNextFetchRef.current = true
    setQuery(item.name)
    setResults([])
    setOpen(false)
    setLoading(false)
    inputRef.current?.blur()
    onSelect(item)
  }

  async function handleSearch() {
    if (query.length < 2) return
    // If results already loaded, pick best match (with price first)
    if (results.length > 0) {
      const best = results.find(r => r.has_prices_in_region) ?? results[0]
      handleSelect(best)
      return
    }
    // Otherwise fetch immediately and auto-select first result
    clearTimeout(debounceRef.current)
    const requestId = ++requestIdRef.current
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&city=${city}&state=${state}`)
      const data = await res.json()
      if (requestId !== requestIdRef.current) return
      const fetched: SearchAutocompleteItem[] = data.results || []
      if (fetched.length > 0) {
        const best = fetched.find(r => r.has_prices_in_region) ?? fetched[0]
        handleSelect(best)
      } else {
        setResults(fetched)
        setOpen(true)
      }
    } catch {
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  const withPrice = results.filter(r => r.has_prices_in_region)
  const withoutPrice = results.filter(r => !r.has_prices_in_region)

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#4a6a4a] w-4 h-4" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Produto ou princípio ativo (ex.: glifosato, ureia, KCl)"
              className="w-full pl-11 pr-4 py-4 bg-[#0d2b16] border border-white/8 rounded-lg text-[#f0ebe2] placeholder-[#4a6a4a] focus:outline-none focus:border-[#3dba5a]/50 focus:ring-1 focus:ring-[#3dba5a]/30"
              onFocus={() => results.length > 0 && setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 200)}
              onKeyDown={e => { if (e.key === 'Enter') handleSearch() }}
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={loading || query.length < 2}
            className="px-6 py-4 bg-[#3dba5a] hover:bg-[#4ece6a] disabled:opacity-50 text-[#071a0d] font-semibold rounded-lg transition-colors"
          >
            {loading ? '...' : 'Buscar'}
          </button>
        </div>

        {/* Autocomplete dropdown */}
        {open && (withPrice.length > 0 || withoutPrice.length > 0) && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-[#0d2b16] border border-white/8 rounded-lg shadow-2xl z-50 overflow-hidden">
            {withPrice.length > 0 && (
              <>
                <div className="px-4 py-2 flex items-center justify-between">
                  <span className="text-xs text-[#7a9878] font-semibold">
                    Com preço na sua região
                  </span>
                  <span className="text-xs text-gray-500">{withPrice.length} produto{withPrice.length > 1 ? 's' : ''}</span>
                </div>
                {withPrice.map(item => (
                  <AutocompleteRow key={item.product_id} item={item} onSelect={handleSelect} />
                ))}
              </>
            )}
            {withoutPrice.length > 0 && (
              <>
                <div className="px-4 py-2 mt-1 border-t border-green-900/20">
                  <span className="text-xs text-[#7a9878] font-semibold">
                    Sem preço na sua região
                  </span>
                </div>
                {withoutPrice.map(item => (
                  <AutocompleteRow key={item.product_id} item={item} onSelect={handleSelect} dimmed />
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Tags populares */}
      <div className="flex gap-4 flex-wrap items-center">
        <span className="text-xs text-[#4a6a4a]">Mais buscados em {state}:</span>
        {POPULAR_TAGS.map(tag => (
          <button
            key={tag}
            onClick={() => {
              setQuery(tag)
              inputRef.current?.focus()
            }}
            className="text-xs text-[#7a9878] hover:text-[#3dba5a] transition-colors"
          >
            {tag}
          </button>
        ))}
      </div>
    </div>
  )
}

function AutocompleteRow({
  item,
  onSelect,
  dimmed = false,
}: {
  item: SearchAutocompleteItem
  onSelect: (item: SearchAutocompleteItem) => void
  dimmed?: boolean
}) {
  return (
    <button
      className={`w-full px-4 py-3 flex items-center justify-between hover:bg-green-900/20 transition-colors text-left ${dimmed ? 'opacity-50' : ''}`}
      onClick={() => onSelect(item)}
    >
      <div className="flex items-center gap-3">
        <div className="w-6 h-6 flex items-center justify-center">
          <span className="text-green-400 opacity-60">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </span>
        </div>
        <div>
          <span className="text-white text-sm font-medium">{item.name}</span>
          {item.brand !== item.name && (
            <span className="text-gray-400 text-xs ml-2">{item.brand}</span>
          )}
        </div>
      </div>
      {item.record_count > 0 && (
        <span className="text-xs text-gray-400 flex items-center gap-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <rect x="2" y="12" width="4" height="10" /><rect x="10" y="6" width="4" height="16" /><rect x="18" y="2" width="4" height="20" />
          </svg>
          {item.record_count} registro{item.record_count > 1 ? 's' : ''}
        </span>
      )}
    </button>
  )
}
