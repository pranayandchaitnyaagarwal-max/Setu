'use client'

import { SessionProvider } from 'next-auth/react'
import { ThemeProvider } from '@/lib/theme'
import { LanguageProvider } from '@/lib/language'
import AutoTranslate from '@/components/AutoTranslate'

export default function Providers({ children }) {
  return (
    <SessionProvider refetchOnWindowFocus={false} refetchInterval={0}>
      <ThemeProvider>
        <LanguageProvider>
          <AutoTranslate />
          {children}
        </LanguageProvider>
      </ThemeProvider>
    </SessionProvider>
  )
}
