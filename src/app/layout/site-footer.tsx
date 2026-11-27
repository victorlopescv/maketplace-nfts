import { Link } from '@tanstack/react-router'

import { cn } from '@/lib/utils'

import { ComingSoon } from '@/shared/components/coming-soon'
import { NewsletterForm } from './newsletter-form'
import { SocialLinks } from './social-links'

/** `collection`: id da coleção no catálogo (filtra o Início por ela). */
type FooterLink = { label: string; to?: '/' | '/conta/perfil'; hash?: string; collection?: string }

type FooterGroup = { title: string; links: readonly FooterLink[] }

// Só "Coleções" leva a uma página existente; o resto está fora do escopo (enunciado §3).
const GROUPS: readonly FooterGroup[] = [
  {
    title: 'Meu perfil',
    links: [
      { label: 'Meu perfil', to: '/conta/perfil' },
      { label: 'Minha coleção' },
      { label: 'Atividade' },
      { label: 'Estúdio do criador' },
      { label: 'Lista de interesse' },
    ],
  },
  {
    title: 'Central de ajuda',
    links: [
      { label: 'Central de ajuda' },
      { label: 'Como comprar NFTs' },
      { label: 'Carteira e segurança' },
      { label: 'Política do mercado' },
      { label: 'Denunciar item' },
    ],
  },
  {
    title: 'Coleções',
    links: [
      ['Arte digital', 'arte-digital'],
      ['Fotografia', 'fotografia'],
      ['Música', 'musica'],
      ['Arte 3D', 'arte-3d'],
      ['Utilidade', 'utilidade'],
    ].map(([label = '', collection = '']) => ({
      label,
      to: '/' as const,
      hash: 'catalogo',
      collection,
    })),
  },
]

const HIGHLIGHTS = [
  {
    letter: 'W',
    title: 'Segurança da carteira',
    text: 'Proteja sua carteira e colecione arte digital verificada com confiança.',
  },
  {
    letter: 'C',
    title: 'Criadores em destaque',
    text: 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.',
  },
  {
    letter: 'D',
    title: 'Alertas de lançamentos',
    text: 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.',
  },
] as const

const CONTACT_EMAIL = 'contato@email.com'
const CONTACT_PHONE_LABEL = '+55 11 4002 8922'
const CONTACT_PHONE_HREF = 'tel:+551140028922'

const LINK_CLASS = 'inline-block py-1 transition-colors hover:text-orange'

/**
 * Rodapé do site (landmark `contentinfo`). Vive na rota raiz: toda página o herda.
 * Três faixas como no layout: destaques + newsletter, marca + contato, links + redes.
 */
export function SiteFooter() {
  return (
    <footer className="mx-auto mt-16 w-full max-w-[1200px] lg:px-6">
      <div className="bg-card px-4 py-10 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-4">
          {HIGHLIGHTS.map(({ letter, title, text }) => (
            <section
              key={letter}
              className="lg:border-r lg:border-orange-detail lg:pr-6"
              aria-labelledby={`destaque-${letter}`}
            >
              <span
                aria-hidden="true"
                className="grid size-16 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground"
              >
                {letter}
              </span>
              <h2 id={`destaque-${letter}`} className="mt-4 text-base font-bold">
                {title}
              </h2>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </section>
          ))}
          <NewsletterForm />
        </div>
      </div>

      <div className="bg-brown-warm px-4 py-6 lg:px-8">
        <div className="grid gap-3 lg:grid-cols-4 lg:items-center">
          <p className="font-bold tracking-widest">KURIO</p>
          <p>Feito para colecionadores, criadores e cultura</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-orange">
            {CONTACT_EMAIL}
          </a>
          <a href={CONTACT_PHONE_HREF} className="hover:text-orange">
            {CONTACT_PHONE_LABEL}
          </a>
        </div>
      </div>

      <div className="bg-card px-4 py-10 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-4">
          <nav aria-label="Rodapé" className="grid gap-8 lg:col-span-3 lg:grid-cols-3">
            {GROUPS.map((group) => (
              <div key={group.title}>
                <h2 className="mb-2 text-lg font-bold">{group.title}</h2>
                <ul>
                  {group.links.map((link) => (
                    <li key={link.label}>
                      {link.to ? (
                        <Link
                          to={link.to}
                          {...(link.hash ? { hash: link.hash } : {})}
                          {...(link.collection
                            ? { search: { collection: [link.collection] } }
                            : {})}
                          className={cn(LINK_CLASS)}
                        >
                          {link.label}
                        </Link>
                      ) : (
                        <span className="inline-block py-1">
                          <ComingSoon>{link.label}</ComingSoon>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div>
            <h2 className="mb-3 text-lg font-bold">Redes sociais</h2>
            <SocialLinks />
            <h2 className="mt-6 mb-3 text-lg font-bold">Carteiras compatíveis</h2>
            <p className="rounded-md border border-orange-detail/40 bg-brown-warm px-3 py-2 text-xs font-bold tracking-wide text-orange-detail uppercase">
              MetaMask · WalletConnect · Coinbase
            </p>
          </div>
        </div>
      </div>

      <p className="py-4 text-center text-xs">© 2026 Kurio. Propriedade digital para todos.</p>
    </footer>
  )
}
