import { startTransition, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Static head defaults are for bots without JS; pages render their own via <Seo>.
document.querySelectorAll('head [data-default]').forEach((el) => el.remove())

// As a transition, React leaves the boot screen in index.html up until the first page's code has loaded.
startTransition(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
