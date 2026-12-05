'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signup } from '../login/actions'

const ESTADOS = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
  'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
]

export default function CadastroPage() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const fd = new FormData(e.currentTarget)
    const result = await signup(fd)
    if (result?.error) setError(result.error)
    setLoading(false)
  }

  return (
    <main className="min-h-screen bg-[#0a2714] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <Link href="/" className="text-[#f0ebe2] font-semibold">AgroCompare</Link>
          <h1 className="text-white text-2xl font-bold mt-4">Criar conta grátis</h1>
          <p className="text-[#7a9878] text-sm mt-1">5 consultas por mês sem custo. Sem cartão.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="name"
            type="text"
            required
            placeholder="Seu nome"
            className="w-full px-4 py-3 bg-[#1a2f1a] border border-green-900/40 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
          />
          <input
            name="email"
            type="email"
            required
            placeholder="Seu e-mail"
            className="w-full px-4 py-3 bg-[#1a2f1a] border border-green-900/40 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
          />
          <input
            name="password"
            type="password"
            required
            minLength={6}
            placeholder="Senha (mín. 6 caracteres)"
            className="w-full px-4 py-3 bg-[#1a2f1a] border border-green-900/40 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
          />
          <div className="flex gap-2">
            <input
              name="city"
              type="text"
              required
              placeholder="Sua cidade"
              className="flex-1 px-4 py-3 bg-[#1a2f1a] border border-green-900/40 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
            />
            <select
              name="state"
              required
              defaultValue=""
              className="w-20 px-2 py-3 bg-[#1a2f1a] border border-green-900/40 rounded-lg text-white focus:outline-none focus:border-green-500"
            >
              <option value="" disabled>UF</option>
              {ESTADOS.map(uf => <option key={uf} value={uf}>{uf}</option>)}
            </select>
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-900/20 px-3 py-2 rounded-lg">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold rounded-lg transition-colors"
          >
            {loading ? 'Criando conta...' : 'Criar conta grátis'}
          </button>

          <p className="text-center text-gray-500 text-xs">
            Ao cadastrar, você concorda com os{' '}
            <span className="text-gray-400">termos de uso</span>.
          </p>
        </form>

        <p className="text-center text-gray-400 text-sm">
          Já tem conta?{' '}
          <Link href="/login" className="text-green-400 hover:text-green-300 font-medium">
            Entrar
          </Link>
        </p>
      </div>
    </main>
  )
}
