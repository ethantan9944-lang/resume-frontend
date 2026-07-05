import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Job Auto-Bidding SaaS',
  description: 'Automated job application tool',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}

