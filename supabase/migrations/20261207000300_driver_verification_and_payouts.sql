-- Private driver verification documents and auditable driver payout ledger.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('driver-verification', 'driver-verification', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public=false, file_size_limit=5242880,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf'];

create table if not exists public.driver_verification_submissions (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles(id) on delete restrict,
  identity_document_path text not null,
  vehicle_document_path text not null,
  driver_license_path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  rejection_reason text null check (rejection_reason is null or char_length(rejection_reason) <= 500),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz null,
  reviewed_by uuid null references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists driver_verification_submissions_status_idx
  on public.driver_verification_submissions(status, submitted_at desc);
create index if not exists driver_verification_submissions_driver_idx
  on public.driver_verification_submissions(driver_id, submitted_at desc);
alter table public.driver_verification_submissions enable row level security;
revoke all on public.driver_verification_submissions from anon, authenticated;
grant select, insert, update, delete on public.driver_verification_submissions to service_role;

create table if not exists public.driver_payouts (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles(id) on delete restrict,
  shipment_id uuid not null unique references public.shipments(id) on delete restrict,
  amount_minor bigint not null check (amount_minor >= 100),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'pending' check (status in ('pending','paid')),
  transfer_reference text null,
  paid_at timestamptz null,
  created_by uuid null references public.profiles(id) on delete set null,
  paid_by uuid null references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'pending' and paid_at is null and transfer_reference is null)
      or (status = 'paid' and paid_at is not null and transfer_reference is not null))
);
create index if not exists driver_payouts_driver_created_idx on public.driver_payouts(driver_id, created_at desc);
alter table public.driver_payouts enable row level security;
revoke all on public.driver_payouts from anon, authenticated;
grant select, insert, update, delete on public.driver_payouts to service_role;

create unique index if not exists driver_verification_one_pending_per_driver_idx on public.driver_verification_submissions(driver_id) where status = 'pending';
