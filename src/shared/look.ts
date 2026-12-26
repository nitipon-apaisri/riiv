import { z } from 'zod'

export const ZOOMS = [80, 90, 100, 110, 125, 150] as const
export const MIN_OPACITY = 50
export const MAX_BLUR = 64
/** From the design. Seen only once the opacity is lowered. */
export const DEFAULT_BLUR = 49

export const lookSchema = z.strictObject({
  theme: z.enum(['system', 'light', 'dark']),
  /** Of the window's background, in percent. The text stays solid. */
  opacity: z.int().min(MIN_OPACITY).max(100),
  /** Radius of the blur behind the window. */
  blur: z.int().min(0).max(MAX_BLUR),
  zoom: z.literal(ZOOMS)
})
export type Look = z.infer<typeof lookSchema>
