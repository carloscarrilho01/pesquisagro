import Link from 'next/link'

const PREVIEW_ROWS = [
  { supplier: 'Distribuidora Agro Sul', city: 'Campinas', km: 28, price: 24.90, unit: 'L', payment: 'À vista' },
  { supplier: 'Cooperativa do Vale', city: 'Ribeirão Preto', km: 45, price: 26.50, unit: 'L', payment: 'Safra' },
  { supplier: 'Agroquímica Leste', city: 'São José do Rio Preto', km: 67, price: 28.00, unit: 'L', payment: 'A prazo' },
]

function formatBRL(n: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#071a0d] text-[#f0ebe2]">
      <nav className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <span className="text-[#f0ebe2] font-semibold tracking-tight">AgroCompare</span>
        <Link
          href="/dashboard"
          className="text-sm text-[#7a9878] hover:text-[#f0ebe2] transition-colors"
        >
          Entrar
        </Link>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-24">
        <div className="grid lg:grid-cols-[1fr_1.1fr] gap-16 items-center">
          <div className="space-y-8">
            <div className="space-y-5">
              <h1 className="font-heading text-6xl xl:text-7xl leading-[1.0] text-[#f0ebe2]">
                Preços reais<br />
                de insumos<br />
                da sua região.
              </h1>
              <p className="text-[#7a9878] text-lg leading-relaxed max-w-sm">
                Dados de NF-e reais, atualizados todo dia. Sem cotação de balcão,
                sem achismo. Leve números para a reunião com o fornecedor.
              </p>
            </div>

            <div className="flex gap-3 flex-wrap">
              <Link
                href="/dashboard"
                className="inline-flex items-center px-7 py-3.5 bg-[#3dba5a] hover:bg-[#4ece6a] text-[#071a0d] font-bold rounded-lg transition-colors"
              >
                Consultar grátis
              </Link>
              <a
                href="#como-funciona"
                className="inline-flex items-center px-7 py-3.5 text-[#7a9878] hover:text-[#f0ebe2] transition-colors"
              >
                Como funciona →
              </a>
            </div>

            <div className="flex items-center gap-4 text-sm text-[#4a6a4a]">
              <span>1,3 milhão de registros</span>
              <span>·</span>
              <span>90 dias de histórico</span>
              <span>·</span>
              <span>até 200 km de raio</span>
            </div>
          </div>

          {/* Preview do resultado */}
          <div className="bg-[#0d2b16] rounded-2xl p-5 ring-1 ring-white/5 space-y-4">
            <div>
              <p className="text-[#4a6a4a] text-xs mb-3">Glifosato 480g/L · São Paulo, SP</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'menor', value: 24.90, color: 'text-[#3dba5a]' },
                  { label: 'média', value: 32.40, color: 'text-[#f0ebe2]' },
                  { label: 'maior', value: 38.70, color: 'text-[#e06060]' },
                ].map(stat => (
                  <div key={stat.label}>
                    <p className="text-[#4a6a4a] text-xs mb-0.5">{stat.label}</p>
                    <p className={`${stat.color} font-bold text-xl leading-none`}>{formatBRL(stat.value)}</p>
                    <p className="text-[#4a6a4a] text-xs mt-0.5">por litro</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-0.5">
              {PREVIEW_ROWS.map((row, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between py-2.5 px-3 rounded-lg ${i === 0 ? 'bg-[#1a3d20]' : ''}`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-[#f0ebe2] text-sm">{row.supplier}</p>
                    <p className="text-[#4a6a4a] text-xs">{row.city} · {row.km} km</p>
                  </div>
                  <div className="text-right ml-4 shrink-0">
                    <p className={`font-bold text-sm ${i === 0 ? 'text-[#3dba5a]' : 'text-[#f0ebe2]'}`}>
                      {formatBRL(row.price)}/{row.unit}
                    </p>
                    <p className="text-[#4a6a4a] text-xs">{row.payment}</p>
                  </div>
                </div>
              ))}
              {/* Paywall hint */}
              <div className="relative h-10 overflow-hidden rounded-lg">
                <div className="flex items-center justify-between py-2.5 px-3 opacity-20">
                  <div>
                    <div className="w-28 h-2.5 rounded bg-[#f0ebe2]" />
                    <div className="w-16 h-2 rounded bg-[#7a9878] mt-1.5" />
                  </div>
                  <div className="w-14 h-2.5 rounded bg-[#f0ebe2]" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d2b16] via-[#0d2b16]/70 to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="border-t border-white/5 max-w-7xl mx-auto px-6 py-20">
        <h2 className="font-heading text-4xl text-[#f0ebe2] mb-14">Como funciona</h2>
        <div className="grid md:grid-cols-3 gap-10">
          {[
            {
              n: '1',
              title: 'Busque o produto',
              body: 'Digite o nome comercial ou princípio ativo. O sistema reconhece glifosato, Miravis Duo, ureia — como você escreve na lavoura.',
            },
            {
              n: '2',
              title: 'Veja os preços da sua região',
              body: 'Os registros vêm de NF-e emitidas nos últimos 90 dias, num raio de até 200 km da sua cidade. Nada de cotação de balcão.',
            },
            {
              n: '3',
              title: 'Negocie com dados na mão',
              body: 'Leve a comparação para a reunião com o fornecedor. Produtor que sabe quanto o vizinho pagou negocia melhor.',
            },
          ].map(step => (
            <div key={step.n} className="space-y-3">
              <span className="font-heading text-6xl leading-none text-[#1e3f1e]">{step.n}</span>
              <h3 className="text-[#f0ebe2] font-semibold text-lg">{step.title}</h3>
              <p className="text-[#7a9878] leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
