import { useLayoutEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

// O script do index.html usa a mesma chave e a mesma regra.
const storageKey = 'theme'

function initialTheme(): Theme {
  const saved = localStorage.getItem(storageKey)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Aplica o tema enquanto a área está aberta; as páginas públicas são sempre claras. */
export function useTheme() {
  const [theme, setTheme] = useState(initialTheme)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    return () => {
      delete document.documentElement.dataset.theme
    }
  }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(storageKey, next)
    setTheme(next)
  }

  return { theme, toggleTheme }
}
