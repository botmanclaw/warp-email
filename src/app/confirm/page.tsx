'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

function ConfirmContent() {
  const params   = useSearchParams()
  const quoteId  = params.get('quote_id') || ''
  const to       = params.get('to')        || ''
  const origin   = params.get('origin')   || ''
  const dest     = params.get('dest')     || ''
  const [step, setStep]       = useState<'form' | 'booked' | 'error'>('form')
  const [loading, setLoading] = useState(false)
  const [tracking, setTracking] = useState('')
  const [form, setForm] = useState({
    contact_name: '', phone: '', email: to,
    origin_street: '', origin_city: '', origin_state: '',
    dest_street: '', dest_city: '', dest_state: '',
    commodity: 'Freight',
  })

  async function handleBook(e: React.FormEvent) {
    e.preventDefault(); setLoading(true)
    const res = await fetch('/api/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quote_id: quoteId, origin_zip: origin, dest_zip: dest, ...form }),
    })
    const data = await res.json()
    if (data.tracking_number) { setTracking(data.tracking_number); setStep('booked') }
    else { setStep('error') }
    setLoading(false)
  }

  const f = (key: keyof typeof form, label: string, placeholder = '') => (
    <div key={key}>
      <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: 600, marginBottom: 5, textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>{label}</label>
      <input value={form[key]} onChange={e => setForm(p => ({...p, [key]: e.target.value}))} placeholder={placeholder}
        style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, padding: '10px 12px', color: '#fff', fontSize: 14, outline: 'none', boxSizing: 'border-box' as const }} />
    </div>
  )

  return (
    <main style={{ minHeight: '100vh', background: '#050505', fontFamily: 'system-ui, sans-serif', padding: '48px 24px' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ fontSize: 22, fontWeight: 800, color: '#39FF14', marginBottom: 4 }}>🚛 Book Your Shipment</div>
        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 14, marginBottom: 32 }}>{origin} → {dest}</div>

        {step === 'form' && (
          <form onSubmit={handleBook} style={{ display: 'flex', flexDirection: 'column' as const, gap: 14 }}>
            <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, textTransform: 'uppercase' as const, letterSpacing: '0.06em', fontWeight: 600 }}>Contact</div>
            {f('contact_name', 'Your Name', 'John Smith')}
            {f('phone', 'Phone', '312-555-0000')}
            {f('email', 'Email', 'john@company.com')}
            <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, textTransform: 'uppercase' as const, letterSpacing: '0.06em', fontWeight: 600, marginTop: 8 }}>Pickup Address</div>
            {f('origin_street', 'Street', '125 S Clark St')}
            {f('origin_city',   'City',   'Chicago')}
            {f('origin_state',  'State',  'IL')}
            <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, textTransform: 'uppercase' as const, letterSpacing: '0.06em', fontWeight: 600, marginTop: 8 }}>Delivery Address</div>
            {f('dest_street', 'Street', '6037 Barton Ave')}
            {f('dest_city',   'City',   'Los Angeles')}
            {f('dest_state',  'State',  'CA')}
            <button type="submit" disabled={loading}
              style={{ background: '#39FF14', color: '#050505', border: 'none', borderRadius: 8, padding: '14px', fontSize: 15, fontWeight: 800, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1, marginTop: 8 }}>
              {loading ? 'Booking…' : 'Confirm Booking →'}
            </button>
          </form>
        )}

        {step === 'booked' && (
          <div style={{ textAlign: 'center' as const }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Shipment Booked!</div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 20 }}>Warp will be in touch with pickup confirmation.</div>
            <div style={{ background: 'rgba(57,255,20,0.08)', border: '1px solid rgba(57,255,20,0.2)', borderRadius: 10, padding: '14px 20px' }}>
              <div style={{ fontSize: 11, color: '#39FF14', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '0.06em', marginBottom: 4 }}>Tracking Number</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', fontFamily: 'monospace' }}>{tracking}</div>
            </div>
          </div>
        )}

        {step === 'error' && (
          <div style={{ color: '#ff4444', textAlign: 'center' as const }}>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Booking failed</div>
            <div style={{ fontSize: 14 }}>Please reply to the quote email and a Warp specialist will assist you.</div>
          </div>
        )}
      </div>
    </main>
  )
}

export default function ConfirmPage() {
  return <Suspense><ConfirmContent /></Suspense>
}
