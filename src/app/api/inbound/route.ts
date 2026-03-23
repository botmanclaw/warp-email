// SendGrid Inbound Parse webhook
// Receives forwarded/new emails at quote@email.warp-ltl.com
import { NextRequest, NextResponse } from 'next/server'
import { extractShipmentDetails } from '@/lib/claude'
import { getWarpQuote } from '@/lib/warp'
import { sendQuoteReply, sendMissingInfoReply } from '@/lib/email'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  let from = '', subject = '', text = '', html = '', fromName = ''

  // SendGrid sends as multipart/form-data
  try {
    const formData = await req.formData()
    from    = (formData.get('from')    as string) || ''
    subject = (formData.get('subject') as string) || ''
    text    = (formData.get('text')    as string) || ''
    html    = (formData.get('html')    as string) || ''
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid form data' })
  }

  // Extract sender email + name
  const emailMatch = from.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/)
  const senderEmail = emailMatch ? emailMatch[0] : ''
  const nameMatch   = from.match(/^"?([^"<]+)"?\s*</)
  fromName = nameMatch ? nameMatch[1].trim() : ''

  if (!senderEmail) return NextResponse.json({ ok: false, error: 'No sender email' })

  // Strip out quoted/forwarded content for cleaner extraction
  const emailBody = (text || html.replace(/<[^>]+>/g, ' ')).slice(0, 6000)

  console.log(`[warp-email] Inbound from ${senderEmail}: ${subject}`)

  // Extract shipment details with Claude
  const details = await extractShipmentDetails(emailBody)

  // If missing critical fields, ask for them
  if (!details.originZip || !details.destZip || !details.weightLbs) {
    const missing = []
    if (!details.originZip)  missing.push('Origin ZIP code')
    if (!details.destZip)    missing.push('Destination ZIP code')
    if (!details.weightLbs)  missing.push('Total weight (lbs)')
    await sendMissingInfoReply({ to: senderEmail, originalSubject: subject, missingFields: missing })
    console.log(`[warp-email] Missing fields for ${senderEmail}: ${missing.join(', ')}`)
    return NextResponse.json({ ok: true, action: 'requested_info' })
  }

  // Get Warp quote
  const quote = await getWarpQuote({
    originZip:  details.originZip,
    destZip:    details.destZip,
    weightLbs:  details.weightLbs,
    quantity:   details.quantity || 1,
    lengthIn:   details.lengthIn || 48,
    widthIn:    details.widthIn  || 40,
    heightIn:   details.heightIn || 48,
    commodity:  details.commodity || 'Freight',
  })

  if (!quote) {
    await sendMissingInfoReply({
      to: senderEmail,
      originalSubject: subject,
      missingFields: ['We could not generate a quote for this lane. A Warp specialist will reach out shortly.'],
    })
    return NextResponse.json({ ok: true, action: 'quote_failed' })
  }

  // Send quote reply
  await sendQuoteReply({
    to:              senderEmail,
    toName:          fromName,
    originalSubject: subject,
    quoteId:         quote.quoteId,
    amount:          quote.amount,
    currency:        quote.currency,
    transitDays:     quote.transitDays,
    pickupDate:      quote.pickupDate,
    originZip:       details.originZip,
    destZip:         details.destZip,
    commodity:       details.commodity,
  })

  console.log(`[warp-email] Quote sent to ${senderEmail}: $${quote.amount} (${quote.quoteId})`)
  return NextResponse.json({ ok: true, action: 'quote_sent', amount: quote.amount })
}
