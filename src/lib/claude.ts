import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface ShipmentDetails {
  originZip:   string | null
  destZip:     string | null
  weightLbs:   number | null
  quantity:    number | null
  lengthIn:    number | null
  widthIn:     number | null
  heightIn:    number | null
  commodity:   string | null
  confidence:  'high' | 'low'
  missingFields: string[]
}

export async function extractShipmentDetails(emailText: string): Promise<ShipmentDetails> {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 512,
    messages: [{
      role: 'user',
      content: `Extract freight shipment details from this email. Return ONLY valid JSON, no markdown, no explanation.

Email:
${emailText.slice(0, 4000)}

Return this exact JSON structure:
{
  "originZip": "5-digit ZIP or null",
  "destZip": "5-digit ZIP or null",
  "weightLbs": number or null,
  "quantity": number (number of pallets/units) or null,
  "lengthIn": number or null,
  "widthIn": number or null,
  "heightIn": number or null,
  "commodity": "what is being shipped, e.g. furniture, machinery" or null,
  "confidence": "high" or "low",
  "missingFields": ["list of fields that could not be found"]
}

Rules:
- Convert weight to lbs if given in kg (multiply by 2.2046)
- Convert dimensions to inches if given in cm (multiply by 0.3937) or feet (multiply by 12)
- If city/state given but no ZIP, set originZip/destZip to null and include in missingFields
- confidence is "high" if origin ZIP, dest ZIP, and weight are all found`
    }],
  })

  const text = msg.content[0].type === 'text' ? msg.content[0].text.trim() : '{}'
  try {
    return JSON.parse(text)
  } catch {
    return { originZip: null, destZip: null, weightLbs: null, quantity: null, lengthIn: null, widthIn: null, heightIn: null, commodity: null, confidence: 'low', missingFields: ['all fields'] }
  }
}
