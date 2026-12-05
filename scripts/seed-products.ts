/**
 * Seed — produtos + preços simulados por estado
 * Uso: npx tsx --env-file=.env.local scripts/seed-products.ts
 * Idempotente: produtos já existentes são ignorados; preços só são inseridos
 * para produtos que ainda não têm registro algum na tabela prices.
 */

import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const SEED_PRODUCTS = [
  // ── HERBICIDAS ────────────────────────────────────────────────────────────
  { name: 'Roundup Original', brand: 'Bayer', active_ingredients: ['Glifosato'], category: 'herbicida', mapa_registration: '1381', formulation: 'SL' },
  { name: 'Roundup WG', brand: 'Bayer', active_ingredients: ['Glifosato'], category: 'herbicida', mapa_registration: '5903', formulation: 'WG' },
  { name: 'Roundup Transorb R', brand: 'Bayer', active_ingredients: ['Glifosato'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Zapp Qi 620', brand: 'Syngenta', active_ingredients: ['Glifosato'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Glifosato Nufarm', brand: 'Nufarm', active_ingredients: ['Glifosato'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'DMA 806 BR', brand: 'Corteva', active_ingredients: ['2,4-D'], category: 'herbicida', mapa_registration: '1498', formulation: 'SL' },
  { name: 'Aminol 625', brand: 'Nufarm', active_ingredients: ['2,4-D'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Tordon 2,4-D', brand: 'Corteva', active_ingredients: ['Picloram', '2,4-D'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Heat', brand: 'Sumitomo', active_ingredients: ['Saflufenacil'], category: 'herbicida', mapa_registration: '10266', formulation: 'WG' },
  { name: 'Verdict R', brand: 'BASF', active_ingredients: ['Haloxifope-R-metílico'], category: 'herbicida', mapa_registration: '3101', formulation: 'EC' },
  { name: 'Cletodim', brand: 'Genérico', active_ingredients: ['Cletodim'], category: 'herbicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Select 240 EC', brand: 'Arysta', active_ingredients: ['Cletodim'], category: 'herbicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Off Road', brand: 'Dow', active_ingredients: ['Fluroxipir'], category: 'herbicida', mapa_registration: '4201', formulation: 'EC' },
  { name: 'Fusilade 250 EW', brand: 'Syngenta', active_ingredients: ['Fluazifope-P-butílico'], category: 'herbicida', mapa_registration: null, formulation: 'EW' },
  { name: 'Tiger 125 EC', brand: 'Nufarm', active_ingredients: ['Quizalofope-etílico'], category: 'herbicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Basagran 600', brand: 'BASF', active_ingredients: ['Bentazona'], category: 'herbicida', mapa_registration: '1534', formulation: 'SL' },
  { name: 'Lactofen 240 EC', brand: 'Nufarm', active_ingredients: ['Lactofen'], category: 'herbicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Flex', brand: 'Bayer', active_ingredients: ['Fomesafem'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Classic', brand: 'Corteva', active_ingredients: ['Clorimurom-etílico'], category: 'herbicida', mapa_registration: null, formulation: 'WG' },
  { name: 'Pivot H', brand: 'Rotam', active_ingredients: ['Imazaquim'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Callisto 480 SC', brand: 'Syngenta', active_ingredients: ['Mesotriona'], category: 'herbicida', mapa_registration: '11162', formulation: 'SC' },
  { name: 'Atrazina 500 SC', brand: 'Genérico', active_ingredients: ['Atrazina'], category: 'herbicida', mapa_registration: null, formulation: 'SC' },
  { name: 'Gramoxone 200', brand: 'Syngenta', active_ingredients: ['Paraquate'], category: 'herbicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Sencor 480 SC', brand: 'Bayer', active_ingredients: ['Metribuzim'], category: 'herbicida', mapa_registration: null, formulation: 'SC' },
  { name: 'Aurora 500 EC', brand: 'FMC', active_ingredients: ['Carfentrazona-etílica'], category: 'herbicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Plateau 700 WDG', brand: 'BASF', active_ingredients: ['Imazapique'], category: 'herbicida', mapa_registration: null, formulation: 'WG' },
  { name: 'Velpar DF', brand: 'UPL', active_ingredients: ['Hexazinona'], category: 'herbicida', mapa_registration: null, formulation: 'WG' },
  { name: 'Accent 750 WG', brand: 'Corteva', active_ingredients: ['Nicossulfurom'], category: 'herbicida', mapa_registration: null, formulation: 'WG' },
  { name: 'Option 60 WG', brand: 'Bayer', active_ingredients: ['Foramsulfurom'], category: 'herbicida', mapa_registration: null, formulation: 'WG' },

  // ── FUNGICIDAS ────────────────────────────────────────────────────────────
  { name: 'Miravis Duo', brand: 'Syngenta', active_ingredients: ['Pydiflumetofen', 'Difenoconazol'], category: 'fungicida', mapa_registration: '14222', formulation: 'SC' },
  { name: 'Miravis Pro', brand: 'Syngenta', active_ingredients: ['Pydiflumetofen'], category: 'fungicida', mapa_registration: '12356', formulation: 'SC' },
  { name: 'Fox Xpro', brand: 'Bayer', active_ingredients: ['Bixafen', 'Protioconazol', 'Trifloxistrobina'], category: 'fungicida', mapa_registration: '10512', formulation: 'EC' },
  { name: 'Elatus Ace', brand: 'Syngenta', active_ingredients: ['Benzovindiflupir', 'Azoxistrobina'], category: 'fungicida', mapa_registration: '11854', formulation: 'SC' },
  { name: 'Aproach Prima', brand: 'Corteva', active_ingredients: ['Picoxistrobina', 'Ciproconazol'], category: 'fungicida', mapa_registration: '8232', formulation: 'SC' },
  { name: 'Nativo', brand: 'Bayer', active_ingredients: ['Trifloxistrobina', 'Tebuconazol'], category: 'fungicida', mapa_registration: '6648', formulation: 'SC' },
  { name: 'Amistar Top', brand: 'Syngenta', active_ingredients: ['Azoxistrobina', 'Difenoconazol'], category: 'fungicida', mapa_registration: '5768', formulation: 'SC' },
  { name: 'Score 250 EC', brand: 'Syngenta', active_ingredients: ['Difenoconazol'], category: 'fungicida', mapa_registration: '3261', formulation: 'EC' },
  { name: 'Tilt 250 EC', brand: 'Syngenta', active_ingredients: ['Propiconazol'], category: 'fungicida', mapa_registration: '2065', formulation: 'EC' },
  { name: 'Folicur 200 EC', brand: 'Bayer', active_ingredients: ['Tebuconazol'], category: 'fungicida', mapa_registration: '3041', formulation: 'EC' },
  { name: 'Orius 250 EW', brand: 'Adama', active_ingredients: ['Tebuconazol'], category: 'fungicida', mapa_registration: null, formulation: 'EW' },
  { name: 'Alto 100 SL', brand: 'Syngenta', active_ingredients: ['Ciproconazol'], category: 'fungicida', mapa_registration: '2503', formulation: 'SL' },
  { name: 'Opus 125 SC', brand: 'BASF', active_ingredients: ['Epoxiconazol'], category: 'fungicida', mapa_registration: '3781', formulation: 'SC' },
  { name: 'Priori 250 SC', brand: 'Syngenta', active_ingredients: ['Azoxistrobina'], category: 'fungicida', mapa_registration: '3651', formulation: 'SC' },
  { name: 'Opera 183 SE', brand: 'BASF', active_ingredients: ['Piraclostrobina', 'Epoxiconazol'], category: 'fungicida', mapa_registration: null, formulation: 'SE' },
  { name: 'Headline EC', brand: 'BASF', active_ingredients: ['Piraclostrobina'], category: 'fungicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Orkestra SC', brand: 'BASF', active_ingredients: ['Fluxapiroxade', 'Piraclostrobina'], category: 'fungicida', mapa_registration: null, formulation: 'SC' },
  { name: 'Artea 330 EC', brand: 'Syngenta', active_ingredients: ['Propiconazol', 'Ciproconazol'], category: 'fungicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Derosal 500 SC', brand: 'Bayer', active_ingredients: ['Carbendazim'], category: 'fungicida', mapa_registration: null, formulation: 'SC' },
  { name: 'Cercobin 700 WP', brand: 'Sipcam', active_ingredients: ['Tiofanato-metílico'], category: 'fungicida', mapa_registration: null, formulation: 'WP' },
  { name: 'Switch 62.5 WG', brand: 'Syngenta', active_ingredients: ['Ciprodinila', 'Fludioxonil'], category: 'fungicida', mapa_registration: null, formulation: 'WG' },
  { name: 'Caramba 90', brand: 'BASF', active_ingredients: ['Metconazol'], category: 'fungicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Abacus HC', brand: 'BASF', active_ingredients: ['Piraclostrobina', 'Epoxiconazol'], category: 'fungicida', mapa_registration: null, formulation: 'SC' },
  { name: 'Maxim XL 035 FS', brand: 'Syngenta', active_ingredients: ['Fludioxonil', 'Metalaxil-M'], category: 'fungicida', mapa_registration: null, formulation: 'FS' },
  { name: 'Vitavax Thiram 200 SC', brand: 'UPL', active_ingredients: ['Carboxim', 'Tiram'], category: 'fungicida', mapa_registration: null, formulation: 'SC' },
  { name: 'Standak Top', brand: 'BASF', active_ingredients: ['Piraclostrobina', 'Tiofanato-metílico', 'Fipronil'], category: 'fungicida', mapa_registration: null, formulation: 'FS' },

  // ── INSETICIDAS ───────────────────────────────────────────────────────────
  { name: 'Nomolt', brand: 'Syngenta', active_ingredients: ['Teflubenzurom'], category: 'inseticida', mapa_registration: '3287', formulation: 'SC' },
  { name: 'Belt', brand: 'Bayer', active_ingredients: ['Flubendiamida'], category: 'inseticida', mapa_registration: '8762', formulation: 'WG' },
  { name: 'Engeo Pleno', brand: 'Syngenta', active_ingredients: ['Tiametoxam', 'Lambda-cialotrina'], category: 'inseticida', mapa_registration: '8033', formulation: 'SC' },
  { name: 'Karate Zeon 250 CS', brand: 'Syngenta', active_ingredients: ['Lambda-cialotrina'], category: 'inseticida', mapa_registration: null, formulation: 'CS' },
  { name: 'Decis 25 EC', brand: 'Bayer', active_ingredients: ['Deltametrina'], category: 'inseticida', mapa_registration: '1998', formulation: 'EC' },
  { name: 'Decis Protech', brand: 'Bayer', active_ingredients: ['Deltametrina'], category: 'inseticida', mapa_registration: null, formulation: 'CS' },
  { name: 'Lannate BR', brand: 'Corteva', active_ingredients: ['Metomil'], category: 'inseticida', mapa_registration: null, formulation: 'SP' },
  { name: 'Bulldock 125 SC', brand: 'Bayer', active_ingredients: ['Beta-ciflutrina'], category: 'inseticida', mapa_registration: null, formulation: 'SC' },
  { name: 'Mustang 350 EW', brand: 'FMC', active_ingredients: ['Zeta-cipermetrina'], category: 'inseticida', mapa_registration: null, formulation: 'EW' },
  { name: 'Connect', brand: 'Bayer', active_ingredients: ['Imidacloprido', 'Beta-ciflutrina'], category: 'inseticida', mapa_registration: null, formulation: 'SC' },
  { name: 'Talstar 100 EC', brand: 'FMC', active_ingredients: ['Bifentrina'], category: 'inseticida', mapa_registration: null, formulation: 'EC' },
  { name: 'Actara 250 WG', brand: 'Syngenta', active_ingredients: ['Tiametoxam'], category: 'inseticida', mapa_registration: null, formulation: 'WG' },
  { name: 'Confidor 700 WG', brand: 'Bayer', active_ingredients: ['Imidacloprido'], category: 'inseticida', mapa_registration: null, formulation: 'WG' },
  { name: 'Evidence 700 WG', brand: 'Bayer', active_ingredients: ['Imidacloprido'], category: 'inseticida', mapa_registration: null, formulation: 'WG' },
  { name: 'Movento 240 SC', brand: 'Bayer', active_ingredients: ['Espirotetramato'], category: 'inseticida', mapa_registration: null, formulation: 'SC' },
  { name: 'Voliam Flexi 300 SC', brand: 'Syngenta', active_ingredients: ['Clorantraniliprole', 'Tiametoxam'], category: 'inseticida', mapa_registration: null, formulation: 'SC' },
  { name: 'Ampligo 150 ZC', brand: 'Syngenta', active_ingredients: ['Clorantraniliprole', 'Lambda-cialotrina'], category: 'inseticida', mapa_registration: null, formulation: 'ZC' },
  { name: 'Prevathon 200 SC', brand: 'Corteva', active_ingredients: ['Clorantraniliprole'], category: 'inseticida', mapa_registration: null, formulation: 'SC' },
  { name: 'Oberon 240 SC', brand: 'Bayer', active_ingredients: ['Espirodiclofeno'], category: 'inseticida', mapa_registration: null, formulation: 'SC' },
  { name: 'Vertimec 18 EC', brand: 'Syngenta', active_ingredients: ['Abamectina'], category: 'inseticida', mapa_registration: null, formulation: 'EC' },
  { name: 'Abamex 18 EC', brand: 'Nufarm', active_ingredients: ['Abamectina'], category: 'inseticida', mapa_registration: null, formulation: 'EC' },
  { name: 'Orthene 750 BR', brand: 'Nufarm', active_ingredients: ['Acefato'], category: 'inseticida', mapa_registration: null, formulation: 'WS' },
  { name: 'Certero 480 SC', brand: 'Dow', active_ingredients: ['Triflubenzurom'], category: 'inseticida', mapa_registration: null, formulation: 'SC' },
  { name: 'Dimilin 25 WP', brand: 'Chemtura', active_ingredients: ['Diflubenzurom'], category: 'inseticida', mapa_registration: null, formulation: 'WP' },
  { name: 'Mospilan 20 SP', brand: 'Cheminova', active_ingredients: ['Acetamiprido'], category: 'inseticida', mapa_registration: null, formulation: 'SP' },
  { name: 'Sivanto Prime 200 SL', brand: 'Bayer', active_ingredients: ['Flupirradifurona'], category: 'inseticida', mapa_registration: null, formulation: 'SL' },
  { name: 'Cruiser 350 FS', brand: 'Syngenta', active_ingredients: ['Tiametoxam'], category: 'inseticida', mapa_registration: null, formulation: 'FS' },
  { name: 'CropStar', brand: 'Bayer', active_ingredients: ['Imidacloprido', 'Tiodicarbe'], category: 'inseticida', mapa_registration: null, formulation: 'FS' },

  // ── FERTILIZANTES ─────────────────────────────────────────────────────────
  { name: 'Ureia Granulada 46%', brand: 'Genérico', active_ingredients: ['Nitrogênio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'MAP Fosfato Monoamônico', brand: 'Genérico', active_ingredients: ['Nitrogênio', 'Fósforo'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'KCl Cloreto de Potássio', brand: 'Genérico', active_ingredients: ['Potássio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'NPK 04-20-20', brand: 'Genérico', active_ingredients: ['Nitrogênio', 'Fósforo', 'Potássio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'NPK 10-10-10', brand: 'Genérico', active_ingredients: ['Nitrogênio', 'Fósforo', 'Potássio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'NPK 20-05-20', brand: 'Genérico', active_ingredients: ['Nitrogênio', 'Fósforo', 'Potássio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'NPK 05-25-25', brand: 'Genérico', active_ingredients: ['Nitrogênio', 'Fósforo', 'Potássio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'Superfosfato Simples', brand: 'Genérico', active_ingredients: ['Fósforo', 'Cálcio', 'Enxofre'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'Superfosfato Triplo', brand: 'Genérico', active_ingredients: ['Fósforo', 'Cálcio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'Sulfato de Amônio 20%', brand: 'Genérico', active_ingredients: ['Nitrogênio', 'Enxofre'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'Nitrato de Cálcio', brand: 'Genérico', active_ingredients: ['Nitrogênio', 'Cálcio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },
  { name: 'Yoorin Master 1', brand: 'Yoorin', active_ingredients: ['Fósforo', 'Silício', 'Magnésio', 'Cálcio'], category: 'fertilizante', mapa_registration: null, formulation: 'GR' },

  // ── ADJUVANTES ────────────────────────────────────────────────────────────
  { name: 'Nimbus', brand: 'Syngenta', active_ingredients: ['Éster metílico de óleo de girassol'], category: 'adjuvante', mapa_registration: null, formulation: 'OL' },
  { name: 'Óleo Mineral Nortox', brand: 'Nortox', active_ingredients: ['Óleo mineral parafínico'], category: 'adjuvante', mapa_registration: null, formulation: 'EC' },
  { name: 'Hoefix', brand: 'Nufarm', active_ingredients: ['Alquil-poliglicosídeo'], category: 'adjuvante', mapa_registration: null, formulation: 'SL' },
  { name: 'Break-Thru S 240', brand: 'Evonik', active_ingredients: ['Polietóxido de dimetilsiloxano'], category: 'adjuvante', mapa_registration: null, formulation: 'SL' },
  { name: 'Aterbane BR', brand: 'Nufarm', active_ingredients: ['Alquil éter polioxietilênico'], category: 'adjuvante', mapa_registration: null, formulation: 'SL' },

  // ── INOCULANTES ───────────────────────────────────────────────────────────
  { name: 'Nitrobakter Líquido', brand: 'Nitrobakter', active_ingredients: ['Bradyrhizobium elkanii'], category: 'inoculante', mapa_registration: null, formulation: 'SC' },
  { name: 'Nitragin Gold GT', brand: 'BASF', active_ingredients: ['Bradyrhizobium japonicum'], category: 'inoculante', mapa_registration: null, formulation: 'SC' },
  { name: 'Masterfix Legumes', brand: 'Nitrobakter', active_ingredients: ['Bradyrhizobium japonicum', 'Bradyrhizobium elkanii'], category: 'inoculante', mapa_registration: null, formulation: 'SC' },
  { name: 'AzoSoy', brand: 'Nitrobakter', active_ingredients: ['Azospirillum brasilense', 'Bradyrhizobium japonicum'], category: 'inoculante', mapa_registration: null, formulation: 'SC' },

  // ── NEMATICIDAS ───────────────────────────────────────────────────────────
  { name: 'Vydate L', brand: 'Corteva', active_ingredients: ['Oxamil'], category: 'nematicida', mapa_registration: null, formulation: 'SL' },
  { name: 'Nemacur 400 EC', brand: 'Bayer', active_ingredients: ['Fenamifós'], category: 'nematicida', mapa_registration: null, formulation: 'EC' },
  { name: 'Velum Prime', brand: 'Bayer', active_ingredients: ['Fluopiram'], category: 'nematicida', mapa_registration: null, formulation: 'SC' },
  { name: 'VOTiVO 2', brand: 'BASF', active_ingredients: ['Bacillus firmus I-1582'], category: 'nematicida', mapa_registration: null, formulation: 'FS' },
]

const SUPPLIERS = [
  { cnpj: '11.222.333/0001-44', name: 'Coagro Cooperativa Agropecuária', city: 'Cascavel', state: 'PR' },
  { cnpj: '22.333.444/0001-55', name: 'Agro Distribuidora Norte Ltda', city: 'Sinop', state: 'MT' },
  { cnpj: '33.444.555/0001-66', name: 'Cooperativa Agrícola Centro-Oeste', city: 'Rondonópolis', state: 'MT' },
  { cnpj: '44.555.666/0001-77', name: 'Distribuidora Agro Sul S/A', city: 'Cruz Alta', state: 'RS' },
  { cnpj: '55.666.777/0001-88', name: 'Agropecuária Centro-Oeste Ltda', city: 'Rio Verde', state: 'GO' },
  { cnpj: '66.777.888/0001-99', name: 'Cooperativa Agrícola Sudeste', city: 'Uberaba', state: 'MG' },
  { cnpj: '77.888.999/0001-11', name: 'Agro São Paulo Distribuidora', city: 'Ribeirão Preto', state: 'SP' },
  { cnpj: '88.999.111/0001-22', name: 'AgroCentro Distribuidora', city: 'Jataí', state: 'GO' },
  { cnpj: '99.111.222/0001-33', name: 'Sul Defensivos Agrícolas Ltda', city: 'Passo Fundo', state: 'RS' },
  { cnpj: '10.111.222/0001-44', name: 'Noroeste Agropecuária S/A', city: 'Sorriso', state: 'MT' },
]

const BUYERS = [
  { city: 'Cascavel', state: 'PR' },
  { city: 'Marechal Cândido Rondon', state: 'PR' },
  { city: 'Francisco Beltrão', state: 'PR' },
  { city: 'Guarapuava', state: 'PR' },
  { city: 'Sorriso', state: 'MT' },
  { city: 'Lucas do Rio Verde', state: 'MT' },
  { city: 'Sinop', state: 'MT' },
  { city: 'Primavera do Leste', state: 'MT' },
  { city: 'Cruz Alta', state: 'RS' },
  { city: 'Passo Fundo', state: 'RS' },
  { city: 'Palmeira das Missões', state: 'RS' },
  { city: 'Ijuí', state: 'RS' },
  { city: 'Rio Verde', state: 'GO' },
  { city: 'Jataí', state: 'GO' },
  { city: 'Morrinhos', state: 'GO' },
  { city: 'Uberaba', state: 'MG' },
  { city: 'Uberlândia', state: 'MG' },
  { city: 'Patos de Minas', state: 'MG' },
  { city: 'Ribeirão Preto', state: 'SP' },
  { city: 'Barretos', state: 'SP' },
  { city: 'Araçatuba', state: 'SP' },
  { city: 'Presidente Prudente', state: 'SP' },
]

const DATES = [
  '2026-12-01', '2026-11-25', '2026-11-15', '2026-11-03',
  '2026-10-20', '2026-10-08', '2026-09-25', '2026-09-12',
  '2026-09-07', '2026-11-30', '2026-10-28', '2026-10-02',
]

const PRICE_CONFIG: Record<string, { unit: string; base: number; spread: number }> = {
  // herbicidas
  'Roundup Original':      { unit: 'L',  base: 28,   spread: 7 },
  'Roundup WG':            { unit: 'kg', base: 48,   spread: 13 },
  'Roundup Transorb R':    { unit: 'L',  base: 32,   spread: 8 },
  'Zapp Qi 620':           { unit: 'L',  base: 26,   spread: 7 },
  'Glifosato Nufarm':      { unit: 'L',  base: 24,   spread: 6 },
  'DMA 806 BR':            { unit: 'L',  base: 38,   spread: 10 },
  'Aminol 625':            { unit: 'L',  base: 35,   spread: 9 },
  'Tordon 2,4-D':          { unit: 'L',  base: 55,   spread: 15 },
  'Heat':                  { unit: 'kg', base: 950,  spread: 180 },
  'Verdict R':             { unit: 'L',  base: 215,  spread: 60 },
  'Cletodim':              { unit: 'L',  base: 95,   spread: 30 },
  'Select 240 EC':         { unit: 'L',  base: 105,  spread: 25 },
  'Off Road':              { unit: 'L',  base: 215,  spread: 65 },
  'Fusilade 250 EW':       { unit: 'L',  base: 230,  spread: 60 },
  'Tiger 125 EC':          { unit: 'L',  base: 145,  spread: 40 },
  'Basagran 600':          { unit: 'L',  base: 95,   spread: 25 },
  'Lactofen 240 EC':       { unit: 'L',  base: 120,  spread: 35 },
  'Flex':                  { unit: 'L',  base: 180,  spread: 50 },
  'Classic':               { unit: 'kg', base: 320,  spread: 80 },
  'Pivot H':               { unit: 'L',  base: 165,  spread: 45 },
  'Callisto 480 SC':       { unit: 'L',  base: 280,  spread: 70 },
  'Atrazina 500 SC':       { unit: 'L',  base: 28,   spread: 8 },
  'Gramoxone 200':         { unit: 'L',  base: 55,   spread: 15 },
  'Sencor 480 SC':         { unit: 'L',  base: 125,  spread: 35 },
  'Aurora 500 EC':         { unit: 'L',  base: 185,  spread: 55 },
  'Plateau 700 WDG':       { unit: 'kg', base: 580,  spread: 120 },
  'Velpar DF':             { unit: 'kg', base: 220,  spread: 60 },
  'Accent 750 WG':         { unit: 'kg', base: 450,  spread: 100 },
  'Option 60 WG':          { unit: 'kg', base: 380,  spread: 90 },
  // fungicidas
  'Miravis Duo':           { unit: 'L',  base: 420,  spread: 80 },
  'Miravis Pro':           { unit: 'L',  base: 380,  spread: 90 },
  'Fox Xpro':              { unit: 'L',  base: 330,  spread: 90 },
  'Elatus Ace':            { unit: 'L',  base: 350,  spread: 90 },
  'Aproach Prima':         { unit: 'L',  base: 270,  spread: 90 },
  'Nativo':                { unit: 'L',  base: 190,  spread: 55 },
  'Amistar Top':           { unit: 'L',  base: 325,  spread: 85 },
  'Score 250 EC':          { unit: 'L',  base: 185,  spread: 55 },
  'Tilt 250 EC':           { unit: 'L',  base: 160,  spread: 45 },
  'Folicur 200 EC':        { unit: 'L',  base: 140,  spread: 40 },
  'Orius 250 EW':          { unit: 'L',  base: 135,  spread: 38 },
  'Alto 100 SL':           { unit: 'L',  base: 195,  spread: 55 },
  'Opus 125 SC':           { unit: 'L',  base: 240,  spread: 65 },
  'Priori 250 SC':         { unit: 'L',  base: 310,  spread: 80 },
  'Opera 183 SE':          { unit: 'L',  base: 290,  spread: 75 },
  'Headline EC':           { unit: 'L',  base: 310,  spread: 80 },
  'Orkestra SC':           { unit: 'L',  base: 390,  spread: 95 },
  'Artea 330 EC':          { unit: 'L',  base: 230,  spread: 65 },
  'Derosal 500 SC':        { unit: 'L',  base: 55,   spread: 18 },
  'Cercobin 700 WP':       { unit: 'kg', base: 70,   spread: 20 },
  'Switch 62.5 WG':        { unit: 'kg', base: 580,  spread: 130 },
  'Caramba 90':            { unit: 'L',  base: 165,  spread: 45 },
  'Abacus HC':             { unit: 'L',  base: 265,  spread: 70 },
  'Maxim XL 035 FS':       { unit: 'L',  base: 410,  spread: 95 },
  'Vitavax Thiram 200 SC': { unit: 'L',  base: 95,   spread: 28 },
  'Standak Top':           { unit: 'L',  base: 490,  spread: 110 },
  // inseticidas
  'Nomolt':                { unit: 'L',  base: 148,  spread: 50 },
  'Belt':                  { unit: 'kg', base: 640,  spread: 170 },
  'Engeo Pleno':           { unit: 'L',  base: 210,  spread: 60 },
  'Karate Zeon 250 CS':    { unit: 'L',  base: 165,  spread: 50 },
  'Decis 25 EC':           { unit: 'L',  base: 95,   spread: 28 },
  'Decis Protech':         { unit: 'L',  base: 115,  spread: 32 },
  'Lannate BR':            { unit: 'kg', base: 220,  spread: 60 },
  'Bulldock 125 SC':       { unit: 'L',  base: 145,  spread: 40 },
  'Mustang 350 EW':        { unit: 'L',  base: 185,  spread: 55 },
  'Connect':               { unit: 'L',  base: 230,  spread: 65 },
  'Talstar 100 EC':        { unit: 'L',  base: 185,  spread: 55 },
  'Actara 250 WG':         { unit: 'kg', base: 580,  spread: 130 },
  'Confidor 700 WG':       { unit: 'kg', base: 390,  spread: 95 },
  'Evidence 700 WG':       { unit: 'kg', base: 370,  spread: 90 },
  'Movento 240 SC':        { unit: 'L',  base: 290,  spread: 75 },
  'Voliam Flexi 300 SC':   { unit: 'L',  base: 310,  spread: 80 },
  'Ampligo 150 ZC':        { unit: 'L',  base: 265,  spread: 70 },
  'Prevathon 200 SC':      { unit: 'L',  base: 290,  spread: 75 },
  'Oberon 240 SC':         { unit: 'L',  base: 310,  spread: 80 },
  'Vertimec 18 EC':        { unit: 'L',  base: 125,  spread: 38 },
  'Abamex 18 EC':          { unit: 'L',  base: 115,  spread: 32 },
  'Orthene 750 BR':        { unit: 'kg', base: 95,   spread: 28 },
  'Certero 480 SC':        { unit: 'L',  base: 165,  spread: 48 },
  'Dimilin 25 WP':         { unit: 'kg', base: 140,  spread: 40 },
  'Mospilan 20 SP':        { unit: 'kg', base: 290,  spread: 75 },
  'Sivanto Prime 200 SL':  { unit: 'L',  base: 310,  spread: 80 },
  'Cruiser 350 FS':        { unit: 'L',  base: 390,  spread: 95 },
  'CropStar':              { unit: 'L',  base: 265,  spread: 70 },
  // fertilizantes
  'Ureia Granulada 46%':   { unit: 'sc', base: 148,  spread: 35 },
  'MAP Fosfato Monoamônico': { unit: 'sc', base: 210, spread: 60 },
  'KCl Cloreto de Potássio': { unit: 'sc', base: 175, spread: 45 },
  'NPK 04-20-20':          { unit: 'sc', base: 185,  spread: 50 },
  'NPK 10-10-10':          { unit: 'sc', base: 175,  spread: 48 },
  'NPK 20-05-20':          { unit: 'sc', base: 195,  spread: 52 },
  'NPK 05-25-25':          { unit: 'sc', base: 190,  spread: 50 },
  'Superfosfato Simples':  { unit: 'sc', base: 115,  spread: 30 },
  'Superfosfato Triplo':   { unit: 'sc', base: 155,  spread: 42 },
  'Sulfato de Amônio 20%': { unit: 'sc', base: 98,   spread: 25 },
  'Nitrato de Cálcio':     { unit: 'sc', base: 185,  spread: 50 },
  'Yoorin Master 1':       { unit: 'sc', base: 145,  spread: 38 },
  // adjuvantes
  'Nimbus':                { unit: 'L',  base: 42,   spread: 12 },
  'Óleo Mineral Nortox':   { unit: 'L',  base: 18,   spread: 6 },
  'Hoefix':                { unit: 'L',  base: 55,   spread: 15 },
  'Break-Thru S 240':      { unit: 'L',  base: 185,  spread: 55 },
  'Aterbane BR':           { unit: 'L',  base: 48,   spread: 14 },
  // inoculantes
  'Nitrobakter Líquido':   { unit: 'L',  base: 95,   spread: 28 },
  'Nitragin Gold GT':      { unit: 'L',  base: 115,  spread: 32 },
  'Masterfix Legumes':     { unit: 'L',  base: 105,  spread: 30 },
  'AzoSoy':                { unit: 'L',  base: 88,   spread: 25 },
  // nematicidas
  'Vydate L':              { unit: 'L',  base: 165,  spread: 48 },
  'Nemacur 400 EC':        { unit: 'L',  base: 145,  spread: 42 },
  'Velum Prime':           { unit: 'L',  base: 490,  spread: 120 },
  'VOTiVO 2':              { unit: 'L',  base: 310,  spread: 80 },
}

function rand(min: number, max: number) {
  return Math.round((min + Math.random() * (max - min)) * 100) / 100
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

async function main() {
  console.log('🌱 Iniciando seed...\n')

  // 1. Separar por tipo de upsert
  const withReg = SEED_PRODUCTS.filter(p => p.mapa_registration)
  const withoutReg = SEED_PRODUCTS.filter(p => !p.mapa_registration)

  if (withReg.length > 0) {
    const { error } = await supabase
      .from('products')
      .upsert(withReg as object[], { onConflict: 'mapa_registration', ignoreDuplicates: true })
    if (error) { console.error('Erro ao upsert produtos com registro:', error.message); process.exit(1) }
  }

  for (const p of withoutReg) {
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('name', p.name)
      .eq('brand', p.brand)
      .maybeSingle()
    if (!existing) {
      const { error } = await supabase.from('products').insert(p)
      if (error) console.warn(`⚠ Aviso ao inserir ${p.name}:`, error.message)
    }
  }

  console.log(`✅ ${SEED_PRODUCTS.length} produtos garantidos\n`)

  // 2. Buscar IDs dos produtos
  const { data: products, error: fetchError } = await supabase
    .from('products')
    .select('id, name')
    .in('name', SEED_PRODUCTS.map(p => p.name))

  if (fetchError || !products?.length) {
    console.error('Erro ao buscar produtos:', fetchError?.message)
    process.exit(1)
  }

  const productIdByName = Object.fromEntries(products.map(p => [p.name, p.id]))

  // 3. Descobrir quais produtos já têm preços (idempotência)
  const { data: existingPrices } = await supabase
    .from('prices')
    .select('product_id')
    .in('product_id', Object.values(productIdByName))

  const productsWithPrices = new Set((existingPrices || []).map(p => p.product_id))
  const productsNeedingPrices = SEED_PRODUCTS.filter(p => {
    const id = productIdByName[p.name]
    return id && !productsWithPrices.has(id)
  })

  if (productsNeedingPrices.length === 0) {
    console.log('ℹ Todos os produtos já têm preços. Nada a inserir.')
    return
  }

  console.log(`📊 ${productsNeedingPrices.length} produtos novos precisam de preços\n`)

  // 4. Montar registros de preço (5 por produto, estados variados)
  const priceRows: object[] = []
  const paymentTypes = ['a_vista', 'a_prazo', 'safra']
  const freightTypes = ['cif', 'fob', 'sem_frete']

  for (const product of productsNeedingPrices) {
    const productId = productIdByName[product.name]
    if (!productId) continue

    const cfg = PRICE_CONFIG[product.name]
    if (!cfg) continue

    const buyerSample = [...BUYERS].sort(() => Math.random() - 0.5).slice(0, 5)

    for (const buyer of buyerSample) {
      const supplier = pick(SUPPLIERS)
      const paymentType = pick(paymentTypes)
      const price = rand(cfg.base - cfg.spread / 2, cfg.base + cfg.spread / 2)

      priceRows.push({
        product_id: productId,
        price_per_unit: price,
        unit: cfg.unit,
        nfe_description: `${product.name} ${product.formulation || ''} ${product.brand}`.trim(),
        supplier_cnpj: supplier.cnpj,
        supplier_name: supplier.name,
        supplier_city: supplier.city,
        supplier_state: supplier.state,
        buyer_city: buyer.city,
        buyer_state: buyer.state,
        distance_km: rand(50, 500),
        payment_type: paymentType,
        payment_days: paymentType === 'a_prazo' ? pick([30, 60, 90, 120]) : null,
        freight_type: pick(freightTypes),
        quantity_min: null,
        quantity_max: null,
        nfe_date: pick(DATES),
        source: 'cooperativa',
      })
    }
  }

  // 5. Inserir em lotes
  let inserted = 0
  const BATCH = 50
  for (let i = 0; i < priceRows.length; i += BATCH) {
    const batch = priceRows.slice(i, i + BATCH)
    const { error } = await supabase.from('prices').insert(batch)
    if (error) {
      console.error(`Erro no lote ${Math.floor(i / BATCH) + 1}:`, error.message)
    } else {
      inserted += batch.length
    }
  }

  console.log(`✅ ${inserted} preços inseridos`)
  console.log(`\n🎉 Seed concluído! Total de produtos: ${products.length}`)
}

main().catch(err => { console.error(err); process.exit(1) })
