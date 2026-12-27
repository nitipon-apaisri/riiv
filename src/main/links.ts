import type { Item } from '../shared/catalog.schema'
import type { Links } from '../shared/link'

/** `main` holds released code only, so this is the manual of the latest release. */
export const MANUAL = 'https://github.com/nitipon-apaisri/mac-in-time/blob/main/docs/MANUAL.md'

export const LINK_ERROR = 'Enter a web address, such as https://example.com'

/** The full address if `text` is a web address, else null. Runs on every save and every open. */
export function webAddress(text: string): string | null {
  const typed = text.trim()
  // The URL parser drops line breaks and tabs, so "java\nscript:" has to be caught here.
  if (/[\s\p{Cc}]/u.test(typed)) return null
  // "example.com:8080" has a port, not a scheme.
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(typed) && !/^[^/:]+:\d+(\/|$)/.test(typed)
  const full = hasScheme ? typed : `https://${typed}`
  if (!URL.canParse(full)) return null
  const url = new URL(full)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  // A name before an @ is a login, or a trick to look like another site.
  if (url.username || url.password) return null
  return /[^.]\.[^.]/.test(url.hostname) ? url.href : null
}

/**
 * The links after one change, or null if `text` isn't a web address. Empty text clears the link.
 * The list's own link is not kept as a change.
 */
export function changeLink(
  links: Links,
  item: Pick<Item, 'id' | 'url'>,
  text: string
): Links | null {
  const rest = { ...links }
  delete rest[item.id]
  const link = text.trim() && webAddress(text)
  if (link === null) return null
  const own = item.url && webAddress(item.url)
  return link === own ? rest : { ...rest, [item.id]: link }
}
