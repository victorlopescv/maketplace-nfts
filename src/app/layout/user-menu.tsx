import { Link } from '@tanstack/react-router'
import { ChevronDown, LogOut, User, Wallet } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLogout } from '@/features/auth'

const ITEM_CLASS = 'min-h-11 cursor-pointer rounded-lg px-3 py-0'
const ICON_CLASS = 'size-4 text-current'

type UserMenuProps = { name: string; avatarUrl: string | null }

/** Menu da conta (DropdownMenu do shadcn/ui sobre o Radix: teclado, foco e Esc de graça). Só no desktop. */
export function UserMenu({ name, avatarUrl }: UserMenuProps) {
  const logout = useLogout()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="ml-2 hidden lg:inline-flex"
          aria-label={`Conta de ${name}`}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              width={24}
              height={24}
              className="size-6 rounded-full object-cover"
            />
          ) : (
            <User />
          )}
          <span className="max-w-32 truncate">{name}</span>
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="min-w-52 rounded-xl border-border bg-card text-card-foreground shadow-lg"
      >
        <DropdownMenuItem asChild className={ITEM_CLASS}>
          <Link to="/conta/perfil">
            <User className={ICON_CLASS} />
            Meu perfil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={ITEM_CLASS}>
          <Link to="/conta/carteiras">
            <Wallet className={ICON_CLASS} />
            Carteiras
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className={ITEM_CLASS}
          onSelect={() => {
            logout.mutate()
          }}
        >
          <LogOut className={ICON_CLASS} />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
