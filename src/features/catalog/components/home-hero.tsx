import { Link } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { PageContainer } from '@/shared/components/page-container'
import { NftImage } from '@/shared/components/nft-image'

import { HERO_IMAGE } from '../constants'

/**
 * Hero estático: o LCP não depende de API (a imagem é preloaded pela rota e carrega com
 * prioridade alta). Mobile: card compacto com a arte ao lado; desktop: texto e arte grande.
 */
export function HomeHero() {
  return (
    <section aria-labelledby="hero-titulo">
      <PageContainer className="py-6 lg:py-14">
        <div className="flex items-center gap-4 rounded-3xl bg-linear-to-br from-brown-warm to-brown p-5 lg:gap-14 lg:rounded-none lg:bg-none lg:p-0">
          <div className="flex-1">
            <p className="text-xs lg:text-sm">Bem-vindo à Kurio</p>
            <h1
              id="hero-titulo"
              className="hidden lg:block mt-2 text-xl leading-tight font-bold uppercase lg:text-[43px] lg:leading-[70px]"
            >
              Seja dono do futuro <br /> da arte digital
            </h1>

             <h2 className="mt-3 block lg:hidden text-xs"> SEJA DONO DA CULTURA DIGITAL </h2>         
              <p className="hidden lg:block mt-3 leading-6 text-beige lg:mt-6 lg:max-w-lg">
              Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte
              digital rara, apoie artistas e tenha uma parte da cultura da internet.
            </p>
            <p className="block lg:hidden text-[10px] mt-3 leading-6 text-beige lg:mt-6 lg:max-w-lg">
               Descubra NFTs selecionados de criadores do mundo todo.
            </p>
            <Button
              asChild
              className="mt-5 flex max-w-[140px] text-base font-bold uppercase lg:mt-8"
            >
              <Link to="/" hash="catalogo">
                Explorar
              </Link>
            </Button>
          </div>
          <NftImage
            slug={HERO_IMAGE.slug}
            alt={HERO_IMAGE.alt}
            priority
            className="w-32 shrink-0 rounded-2xl lg:w-[450px] lg:rounded-3xl"
          />
        </div>
      </PageContainer>
    </section>
  )
}
