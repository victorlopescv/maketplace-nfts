import { siFacebook, siInstagram, siX, siYoutube, type SimpleIcon } from 'simple-icons'

type Social = { name: string; href: string; icon: SimpleIcon }

// O LinkedIn do layout não está no `simple-icons` (removido do pacote): desvio documentado.
const SOCIALS: readonly Social[] = [
  { name: 'Facebook', href: 'https://www.facebook.com/', icon: siFacebook },
  { name: 'Instagram', href: 'https://www.instagram.com/', icon: siInstagram },
  { name: 'X', href: 'https://x.com/', icon: siX },
  { name: 'YouTube', href: 'https://www.youtube.com/', icon: siYoutube },
]

/** Links externos reais (abrem em nova aba, sem vazar `opener`). */
export function SocialLinks() {
  return (
    <ul className="flex flex-wrap gap-2">
      {SOCIALS.map(({ name, href, icon }) => (
        <li key={name}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Kurio no ${name} (abre em nova aba)`}
            className="grid size-11 place-items-center rounded-md border border-orange-detail text-orange-detail transition-colors hover:bg-accent hover:text-orange"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
              <path d={icon.path} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}
