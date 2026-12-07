# Twale security and release checklist

This checklist is for the coordinated release after all eight product workstreams are reviewed. A passing frontend build does not mean the live Supabase or Paystack workflows have been configured or tested.

## Before the single Vercel upload

- [ ] Confirm the target Vercel project and production domain.
- [ ] Configure the public client variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- [ ] Configure server-only secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (or the supported `SUPABASE_SECRET_KEY`), and `PAYSTACK_SECRET_KEY`.
- [ ] Configure `TWALE_ADMIN_EMAILS` with only confirmed, email-verified Operations accounts.
- [ ] Set `TWALE_APP_URL` to the approved HTTPS Twale application origin.
- [ ] Add `PAYSTACK_SECRET_KEY` as a server-only production secret; it is currently absent from the Vercel project environment.
- [ ] Add `TWALE_ADMIN_EMAILS` with confirmed, email-verified Operations addresses; it is currently absent from the Vercel project environment.
- [ ] Set `TWALE_APP_URL` explicitly; it is currently absent. The code fallback now points to the existing project domain `https://twale-theta.vercel.app`.
- [ ] In Supabase Auth security settings, enable leaked-password protection; the connected Twale project currently reports this protection as disabled.
- [ ] Confirm Supabase Auth Site URL, allowed redirect URLs and email-confirmation templates for the production domain.
- [ ] Confirm the Paystack webhook points to `/api/payments/webhook` and the secret key matches the configured environment.
- [ ] Never place the Supabase service-role key or Paystack secret in a `VITE_*` variable or client-side code.

## Supabase database and storage

The live Twale project has its original core schema applied. The newer delivery, verification, payout and notification migrations are not yet in its migration history. The existing `delivery_proofs` table is an older six-column version with zero rows; migration `20261207000200` has been made backward-compatible to extend that table while preserving its legacy columns. Review this migration before applying it.

Apply migrations in filename order only after checking the live project schema and taking a database backup:

1. `20261207000100_driver_delivery_milestones.sql`
2. `20261207000200_proof_of_delivery.sql`
3. `20261207000300_driver_verification_and_payouts.sql`
4. `20261207000400_account_notifications.sql`

The repository does not include the original bootstrap schema migration. Confirm that the existing project already has the referenced base tables, columns, enums, RPCs and relationships before applying these additions.

- [ ] Confirm the private `delivery-proofs` and `driver-verification` storage buckets and their size/MIME restrictions.
- [ ] Confirm only authenticated, authorised users can request signed uploads or signed proof downloads.
- [ ] Confirm RLS policies and service-role grants on all account, shipment, proof, verification, payout and notification tables.
- [ ] Confirm notification triggers are installed and test that one user cannot read or mark another user's notifications.
- [ ] Confirm the driver verification review RPC and shipment/offer RPCs exist and match the API parameter names.

## End-to-end release tests

Use test accounts and Paystack test mode before enabling production payments.

- [ ] Create and confirm a business account; sign out and sign back in.
- [ ] Create and confirm a driver account; verify its initial status is pending.
- [ ] Complete each profile and verify that dashboards show only account-owned records.
- [ ] Save a shipment draft and verify its tracking reference and city-level public tracking.
- [ ] Issue an Operations quote and test successful, pending, failed and mismatched payment reconciliation.
- [ ] Verify the wallet demo never changes balance or initiates a transaction.
- [ ] Submit driver documents, review them as an allowlisted Operations account and verify offer eligibility changes only after approval.
- [ ] Send and accept a driver offer; confirm pickup and in-transit milestones must occur in order.
- [ ] Submit private proof of delivery and verify that only the sender and assigned driver can retrieve a short-lived signed URL.
- [ ] Create a payout record, then record the transfer reference only after an external transfer has cleared.
- [ ] Generate shipment, payment, offer, verification and payout notifications; test unread counts and mark-as-read.
- [ ] Test Twale Assist prompts and answers for business, driver and Operations roles.
- [ ] Test keyboard navigation, reduced-motion preferences and layouts at 320, 360, 390, 430, 768 and desktop widths.

## Explicitly not enabled by these changes

- Wallet top-ups or stored wallet balances.
- Automatic bank transfers or driver disbursements.
- Continuous GPS tracking.
- Automatic shipment dispatch without Operations review.
- A guarantee of service coverage on every route or in every Nigerian city.

Do not describe any of these as live until the corresponding production integration is implemented and verified.
