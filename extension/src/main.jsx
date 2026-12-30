import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Apply cached theme synchronously before first paint to prevent light/dark flash
try {
  const cachedTheme = localStorage.getItem('doomy_theme');
  if (cachedTheme === 'dark' || cachedTheme === 'light') {
    document.documentElement.setAttribute('data-theme', cachedTheme);
  }
} catch {
  // Ignore storage restrictions
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
