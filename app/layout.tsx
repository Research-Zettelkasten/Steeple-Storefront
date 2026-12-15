import type { Metadata } from 'next'
import './globals.css'
import './showcase.css'
import './pricing.css'

export const metadata: Metadata = {
  title: "Steeple & Storefront | Web Design & Development in South Georgia",
  description: "Custom websites and practical web apps for churches and small businesses. Edit a sample church calendar or personalize a Bible cover in our interactive demos.",
  icons: { icon: '/favicon.svg' }
}

export default function Layout({ children }: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}
