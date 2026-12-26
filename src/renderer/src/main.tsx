import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { connect } from './store'

// The system setting and the theme switch both arrive here: main sets the app's theme, and
// Chromium follows it.
const dark = matchMedia('(prefers-color-scheme: dark)')
const applyTheme = (): void => {
  document.documentElement.dataset['theme'] = dark.matches ? 'dark' : 'light'
}
applyTheme()
dark.addEventListener('change', applyTheme)

void connect()
createRoot(document.getElementById('root')!).render(<App />)
