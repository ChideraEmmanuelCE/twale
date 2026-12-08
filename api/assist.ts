function sendJson(res: any, status: number, body: Record<string, unknown>) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0, must-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8').send(JSON.stringify(body))
}
// Keep this endpoint self-contained: it must not depend on other server modules at startup.
const extendedKnowledge: { keys: string[]; answer: string }[] = []
const generatedQuestionCount = 0
function getQuestionVariants(_anchor: string): string[] { return [] }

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

  { keys: ['draft','draft shipment','saved draft','quote pending','awaiting quote'], answer: 'A newly created authenticated shipment is saved as a draft. Twale has stored the booking details, but Operations has not yet issued an approved price. Open Shipments, select the tracking reference and check its status. Do not pay an estimated route fee or arrange a private driver while the booking is still a draft.' },
  { keys: ['no quote','quote taking long','operations has not quoted','waiting for quote'], answer: 'An authorized Twale Operations user issues the final quote after reviewing the route and parcel details. Confirm that the shipment is saved and its tracking code is visible. If it remains Draft, send the tracking code to Operations privately and ask for a quote review. A route estimate is not an approved quote.' },
  { keys: ['email confirmation','confirm email','verification email','did not receive email'], answer: 'Check your inbox and spam/junk folder for the Supabase confirmation message, and make sure you used the correct email address. If the message has expired or never arrived, use the available resend or account recovery flow. Do not create repeated accounts with different email addresses. Production email delivery depends on Twale’s configured SMTP provider.' },
  { keys: ['change role','wrong account type','business account','driver account'], answer: 'Twale account type is selected during registration and protected by database authorization rules. A business account cannot simply switch itself into a driver account, or vice versa, from the profile screen. If you registered with the wrong type, contact Operations/support to confirm the supported correction process.' },
  { keys: ['public tracking','share tracking','recipient tracking','track without account'], answer: 'The current product includes authenticated workspace tracking and shipment event history. A fully public recipient tracking endpoint is not yet confirmed as enabled. Do not promise that a public link exposes live location. Share only the tracking reference through a private channel until public tracking is formally enabled.' },
  { keys: ['live gps','gps tracking','real time location','driver location'], answer: 'Shipment event tracking is milestone-based; it is not continuous driver GPS tracking. The latest recorded event is the best available status indicator. Do not infer a live location or ETA from an event timestamp. For an urgent delay, contact Operations with the tracking code and last recorded event.' },
  { keys: ['dispatch unavailable','cannot dispatch','no verified drivers','no drivers available'], answer: 'Live dispatch requires an approved quote, successfully verified payment, an eligible shipment and a driver whose verification status is Verified. Operations should review the driver pool and route/capacity fit. If no verified driver is available, do not assign an unverified person or mark the parcel as picked up; notify the sender that dispatch is pending.' },
  { keys: ['driver verification pending','under review','verification rejected','verification status'], answer: 'Driver verification is reviewed by an authorized Twale process. Pending or under-review drivers cannot accept live delivery offers. Check that profile details are complete, then wait for the review outcome or contact Operations if the status has not changed. Never attempt to bypass verification or send identity documents in this chat.' },
  { keys: ['offer disappeared','offer already accepted','cannot accept offer','acceptance failed'], answer: 'A delivery offer may no longer be available if another driver accepted it, Operations withdrew it, or the shipment changed state. Refresh Delivery offers and check My deliveries. If the offer still appears but acceptance fails, capture the exact error and offer reference and contact Operations. Do not collect the parcel until assignment is confirmed in your account.' },
  { keys: ['driver journey','declare journey','route declaration','journey not showing'], answer: 'A declared journey describes a driver’s intended route, departure time and available capacity; it is not itself a shipment assignment. Confirm that you are signed in to the correct driver account and that verification is complete. A declared route does not guarantee an offer.' },
  { keys: ['refund status','refund pending','refund timeline','when refund'], answer: 'Twale Assist cannot initiate or confirm a refund. Operations must verify the payment, shipment status, cancellation/return reason and applicable policy, then use the authorized payment-provider process. Keep the original Paystack reference and do not pay a personal account to release a refund.' },
  { keys: ['privacy','data protection','personal information','recipient data'], answer: 'Share only the minimum information needed to resolve a delivery issue. Use the tracking code and a concise description where possible. Do not post recipient phone numbers, full addresses, identity numbers, passwords or payment-card details in public channels. Shipment contact information is restricted to authorized parties in the product.' },
  { keys: ['demo','sample data','is this real','real shipment','test payment'], answer: 'Twale has a demo workspace and authenticated product workflows. Demo records and demo interactions are not real bookings, payments or driver dispatch. A real shipment should have a saved database record and tracking reference; a payment is real only after Paystack server-side verification. If unsure, check the account-connected indicator and transaction record.' },
  { keys: ['route estimate wrong','wrong distance','wrong price estimate','address not found'], answer: 'The route preview uses public geocoding and road-routing services and may select an imprecise address or fail to find a route. Add a street, estate, landmark, area and city, then recalculate. The preview is indicative only; Operations reviews the route before issuing the final quote.' },
  { keys: ['multiple parcels','bulk shipment','bulk booking','business api','integration'], answer: 'For multiple parcels, keep each recipient, package description, weight and destination distinct and reconcile every tracking reference. The current workspace supports individual shipment drafts; do not assume bulk import, public API access, scheduled pickups or automated business integrations are enabled unless Operations confirms them.' },
  { keys: ['website error','blank page','button not working','something broken','bug report'], answer: 'Refresh the page once and confirm your internet connection. If the problem persists, note the page, action, exact error text, time and device/browser. Avoid repeatedly submitting payments or shipment forms. For payment errors, check transaction status before retrying. Send diagnostic details and the relevant reference to support without including secrets.' },
  { keys: ['insurance','compensation','liability','claim'], answer: 'Do not promise insurance coverage, compensation or liability outcomes without the applicable published policy and an investigation. Preserve the shipment reference, booking description, packaging evidence, custody timeline, photos and communications. Escalate the claim to Operations for review under the applicable terms.' },
]

knowledge.push(...extendedKnowledge)
for (const item of knowledge) {
  const anchor = item.keys[0]
  const variants = getQuestionVariants(anchor)
  if (variants.length) item.keys.push(...variants)
}

function normalize(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}


const spellingHints = new Set([
  'twale','shipment','shipments','parcel','parcels','delivery','deliveries','driver','drivers',
  'recipient','sender','business','booking','bookings','tracking','track','payment','payments','paystack',
  'quote','quoted','pricing','price','pickup','dropoff','dispatch','route','routes','matching','matched',
  'verification','verified','account','register','registration','password','support','operations','refund',
  'cancel','cancelled','cancellation','damaged','damage','missing','lost','receipt','invoice','interstate',
  'lagos','abuja','ibadan','yoruba','meaning','platform','logistics','courier','merchant','customer',
  'package','packages','weight','address','destination','journey','journeys','capacity','vehicle',
  'earnings','payout','settlement','proof','collection','confirmation','fragile','prohibited','restricted',
  'insurance','compensation','estimate','estimated','draft','pending','assigned','delivered','failed',
  'available','availability','application','assistant','assist','service','services','businesses',
  'individual','individuals','intercity','international','privacy','secure','security','network','offline',
  'internet','online','website','mobile','account','accounts','driver','drivers','recipient'
])

function editDistanceAtMostOne(a: string, b: string) {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > 1) return 2
  if (a.length === b.length) {
    for (let index = 0; index < a.length - 1; index++) {
      if (a[index] !== b[index] && a[index] === b[index + 1] && a[index + 1] === b[index] && a.slice(index + 2) === b.slice(index + 2)) return 1
    }
  }
  let i = 0, j = 0, edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    edits++
    if (edits > 1) return edits
    if (a.length > b.length) i++
    else if (b.length > a.length) j++
    else { i++; j++ }
  }
  if (i < a.length || j < b.length) edits++
  return edits
}

function correctCommonTypos(value: string) {
  return normalize(value).split(' ').map(word => {
    if (['twally','twali','twaleh','twaly','twael'].includes(word)) return 'twale'
    if (word.length < 5 || spellingHints.has(word)) return word
    const candidates = [...spellingHints].filter(candidate => candidate.length >= 4 && editDistanceAtMostOne(word, candidate) === 1)
    return candidates.length === 1 ? candidates[0] : word
  }).join(' ')
}
const screenGuidance: Record<string, string> = {
  Overview: 'This overview shows account-backed shipment or driver activity. New accounts start at zero; the figures are not sample transactions. Businesses can choose New shipment to create a draft. Drivers should complete verification before expecting live offers.',
  Shipments: 'Use New shipment to enter recipient, pickup, delivery and package details. Save creates a draft. Route distance and fee previews are indicative; Twale Operations must issue the approved quote before the shipment can be paid and matched.',
  Tracking: 'Enter the shipment tracking reference to view recorded milestones. The timeline shows the latest event recorded by Twale; it is not continuous GPS or a live driver map.',
  Payments: 'The wallet balance and funding-method selector are demo previews and do not move money. A real shipment payment is available only after Operations issues an approved quote, using the Pay now checkout. Never enter a PIN, OTP or CVV in chat.',
  Drivers: 'This business page shows driver information only after a verified partner is matched to a shipment. Operations controls dispatch and only verified drivers can receive live offers.',
  'Driver overview': 'This overview shows your active and completed assignments, eligible offers and payout records. Only recorded Operations payouts count as earnings. Complete verification to become eligible for offers.',
  'Delivery offers': 'Verified drivers can review offers sent by Twale Operations. Check the route, package weight and details before accepting. An accepted offer must appear in My deliveries before pickup.',
  'My deliveries': 'Record pickup and in-transit milestones in order. To complete a delivery, use Confirm delivery, enter the receiver name and submit a private proof photo. Do not mark a parcel delivered before handover.',
  Earnings: 'This page shows payout records created by Twale Operations. Paid and pending totals are based on the ledger; Twale does not automatically transfer money from this screen.',
  Verification: 'Submit the required identity, vehicle and driver-licence documents through the secure upload form. Operations reviews the documents. Uploading them does not automatically verify your account.',
  Operations: 'Authorized Operations users can review shipment drafts, issue approved quotes, reconcile provider payments, send offers to verified drivers, review verification documents and record payouts. Recording a payout does not itself transfer money.',
  Profile: 'Use this page to complete your business or driver details. Profile completion is separate from driver identity verification, which must be reviewed by Operations.',
  Settings: 'Use Settings to reach your profile and account security options. Product integrations and feature availability are shown according to the current Twale rollout.'
}

function fallback(message: string, role: string, history: AssistMessage[] = [], screen = 'Overview', signedIn = false) {
  const q = normalize(message)
  const previousUser = [...history].reverse().find(item => item.role === 'user')?.content || ''
  const followUp = /^(and|then|what next|how so|why|it still|that did not|same issue|what if|can i|should i)\b/.test(q)
  const rawSearchText = followUp && previousUser ? previousUser + ' ' + message : message
  const searchText = correctCommonTypos(rawSearchText)
  const greeting = /^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(message.trim().toLowerCase())
  if (greeting) return `Hello. I'm Twale Assist, running in offline knowledge mode. I can guide you through Twale and general parcel-logistics operations. You're in the ${role} workspace. What would you like to solve?`
  if (/^(what can i do here|what is this page|how do i use this page|help me with this screen|what should i do next|what is this screen for)\??$/.test(q) && screenGuidance[screen]) {
    const accountNote = signedIn ? ' You are signed in, so account-backed actions shown on this page use your Twale records.' : ' Sign in to use account-backed actions; do not treat demo previews as live bookings or payments.'
    return screenGuidance[screen] + accountNote
  }

  const ranked = knowledge.map(item => {
    let score = 0
    for (const rawKey of item.keys) {
      const key = normalize(rawKey)
      if (!key) continue
      if (searchText.includes(key)) score = Math.max(score, key.split(' ').length * 4 + Math.min(key.length, 28) / 28)
      else {
        const words = key.split(' ').filter(word => word.length > 2)
        const hits = words.filter(word => searchText.includes(word)).length
        if (words.length && hits / words.length >= 0.75) score = Math.max(score, hits * 1.25)
      }
    }
    return { item, score }
  }).filter(result => result.score >= 3.5).sort((left, right) => right.score - left.score)

  if (ranked.length) {
    const answers: string[] = []
    for (const result of ranked) {
      if (!answers.includes(result.item.answer)) answers.push(result.item.answer)
      if (answers.length === 2) break
    }
    const roleTip = role === 'driver'
      ? '\n\nDriver reminder: only act on an offer or shipment that is visible and assigned in your Twale account. Keep customer communication and handovers traceable.'
      : role === 'operations'
        ? '\n\nOperations reminder: record the reason, owner and next update for each exception. Keep payment and shipment status changes evidence-based.'
        : '\n\nBusiness reminder: keep the tracking reference and recipient details accurate, and use the approved in-app payment flow.'
    return answers.join('\n\n') + roleTip + '\n\nIf this concerns a particular shipment, share its tracking code and the last status you can see. Do not share passwords, OTPs, card details or private identity numbers.'
  }

  if (/\b(hi|hello|help|problem|issue|error|not working|cant|cannot|unable|failed)\b/.test(q)) {
    return 'I can help troubleshoot this. Tell me which Twale screen or delivery step you were using, what you expected to happen, and the exact status or error shown. I will narrow it down into practical checks. Do not include passwords, OTPs or full payment-card details.'
  }
  return 'I can help with Twale workflows and general logistics operations, including pricing, dispatch, route planning, customer service, failed deliveries, driver management, payment reconciliation, safety and business performance. I do not invent live shipment facts or perform dispatch/payment actions. Which area is this about: booking, payment, tracking, pickup, delivery, driver operations or business management?'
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

  const screen = ['Overview','Shipments','Tracking','Payments','Drivers','Driver overview','Delivery offers','My deliveries','Earnings','Verification','Operations','Profile','Settings'].includes(String(req.body?.screen)) ? String(req.body.screen) : 'Overview'
  const contextScreen = screen === 'Overview' && role === 'driver' ? 'Driver overview' : screen
  const signedIn = req.body?.signedIn === true
  return sendJson(res, 200, { answer: fallback(message, role, history, contextScreen, signedIn), mode: 'knowledge', questionCoverage: generatedQuestionCount })

}
