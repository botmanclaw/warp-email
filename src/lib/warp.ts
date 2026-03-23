const WARP = 'https://gw.wearewarp.com/api/v1'
const KEY  = () => process.env.WARP_API_KEY!

export function nextBusinessDay() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0]
}

export interface QuoteResult {
  quoteId: string
  amount: number
  currency: string
  transitDays: number | null
  pickupDate: string
}

export async function getWarpQuote(params: {
  originZip: string; destZip: string
  weightLbs: number; quantity: number
  lengthIn: number; widthIn: number; heightIn: number
  commodity?: string
}): Promise<QuoteResult | null> {
  const pickupDate = nextBusinessDay()
  try {
    const res = await fetch(`${WARP}/freights/quote`, {
      method: 'POST',
      headers: { apikey: KEY(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pickupDate,
        pickupInfo:   { zipcode: params.originZip },
        deliveryInfo: { zipcode: params.destZip },
        listItems: [{
          name:        params.commodity || 'Freight',
          packaging:   'PALLET',
          quantity:    Math.max(1, params.quantity),
          totalWeight: Math.max(1, params.weightLbs),
          weightUnit:  'lbs',
          length:      Math.max(1, params.lengthIn),
          width:       Math.max(1, params.widthIn),
          height:      Math.max(1, params.heightIn),
          sizeUnit:    'IN',
          stackable:   false,
        }],
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    if (!data?.quote_id || !data?.price?.amount) return null
    return {
      quoteId:     data.quote_id,
      amount:      Number(data.price.amount),
      currency:    data.price.currency_code || 'USD',
      transitDays: data.transit_time ?? null,
      pickupDate,
    }
  } catch { return null }
}
