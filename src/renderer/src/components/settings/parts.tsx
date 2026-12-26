import { type ComponentProps, type ReactNode } from 'react'

export function Title({ children }: { children: ReactNode }) {
  return (
    <h2 className="pb-3 text-[22px] leading-7 font-semibold tracking-[-0.015em]">{children}</h2>
  )
}

/** A setting with its control on the right. */
export function Row({
  title,
  hint,
  children
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-17 items-center justify-between gap-6 border-b border-border py-3.5">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[14px] tabular-nums">{title}</span>
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </span>
      {children}
    </div>
  )
}

export function ActionButton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className="flex h-8 flex-none items-center gap-1.5 rounded-lg bg-secondary px-3.5 font-medium"
      {...props}
    />
  )
}
