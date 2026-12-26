/** Line icons from docs/ui-boards/App.dc.html. */
const PATHS = {
  search: 'M7 2.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M10.5 10.5L14 14',
  installed: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M5 8.2l2.1 2.1L11 6',
  missing: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13',
  checking: 'M14.5 8A6.5 6.5 0 1 1 8 1.5',
  error: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M8 4.8v3.8M8 11.1v.1',
  list: 'M2.5 5l1.3 1.3L6 4M2.5 12l1.3 1.3L6 11M9 5.2h6.5M9 12.2h6.5',
  refresh: 'M15 9a6 6 0 1 1-1.8-4.3L15 6.5M15 3v3.5h-3.5',
  sun: 'M9 5.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8M9 1.5v1.2M9 15.3v1.2M1.5 9h1.2M15.3 9h1.2M3.7 3.7l.8.8M13.5 13.5l.8.8M3.7 14.3l.8-.8M13.5 4.5l.8-.8',
  moon: 'M15 10.7A6.5 6.5 0 1 1 7.3 3a5.2 5.2 0 0 0 7.7 7.7z'
}

type Props = {
  name: keyof typeof PATHS
  size?: 16 | 18
  strokeWidth?: number
  className?: string
}

export function Icon({ name, size = 16, strokeWidth = 1.5, className = '' }: Props) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-none ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
