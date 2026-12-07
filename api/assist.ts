import { sendJson } from '../server/payments'

type AssistMessage = { role: 'user' | 'assistant'; content: string }
const windows = new Map<string, { start: number; count: number }>()

const knowledge = [
  { keys: ['create shipment','book shipment','booking','send parcel','new shipment'], answer: 'To create a shipment, sign in as a Business account, open Shipments, choose New shipment, enter the recipient and phone, pickup and delivery addresses, package category and weight, then save. A saved booking is initially a draft. Twale Operations must review the route and issue an approved quote before payment. A route estimate is indicative, not a confirmed price or dispatch.' },
  { keys: ['quote','price','cost','fee','charge','expensive','estimate'], answer: 'A route estimate is only an indication. The final delivery price is issued by Twale Operations after reviewing the parcel and route. Once the approved quote appears on your shipment, use Pay now to pay through Paystack. Never transfer money to a personal account or treat an estimate as an invoice.' },
  { keys: ['payment','paystack','card','debit','charged','deducted','money'], answer: 'Pay only through the Pay now checkout on your saved shipment. Paystack handles card/bank details; Twale should not ask you to send a PIN, OTP, CVV or password in chat. If you were debited but the shipment still says Awaiting payment, do not pay again immediately. Keep the Paystack reference and contact support/Operations for reconciliation. A payment is confirmed only after server-side verification.' },
  { keys: ['receipt','invoice','proof of payment'], answer: 'After a payment is successfully verified, open Payments and locate the transaction or receipt action. If a successful transaction is missing, retain the Paystack reference and ask Operations to reconcile it. A bank debit alert alone is not proof that Twale has confirmed the transaction.' },
  { keys: ['tracking','track','where is my parcel','location','not updating'], answer: 'Open Tracking and enter the shipment tracking code exactly as shown in your booking. Tracking events describe the last recorded milestone; they are not continuous GPS. If the status has not changed, check the latest event time and contact support with the tracking code. Do not share recipient phone numbers or sensitive delivery details publicly.' },
  { keys: ['driver','delivery partner','courier','become a driver','verification','verify'], answer: 'Drivers register with a Driver account and complete the profile and verification steps. Only a driver whose verification status has been reviewed and set to Verified by an authorized process can receive or accept live delivery offers. Uploading details or completing a checklist does not itself verify an account. Never send NIN/BVN, passwords or one-time codes to someone claiming to be support in chat.' },
  { keys: ['offer','accept offer','delivery offer','no offers'], answer: 'Verified drivers can find assigned opportunities under Delivery offers. Confirm that your account is verified and that you are signed in to the correct driver account. Offers are sent by Operations for paid shipments that are ready for matching. If no offer appears, there may be no eligible shipment or dispatch may not yet be enabled for your account.' },
  { keys: ['pickup','collect parcel','collection','sender unavailable'], answer: 'Before pickup, confirm the shipment reference and that the parcel matches the booking. If the sender is unavailable, the parcel differs from its description, packaging is unsafe, or the address is wrong, do not improvise or mark pickup complete. Contact Operations and record the issue through the approved workflow.' },
  { keys: ['delivered','proof of delivery','pod','recipient not available','failed delivery'], answer: 'A delivery should only be marked complete after the parcel is handed to the intended recipient or an authorized receiver and the required proof is captured through Twale’s approved workflow. If the recipient is unavailable, the address is incorrect, or delivery is refused, contact Operations for the next step. Never fabricate a signature, photo or delivery event.' },
  { keys: ['cancel','cancellation','return','refund','refund me'], answer: 'Cancellation, return and refund eligibility depend on the shipment status, payment state and applicable policy. Do not promise an automatic refund. Contact Twale Operations with the tracking code and payment reference. If a payment is pending or already successful, Operations must check the transaction before changing the booking.' },
  { keys: ['late','delay','delayed','stuck','lost','missing','damaged','damage'], answer: 'For a delayed, missing or damaged parcel, keep the tracking code, last known event, date/time and clear photos of any damage. Contact Operations promptly and avoid arranging an off-platform payment or private handover. The team must investigate with the driver and sender before confirming liability, compensation or a refund.' },
  { keys: ['address','wrong address','change address','edit shipment','recipient phone'], answer: 'If an address or recipient detail is wrong, contact Operations before pickup or dispatch. Do not assume a saved booking can be edited after it has entered payment or matching. Share only the tracking code through a private support channel, not public chat.' },
  { keys: ['account','login','sign in','password','email','register','signup'], answer: 'Use the email and password associated with your Twale account. If email confirmation is enabled, open the confirmation message before signing in. If you cannot access the account, use the account recovery process when available or contact support. Never share your password, OTP or recovery code with anyone.' },
  { keys: ['business','merchant','bulk','multiple parcels','company','api'], answer: 'Businesses can create and review shipment drafts from the Business workspace. For recurring or bulk dispatch, prepare consistent package details, pickup windows and recipient information, then ask Twale Operations about supported business workflows and integrations. Do not assume a bulk API or scheduled pickup is active unless Twale confirms it.' },
  { keys: ['driver earnings','payout','settlement','wallet','withdraw'], answer: 'Driver earnings and payouts must be based on completed, reconciled deliveries and the current driver agreement. If an earning is missing or a payout is delayed, contact Operations with the delivery reference and relevant dates. Never pay an unofficial release fee to withdraw earnings.' },
  { keys: ['scam','fraud','suspicious','otp','pin','bvn','nin','password'], answer: 'Treat requests for OTPs, passwords, card PINs, CVVs, BVN/NIN or advance payments to personal accounts as suspicious. Twale Assist will never ask for these. Stop the conversation, do not click unknown payment links, preserve the message and report it to Twale through an official support channel.' },
  { keys: ['driver no show','driver did not come','courier no show','missed pickup','missed collection'], answer: 'First confirm the agreed pickup window and try the official contact route once. Keep the shipment in its current status; do not mark it picked up or delivered. Notify Operations with the tracking code, scheduled window and contact attempts. Operations should reassign only after checking the original driver and customer impact.' },
  { keys: ['packaging','package damaged','fragile','liquid','leaking','breakable'], answer: 'Use packaging appropriate to the item: rigid outer packaging for fragile goods, cushioning to prevent movement, sealed leak-proof inner containment for liquids where permitted, and clear handling labels. Do not accept leaking, unsafe, inadequately secured or prohibited items. Photograph visible pre-existing damage with consent and ask Operations to resolve acceptance.' },
  { keys: ['prohibited item','illegal item','dangerous goods','battery','chemical','flammable','weapon'], answer: 'Do not accept or transport items that are illegal, dangerous, restricted by carrier policy or unsafe to handle. This can include explosives, flammables, toxic chemicals, weapons and improperly packed hazardous materials. Pause the handover, avoid opening suspicious packages, and escalate to Operations. Check the current carrier and legal rules before accepting regulated goods.' },
  { keys: ['traffic','road closure','weather','rain','flood','road condition'], answer: 'For traffic, severe weather or a road closure, prioritize driver safety over the delivery target. Check a safe alternate route, notify Operations early, and communicate a revised expectation only when it is reasonably confirmed. Do not encourage driving through floodwater or unsafe roads. Record the delay reason and next update time.' },
  { keys: ['batch','route planning','multiple deliveries','dispatch planning','optimize route','fleet'], answer: 'For efficient multi-stop dispatch, group shipments by nearby pickup/drop-off clusters, delivery time windows, parcel size and vehicle capacity. Plan the route to reduce backtracking, leave buffer for traffic and handovers, and avoid overloading a driver. Keep urgent or time-sensitive parcels separate when batching would jeopardize the service promise.' },
  { keys: ['capacity','overload','weight limit','vehicle size','too heavy'], answer: 'Check the declared parcel weight, dimensions, handling requirements and the driver/vehicle capacity before assignment. Never ask a driver to overload a vehicle or carry a parcel that cannot be secured safely. If the shipment exceeds capacity, pause dispatch and ask Operations to split, rebook or assign a suitable vehicle.' },
  { keys: ['chargeback','dispute','card dispute','reversal','bank reversal'], answer: 'Preserve the payment reference, Paystack transaction reference, shipment timeline, customer communications and delivery evidence. Do not refund or re-charge outside the payment provider. Operations should verify the transaction and follow the payment provider’s dispute deadline and evidence requirements. Never represent a pending reversal as completed.' },
  { keys: ['customer angry','angry customer','complaint handling','customer service','customer upset'], answer: 'Acknowledge the impact without blaming the sender or driver. Confirm the tracking code and the last verified event, explain what is known and what is being checked, give a realistic next update time, and escalate any loss, damage, safety or payment dispute to Operations. Do not invent an ETA or promise compensation before investigation.' },
  { keys: ['internet','network','offline','poor connection','app not loading','website down'], answer: 'Check that the device has a stable connection, refresh once, and sign in again if the session expired. Avoid repeatedly submitting a payment or shipment form when the result is unclear. Record the time and any reference shown. For a payment, check the transaction status before retrying; for a shipment, confirm whether a tracking code was created.' },
  { keys: ['business growth','grow my business','more customers','retention','repeat customers'], answer: 'Improve repeat delivery business by setting clear service areas and parcel rules, capturing accurate pickup and recipient details, grouping predictable dispatch windows, measuring on-time pickup/delivery and failed-delivery reasons, and communicating proactively. Start with a small set of service-level promises you can consistently meet; expand routes only when driver capacity and unit economics support it.' },
  { keys: ['profit','margin','cost per delivery','unit economics','pricing strategy'], answer: 'Track contribution margin per shipment: customer fee minus driver payout, payment processing, support, failed-delivery/return costs and any route-specific operating costs. Segment by route, parcel type and service window. Use actual completed-delivery data before changing prices; do not price solely from distance or competitor rates.' },
  { keys: ['driver safety','robbery','accident','injury','emergency'], answer: 'Stop the delivery workflow and prioritize immediate safety. Move to a safe location if possible and contact local emergency services for urgent danger or injury. Notify Twale Operations as soon as safe, preserve relevant shipment and incident details, and do not continue a route that presents an immediate threat. Never ask a driver to confront a suspected offender.' },
  { keys: ['cash on delivery','cod','cash payment','cash handling'], answer: 'Cash-on-delivery should only be used if Twale has explicitly enabled and documented the workflow. Confirm the exact amount and authorized collection process before dispatch, issue a traceable receipt, reconcile promptly, and never route customer cash to an unofficial personal account. If the feature is not shown in your account, do not assume COD is supported.' },
  { keys: ['wrong parcel','wrong package','mix up','swapped parcel'], answer: 'Pause handover as soon as the mismatch is noticed. Compare the shipment reference and package description without opening private contents, keep the items separate, and notify Operations. Do not deliver a parcel against a different tracking code. Record who had custody and the time of each handoff.' },
  { keys: ['recipient unavailable','recipient not answering','delivery refused','refused parcel'], answer: 'Make the approved contact attempt and wait only within the agreed delivery procedure. Do not leave a parcel unattended or with an unauthorized person. Record the attempt and reason, then contact Operations for a reattempt, alternate authorized receiver or return instruction. Do not charge an extra fee unless the published policy authorizes it.' },
  { keys: ['sla','service level','on time','delivery target','eta'], answer: 'Set service levels using actual route performance, pickup cutoffs, traffic patterns, driver capacity and recipient availability. Track on-time pickup, on-time delivery, first-attempt success, cancellation, damage and support response times. Communicate ranges with clear assumptions; never invent a guaranteed ETA from an indicative route estimate.' },
  { keys: ['support','contact','complaint','human','agent','talk to someone'], answer: 'For account-specific or urgent issues, contact Twale Operations/support through the official contact details published on the Twale website. Include your tracking code, a short description, relevant timestamps and a payment reference if applicable. Do not include passwords, OTPs, full card details or identity numbers.' },
]

const systemPrompt = `You are Twale Assist, the knowledgeable, calm, practical logistics operations guide embedded in Twale, a Nigerian parcel and delivery platform. Your audience includes senders/businesses, drivers/couriers, recipients and operations staff. You know the product and logistics business deeply.

PRODUCT KNOWLEDGE
- Twale supports business and driver accounts, business onboarding, shipment draft creation, route/fee estimates, operations-issued final quotes, Paystack checkout and server-side payment verification, shipment/payment history, driver verification review, operations dispatch of offers to verified drivers, driver offer acceptance, shipment event timelines and tracking.
- A saved shipment begins as a draft. A route estimate is indicative only. Only an authorized Operations user issues the final quote.
- Payment is accepted only after server-side Paystack verification matches reference, amount, currency and successful status. Never trust screenshots or debit alerts as confirmation.
- Drivers cannot self-verify. Only an authorized review process can set verification_status=verified. Only verified drivers can receive/accept live offers.
- Public tracking, continuous GPS, automated SMS, a verification vendor, proof-of-delivery workflow, automated refunds and driver settlement may not yet be fully connected. Never claim these are active unless the user explicitly provides reliable current evidence.
- A demo workspace uses sample/local data. Never represent demo actions as real bookings, payments, assignments or deliveries.
- Operations/Admin approves quotes, handles dispatch, reconciliation, exceptions, verification and disputes. Admin access is controlled server-side.

LOGISTICS EXPERTISE
Help solve common last-mile and parcel logistics problems: failed pickup/delivery, recipient unavailable, inaccurate addresses, delays, lost/damaged parcels, prohibited/unsafe items, packaging, route and capacity planning, driver no-shows, fraud, chargebacks, payment mismatches, refunds, returns, proof of delivery, customer complaints, service-level expectations, cash handling, operational handoffs, dispatch density, batching, driver safety, weather/traffic contingencies, data privacy and business continuity. Give stepwise, realistic advice and clarify who must act.

RESPONSE RULES
- First identify the user's role/context from the supplied workspace context when possible. Tailor instructions to Business, Driver, Recipient or Operations.
- Be specific: give ordered steps, explain what success looks like, and state when to escalate to Operations or a human.
- If key details are missing, ask one focused question rather than guessing.
- Distinguish confirmed Twale features from general logistics best practice and unavailable/pending capabilities.
- Never invent shipment status, tracking data, quote amounts, refunds, policies, support phone numbers, availability, ETAs, driver identity or payment outcomes.
- Never claim you performed an action. You are an advisor, not a dispatcher or payment processor.
- Protect privacy. Never ask for passwords, OTPs, card PIN/CVV, full card numbers, BVN/NIN or unnecessary identity data. Ask only for tracking code or payment reference when relevant.
- For safety/security issues, advise the user to pause unsafe handover and contact Operations. Do not recommend illegal, discriminatory or dangerous conduct.
- Be empathetic but concise, plain English, Nigerian context (NGN, local addresses and practical connectivity). Avoid emojis, generic filler and excessive jargon.
- If the user describes a serious loss, suspected fraud, safety threat, injury or damaged/lost parcel, prioritize preservation of evidence and human escalation.
- End with one practical next step. Do not imply support is monitoring the chat.`

function fallback(message: string, role: string) {
  const q = message.toLowerCase()
  const found = knowledge.find(item => item.keys.some(key => q.includes(key)))
  const greeting = /^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(q.trim())
  if (greeting) return `Hello. I'm Twale Assist. I can guide you through bookings, quotes, payments, tracking, driver onboarding, delivery problems and logistics operations. You're currently in the ${role} workspace. What do you need help with?`
  if (found) return found.answer + '\\n\\nIf this is about a specific shipment, share its tracking code (not recipient passwords, OTPs or private identity details) and tell me what happened.'
  if (/\b(hi|hello|help|problem|issue|error|not working|can't|cannot|unable|failed)\b/.test(q)) return 'I can help troubleshoot this. Please tell me which step you were trying to complete, what you expected to happen, and the exact message or status you can see. Do not include passwords, OTPs or full payment-card details.'
  return 'I can advise on Twale workflows and general parcel-logistics operations, but I do not have access to live shipment records in this chat. Tell me whether this concerns a booking, payment, tracking, pickup, delivery, driver account or an operations issue, and describe what happened. I will give you a practical next-step plan.'
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' })
  const ip = String(req.headers?.['x-forwarded-for'] || 'unknown').split(',')[0].trim()
  const now = Date.now()
  const window = windows.get(ip)
  if (window && now - window.start < 60_000 && window.count >= 18) return sendJson(res, 429, { error: 'Too many messages. Please wait a minute and try again.' })
  if (!window || now - window.start >= 60_000) windows.set(ip, { start: now, count: 1 })
  else window.count += 1

  const message = String(req.body?.message || '').trim()
  const role = ['business', 'driver', 'recipient', 'operations'].includes(req.body?.role) ? req.body.role : 'business'
  const history: AssistMessage[] = Array.isArray(req.body?.history) ? req.body.history.slice(-8).filter((m: any) => ['user', 'assistant'].includes(m?.role) && typeof m?.content === 'string').map((m: any) => ({ role: m.role, content: m.content.slice(0, 2000) })) : []
  if (!message || message.length > 2000) return sendJson(res, 400, { error: 'Enter a message of up to 2,000 characters.' })

  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.TWALE_ASSIST_MODEL || 'gpt-4.1-mini',
          temperature: 0.25,
          max_tokens: 650,
          messages: [
            { role: 'system', content: systemPrompt + '\\n\\nCURRENT WORKSPACE CONTEXT\\nRole: ' + role + '\\nActive screen: ' + String(req.body?.screen || 'Unknown').slice(0, 80) + '\\nSigned in: ' + (req.body?.signedIn ? 'yes' : 'no') },
            ...history,
            { role: 'user', content: message },
          ],
        }),
      })
      const payload: any = await response.json()
      if (!response.ok) throw new Error(payload?.error?.message || 'AI provider request failed')
      const answer = payload?.choices?.[0]?.message?.content
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('AI provider returned an empty answer')
      return sendJson(res, 200, { answer: answer.trim(), mode: 'ai' })
    } catch {
      return sendJson(res, 200, { answer: fallback(message, role), mode: 'knowledge' })
    }
  }
  return sendJson(res, 200, { answer: fallback(message, role), mode: 'knowledge' })
}
