import type { Metadata } from 'next'
import './globals.css'
import './showcase.css'
import './pricing.css'
import './feature-demos.css'

export const metadata: Metadata = {
  title: "Steeple & Storefront | Web Design & Development in South Georgia",
  description: "Custom websites and practical web apps for churches and small businesses. Try six interactive demos, from visitor planning and volunteer sign-ups to booking, product previews and homepage editing.",
  icons: { icon: '/favicon.svg' }
}

export default function Layout({ children }: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}
