/** Line icons from docs/ui-boards/App.dc.html. */
const PATHS = {
  search: 'M7 2.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M10.5 10.5L14 14',
  checking: 'M14.5 8A6.5 6.5 0 1 1 8 1.5',
  error: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M8 4.8v3.8M8 11.1v.1',
  /** A bare exclamation mark, for on top of a logo. */
  alert: 'M8 2.5V9M8 13.2v.1',
  open: 'M9.5 2.5h4v4M13.5 2.5L7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3',
  plus: 'M8 3v10M3 8h10',
  appearance: 'M8 2a6 6 0 1 0 0 12a6 6 0 1 0 0-12M8 2v12M8 5h5.2M8 8h6M8 11h5.2',
  window:
    'M3.5 3h9a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-9a1.5 1.5 0 0 1-1.5-1.5v-7a1.5 1.5 0 0 1 1.5-1.5M2 6.2h12',
  backup: 'M5 13V3M2.5 5.5L5 3l2.5 2.5M11 3v10M8.5 10.5L11 13l2.5-2.5',
  news: 'M3.5 2.5h9v11h-9zM5.8 5.5h4.4M5.8 8h4.4M5.8 10.5h2.4',
  close: 'M4 4l8 8M12 4l-8 8',
  /** The opposite of `manual`, which is also the icon for an import. */
  export: 'M8 9.5v-7M5 5.5l3-3 3 3M2.8 10.8v1.5A1.2 1.2 0 0 0 4 13.5h8a1.2 1.2 0 0 0 1.2-1.2v-1.5',
  add: 'M9 3.5v11M3.5 9h11',
  chevron: 'M4.5 6.5L8 10l3.5-3.5',
  hide: 'M2.5 2.5l11 11M6.6 4.2A6.6 6.6 0 0 1 8 4c3.6 0 5.8 2.9 6.5 4a11 11 0 0 1-1.8 2.2M10.9 11.4A6.4 6.4 0 0 1 8 12c-3.6 0-5.8-2.9-6.5-4a11 11 0 0 1 3-3M6.7 6.7a1.9 1.9 0 0 0 2.6 2.6',
  show: 'M1.5 8C2.2 6.9 4.4 4 8 4s5.8 2.9 6.5 4c-.7 1.1-2.9 4-6.5 4S2.2 9.1 1.5 8zM8 6.1a1.9 1.9 0 1 0 0 3.8a1.9 1.9 0 1 0 0-3.8',
  trash:
    'M2.5 4.5h11M6 4.5V3a.8.8 0 0 1 .8-.8h2.4a.8.8 0 0 1 .8.8v1.5M4 4.5l.6 8.2a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.2M6.7 7.2V11M9.3 7.2V11',
  pencil: 'M10.8 2.9l2.3 2.3L5.5 12.8l-3 .7.7-3zM9.2 4.5l2.3 2.3',
  list: 'M2.5 5l1.3 1.3L6 4M2.5 12l1.3 1.3L6 11M9 5.2h6.5M9 12.2h6.5',
  more: 'M3.5 8h.1M8 8h.1M12.5 8h.1',
  // The layouts of the list.
  rows: 'M2 4.2h.1M2 8h.1M2 11.8h.1M5.5 4.2H14M5.5 8H14M5.5 11.8H14',
  cards: 'M2 2.5h5v4.5H2zM9 2.5h5v4.5H9zM2 9h5v4.5H2zM9 9h5v4.5H9z',
  dots: 'M3 3h.1M8 3h.1M13 3h.1M3 8h.1M8 8h.1M13 8h.1M3 13h.1M8 13h.1M13 13h.1',
  table: 'M2 3h12v10H2zM2 6.4h12M2 9.7h12M7 3v10',
  refresh: 'M15 9a6 6 0 1 1-1.8-4.3L15 6.5M15 3v3.5h-3.5',
  sort: 'M3 5h12M3 9h8M3 13h4',
  settings:
    'M2.5 5.5h6M12.5 5.5h3M2.5 12.5h3M9.5 12.5h6M10.5 3.5a2 2 0 1 0 0 4a2 2 0 1 0 0-4M7.5 10.5a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  sun: 'M9 5.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8M9 1.5v1.2M9 15.3v1.2M1.5 9h1.2M15.3 9h1.2M3.7 3.7l.8.8M13.5 13.5l.8.8M3.7 14.3l.8-.8M13.5 4.5l.8-.8',
  moon: 'M15 10.7A6.5 6.5 0 1 1 7.3 3a5.2 5.2 0 0 0 7.7 7.7z',
  terminal: 'M3.5 5l4 4-4 4M9.5 13.2h5',
  minus: 'M3.5 8h9',
  // The menu of the round button.
  app: 'M5 2.5h6A2.5 2.5 0 0 1 13.5 5v6a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 11V5A2.5 2.5 0 0 1 5 2.5M8 5.7v4.6M5.7 8h4.6',
  category:
    'M2 4.5a1 1 0 0 1 1-1h3.2l1.5 1.8H13a1 1 0 0 1 1 1v5.7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1zM8 7.4v3.4M6.3 9.1h3.4',
  guide:
    'M9 4.8C7.6 3.7 5.6 3.3 2.8 3.4v10.4c2.8-.1 4.8.3 6.2 1.4 1.4-1.1 3.4-1.5 6.2-1.4V3.4C12.4 3.3 10.4 3.7 9 4.8zM9 4.8v10.4',
  // Where an app came from. The names are those of `Status['source']`.
  homebrew:
    'M4 6.2h6.2v6.3A1.2 1.2 0 0 1 9 13.7H5.2A1.2 1.2 0 0 1 4 12.5zM10.2 7.6h1.3a1.3 1.3 0 0 1 1.3 1.3v1.4a1.3 1.3 0 0 1-1.3 1.3h-1.3M4 6.2A1.7 1.7 0 0 1 4.6 3a2.7 2.7 0 0 1 4.8-.2A1.8 1.8 0 0 1 10.2 6.2',
  appstore: 'M3.5 5.5h9l.7 8H2.8zM5.7 7.5V4.8a2.3 2.3 0 0 1 4.6 0v2.7',
  manual: 'M8 2.5v7M5 6.8l3 3 3-3M2.8 10.8v1.5A1.2 1.2 0 0 0 4 13.5h8a1.2 1.2 0 0 0 1.2-1.2v-1.5',
  /** A Mac, not Apple's logo. */
  system: 'M4 3.5h8a.8.8 0 0 1 .8.8v5.7H3.2V4.3a.8.8 0 0 1 .8-.8M1.5 12.5h13'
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
