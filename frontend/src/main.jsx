import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ShortlyApp from './ShortlyApp.jsx'
import './globals.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ShortlyApp />
  </StrictMode>,
)
