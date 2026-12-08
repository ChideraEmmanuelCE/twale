function sendJson(res: any, status: number, body: Record<string, unknown>) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0, must-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8').send(JSON.stringify(body))
}
// Knowledge is embedded here so the serverless function starts without cross-module imports.
type QuestionTopic = { anchor: string; topic: string }
const topics: QuestionTopic[] = [
  { anchor: "create shipment", topic: "creating and booking a shipment" },
  { anchor: "quote", topic: "delivery quotes and pricing" },
  { anchor: "payment", topic: "payments and Paystack checkout" },
  { anchor: "receipt", topic: "receipts and proof of payment" },
  { anchor: "tracking", topic: "tracking a shipment" },
  { anchor: "driver", topic: "driver registration and onboarding" },
  { anchor: "offer", topic: "delivery offers and acceptance" },
  { anchor: "pickup", topic: "parcel pickup and collection" },
  { anchor: "delivered", topic: "delivery completion and proof" },
  { anchor: "cancel", topic: "cancellations, returns and refunds" },
  { anchor: "late", topic: "delayed, missing or damaged parcels" },
  { anchor: "address", topic: "address corrections and recipient details" },
  { anchor: "account", topic: "account registration and login" },
  { anchor: "business", topic: "business and merchant workflows" },
  { anchor: "driver earnings", topic: "driver earnings and payouts" },
  { anchor: "scam", topic: "fraud prevention and suspicious messages" },
  { anchor: "driver no show", topic: "missed pickups and driver no-shows" },
  { anchor: "packaging", topic: "parcel packaging and handling" },
  { anchor: "prohibited item", topic: "prohibited and restricted items" },
  { anchor: "traffic", topic: "traffic, weather and road disruptions" },
  { anchor: "batch", topic: "batch shipments and route planning" },
  { anchor: "capacity", topic: "vehicle capacity and parcel weight limits" },
  { anchor: "chargeback", topic: "payment disputes and chargebacks" },
  { anchor: "customer angry", topic: "handling customer complaints" },
  { anchor: "internet", topic: "network problems and website access" },
  { anchor: "business growth", topic: "growing a delivery business" },
  { anchor: "profit", topic: "delivery margins and unit economics" },
  { anchor: "driver safety", topic: "driver safety and emergencies" },
  { anchor: "cash on delivery", topic: "cash-on-delivery procedures" },
  { anchor: "wrong parcel", topic: "wrong or mixed-up parcels" },
  { anchor: "recipient unavailable", topic: "unavailable recipients and refused deliveries" },
  { anchor: "sla", topic: "service levels and delivery time expectations" },
  { anchor: "support", topic: "contacting Twale support and Operations" },
  { anchor: "draft", topic: "saved shipment drafts and draft status" },
  { anchor: "no quote", topic: "quotes that have not arrived" },
  { anchor: "email confirmation", topic: "email confirmation and account activation" },
  { anchor: "change role", topic: "changing between sender and driver accounts" },
  { anchor: "public tracking", topic: "public recipient tracking links" },
  { anchor: "live gps", topic: "live GPS and location visibility" },
  { anchor: "dispatch unavailable", topic: "dispatch and driver matching availability" },
  { anchor: "driver verification pending", topic: "pending driver verification" },
  { anchor: "offer disappeared", topic: "missing or expired delivery offers" },
  { anchor: "driver journey", topic: "declaring a driver journey" },
  { anchor: "refund status", topic: "refund status and payment reversals" },
  { anchor: "privacy", topic: "privacy and personal information" },
  { anchor: "demo", topic: "demo mode and sample data" },
  { anchor: "route estimate wrong", topic: "incorrect route estimates and map results" },
  { anchor: "multiple parcels", topic: "multiple parcels and bulk dispatch" },
  { anchor: "website error", topic: "website errors and troubleshooting" }
]

const templates = [
  "what is {topic}",
  "what does {topic} mean",
  "how does {topic} work",
  "how do i use {topic}",
  "how can i start {topic}",
  "can you explain {topic}",
  "please explain {topic} to me",
  "tell me about {topic}",
  "i need help with {topic}",
  "i have a problem with {topic}",
  "what should i know about {topic}",
  "what are the steps for {topic}",
  "can you guide me through {topic}",
  "where can i find {topic}",
  "who handles {topic}",
  "who is responsible for {topic}",
  "when should i use {topic}",
  "when will {topic} happen",
  "why is {topic} important",
  "why is {topic} not working",
  "what happens during {topic}",
  "what happens if {topic} fails",
  "what do i do when {topic} goes wrong",
  "how can i fix {topic}",
  "how do i resolve an issue with {topic}",
  "what information is needed for {topic}",
  "what documents do i need for {topic}",
  "can a new user access {topic}",
  "is {topic} available on Twale",
  "does Twale support {topic}",
  "is {topic} active right now",
  "can you help me understand {topic}",
  "i am confused about {topic}",
  "i do not understand {topic}",
  "give me more details about {topic}",
  "show me how {topic} works",
  "what is the correct process for {topic}",
  "what should a business know about {topic}",
  "what should a driver know about {topic}",
  "what should a sender do about {topic}"
] as const

/** 48 core Twale knowledge topics × 40 natural-language phrasings = 1,920 searchable question variants. */
const generatedQuestionCount = topics.length * templates.length

function getQuestionVariants(anchor: string): string[] {
  const topic = topics.find(item => item.anchor === anchor)?.topic
  if (!topic) return []
  return templates.map(template => template.replace('{topic}', topic))
}

const questionBankTopics = topics


const extendedKnowledge = [
  { keys: ['what is twale','what is twally','what does twale mean','meaning of twale','twale meaning','about twale','what is this service','what is this platform','explain twale','what do you people do'], answer: 'Twale is a Nigerian parcel-delivery platform built around route matching. It connects people and businesses that need to send packages with verified delivery partners who are already travelling in a suitable direction. The idea is to make better use of trips already being made, rather than relying only on a driver making a separate journey. “Twale” is a Yoruba greeting of respect or acknowledgement. The name reflects respect for the people who trust the service with their parcels and the people who move them.' },
  { keys: ['how does twale work','how it works','how do i use twale','how can i send a parcel','how to send package','steps to send parcel','how do deliveries happen'], answer: 'The intended customer journey is: create an account, enter pickup and delivery details, describe the parcel, review the delivery price, confirm the booking, and follow its progress. Twale then matches an eligible shipment with a verified driver travelling a compatible route. The driver collects the parcel, completes the journey and records delivery confirmation. In this current showcase build, authenticated businesses can save shipment drafts; operational matching, public recipient tracking and automated driver settlement are not yet confirmed as live. Do not promise a feature simply because it appears in the wider product description.' },
  { keys: ['why is it called twale','yoruba word twale','is twale a yoruba word','twale in yoruba','what does the name mean'], answer: 'Twale is a Yoruba expression used as a respectful greeting or acknowledgement. The brand uses the name to communicate respect for senders, recipients and especially the delivery partners who make each journey possible.' },
  { keys: ['is twale a courier','is twale logistics company','is twale a delivery app','is twale a marketplace','what kind of company is twale'], answer: 'Twale is a technology-enabled parcel-delivery and logistics platform. Its model connects parcel demand with delivery capacity, especially drivers already travelling along compatible routes. It is designed for local and intercity parcel movement in Nigeria. Exact services, coverage and availability depend on the active operating rollout.' },
  { keys: ['who can use twale','who is twale for','target users','who are the customers','can individuals use twale'], answer: 'Twale is designed for businesses and people who need to send parcels, and for drivers who want to earn by carrying suitable packages along journeys they already plan to make. Businesses can use it for customer orders; individual senders can use parcel delivery where that service is enabled; drivers can apply to join the delivery network after verification.' },
  { keys: ['business account','merchant account','seller account','online seller','instagram seller','whatsapp seller','small business'], answer: 'A business account is intended for merchants, online sellers, shops and other organisations that send customer orders. It keeps shipment activity associated with the business profile and helps the sender manage bookings. In this showcase, the authenticated business flow supports saving shipment drafts and viewing account-linked shipments.' },
  { keys: ['driver account','delivery partner account','become delivery partner','join as driver','work with twale','earn with twale'], answer: 'A driver account is for a person who wants to carry eligible parcels on suitable journeys. The intended process includes registration, identity and liveness checks, vehicle information and other verification requirements. Only drivers approved through the authorised verification process should receive live delivery work. A demo checklist or submitted profile is not proof that a driver has been verified.' },
  { keys: ['recipient account','receiver account','do recipients need account','customer tracking link','collection code'], answer: 'A recipient is the person receiving a parcel. The wider Twale product description refers to recipient tracking and a collection code, but public recipient tracking and collection-code verification are not confirmed as enabled in this current showcase build. A sender should share only the tracking information made available by the active service.' },
  { keys: ['route matching','how matching works','matched with driver','how driver is selected','matching algorithm','same direction','already going there'], answer: 'Twale’s core idea is route matching: compare a parcel’s pickup and destination with a driver’s declared or planned journey, then consider whether the parcel fits the route, timing, vehicle capacity and service requirements. A route match is not automatic permission to assign a driver; eligibility, verification and Operations controls still matter.' },
  { keys: ['why use twale','benefits of twale','advantage','what makes twale different','why not normal dispatch','difference from dispatch'], answer: 'Twale’s differentiator is making use of journeys drivers are already taking. This can create more efficient route utilisation and give drivers another way to earn from available vehicle capacity. The product also emphasises verified delivery partners, shipment visibility, proof of handover and privacy-conscious sharing of customer details. Availability of each feature depends on the live rollout.' },
  { keys: ['interstate delivery','send to another state','lagos to ibadan','abuja delivery','benin delivery','between cities','long distance parcel'], answer: 'Twale is designed to support compatible intercity journeys as well as local delivery. Its published app descriptions mention Lagos, Abuja and Ibadan, with interstate corridors between them. Always check the active service area and quote for the exact pickup and destination before promising that a route is available.' },
  { keys: ['where does twale operate','service area','coverage area','available states','which cities','do you deliver to kano','do you deliver to port harcourt'], answer: 'The published Twale app descriptions identify Lagos, Abuja and Ibadan, with interstate corridors between them and more locations planned. Do not assume every Nigerian state, city or neighbourhood is currently served. Confirm the exact route through the active booking flow or official Twale support.' },
  { keys: ['how much does twale cost','delivery price','delivery charges','fixed price','price before booking','how is price calculated'], answer: 'The product description says customers should see a price before confirming and should not need to haggle with a driver. In this showcase build, a route estimate is indicative only; an authorised Operations user must issue the approved quote before payment. Do not invent a price or promise a rate without a quote for the actual route and parcel.' },
  { keys: ['is price negotiable','can driver change price','driver asking extra money','extra charge','haggling','negotiate fare'], answer: 'The intended Twale experience is a price agreed before the driver accepts the delivery, not an informal negotiation at pickup. If a driver asks for an unapproved extra payment, do not pay cash or transfer to a personal account. Keep the shipment reference and report the request to official Operations/support.' },
  { keys: ['when do i pay','pay before delivery','pay on delivery','money held','escrow','when driver gets paid','driver paid after delivery'], answer: 'Twale’s published product description presents a pay-on-delivery model in which customer funds are held until delivery is confirmed and the driver is paid after confirmation. Important: the current showcase implementation does not yet prove a complete escrow or automatic driver-payout workflow. It has a Paystack initialisation and verification flow that requires production server credentials and end-to-end testing. Never tell a customer that escrow or automatic payout is active unless Operations confirms it is enabled.' },
  { keys: ['is my money safe','payment protection','secure payment','escrow account','refund guarantee'], answer: 'Use only the official in-app payment flow when it is available. The wider Twale product describes payment protection linked to delivery confirmation, but the current showcase has not verified a complete escrow and payout system in production. A payment status should be treated as confirmed only after the payment provider and Twale backend verify it. Never share card PINs, OTPs or passwords.' },
  { keys: ['what can i send','items allowed','parcel types','documents','clothes','electronics','food delivery'], answer: 'The service is intended for permitted parcels and business orders. Before booking, describe the item honestly, including its size, weight, fragility and any special handling needs. Acceptance depends on applicable law, carrier rules, packaging and the active service policy. Do not assume food, liquids, batteries, valuables or regulated goods are accepted without checking first.' },
  { keys: ['what cannot i send','prohibited goods','restricted items','dangerous package','illegal package','hazardous item'], answer: 'Do not send illegal, dangerous or restricted goods, including explosives, flammable or toxic substances, weapons or other items prohibited by law or carrier policy. If an item may be hazardous or regulated, do not conceal its contents or hand it to a driver. Ask official support to confirm the current restricted-items policy.' },
  { keys: ['how to package parcel','packaging tips','fragile parcel','protect package','label parcel','do i need waybill'], answer: 'Use a strong outer package suited to the item, cushioning to prevent movement, sealed containment for permitted liquids, and clear handling information where appropriate. Make sure the parcel is closed securely and can be handled safely. The published product description highlights a low-paperwork experience, but follow the exact instructions shown in the active booking and pickup flow.' },
  { keys: ['tracking number','tracking code','waybill','shipment reference','where find tracking id'], answer: 'A tracking reference is the identifier associated with a shipment. Keep it after creating a booking and use it when contacting support. In the current showcase, authenticated users can see shipment records and recorded events. Public recipient tracking and continuous GPS visibility are not confirmed as enabled.' },
  { keys: ['does twale have live tracking','track driver live','real time gps','where is driver now','live location'], answer: 'Do not confuse shipment milestones with live GPS. The current showcase records shipment events and does not provide confirmed continuous GPS tracking to customers. The wider product description discusses shipment visibility and privacy-protected location handling, but only describe live location as available if the active app explicitly provides it.' },
  { keys: ['proof of delivery','pod','delivery confirmation','how know delivered','recipient received parcel'], answer: 'Proof of delivery is evidence that a parcel reached the intended recipient or an authorised receiver. It may include a recorded delivery event and other confirmation methods enabled by the live workflow. Never mark a parcel delivered before handover, and never fabricate a photo, signature, code or recipient confirmation.' },
  { keys: ['driver privacy','customer privacy','does driver see my number','does driver see business name','personal details hidden','data privacy'], answer: 'Twale’s published product description says sender and recipient personal details should be protected from drivers, with drivers receiving only the information needed to complete the job. The current database design also restricts shipment contact details to authorised parties. Do not share another person’s phone number, address or identity information unnecessarily.' },
  { keys: ['driver requirements','requirements to drive','nin bvn liveness','guarantor','vehicle verification','how drivers verified'], answer: 'The published driver description lists identity verification including NIN, BVN, a liveness check, vehicle details and a guarantor. These checks are intended to protect senders, recipients and drivers. Do not send identity documents or bank details to Twale Assist chat. Submit sensitive information only through an official, secure verification process when it is available.' },
  { keys: ['driver earnings','how drivers earn','make money driving','earn on my route','empty boot','extra income'], answer: 'Twale’s driver proposition is to let drivers earn by carrying suitable parcels on journeys they are already making. A driver declares or shares a journey, sees eligible packages that fit, accepts only what is suitable and completes the delivery under the service rules. Actual earnings, rates and payout timing depend on the active driver agreement and enabled payout system.' },
  { keys: ['declare journey','add journey','driver route','trip schedule','available capacity','vehicle capacity'], answer: 'A journey declaration tells the platform where a driver intends to travel, when they plan to go and what capacity may be available. It helps identify possible route matches; it does not guarantee a parcel offer or authorise collection. The current showcase has driver journey concepts, but do not promise full live route-matching unless it is visibly enabled.' },
  { keys: ['can driver choose parcel','accept package','reject delivery','choose own route','driver schedule'], answer: 'The driver proposition is that drivers can accept parcels that fit their route, schedule, vehicle and capacity. A driver should never accept an unsafe or unsuitable parcel, overload a vehicle or collect a shipment that is not formally assigned in the active account.' },
  { keys: ['what happens if delivery fails','recipient not home','customer unavailable','delivery refused','failed delivery process'], answer: 'If delivery cannot be completed, keep the shipment status accurate, record the reason and contact Operations for instructions. Do not leave a parcel unattended or with an unauthorised person. A reattempt, return or other resolution depends on the active policy and shipment status; do not promise a refund or extra fee without confirmation.' },
  { keys: ['lost parcel','parcel missing','parcel damaged','who is responsible','compensation claim','insurance claim'], answer: 'Report a missing or damaged parcel promptly with the tracking reference, last recorded event, timestamps, package description and photos of damage or packaging where available. Preserve messages and handover details. Operations must investigate custody and applicable terms before confirming responsibility, insurance coverage or compensation.' },
  { keys: ['cancel booking','cancel delivery','change destination','change pickup address','edit booking','reschedule delivery'], answer: 'Contact official Operations/support as soon as possible and provide the tracking reference. Whether a booking can be changed or cancelled depends on its current status, payment state and applicable policy. Do not assume a shipment can be edited after payment, driver matching or pickup has started.' },
  { keys: ['business bulk shipments','many orders','multiple packages','bulk delivery','ecommerce integration','api integration'], answer: 'Businesses with recurring orders should keep recipient details, pickup locations, parcel descriptions and dispatch windows consistent. The product is intended to support merchant delivery workflows, but do not promise a public API, bulk import, Shopify integration or automated order sync unless the feature is explicitly available in the active Twale product.' },
  { keys: ['does twale work outside nigeria','international delivery','send abroad','cross border','international shipping'], answer: 'The published Twale descriptions focus on Nigerian local and intercity parcel delivery. International shipping, customs clearance and cross-border fulfilment are not confirmed as available services. Ask official support before accepting an international shipment.' },
  { keys: ['does twale have an app','android app','iphone app','download twale','play store','mobile application'], answer: 'Twale has published Android apps for customers and drivers on Google Play. Availability of iOS apps, app-store versions and supported devices should be checked through the official Twale channels. The website showcase is a separate web experience and may not yet expose every feature described in the mobile-app listing.' },
  { keys: ['is twale available now','is service live','can i book now','why no driver','not available in my area'], answer: 'Availability depends on the current operating area, eligible route, driver capacity and rollout status. The showcase build is still being developed and some screens demonstrate planned workflows rather than a fully operational dispatch network. Check the live booking interface or official support before promising a pickup or delivery.' },
  { keys: ['demo mode','demo account','sample shipment','fake shipment','test data','is this real data'], answer: 'Some areas of the showcase use illustrative demo data, while authenticated business accounts can save real account-linked shipment drafts in Supabase. A demo card, sample driver, sample earnings figure or simulated milestone is not a real delivery, payment or driver assignment. Check the record label and source before relying on it.' },
  { keys: ['sign up','create account','register account','forgot password','login problem','cannot sign in'], answer: 'Choose the correct account type during registration: Business for sending parcels or Driver for applying to deliver. Use an email address you can access and a strong password. If email confirmation is enabled, confirm your address before signing in. Account type is protected after onboarding; contact support if you selected the wrong type.' },
  { keys: ['why business account','why choose role','account types','business vs driver','which account should i choose'], answer: 'Choose Business if you are a person or organisation sending parcels. Choose Driver if you want to apply to carry parcels and earn from eligible journeys. These workspaces have different permissions and onboarding steps; they are not interchangeable profile themes.' },
  { keys: ['operations team','who approves quote','who assigns driver','admin role','human support','talk to operations'], answer: 'Twale Operations is the human operational team responsible for reviewing exceptions and, in the current showcase workflow, issuing approved shipment quotes and managing authorised operational actions. Twale Assist explains processes but does not approve quotes, assign drivers, change shipment statuses, issue refunds or move money.' },
  { keys: ['does twale assist book parcel','can assistant make payment','can you track my parcel','can assist contact driver','can ai change shipment'], answer: 'Twale Assist is an information and guidance assistant. It can explain the product, answer common questions and suggest safe next steps. It does not itself create bookings, approve quotes, process payments, assign drivers, contact a courier or change a shipment. Use the relevant authenticated product screen or contact Operations for account-specific action.' },
  { keys: ['twale assist','what is assist','how assistant works','is this a human','are you ai','does assist learn'], answer: 'Twale Assist is a built-in product help assistant running in knowledge mode. It uses a curated Twale knowledge base, phrase matching, conversation context and local typo-tolerant matching. It does not require an OpenAI key, does not browse the web, and does not train itself from private customer chats. If it cannot confidently identify a question, it should ask for clarification rather than invent an answer.' },
  { keys: ['what if assistant wrong','wrong answer','report incorrect information','feedback assist','not understand question'], answer: 'If an answer seems wrong or does not match the screen you see, treat the live app and official Operations guidance as authoritative. Tell us the exact question and the answer that seemed incorrect, without sharing passwords, OTPs or private customer data. Twale Assist should not guess live account status or make policy promises.' },
  { keys: ['network problem','app offline','poor internet','low data','dead zone','sync later'], answer: 'The published driver description highlights low data use and a delivery trail designed to cope with weak network coverage and sync when signal returns. Do not assume every offline action is supported in this showcase web build. If a form or payment result is unclear, reconnect and check the shipment or transaction status before submitting again.' },
  { keys: ['contact twale','phone number','email address','support contact','complain to twale'], answer: 'For account-specific, payment or delivery issues, use the official contact details published on Twale’s website or app listing. Include the tracking reference and a concise description. Do not send passwords, OTPs, card PINs, CVVs, BVN or NIN through this chat. If you are unsure whether a contact is official, verify it on the Twale website first.' },
  { keys: ['why verified drivers','trust and safety','is driver safe','stranger carrying parcel','driver identity'], answer: 'Driver verification is intended to reduce risk and build trust. Twale’s published driver description lists identity checks, liveness, vehicle details and a guarantor. Verification does not eliminate every risk, so keep bookings and handovers inside the official workflow and report suspicious conduct promptly.' },
  { keys: ['can i send fragile item','valuable item','expensive goods','cash parcel','jewellery'], answer: 'Fragile, high-value or sensitive items may require special handling, insurance or may be excluded by policy. Do not assume they are accepted. Describe the item accurately and ask Operations to confirm acceptance, packaging requirements, declared-value rules and any applicable coverage before booking.' },
  { keys: ['delivery time','how long delivery takes','same day','express delivery','eta estimate','when arrive'], answer: 'Delivery time depends on route, departure schedule, traffic, weather, pickup readiness, driver availability and recipient availability. Twale’s route-based model can use a driver already travelling in the right direction, but that does not create a guaranteed arrival time. Use only the ETA shown or confirmed by Operations.' },
  { keys: ['driver sees recipient','customer phone hidden','anonymous delivery','data sharing with driver'], answer: 'The published product description says drivers should not see the sender’s or recipient’s personal names, business identity or phone numbers; they receive only the information needed to complete the job. The current data model also restricts shipment contacts. Never expose private details in screenshots or public messages.' },
  { keys: ['how is twale different from bus park','bus park delivery','traditional courier','dispatch rider comparison'], answer: 'Twale’s route-matching model aims to connect parcels with verified drivers already travelling toward the destination, including intercity routes. This differs from simply handing a package to an unknown person at a bus park or booking a dedicated dispatch trip. Actual route coverage and safeguards depend on the enabled operating network.' },
  { keys: ['can i trust twale','is twale legitimate','is my parcel secure','how protect parcels'], answer: 'Twale’s product design emphasises verified drivers, controlled access to customer details, shipment records and delivery confirmation. As with any delivery service, use the official booking and payment flow, keep your reference, package items securely and report unusual requests. Do not rely on an unverified personal account or unofficial payment link.' },
  { keys: ['what should i do first','first time user','new to twale','getting started','where begin'], answer: 'If you are sending a parcel, start by creating a Business account, completing your business/contact details and opening New shipment. Enter accurate pickup, destination, recipient and package details, then save the booking and wait for the approved quote. If you want to deliver parcels, register with a Driver account and complete the official verification steps.' },
  { keys: ['what is a shipment draft','draft meaning','quote pending meaning','awaiting payment meaning','ready for matching meaning'], answer: 'Draft means the shipment details have been saved but the booking is not yet fully quoted or dispatched. Quote pending means Operations has not yet issued the approved price. Awaiting payment means an approved quote is waiting for payment confirmation. Ready for matching means the payment workflow has moved the shipment to the stage where eligible driver matching can be considered; it does not by itself mean a driver has accepted it.' },
  { keys: ['assigned status meaning','picked up meaning','in transit meaning','delivered status','delivery failed status','cancelled status'], answer: 'Assigned means a driver has been formally linked to the shipment. Picked up means custody has been recorded as collected. In transit means the parcel is recorded as moving toward its destination. Delivered should only be used after successful handover and required confirmation. Delivery failed means an attempt could not be completed. Cancelled means the shipment has been cancelled through an authorised process. A status is only as reliable as its recorded event.' },
  { keys: ['can i use twale for my shop','online store delivery','instagram business deliveries','whatsapp orders'], answer: 'Twale is designed with online merchants and small businesses in mind. A seller can use a business workflow to organise parcel bookings and provide delivery visibility to customers where those features are enabled. Keep your own order reference linked to the Twale shipment reference so customer enquiries can be resolved quickly.' },
  { keys: ['what information do i need to book','details needed','pickup details','recipient details','parcel information'], answer: 'Prepare the pickup address and useful landmark, destination address and landmark, recipient contact details, parcel category, approximate weight and any handling notes. Use accurate phone numbers and confirm the recipient can receive the parcel. Only provide personal information in the secure booking flow, not in a public support conversation.' },
  { keys: ['what is route optimisation','route efficiency','why driver already going','reduce empty trips'], answer: 'Route optimisation means choosing or grouping journeys to reduce unnecessary distance, backtracking and unused vehicle capacity while respecting delivery windows, safety and parcel fit. Twale’s central concept is to match parcels to existing compatible journeys, potentially reducing empty running and making better use of available transport capacity.' },
  { keys: ['what if driver asks otp','collection code safety','share verification code','one time password driver'], answer: 'Never share your account login OTP, password, card PIN or banking verification code with a driver or someone claiming to be support. A delivery collection code, if the official app explicitly issues one, is different from your account or banking OTP; use it only at the intended handover step in the official app.' },
  { keys: ['can twale deliver documents','documents delivery','business documents','envelopes'], answer: 'Documents may fit the general parcel-delivery use case, but acceptance depends on the active service rules, packaging and route availability. Do not send original identity, legal or financial documents without confirming the service terms and appropriate handling requirements.' },
  { keys: ['what happens after booking','after i save shipment','next step after draft','what next after quote'], answer: 'After saving a shipment draft, check that a tracking reference is shown. The next step in the showcase is for authorised Operations to review the details and issue a quote. Once the approved quote is available, the payer can use the official Pay now flow. Do not arrange collection until the shipment has been formally approved and assigned through the live workflow.' },
  { keys: ['why do you need recipient phone','why provide address','why parcel weight','why package description'], answer: 'Accurate destination, contact and package information helps assess route suitability, delivery feasibility, vehicle capacity, handling needs and recipient availability. Provide only what is required and keep it accurate. Do not put sensitive personal details in free-text notes unless the secure booking form specifically requests them.' },
  { keys: ['what if recipient changes number','recipient wrong number','wrong phone number','cannot reach receiver'], answer: 'If the recipient contact is incorrect or unavailable, contact Operations before dispatch or handover. Do not expose the number publicly or ask a driver to improvise with unrelated contacts. The team should confirm the correct authorised recipient details and update the shipment only through the permitted workflow.' },
  { keys: ['can i send parcel without account','guest booking','book as guest','no registration'], answer: 'The current showcase shipment workflow requires an authenticated Business account to save a shipment to the account. Guest booking is not confirmed as enabled. Create an account and use the appropriate role to continue.' },
  { keys: ['how do i know driver verified','verified badge','driver status verified','driver pending approval'], answer: 'A driver is eligible for live offers only after the authorised verification process marks the account Verified. A profile being complete or a checklist being submitted is not the same as approval. If the status is pending or under review, wait for Operations and do not attempt to collect a parcel.' },
  { keys: ['what if my payment is deducted','money deducted but pending','paid twice','payment failed but debited'], answer: 'Do not immediately pay again. Keep the Paystack transaction reference, note the amount and time, then check the shipment payment status. Contact Operations for reconciliation if the status remains pending or the checkout result is unclear. A bank debit notification alone does not prove that Twale has verified the payment.' },
  { keys: ['do drivers see what is inside','parcel contents privacy','open parcel','driver inspect package'], answer: 'Do not assume drivers are authorised to open private packages. The sender must describe the parcel accurately and comply with safety and restricted-item rules. If an inspection is required by policy or law, it should follow the authorised procedure and respect privacy and safety requirements.' },
]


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
