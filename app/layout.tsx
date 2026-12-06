import type { Metadata, Viewport } from 'next'
import { Inter, DM_Serif_Display } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const dmSerif = DM_Serif_Display({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-dm-serif',
})

export const metadata: Metadata = {
  title: 'AgroCompare — Compare preços de insumos da sua região',
  description: 'Preços reais de NF-e de insumos agrícolas. Compare fungicidas, herbicidas, fertilizantes e mais da sua região.',
}

export const viewport: Viewport = {
  themeColor: '#071a0d',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${dmSerif.variable} font-sans`}>{children}</body>
    </html>
  )
}
