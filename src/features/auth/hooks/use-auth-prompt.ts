import { authDialog, type AuthMode } from '../auth-dialog-store'

type PromptOptions = {
  mode?: AuthMode
  /** Destino depois de entrar (se omitido, o usuário continua onde está). */
  redirect?: string
  expired?: boolean
}

/**
 * Pede o login/cadastro: abre o MODAL sobre a página atual (cobre a tela no mobile). É o único
 * caminho para autenticar: botão Entrar, coração de favoritos, "Conectar e finalizar",
 * rota privada e sessão expirada passam por aqui.
 */
export function useAuthPrompt(): (options?: PromptOptions) => void {
  return (options: PromptOptions = {}) => {
    authDialog.open(options)
  }
}
