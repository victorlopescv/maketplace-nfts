import { ArrowRight } from 'lucide-react'

import { NftImage } from '@/shared/components/nft-image'
import { ComingSoon } from '@/shared/components/coming-soon'

const ARTICLES = [
  {
    id: 'propriedade',
    slug: 'turtleneck',
    date: '12 de setembro',
    reading: 'Leitura de 6 min',
    title: 'Como funciona a propriedade de NFTs',
    text: 'Aprenda a colecionar, negociar e verificar ativos digitais.',
  },
  {
    id: 'artistas',
    slug: 'sunglasses',
    date: '13 de setembro',
    reading: 'Leitura de 2 min',
    title: '10 artistas digitais para acompanhar',
    text: 'Conheça criadores que moldam a cultura digital.',
  },
  {
    id: 'raridade',
    slug: 'bucket-hat',
    date: '15 de setembro',
    reading: 'Leitura de 3 min',
    title: 'Raridade, atributos e procedência',
    text: 'Entenda raridade, procedência, direitos autorais e utilidade.',
  },
  {
    id: 'carteira',
    slug: 'headphones',
    date: '15 de setembro',
    reading: 'Leitura de 2 min',
    title: 'Como proteger sua carteira',
    text: 'Proteja sua carteira, seus ativos e sua identidade.',
  },
] as const

/**
 * "Diário da Cunhagem": artigos de blog fora do escopo da entrega. Os "Ler mais" não são links
 * (não simulam navegação): usam `ComingSoon`, como o menu. As artes são decorativas.
 */
export function JournalSection() {
  return (
    <section aria-labelledby="diario-titulo" className="flex flex-col gap-8">
      <div className="text-center">
        <h2 id="diario-titulo" className="text-2xl font-bold lg:text-3xl">
          Diário da Cunhagem
        </h2>
        <p className="mt-3 text-sm text-beige">
          Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.
        </p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3 lg:grid-cols-4 lg:gap-6">
        {ARTICLES.map((article) => (
          <li key={article.id}>
            <article className="flex h-full flex-col overflow-hidden rounded-xl bg-card">
              <NftImage slug={article.slug} alt="" className="aspect-[4/3]" />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="text-xs text-beige">
                  {article.date}
                  <span aria-hidden="true"> | </span>
                  <span className="sr-only">, </span>
                  {article.reading}
                </p>
                <h3 className="font-bold">{article.title}</h3>
                <p className="text-xs text-beige">{article.text}</p>
                <p className="mt-auto pt-1 text-xs font-bold">
                  <ComingSoon>
                    Ler mais <ArrowRight className="inline size-3" aria-hidden="true" />
                  </ComingSoon>
                </p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
