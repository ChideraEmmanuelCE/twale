-- Private, auditable proof of delivery. Uploads are issued only by the authenticated driver API.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('delivery-proofs', 'delivery-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = false, file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- The original Twale core schema already creates delivery_proofs with
-- confirmed_at / confirmation_method / proof_reference. Extend that table
-- rather than assuming it is absent (CREATE TABLE IF NOT EXISTS won't alter it).
create table if not exists public.delivery_proofs (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null unique references public.shipments(id) on delete restrict,
  driver_id uuid not null references public.profiles(id) on delete restrict,
  recipient_name text not null,
  photo_path text not null,
  notes text,
  delivered_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirmation_method text,
  proof_reference text,
  created_at timestamptz not null default now()
);

alter table public.delivery_proofs
  add column if not exists driver_id uuid references public.profiles(id) on delete restrict,
  add column if not exists recipient_name text,
  add column if not exists photo_path text,
  add column if not exists notes text,
  add column if not exists delivered_at timestamptz default now(),
  add column if not exists confirmed_at timestamptz,
  add column if not exists confirmation_method text,
  add column if not exists proof_reference text;

-- Existing legacy rows may not have driver/photo data. Enforce the new proof
-- contract when the table is empty or all rows already satisfy it; otherwise
-- preserve legacy rows while the RPC validates every new submission.
do $$
begin
  if not exists (
    select 1 from public.delivery_proofs
    where driver_id is null or recipient_name is null or photo_path is null or delivered_at is null
  ) then
    alter table public.delivery_proofs
      alter column driver_id set not null,
      alter column recipient_name set not null,
      alter column photo_path set not null,
      alter column delivered_at set not null;
  end if;
end $$;

-- Keep legacy confirmation columns intact for existing clients/records. New
-- proof submissions always supply all new fields through the RPC below.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'delivery_proofs_recipient_name_length_check') then
    alter table public.delivery_proofs
      add constraint delivery_proofs_recipient_name_length_check
      check (recipient_name is null or char_length(trim(recipient_name)) between 2 and 120);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'delivery_proofs_notes_length_check') then
    alter table public.delivery_proofs
      add constraint delivery_proofs_notes_length_check
      check (notes is null or char_length(notes) <= 500);
  end if;
end $$;

create unique index if not exists delivery_proofs_photo_path_key
  on public.delivery_proofs(photo_path) where photo_path is not null;

alter table public.delivery_proofs enable row level security;
revoke all on public.delivery_proofs from anon, authenticated;
grant select on public.delivery_proofs to service_role;
grant insert, update, delete on public.delivery_proofs to service_role;

create or replace function public.twale_confirm_delivery_proof(
  p_shipment_id uuid,
  p_driver_id uuid,
  p_recipient_name text,
  p_photo_path text,
  p_notes text default null
)
returns table (shipment_id uuid, tracking_code text, status text, delivered_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_tracking_code text;
  v_delivered_at timestamptz := now();
  v_recipient text := trim(coalesce(p_recipient_name, ''));
  v_photo text := trim(coalesce(p_photo_path, ''));
  v_notes text := nullif(trim(coalesce(p_notes, '')), '');
begin
  if p_driver_id is null then raise exception 'A driver identity is required.'; end if;
  if char_length(v_recipient) < 2 or char_length(v_recipient) > 120 then
    raise exception 'Enter the recipient name (2 to 120 characters).';
  end if;
  if char_length(v_photo) < 10 or char_length(v_photo) > 500 or v_photo not like p_driver_id::text || '/' || p_shipment_id::text || '/%' then
    raise exception 'The proof photo reference is invalid.';
  end if;
  if v_notes is not null and char_length(v_notes) > 500 then raise exception 'Delivery notes are too long.'; end if;

  if not exists (
    select 1 from public.profiles p
    join public.driver_profiles d on d.user_id = p.id
    where p.id = p_driver_id and p.account_type = 'driver'
      and d.verification_status = 'verified'
  ) then raise exception 'Verified driver access is required.'; end if;

  select s.status, s.tracking_code into v_status, v_tracking_code
  from public.shipments s
  where s.id = p_shipment_id and s.assigned_driver_id = p_driver_id
  for update;

  if not found then raise exception 'This delivery is not assigned to your account.'; end if;
  if v_status <> 'in_transit' then raise exception 'Proof of delivery can only be submitted for an in-transit shipment.'; end if;

  insert into public.delivery_proofs (
    shipment_id, driver_id, recipient_name, photo_path, notes, delivered_at,
    confirmed_at, proof_reference
  )
  values (
    p_shipment_id, p_driver_id, v_recipient, v_photo, v_notes, v_delivered_at,
    v_delivered_at, v_photo
  );

  update public.shipments set status = 'delivered', updated_at = v_delivered_at
  where id = p_shipment_id and assigned_driver_id = p_driver_id and status = 'in_transit';

  insert into public.shipment_events (shipment_id, actor_id, event_type, description)
  values (p_shipment_id, p_driver_id, 'delivered',
    'Delivery confirmed by ' || v_recipient || '. Proof photo securely stored.' ||
    case when v_notes is not null then ' Driver note: ' || left(v_notes, 300) else '' end);

  return query select p_shipment_id, v_tracking_code, 'delivered'::text, v_delivered_at;
end;
$$;

revoke all on function public.twale_confirm_delivery_proof(uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.twale_confirm_delivery_proof(uuid, uuid, text, text, text) to service_role;
