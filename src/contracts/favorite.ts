import { z } from 'zod'

import { Id } from './common'

export const FavoritesSchema = z.object({ nftIds: z.array(Id) })
export type Favorites = z.infer<typeof FavoritesSchema>
