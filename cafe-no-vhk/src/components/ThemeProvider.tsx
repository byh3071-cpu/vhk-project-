'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { applyTheme, getStoredTheme, resolveTheme, setStoredTheme, type Theme } from '@/lib/theme'

interface ThemeContextValue {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const initial = resolveTheme()
    setTheme(initial)
    applyTheme(initial)
    setReady(true)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'light' ? 'dark' : 'light'
      setStoredTheme(next)
      applyTheme(next)
      return next
    })
  }, [])

  if (!ready) {
    return <div className="min-h-screen bg-stone-100 dark:bg-stone-950">{children}</div>
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    const fallback = getStoredTheme() ?? 'light'
    return {
      theme: fallback,
      toggleTheme: () => {
        const next: Theme = fallback === 'light' ? 'dark' : 'light'
        setStoredTheme(next)
        applyTheme(next)
      },
    }
  }
  return ctx
}
