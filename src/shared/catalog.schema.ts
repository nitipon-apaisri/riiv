import { z } from 'zod'

const names = z.array(z.string().min(1)).min(1).optional()

export const itemSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(['essentials', 'development', 'ai', 'cli', 'browsers', 'chat', 'productivity']),
  /** Official site, "" if unknown. */
  url: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]),
  /** Logo in catalog/icons. A `name-dark.svg` beside `name.svg` is used in the dark theme. */
  icon: z
    .string()
    .regex(/^[a-z0-9-]+\.svg$/)
    .optional(),
  detect: z
    .strictObject({
      brew: z
        .strictObject({ type: z.enum(['formula', 'cask']), token: z.string().min(1) })
        .optional(),
      /** GUI apps. */
      bundleIds: names,
      /** Command-line tools. */
      binaries: names,
      /** Files or folders, `~` allowed, such as "~/.nvm/nvm.sh". */
      paths: names
    })
    .refine((d) => Object.values(d).some(Boolean), 'Needs at least one check')
})

export const catalogSchema = z
  .array(itemSchema)
  .refine(
    (items) => new Set(items.map((i) => i.id)).size === items.length,
    'Item ids must be unique'
  )

export type Item = z.infer<typeof itemSchema>
