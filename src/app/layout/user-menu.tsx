import { Link } from '@tanstack/react-router'
import { ChevronDown, LogOut, User, Wallet } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'

import { Button } from '@/components/ui/button'
import { useLogout } from '@/features/auth'

const ITEM_CLASS =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 outline-none data-[highlighted]:bg-accent'

type UserMenuProps = { name: string; avatarUrl: string | null }

/** Menu da conta (Radix DropdownMenu: teclado, foco e Esc de graça). Só no desktop. */
export function UserMenu({ name, avatarUrl }: UserMenuProps) {
  const logout = useLogout()
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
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
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-52 rounded-xl border border-border bg-card p-1 text-card-foreground shadow-lg"
        >
          <DropdownMenu.Item asChild className={ITEM_CLASS}>
            <Link to="/conta/perfil">
              <User className="size-4" />
              Meu perfil
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={ITEM_CLASS}>
            <Link to="/conta/carteiras">
              <Wallet className="size-4" />
              Carteiras
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={ITEM_CLASS}
            onSelect={() => {
              logout.mutate()
            }}
          >
            <LogOut className="size-4" />
            Sair
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
