import { useEffect, useReducer } from 'react'
import type { Item } from '@shared/catalog.schema'
import { useStore } from '../store'

const LOGOS = import.meta.glob<string>('../../../../catalog/icons/*.svg', {
  eager: true,
  query: '?url',
  import: 'default'
})
const logo = (file: string): string | undefined => LOGOS[`../../../../catalog/icons/${file}`]

/** By app path, so a row that comes back from a search has its icon at once. */
const appIcons = new Map<string, string | null>()

/** The installed app's own icon, else a bundled logo, else the first letter. */
export function ItemIcon({
  item,
  appPath
}: {
  item: Pick<Item, 'id' | 'name' | 'icon'>
  appPath?: string
}) {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const own = appPath && appIcons.get(appPath)

  useEffect(() => {
    if (!appPath || appIcons.has(appPath)) return
    let current = true
    void window.api
      .appIcon(item.id)
      .catch(() => null)
      .then((url) => {
        appIcons.set(appPath, url)
        if (current) redraw()
      })
    return () => {
      current = false
    }
  }, [item.id, appPath])

  // App icons carry their own margin, so they fill the 32 px box and the others don't.
  if (own) return <img src={own} alt="" draggable={false} className="size-8" />

  const light = item.icon && logo(item.icon)
  if (light) {
    const dark = logo(item.icon!.replace('.svg', '-dark.svg'))
    const look = 'size-7 object-contain'
    return (
      <>
        <img src={light} alt="" draggable={false} className={dark ? `${look} dark:hidden` : look} />
        {dark && (
          <img src={dark} alt="" draggable={false} className={`${look} hidden dark:block`} />
        )}
      </>
    )
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-7 place-items-center rounded-[7px] bg-secondary text-[14px] font-semibold text-muted-foreground"
    >
      {item.name[0]!.toUpperCase()}
    </span>
  )
}

/** The same icon in a list in a form, at 18 px unless another zoom is given. */
export function SmallIcon({
  item,
  className = '[zoom:0.5625]'
}: {
  item: Item
  className?: string
}) {
  const path = useStore((s) => s.statuses[item.id]?.path)
  return (
    <span className={`grid size-8 flex-none place-items-center ${className}`}>
      <ItemIcon item={item} appPath={path?.endsWith('.app') ? path : undefined} />
    </span>
  )
}
