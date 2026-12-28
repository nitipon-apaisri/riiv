import { flushSync } from 'react-dom'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TIMING = { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' }

const pieces = () => document.querySelectorAll<HTMLElement>('main [data-glide]')

/**
 * Makes a change to the list, then lets every row and heading slide from where it was to where it
 * is now. They are in place from the start and only drawn elsewhere, so no click has to wait.
 */
export function glide(change: () => void): void {
  if (calm.matches) return change()
  const before = new Map<string, DOMRect>()
  for (const piece of pieces()) before.set(piece.dataset['glide']!, piece.getBoundingClientRect())
  flushSync(change)
  // Everything is measured before anything is animated, so the browser lays the page out once. A row
  // that is still sliding goes on from where it was drawn, measured above.
  const after = [...pieces()]
  // All are found before any is cancelled, or the browser restyles the page once for every row.
  for (const animation of after.flatMap((piece) => piece.getAnimations())) animation.cancel()
  const places = after.map((piece) => piece.getBoundingClientRect())
  after.forEach((piece, index) => {
    const was = before.get(piece.dataset['glide']!)
    const now = places[index]!
    if (!was) {
      piece.animate([{ opacity: 0 }, { opacity: 1 }], TIMING)
    } else if (was.x !== now.x || was.y !== now.y) {
      const from = `translate(${was.x - now.x}px, ${was.y - now.y}px)`
      piece.animate([{ transform: from }, { transform: 'none' }], TIMING)
    }
  })
}
