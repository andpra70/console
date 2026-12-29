import { createRoot } from 'react-dom/client'
import AuthenticatedConsole from './auth/AuthenticatedConsole'
import './style.css'

createRoot(document.getElementById('front-controller-console')!).render(<AuthenticatedConsole />)
