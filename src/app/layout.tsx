export const metadata = { title: 'Warp Email', description: 'Instant freight quotes by email' }
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body style={{ margin: 0, padding: 0 }}>{children}</body></html>
}
