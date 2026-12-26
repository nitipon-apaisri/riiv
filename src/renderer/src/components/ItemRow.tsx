import type { Item } from '@shared/catalog.schema'
import type { Status } from '@shared/types'
import { statusLabel } from '../lib/list'
import { Icon } from './Icon'
import { ItemIcon } from './ItemIcon'

export function ItemRow({ item, status }: { item: Item; status: Status | undefined }) {
  const state = status?.state ?? 'checking'
  const appPath = status?.path?.endsWith('.app') ? status.path : undefined
  return (
    <li className="flex min-h-12 items-center gap-3.5 rounded-[9px] pr-3 pl-2.5 hover:bg-accent">
      <ItemIcon item={item} appPath={appPath} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">
          {item.name}
          {status?.version && (
            <span className="ml-2 text-[12px] font-normal text-muted-foreground">
              {status.version}
            </span>
          )}
        </span>
        <span className="truncate text-[12px] leading-4 text-muted-foreground">
          {status?.error ?? item.description}
        </span>
      </span>
      <span className="flex flex-none items-center gap-2 text-[12px] text-muted-foreground">
        {statusLabel(status)}
        <Icon
          name={state}
          strokeWidth={1.7}
          className={
            state === 'installed'
              ? 'text-ring'
              : state === 'checking'
                ? 'animate-spin text-ring motion-reduce:animate-none'
                : ''
          }
        />
      </span>
    </li>
  )
}
