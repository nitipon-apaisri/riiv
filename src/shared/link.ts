import type { Item } from './catalog.schema'

/** The user's changes only, by item ID. An empty string means the user cleared the link. */
export type Links = Record<string, string>

export const linkOf = (item: Pick<Item, 'id' | 'url'>, links: Links): string =>
  links[item.id] ?? item.url
