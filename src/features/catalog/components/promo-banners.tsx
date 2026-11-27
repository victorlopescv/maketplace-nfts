import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { NftImage } from '@/shared/components/nft-image'

const BANNERS = [
  {
    id: 'genesis',
    slug: 'sunglasses',
    title: 'Lançamentos gênesis de edição limitada',
    text: 'Colecione edições escassas diretamente dos criadores antes da revelação pública.',
  },
  {
    id: 'selecionada',
    slug: 'turtleneck',
    title: 'Arte digital selecionada e muito mais',
    text: 'Explore novos artistas, coleções verificadas e obras digitais que definem a cultura da internet.',
  },
] as const

/**
 * Faixa de chamadas abaixo do catálogo. As artes são decorativas (`alt` vazio): o título de
 * cada chamada já descreve o conteúdo. O botão leva de volta ao catálogo.
 */
export function PromoBanners() {
  return (
    <section aria-labelledby="chamadas-titulo">
      <h2 id="chamadas-titulo" className="sr-only">
        Chamadas da Kurio
      </h2>
      <ul className="grid gap-6 lg:grid-cols-2">
        {BANNERS.map((banner) => (
          <li key={banner.id}>
            <article className="flex h-full overflow-hidden rounded-2xl bg-card">
              <NftImage slug={banner.slug} alt="" className="w-28 shrink-0 lg:w-72" />
              <div className="flex flex-1 flex-col items-end justify-between gap-3 p-4 text-right lg:p-7">
                <div>
                  <h3 className="font-bold lg:text-lg">{banner.title}</h3>
                  <p className="mt-2 text-sm text-beige">{banner.text}</p>
                </div>
                <Button asChild size="sm" className="uppercase">
                  <Link to="/" hash="catalogo">
                    Explorar
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
