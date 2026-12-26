import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { connect, useStore } from './store'

// The system setting and the theme switch both arrive here: main sets the app's theme, and
// Chromium follows it.
const dark = matchMedia('(prefers-color-scheme: dark)')
function applyLook(): void {
  const { look } = useStore.getState()
  const { dataset, style } = document.documentElement
  const theme = dark.matches ? 'dark' : 'light'
  dataset['theme'] = theme
  dataset['tone'] = look[theme]
  // The window itself is see-through, so the page's background decides how much shows.
  style.setProperty('--opacity', `${look.opacity}%`)
  dataset['glass'] = String(look.opacity < 100)
}
applyLook()
dark.addEventListener('change', applyLook)
useStore.subscribe(applyLook)

void connect()
createRoot(document.getElementById('root')!).render(<App />)
