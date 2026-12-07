# Twale Assist knowledge system

Twale Assist is intentionally a no-provider-key, deterministic knowledge assistant. It does not call OpenAI or another hosted language model.

## Source of truth

- `api/assist.ts`: request validation, rate limiting, conversation context, answer ranking and safe fallback.
- `server/assist-knowledge.ts`: additional curated product FAQs and answer content.
- `netlify/functions/assist.mts`: Netlify route adapter for `POST /api/assist`.

The base matcher contains 50 logistics and support topics. The extended catalogue adds 65 product-specific topics. Keep product claims aligned with the actual deployed implementation, not only roadmap or marketing descriptions.

## Topics covered

- What Twale is, the Yoruba meaning of the name, product purpose and route-matching model.
- Business, driver and recipient roles; account registration and getting started.
- Local and intercity delivery, service-area checks, route matching and driver journey declarations.
- Booking steps, shipment drafts, quote states, payments, receipts and reconciliation.
- Tracking references, shipment events, proof of delivery, failed delivery, returns and cancellations.
- Driver onboarding, verification, safety, capacity, earnings and privacy.
- Parcel packaging, restricted goods, fragile items, damage and claims.
- Merchant operations, bulk orders, customer service, network issues and security.
- What Twale Assist can and cannot do, including when to escalate to Operations.

## Typo tolerance

The matcher normalizes punctuation and case, recognises common Twale misspellings (including “Twally”), and uses a conservative one-edit correction against a small logistics vocabulary. It does not rewrite the user's message or claim to understand arbitrary English grammar. Ambiguous or unknown words should remain unchanged and fall through to clarification.

## Product truth and safety

- Do not state that a quote is approved until Operations issues it.
- Do not describe an indicative route estimate as a final price.
- Do not claim that a driver is verified because a checklist was completed.
- Do not claim live GPS, public recipient tracking, automated matching, escrow or automatic payouts are operational unless the active product confirms them.
- Do not invent coverage, delivery times, compensation, insurance, refunds or prohibited-item exceptions.
- Never ask for passwords, OTPs, card PINs, CVVs, BVN or NIN in chat.
- The assistant explains and guides; it does not create shipments, change statuses, assign drivers, approve quotes, process payments or issue refunds.
- Use official Operations/support for account-specific decisions and urgent incidents.

## Adding knowledge

Add a focused entry to `extendedKnowledge` with natural-language question variants in `keys` and a concise, safe answer in `answer`. Include how a user might ask the same thing informally, but avoid overlapping generic keys that could outrank more specific answers. Prefer a clarification question over inventing a policy or a live shipment fact.
