import type { Edition, Network, Nft } from '@/contracts'

import { createRng, pick, randomInt } from '../core/rng'

/** Coleções do filtro lateral do layout. */
export const COLLECTIONS = [
  { id: 'arte-digital', name: 'Arte digital' },
  { id: 'fotografia', name: 'Fotografia' },
  { id: 'musica', name: 'Música' },
  { id: 'arte-3d', name: 'Arte 3D' },
  { id: 'generativa', name: 'Generativa' },
  { id: 'jogos', name: 'Jogos' },
  { id: 'assinaturas', name: 'Assinaturas' },
  { id: 'utilidade', name: 'Utilidade' },
] as const

/** As 4 imagens disponíveis (`public/images/nfts/<chave>.webp`, 250×250), em ordem fixa. */
const IMAGE_KEYS = ['sunglasses', 'bucket-hat', 'turtleneck', 'headphones'] as const
type ImageKey = (typeof IMAGE_KEYS)[number]

type BaseArt = { image: ImageKey; name: string; alt: string }

/** Artes do layout: cada uma usa uma das 4 imagens, que se repetem entre os NFTs. */
const ARTS: readonly [BaseArt, ...BaseArt[]] = [
  { image: 'sunglasses', name: 'Emerald Ape', alt: 'Macaco de óculos escuros com jaqueta verde' },
  { image: 'bucket-hat', name: 'Sage Nomad', alt: 'Macaco com chapéu bucket verde-sálvia' },
  { image: 'turtleneck', name: 'Neon Vessel', alt: 'Gorila escuro com gola alta verde' },
  { image: 'bucket-hat', name: 'Cosmic Bloom', alt: 'Macaco com chapéu e moletom roxo' },
  { image: 'bucket-hat', name: 'Violet Nomad', alt: 'Macaco de chapéu com moletom violeta' },
  { image: 'turtleneck', name: 'Ivory Baron', alt: 'Gorila escuro com blazer marfim' },
  { image: 'headphones', name: 'Golden Beast', alt: 'Macaco dourado com fones de ouvido' },
  { image: 'headphones', name: 'Golden Frequency', alt: 'Macaco dourado com fones verdes' },
  { image: 'headphones', name: 'Golden Signal', alt: 'Macaco dourado de casaco claro' },
]

/** Os 9 NFTs do layout (nome, número do token, preço). */
const LAYOUT_NFTS: readonly { art: number; token: number; price: string }[] = [
  { art: 0, token: 42, price: '1.19' },
  { art: 1, token: 89, price: '1.69' },
  { art: 2, token: 552, price: '1.99' },
  { art: 3, token: 118, price: '1.29' },
  { art: 4, token: 314, price: '1.39' },
  { art: 5, token: 88, price: '1.79' },
  { art: 6, token: 207, price: '0.99' },
  { art: 7, token: 71, price: '0.59' },
  { art: 8, token: 160, price: '0.39' },
]

const FEATURED_IDS = new Set(['emerald-ape-042', 'violet-nomad-314', 'golden-beast-207'])
const ATTRIBUTES = [
  'Óculos',
  'Sorriso',
  'Raro',
  'Chapéu',
  'Fones',
  'Jaqueta',
  'Dourado',
  'Neon',
] as const
const NETWORKS: readonly [Network, ...Network[]] = [
  'ethereum',
  'ethereum',
  'ethereum',
  'polygon',
  'solana',
]
const NFT_COUNT = 36
/** Faixa dos NFTs gerados (o layout mostra "0.82 - 12.38 ETH"; o catálogo real vai de 0.39 a 12.38). */
const MIN_PRICE = 82
const MAX_PRICE = 1238
const FIRST_LISTED_AT = Date.UTC(2026, 10, 27, 12, 0, 0)
const DAY_MS = 86_400_000

function slugify(name: string, token: number): string {
  return `${name.toLowerCase().replace(/\s+/g, '-')}-${String(token).padStart(3, '0')}`
}

function centsToEth(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}

function buildEditions(rng: () => number, fixed: boolean, soldOut: boolean): Edition[] {
  const available = (max: number, min: number): number =>
    soldOut ? 0 : fixed ? max : randomInt(rng, min, max)
  return [
    {
      id: 'ed-1-1',
      label: '1/1',
      supply: 1,
      available: soldOut ? 0 : fixed ? 1 : randomInt(rng, 0, 1),
    },
    { id: 'ed-1-10', label: '1/10', supply: 10, available: available(10, 2) },
    { id: 'ed-1-100', label: '1/100', supply: 100, available: available(100, 10) },
  ]
}

/** Catálogo determinístico (≥ 36 NFTs, várias coleções, redes e preços; 0.82–12.38 ETH). */
export function buildNfts(seed: number): Nft[] {
  const rng = createRng(seed)
  const usedIds = new Set<string>()
  const nfts: Nft[] = []

  for (let index = 0; index < NFT_COUNT; index += 1) {
    const layout = LAYOUT_NFTS[index]
    const artIndex = layout?.art ?? index % ARTS.length
    const art = ARTS[artIndex] ?? pick(rng, ARTS)
    let token = layout?.token ?? randomInt(rng, 1, 999)
    let id = slugify(art.name, token)
    while (usedIds.has(id)) {
      token += 1
      id = slugify(art.name, token)
    }
    usedIds.add(id)

    const soldOut = index === NFT_COUNT - 1
    let priceCents = layout
      ? Math.round(Number(layout.price) * 100)
      : randomInt(rng, MIN_PRICE, MAX_PRICE)
    // Garante os extremos do slider do layout.
    if (index === 9) priceCents = MIN_PRICE
    if (index === 10) priceCents = MAX_PRICE

    const collection = COLLECTIONS[index % COLLECTIONS.length] ?? COLLECTIONS[0]
    const tokenId = String(token).padStart(4, '0')
    // Galeria: a imagem do próprio NFT primeiro, depois as outras 3 (sempre 4, sem repetir).
    const gallery = [art.image, ...IMAGE_KEYS.filter((key) => key !== art.image)]
    const attributes = [pick(rng, ATTRIBUTES), pick(rng, ATTRIBUTES), pick(rng, ATTRIBUTES)]

    nfts.push({
      id,
      tokenId,
      name: `${art.name} #${String(token).padStart(3, '0')}`,
      description:
        `${art.name} #${String(token).padStart(3, '0')} é uma obra de arte digital da coleção ` +
        `${collection.name}, finalizada à mão e verificada na rede. Cada edição é um registro ` +
        'permanente de propriedade, com procedência e metadados armazenados em IPFS.',
      collection: { id: collection.id, name: collection.name },
      network: layout ? 'ethereum' : pick(rng, NETWORKS),
      price: centsToEth(priceCents),
      images: gallery,
      imageAlt: art.alt,
      featured: FEATURED_IDS.has(id),
      attributes: [...new Set(attributes)],
      rating: { average: Math.round((3.8 + rng() * 1.2) * 10) / 10, count: randomInt(rng, 5, 120) },
      editions: buildEditions(rng, layout !== undefined, soldOut),
      listedAt: new Date(FIRST_LISTED_AT - index * DAY_MS).toISOString(),
      version: 1,
    })
  }
  return nfts
}
