import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { connect, useStore } from './store'

// The system setting and the theme switch both arrive here: main sets the app's theme, and
// Chromium follows it.
const dark = matchMedia('(prefers-color-scheme: dark)')
const applyTheme = (): void => {
  document.documentElement.dataset['theme'] = dark.matches ? 'dark' : 'light'
}
applyTheme()
dark.addEventListener('change', applyTheme)

// The window itself is see-through, so the page's background decides how much shows.
useStore.subscribe(({ look }) => {
  const { dataset, style } = document.documentElement
  style.setProperty('--opacity', `${look.opacity}%`)
  dataset['glass'] = String(look.opacity < 100)
})

void connect()
createRoot(document.getElementById('root')!).render(<App />)
