import { Toaster as Sonner, type ToasterProps } from 'sonner'

/** Toaster (sonner) com as cores do Kurio. Tem `aria-live` próprio: leitores de tela anunciam. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-center"
      toastOptions={{
        classNames: {
          toast: '!bg-card !text-foreground !border-border !font-sans',
          description: '!text-muted-foreground',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
