export const SITE_NAME = 'Kurio'
const DEFAULT_TITLE = 'Kurio: mercado de NFTs'
export const DEFAULT_DESCRIPTION =
  'Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara e apoie artistas na Kurio.'

type PageHeadInput = {
  /** Nome da página; vira "Nome · Kurio". Sem nome, usa o título padrão do site. */
  title?: string
  description?: string
  /** Páginas privadas ou sem conteúdo próprio não devem ser indexadas. */
  noindex?: boolean
}

/**
 * `head` de uma rota: title, description, Open Graph e robots. O TanStack Router mescla com o
 * da rota raiz e prefere o último valor, então cada página só informa o que muda.
 *
 * @example head: () => pageHead({ title: 'Carrinho', noindex: true })
 */
export function pageHead({
  title,
  description = DEFAULT_DESCRIPTION,
  noindex = false,
}: PageHeadInput = {}) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE
  return {
    meta: [
      { title: fullTitle },
      { name: 'description', content: description },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: description },
      { name: 'robots', content: noindex ? 'noindex, nofollow' : 'index, follow' },
    ],
  }
}
