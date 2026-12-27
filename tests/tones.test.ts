import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { DARK_TONES, LIGHT_TONES, MIN_OPACITY } from '../src/shared/look'

type Color = { rgb: number[]; alpha: number }
const css = readFileSync('src/renderer/src/index.css', 'utf8')

/** The value the last of these rules gives a token, as the browser would pick it. */
function token(name: string, ...selectors: string[]): Color {
  let value = ''
  for (const selector of selectors) {
    const start = css.indexOf(`\n${selector} {`)
    expect(start, selector).toBeGreaterThan(-1)
    const rule = css.slice(start, css.indexOf('\n}', start))
    value = new RegExp(`--${name}: ([^;]+);`).exec(rule)?.[1] ?? value
  }
  const mix = /^color-mix\(in srgb, var\(--([\w-]+)\) (\d+)%, transparent\)$/.exec(value)
  if (mix) return { ...token(mix[1]!, ...selectors), alpha: Number(mix[2]) / 100 }
  const hex = /^#(..)(..)(..)$/.exec(value)
  if (hex) return { rgb: hex.slice(1).map((part) => parseInt(part, 16)), alpha: 1 }
  const [r, g, b, alpha] = value.match(/[\d.]+/g)!.map(Number)
  return { rgb: [r!, g!, b!], alpha: alpha! / 100 }
}

const over = (top: Color, below: number[], alpha = top.alpha): number[] =>
  top.rgb.map((part, i) => part * alpha + below[i]! * (1 - alpha))
function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((part) => {
    const value = part / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
function contrast(a: number[], b: number[]): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high! + 0.05) / (low! + 0.05)
}

const TONES = [
  ...LIGHT_TONES.map((tone) => ['light', tone] as const),
  ...DARK_TONES.map((tone) => ['dark', tone] as const)
]
test.each(TONES)('text can be read in %s, %s', (theme, tone) => {
  const rules = [
    ":root,\n[data-theme='dark']",
    ...(theme === 'light' ? ["[data-theme='light']"] : [])
  ]
  const plain = [...rules, `[data-tone='${tone}']`]
  const glass = [...plain, `[data-theme='${theme}'][data-glass='true']`]
  const window = token('window', ...plain)
  const seenThrough = (wallpaper: number) =>
    over(token('panel', ...glass), over(window, Array(3).fill(wallpaper), MIN_OPACITY / 100))
  /** A card in the list, on its panel. */
  const card = (panel: number[], rules = plain) => over(token('hover', ...rules), panel)
  const panel = over(token('panel', ...plain), window.rgb)
  const behind = {
    window: window.rgb,
    'card in the preview': card(window.rgb),
    popover: token('popover', ...plain).rgb,
    panel,
    card: card(panel),
    'panel over a white wallpaper': seenThrough(255),
    'panel over a black wallpaper': seenThrough(0),
    'card over a white wallpaper': card(seenThrough(255), glass),
    'card over a black wallpaper': card(seenThrough(0), glass)
  }
  for (const [place, color] of Object.entries(behind)) {
    for (const text of ['text', 'text-muted']) {
      const found = contrast(token(text, ...plain).rgb, color)
      expect.soft(found, `${text} on the ${place}`).toBeGreaterThanOrEqual(4.5)
    }
  }
  // A shape needs less than text.
  for (const [place, color] of Object.entries(behind)) {
    const found = contrast(token('installed', ...plain).rgb, color)
    expect.soft(found, `the installed dot on the ${place}`).toBeGreaterThanOrEqual(3)
  }
  const danger = token('danger', ...plain).rgb
  expect.soft(contrast(danger, behind.popover), 'red in a form').toBeGreaterThanOrEqual(4.5)
  const onDanger = contrast(token('on-danger', ...plain).rgb, danger)
  expect.soft(onDanger, 'text on a red button').toBeGreaterThanOrEqual(4.5)
})
