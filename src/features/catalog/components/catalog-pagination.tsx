import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/utils'

type CatalogPaginationProps = { page: number; totalPages: number }

/** Páginas a mostrar: primeira, última e a vizinhança da atual, com reticências nos buracos. */
function pageWindow(page: number, total: number): (number | `gap-${number}`)[] {
  const wanted = [1, page - 1, page, page + 1, total].filter((n) => n >= 1 && n <= total)
  const sorted = [...new Set(wanted)].sort((a, b) => a - b)
  const result: (number | `gap-${number}`)[] = []
  sorted.forEach((current, position) => {
    const previous = sorted[position - 1]
    if (previous !== undefined && current - previous > 1) result.push(`gap-${current}`)
    result.push(current)
  })
  return result
}

const ITEM_CLASS = 'grid size-11 place-items-center rounded-md border border-transparent'

/**
 * Paginação por links reais (`<a href>` com `?page=`): rastreável, funciona com o histórico
 * e mantém busca e filtros. A página atual leva `aria-current="page"`.
 */
export function CatalogPagination({ page, totalPages }: CatalogPaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Paginação" className="flex justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-1">
        {page > 1 ? (
          <li>
            <Link
              to="/"
              search={(previous) => ({ ...previous, page: page - 1 })}
              hash="catalogo"
              aria-label="Página anterior"
              className={cn(ITEM_CLASS, 'hover:text-orange')}
            >
              <ChevronLeft className="size-5" />
            </Link>
          </li>
        ) : null}

        {pageWindow(page, totalPages).map((item) =>
          typeof item === 'string' ? (
            <li key={item} aria-hidden="true" className={ITEM_CLASS}>
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                to="/"
                search={(previous) => ({ ...previous, page: item })}
                hash="catalogo"
                aria-label={`Página ${item.toString()}`}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  ITEM_CLASS,
                  item === page
                    ? 'border-orange-detail bg-primary font-bold text-primary-foreground'
                    : 'hover:text-orange',
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}

        {page < totalPages ? (
          <li>
            <Link
              to="/"
              search={(previous) => ({ ...previous, page: page + 1 })}
              hash="catalogo"
              aria-label="Próxima página"
              className={cn(ITEM_CLASS, 'hover:text-orange')}
            >
              <ChevronRight className="size-5" />
            </Link>
          </li>
        ) : null}
      </ul>
    </nav>
  )
}
