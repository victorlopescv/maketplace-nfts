const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp']
const MAX_FILE_BYTES = 5 * 1024 * 1024
const SIZE = 256
/** O servidor aceita até ~280 KB de data URL; tentamos qualidades decrescentes até caber. */
const MAX_DATA_URL = 270_000
const QUALITIES = [0.85, 0.7, 0.5]

export class AvatarError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AvatarError'
  }
}

/**
 * Prepara o avatar no cliente: valida tipo e tamanho, DECODIFICA de verdade (`createImageBitmap`
 * falha em arquivo que não é imagem), recorta em quadrado, reduz para 256×256 e gera WebP.
 * Nada além disso vai ao servidor.
 */
export async function prepareAvatar(file: File): Promise<string> {
  if (!ACCEPTED.includes(file.type)) throw new AvatarError('Use uma imagem PNG, JPEG ou WebP.')
  if (file.size > MAX_FILE_BYTES) throw new AvatarError('A imagem deve ter no máximo 5 MB.')

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new AvatarError('Este arquivo não é uma imagem válida.')
  }

  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new AvatarError('Não foi possível processar a imagem neste navegador.')
  const side = Math.min(bitmap.width, bitmap.height)
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  )
  bitmap.close()

  for (const quality of QUALITIES) {
    const dataUrl = canvas.toDataURL('image/webp', quality)
    if (dataUrl.length <= MAX_DATA_URL) return dataUrl
  }
  throw new AvatarError('Não foi possível reduzir a imagem o bastante. Tente outra.')
}
