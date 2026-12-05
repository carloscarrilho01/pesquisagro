import Link from 'next/link'

const steps = [
  {
    n: '1',
    title: 'Você recebe um orçamento',
    desc: 'Sua revenda manda o preço de um fungicida, herbicida ou fertilizante. Antes de fechar, você quer saber se está pagando justo.',
  },
  {
    n: '2',
    title: 'Busca no AgroCompare',
    desc: 'Digite o nome do produto ou princípio ativo. Em segundos, você vê os preços reais cobrados de outros produtores na sua região nos últimos 90 dias.',
  },
  {
    n: '3',
    title: 'Compara e negocia',
    desc: 'Você sabe o menor preço, a média e quem vendeu mais barato. Vai à mesa de negociação com dados na mão — não com achismo.',
  },
  {
    n: '4',
    title: 'Sobe sua NF-e e ganha mais consultas',
    desc: 'Cada NF-e que você sobe contribui com preços reais para a comunidade — e te dá +2 consultas gratuitas. A rede cresce, todo mundo ganha.',
  },
]

export default function ComoFuncionaPage() {
  return (
    <main className="min-h-screen bg-[#071a0d] text-[#f0ebe2]">
      <nav className="max-w-3xl mx-auto px-6 py-5">
        <Link href="/" className="text-[#7a9878] hover:text-[#f0ebe2] text-sm transition-colors">
          ← AgroCompare
        </Link>
      </nav>

      <div className="max-w-3xl mx-auto px-6 pb-24 space-y-20">
        <div className="space-y-4">
          <h1 className="font-heading text-5xl text-[#f0ebe2]">Como funciona</h1>
          <p className="text-[#7a9878] text-lg leading-relaxed max-w-lg">
            Preços de insumos agrícolas extraídos de NF-e reais. Sem tabela de referência. Sem achismo.
          </p>
        </div>

        <div className="space-y-10">
          {steps.map(s => (
            <div key={s.n} className="flex gap-8">
              <span className="font-heading text-5xl leading-none text-[#1e3f1e] shrink-0 w-8">{s.n}</span>
              <div className="pt-1">
                <h2 className="text-[#f0ebe2] font-bold text-xl">{s.title}</h2>
                <p className="text-[#7a9878] mt-2 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-[#0d2b16] rounded-2xl p-8 ring-1 ring-white/5 space-y-4">
          <h2 className="text-[#f0ebe2] font-bold text-xl">De onde vêm os preços?</h2>
          <p className="text-[#7a9878] leading-relaxed">
            Os preços são extraídos automaticamente de XMLs de NF-e enviados pelos próprios produtores.
            Nenhum preço é estimado, tabelado ou inventado — cada registro é uma transação real com data,
            fornecedor e localização.
          </p>
          <p className="text-[#7a9878] leading-relaxed">
            O sistema filtra apenas itens com NCM de insumos agrícolas (agrotóxicos, fertilizantes, sementes)
            e cruza com o catálogo oficial do AGROFIT/MAPA para normalizar os nomes.
          </p>
        </div>

        <div className="flex items-center gap-8">
          <div>
            <p className="font-heading text-4xl text-[#3dba5a]">1,3M+</p>
            <p className="text-[#7a9878] text-sm">preços de NF-e reais</p>
          </div>
          <div>
            <p className="font-heading text-4xl text-[#3dba5a]">90 dias</p>
            <p className="text-[#7a9878] text-sm">histórico por padrão</p>
          </div>
          <div>
            <p className="font-heading text-4xl text-[#3dba5a]">200 km</p>
            <p className="text-[#7a9878] text-sm">raio de busca regional</p>
          </div>
        </div>

        <div>
          <Link
            href="/cadastro"
            className="inline-flex items-center px-7 py-3.5 bg-[#3dba5a] hover:bg-[#4ece6a] text-[#071a0d] font-bold rounded-lg transition-colors"
          >
            Começar grátis
          </Link>
          <p className="text-[#4a6a4a] text-sm mt-3">5 consultas por mês sem custo. Sem cartão.</p>
        </div>
      </div>
    </main>
  )
}
