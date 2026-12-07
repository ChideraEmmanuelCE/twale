# Twale payments

Twale uses Paystack-hosted checkout. The browser never receives the Paystack secret key and Twale does not collect or store card numbers, CVVs, bank passwords, or OTPs.

## Server environment variables

Configure these in the Vercel project **twale-showcase** for Production, Preview, and Development:

- `PAYSTACK_SECRET_KEY`: use the Paystack **test secret key** (`sk_test_...`) during QA. Do not use a public key here.
- `SUPABASE_SERVICE_ROLE_KEY`: the server-only service-role key from the Twale Supabase project. If the project uses the newer secret-key format, `SUPABASE_SECRET_KEY` is also accepted by the server helper.
- `TWALE_APP_URL`: the trusted callback origin. The current Vercel alias is configured. Change it to `https://twale.ng` only after the custom domain is attached and serving the application.

The Supabase service-role/secret key and Paystack secret key must never use a `VITE_` prefix and must never be committed to GitHub or sent to the browser.

- `TWALE_ADMIN_EMAILS`: comma-separated list of verified account email addresses allowed to access the operations queue and issue quotes. Configure only trusted operations administrators. This is checked server-side; hiding the UI is not the authorization control.

## Paystack dashboard

Set the Paystack webhook URL to:

`https://twale-showcase-ridea1.vercel.app/api/payments/webhook`

When the production domain is connected, the webhook URL can be changed to:

`https://twale.ng/api/payments/webhook`

The redirect callback is supplied during transaction initialization and returns to `/?payment=callback&reference=...`.

## Payment lifecycle

1. An authenticated business account requests payment for a shipment it owns.
2. The server loads the approved quote from Supabase. It does not accept a client-supplied amount.
3. The server creates a pending payment record and initializes a Paystack transaction in NGN (kobo).
4. The sender completes checkout on Paystack.
5. The callback and signed `charge.success` webhook both verify the transaction server-side.
6. Twale checks the reference, exact amount, and currency before marking the payment successful.
7. A successfully paid shipment moves from `quoted` / `awaiting_payment` to `ready_for_matching`, and a shipment event is recorded.
8. The payer can retrieve a server-authorized receipt for a confirmed payment and print or save it as PDF.
9. Allowlisted operations administrators can reconcile pending, failed, and abandoned payments against Paystack. The tool never manually marks a payment as successful.

A route estimate is not a quote and cannot be charged. An allowlisted operations administrator issues the final quote through the restricted Operations workspace. Only that approved database quote can be used to initialize checkout. Payment initialization is available only after an approved `quote_amount_minor` has been written to the shipment and the shipment status is `quoted` or `awaiting_payment`.

## Database status alignment

The legacy `payment_records_status_check` constraint conflicted with the payment lifecycle by allowing `successful` while the application uses `success`, and by rejecting `abandoned`. It has been removed. The remaining `payment_records_status_valid` constraint permits only `pending`, `success`, `failed`, `abandoned`, and `reversed`.

## Driver dispatch

1. Operations can offer a paid, `ready_for_matching` shipment only to a driver whose database verification status is `verified`.
2. The driver inbox returns only offers addressed to the signed-in verified driver and does not expose recipient contact details.
3. Offer acceptance calls the database transaction `twale_accept_delivery_offer`, which locks the offer and shipment, checks driver verification and shipment availability, assigns the driver, accepts that offer, withdraws competing offers, and records a shipment event in one transaction.
4. The acceptance function is `SECURITY INVOKER` and executable only by the server-side `service_role`; it is not callable by `anon` or `authenticated` clients.
5. Driver verification is not self-service. The visual onboarding checklist does not mark anyone verified. A trusted verification process must update the driver's status before live offers can be accepted.

## QA checklist

- Use only Paystack test-mode credentials first.
- Confirm an unquoted draft cannot initialize checkout.
- Confirm a sender cannot pay another sender's shipment.
- Confirm changing the request body amount has no effect; the amount comes from the database.
- Confirm successful verification changes the payment record and shipment once.
- Confirm repeated callbacks/webhooks are idempotent.
- Confirm receipts are returned only to the payer for a successful payment.
- Confirm reconciliation uses the Paystack verify endpoint and never trusts a browser-supplied amount or status.
- Confirm only database-verified drivers receive offers and concurrent accept attempts cannot assign the same shipment twice.
- Confirm accepting one offer withdraws other outstanding offers for that shipment.
- Confirm failed, abandoned, pending, or amount-mismatched transactions never move a shipment into matching.
- Do not switch to live credentials until the business account, quote issuance, receipts, reconciliation, webhook configuration, and operational support process have been tested.
