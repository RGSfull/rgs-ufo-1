import './globals.css'
import './rg-theme.css'
import type { ReactNode } from 'react'
import Providers from './providers'
import ThemeController from '@/app/components/ThemeController'// Pokud používáš parallax efekt, odkomentuj následující řádek a vlož komponentu do body
// import ParallaxFx from '@/components/ParallaxFx'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="cs">
      <body className="rg-bg">
        <Providers>
          <ThemeController />
          {children}
        </Providers>
      </body>
    </html>
  )
}