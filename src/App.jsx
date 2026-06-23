import React from 'react'
import Landing from './pages/Landing.jsx'
import Builder from './pages/Builder.jsx'

export default function App() {
  const path = (() => {
    try {
      const p = window.location.pathname || '/'
      return p.length > 1 ? p.replace(/\/+$/, '') : p
    } catch {
      return '/'
    }
  })()

  if (path === '/' || path === '') return <Landing />
  if (path === '/builder' || path.startsWith('/builder/')) return <Builder />
  return <Landing />
}
