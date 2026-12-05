'use client'

import { useState } from 'react'
import Link from 'next/link'
import { login } from './actions'

export default function LoginPage() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const fd = new FormData(e.currentTarget)
    const result = await login(fd)
    if (result?.error) setError(result.error)
    setLoading(false)
  }

  return (
    <main className="min-h-screen bg-[#0a2714] flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <Link href="/" className="text-[#f0ebe2] font-semibold">AgroCompare</Link>
          <h1 className="text-white text-2xl font-bold mt-4">Entrar na conta</h1>
          <p className="text-[#7a9878] text-sm mt-1">Preços reais de NF-e da sua região</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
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
              placeholder="Senha"
              className="w-full px-4 py-3 bg-[#1a2f1a] border border-green-900/40 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-900/20 px-3 py-2 rounded-lg">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold rounded-lg transition-colors"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="text-center text-gray-400 text-sm">
          Não tem conta?{' '}
          <Link href="/cadastro" className="text-green-400 hover:text-green-300 font-medium">
            Cadastre-se grátis
          </Link>
        </p>

        <Link href="/" className="block text-center text-gray-600 text-xs hover:text-gray-400">
          ← Voltar ao início
        </Link>
      </div>
    </main>
  )
}
