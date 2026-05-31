import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '카페 운영 대시보드',
  description: 'localStorage 기반 카페 정산·분석',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen">{children}</body>
    </html>
  )
}
