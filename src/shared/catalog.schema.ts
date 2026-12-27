import { z } from 'zod'

const names = z.array(z.string().min(1)).min(1).optional()
// No slash and no dot in front, so a name can't point outside the folders that are searched.
const commands = z
  .array(z.string().regex(/^[\w+-][\w.+-]*$/, "Enter the command's name, such as rg"))
  .min(1)
  .optional()

export const itemSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(100),
  description: z.string().max(200),
  /** ID of a category, see list.ts. */
  category: z.string().min(1),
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
      binaries: commands,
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
