export default function Home() {
  return (
    <main style={{ minHeight: '100vh', background: '#050505', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ textAlign: 'center', padding: '0 24px' }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#39FF14', marginBottom: 12 }}>🚛 Warp Email Quotes</div>
        <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 16, maxWidth: 400, lineHeight: 1.6 }}>
          Forward any freight request to <strong style={{ color: '#fff' }}>quote@email.warp-ltl.com</strong> and get an instant quote back in seconds.
        </div>
      </div>
    </main>
  )
}
