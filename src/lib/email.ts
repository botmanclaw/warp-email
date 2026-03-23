import sgMail from '@sendgrid/mail'

sgMail.setApiKey(process.env.SENDGRID_API_KEY!)

const FROM = 'quote@email.warp-ltl.com'
const FROM_NAME = 'Warp Freight'
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://warp-email.vercel.app'

export async function sendQuoteReply(params: {
  to: string
  toName: string
  originalSubject: string
  quoteId: string
  amount: number
  currency: string
  transitDays: number | null
  pickupDate: string
  originZip: string
  destZip: string
  commodity: string | null
}) {
  const { to, toName, originalSubject, quoteId, amount, currency, transitDays, pickupDate, originZip, destZip, commodity } = params
  const bookUrl = `${BASE_URL}/confirm?quote_id=${encodeURIComponent(quoteId)}&to=${encodeURIComponent(to)}&origin=${originZip}&dest=${destZip}`
  const estDate = getEstDeliveryDate(pickupDate, transitDays)

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
  .card { background: #fff; border-radius: 12px; max-width: 520px; margin: 0 auto; overflow: hidden; }
  .header { background: #050505; padding: 24px 28px; }
  .logo { color: #39FF14; font-size: 18px; font-weight: 800; letter-spacing: -0.02em; }
  .body { padding: 28px; }
  .amount { font-size: 36px; font-weight: 800; color: #111; margin: 4px 0; }
  .label { font-size: 12px; color: #999; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; }
  .meta { display: flex; gap: 24px; margin: 20px 0; padding: 16px; background: #f9f9f9; border-radius: 8px; }
  .meta-item { }
  .meta-val { font-size: 15px; font-weight: 600; color: #111; }
  .cta { display: block; background: #050505; color: #39FF14 !important; text-decoration: none; text-align: center; padding: 14px 24px; border-radius: 8px; font-weight: 700; font-size: 15px; margin: 24px 0 12px; }
  .footer { font-size: 12px; color: #aaa; text-align: center; padding: 0 28px 24px; }
  .route { font-size: 22px; font-weight: 700; color: #111; margin: 0 0 4px; }
</style></head>
<body>
<div class="card">
  <div class="header">
    <div class="logo">🚛 Warp Freight</div>
  </div>
  <div class="body">
    <p style="color:#666;font-size:14px;margin:0 0 16px;">Here's your instant quote${toName ? ', ' + toName.split(' ')[0] : ''}:</p>
    <div class="route">${originZip} → ${destZip}</div>
    ${commodity ? `<div style="color:#999;font-size:13px;margin-bottom:16px;">${commodity}</div>` : ''}
    <div class="label">Total Price</div>
    <div class="amount">$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size:16px;font-weight:400;color:#999;">${currency}</span></div>
    <div class="meta">
      <div class="meta-item">
        <div class="label">Pickup Date</div>
        <div class="meta-val">${formatDate(pickupDate)}</div>
      </div>
      ${transitDays ? `<div class="meta-item"><div class="label">Est. Delivery</div><div class="meta-val">${estDate}</div></div>` : ''}
      ${transitDays ? `<div class="meta-item"><div class="label">Transit Time</div><div class="meta-val">${transitDays} day${transitDays !== 1 ? 's' : ''}</div></div>` : ''}
    </div>
    <a href="${bookUrl}" class="cta">Book This Shipment →</a>
    <p style="color:#aaa;font-size:12px;text-align:center;margin:0;">Quote valid for 4 hours · Quote ID: ${quoteId}</p>
  </div>
  <div class="footer">
    Powered by <a href="https://wearewarp.com" style="color:#aaa;">Warp</a> · 
    Questions? Reply to this email.
  </div>
</div>
</body>
</html>`

  await sgMail.send({
    to,
    from: { email: FROM, name: FROM_NAME },
    subject: `Re: ${originalSubject} — Warp Quote: $${amount.toFixed(2)}`,
    html,
    text: `Warp Freight Quote\n\n${originZip} → ${destZip}\nPrice: $${amount.toFixed(2)} ${currency}\nPickup: ${formatDate(pickupDate)}${transitDays ? `\nEst. Delivery: ${estDate}` : ''}\n\nBook here: ${bookUrl}\n\nQuote ID: ${quoteId} (valid 4 hours)`,
  })
}

export async function sendMissingInfoReply(params: {
  to: string
  originalSubject: string
  missingFields: string[]
}) {
  const fields = params.missingFields.join(', ')
  await sgMail.send({
    to: params.to,
    from: { email: FROM, name: FROM_NAME },
    subject: `Re: ${params.originalSubject} — Need a few more details`,
    html: `<p>Hi,</p><p>Thanks for reaching out to Warp! I just need a few more details to give you an instant quote:</p><ul>${params.missingFields.map(f => `<li><strong>${f}</strong></li>`).join('')}</ul><p>Reply with those and I'll get you a quote right away.</p><p>— Warp Freight</p>`,
    text: `Hi,\n\nThanks for reaching out! I need a few more details:\n${fields}\n\nReply with those and I'll get you a quote immediately.\n\n— Warp Freight`,
  })
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

function getEstDeliveryDate(pickupDate: string, transitDays: number | null) {
  if (!transitDays) return 'TBD'
  const d = new Date(pickupDate + 'T12:00:00')
  d.setDate(d.getDate() + transitDays)
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1)
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}
