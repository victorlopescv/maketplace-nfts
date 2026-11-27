import { Button } from '@/components/ui/button'

/** "Ou continue com": desabilitado e honesto (login social não existe na demonstração). */
export function SocialLogins() {
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-5">
      <p className="text-center text-muted-foreground">Ou continue com</p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" disabled>
          Google
        </Button>
        <Button variant="outline" disabled>
          Facebook
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Login social indisponível na demonstração.
      </p>
    </div>
  )
}
