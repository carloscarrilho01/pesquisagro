'use client'

import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'

type Status = 'idle' | 'uploading' | 'success' | 'error'

interface UploadResult {
  prices_extracted: number
  items_in_review: number
  consultations_earned: number
}

export default function UploadPage() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState<UploadResult | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState('')

  async function upload(file: File) {
    if (!file.name.toLowerCase().endsWith('.xml')) {
      setErrorMsg('Apenas arquivos .xml são aceitos.')
      setStatus('error')
      return
    }

    setFileName(file.name)
    setStatus('uploading')
    setErrorMsg('')

    const form = new FormData()
    form.append('file', file)

    try {
      const res = await fetch('/api/nfe/upload', { method: 'POST', body: form })
      const json = await res.json()

      if (!res.ok) {
        setErrorMsg(json.error || 'Erro ao processar NF-e.')
        setStatus('error')
        return
      }

      setResult(json)
      setStatus('success')
    } catch {
      setErrorMsg('Falha de conexão. Tente novamente.')
      setStatus('error')
    }
  }

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) upload(file)
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) upload(file)
  }, [])

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  return (
    <div className="min-h-screen bg-[#071a0d] text-[#f0ebe2] flex flex-col">
      {/* Nav */}
      <nav className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between">
        <button
          onClick={() => router.push('/dashboard')}
          className="font-heading text-xl text-[#f0ebe2] hover:text-[#3dba5a] transition-colors"
        >
          AgroCompare
        </button>
        <button
          onClick={() => router.push('/dashboard')}
          className="text-[#4a6a4a] hover:text-[#7a9878] text-sm transition-colors"
        >
          ← Voltar ao painel
        </button>
      </nav>

      <main className="max-w-2xl mx-auto w-full px-4 sm:px-6 pt-10 pb-20 flex flex-col gap-8">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl text-[#f0ebe2] mb-2">
            Enviar NF-e
          </h1>
          <p className="text-[#7a9878] text-base">
            Envie o XML da sua nota fiscal e extraímos os preços de insumos automaticamente.
            Cada NF-e enviada te rende{' '}
            <span className="text-[#3dba5a]">+2 consultas</span> extras.
          </p>
        </div>

        {/* Drop zone */}
        {status !== 'success' && (
          <div
            className={`relative border-2 border-dashed rounded-xl p-10 flex flex-col items-center gap-4 transition-colors cursor-pointer
              ${dragging
                ? 'border-[#3dba5a] bg-[#0d2b16]'
                : 'border-[#1a3d1a] bg-[#0a1f0d] hover:border-[#3dba5a]/50 hover:bg-[#0d2b16]/60'
              }`}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xml"
              className="hidden"
              onChange={onFileChange}
            />

            {status === 'uploading' ? (
              <>
                <div className="w-10 h-10 rounded-full border-2 border-[#3dba5a] border-t-transparent animate-spin" />
                <p className="text-[#7a9878] text-sm">Processando <span className="text-[#f0ebe2]">{fileName}</span>…</p>
              </>
            ) : (
              <>
                <svg className="w-12 h-12 text-[#4a6a4a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div className="text-center">
                  <p className="text-[#f0ebe2] font-medium">Arraste o XML aqui</p>
                  <p className="text-[#4a6a4a] text-sm mt-1">ou clique para selecionar (máx. 2 MB)</p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Erro */}
        {status === 'error' && (
          <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-5">
            <p className="text-red-300 font-medium mb-1">Não foi possível processar</p>
            <p className="text-red-400 text-sm">{errorMsg}</p>
            <button
              onClick={() => { setStatus('idle'); setErrorMsg('') }}
              className="mt-4 text-sm text-[#7a9878] hover:text-[#3dba5a] transition-colors"
            >
              Tentar novamente →
            </button>
          </div>
        )}

        {/* Sucesso */}
        {status === 'success' && result && (
          <div className="bg-[#0d2b16] border border-[#1a4a1a] rounded-xl p-7 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#3dba5a]/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-[#3dba5a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-[#f0ebe2] font-medium">NF-e processada com sucesso</p>
                <p className="text-[#4a6a4a] text-xs">{fileName}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Stat label="Preços extraídos" value={result.prices_extracted} accent />
              <Stat label="Em revisão" value={result.items_in_review} />
              <Stat label="Consultas ganhas" value={`+${result.consultations_earned}`} accent />
            </div>

            {result.items_in_review > 0 && (
              <p className="text-[#4a6a4a] text-xs">
                {result.items_in_review} {result.items_in_review === 1 ? 'item ficou' : 'itens ficaram'} em fila de revisão por baixa confiança no match — serão validados manualmente.
              </p>
            )}

            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => { setStatus('idle'); setResult(null); setFileName('') }}
                className="text-sm bg-[#1a3d1a] hover:bg-[#1f4a1f] text-[#f0ebe2] px-4 py-2 rounded-lg transition-colors"
              >
                Enviar outra NF-e
              </button>
              <button
                onClick={() => router.push('/dashboard')}
                className="text-sm text-[#3dba5a] hover:text-[#4fd468] px-4 py-2 rounded-lg transition-colors"
              >
                Ir ao painel →
              </button>
            </div>
          </div>
        )}

        {/* Info */}
        {status === 'idle' && (
          <div className="border border-[#1a3d1a] rounded-xl p-5 space-y-3">
            <p className="text-[#7a9878] text-sm font-medium">O que é extraído?</p>
            <ul className="space-y-1.5">
              {[
                'Produto, marca e formulação',
                'Preço por unidade (L, kg, sc)',
                'Fornecedor e município de origem',
                'Condição de pagamento e frete',
              ].map(item => (
                <li key={item} className="flex items-center gap-2 text-sm text-[#4a6a4a]">
                  <span className="text-[#3dba5a]">·</span> {item}
                </li>
              ))}
            </ul>
            <p className="text-[#4a6a4a] text-xs pt-1">
              Dados sensíveis (CNPJ do comprador, valores sigilosos) ficam protegidos e nunca são exibidos publicamente.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className="bg-[#071a0d] rounded-lg p-3 text-center">
      <p className={`text-2xl font-heading font-bold ${accent ? 'text-[#3dba5a]' : 'text-[#f0ebe2]'}`}>
        {value}
      </p>
      <p className="text-[#4a6a4a] text-xs mt-0.5">{label}</p>
    </div>
  )
}
