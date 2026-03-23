import { NextRequest, NextResponse } from 'next/server'
import { nextBusinessDay } from '@/lib/warp'

const WARP = 'https://gw.wearewarp.com/api/v1'

export async function POST(req: NextRequest) {
  const b = await req.json()
  const { quote_id, origin_zip, dest_zip, contact_name, phone, email,
          origin_street, origin_city, origin_state,
          dest_street, dest_city, dest_state, commodity } = b

  if (!quote_id || !origin_zip || !dest_zip) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const pickupDate   = nextBusinessDay()
  const deliveryDateObj = new Date(pickupDate)
  deliveryDateObj.setDate(deliveryDateObj.getDate() + 3)
  while (deliveryDateObj.getDay() === 0 || deliveryDateObj.getDay() === 6) deliveryDateObj.setDate(deliveryDateObj.getDate() + 1)
  const deliveryDate = deliveryDateObj.toISOString().split('T')[0]

  try {
    const res = await fetch(`${WARP}/freights/booking`, {
      method: 'POST',
      headers: { apikey: process.env.WARP_API_KEY!, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quoteId: quote_id,
        pickupInfo: {
          locationName: 'Shipper', contactName: contact_name || 'Shipper',
          contactPhone: phone || '0000000000', contactEmail: email,
          address: { street: origin_street || '1 Main St', city: origin_city || '', state: origin_state || '', zipcode: origin_zip },
          windowTime: { from: `${pickupDate}T08:00:00`, to: `${pickupDate}T16:00:00` },
        },
        deliveryInfo: {
          locationName: contact_name || 'Consignee', contactName: contact_name || 'Consignee',
          contactPhone: phone || '0000000000', contactEmail: email,
          address: { street: dest_street || '1 Main St', city: dest_city || '', state: dest_state || '', zipcode: dest_zip },
          windowTime: { from: `${deliveryDate}T08:00:00`, to: `${deliveryDate}T20:00:00` },
        },
        listItems: [{
          name: commodity || 'Freight', packaging: 'PALLET',
          quantity: 1, totalWeight: 500, weightUnit: 'lbs',
          length: 48, width: 40, height: 48, sizeUnit: 'IN', stackable: false,
        }],
        refNum: `EMAIL-${Date.now()}`,
      }),
    })
    const data = await res.json()
    const tracking = data.shipmentNumber ?? data.trackingNumber
    if (!tracking) return NextResponse.json({ error: 'Booking failed', raw: data }, { status: 500 })
    return NextResponse.json({ ok: true, tracking_number: tracking })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
