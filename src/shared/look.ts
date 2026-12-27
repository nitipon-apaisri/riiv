import { z } from 'zod'

export const ZOOMS = [80, 90, 100, 110, 125, 150] as const
export const MIN_OPACITY = 50
export const MAX_BLUR = 64
/** From the design. Seen only once the opacity is lowered. */
export const DEFAULT_BLUR = 49

/** The window's background in each theme. Their colors are in the renderer's index.css. */
export const LIGHT_TONES = ['cream', 'white'] as const
export const DARK_TONES = ['graphite', 'charcoal', 'midnight', 'pine', 'black', 'brown'] as const
export const ICONS = [
  'cream',
  'graphite',
  'amber',
  'orange',
  'brown',
  'overlap',
  'eclipse',
  'three-circles',
  'two-squares'
] as const
export type AppIcon = (typeof ICONS)[number]
/** In docs/app-icon. Cream is the app's own icon. */
export const iconFile = (icon: AppIcon): string =>
  icon === 'cream' ? 'icon.png' : `variants/${icon}.png`

/** How apps are shown inside a category. "mine" is the user's own order. */
export const SORTS = ['mine', 'name', 'missing'] as const
export type Sort = (typeof SORTS)[number]

/** How the list is drawn. */
export const LAYOUTS = ['list', 'cards', 'icon-grid', 'table'] as const
export type Layout = (typeof LAYOUTS)[number]

export const lookSchema = z.strictObject({
  theme: z.enum(['system', 'light', 'dark']),
  /** The background while the theme is light, and while it is dark. */
  light: z.enum(LIGHT_TONES),
  dark: z.enum(DARK_TONES),
  /** In the Dock, while the app runs. */
  icon: z.enum(ICONS),
  /** Of the window's background, in percent. The text stays solid. */
  opacity: z.int().min(MIN_OPACITY).max(100),
  /** Radius of the blur behind the window. */
  blur: z.int().min(0).max(MAX_BLUR),
  zoom: z.literal(ZOOMS),
  sort: z.enum(SORTS),
  layout: z.enum(LAYOUTS),
  /** On a row of the list: where an app came from, and its status on the logo. */
  badges: z.boolean(),
  marks: z.boolean(),
  /** IDs of the categories that are folded. */
  collapsed: z.array(z.string())
})
export type Look = z.infer<typeof lookSchema>
/** Only the look, out of everything that is saved. */
export const lookOf = (saved: Look): Look => lookSchema.strip().parse(saved)
