-- Private, auditable proof of delivery. Uploads are issued only by the authenticated driver API.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('delivery-proofs', 'delivery-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = false, file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

create table if not exists public.delivery_proofs (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null unique references public.shipments(id) on delete restrict,
  driver_id uuid not null references public.profiles(id) on delete restrict,
  recipient_name text not null check (char_length(trim(recipient_name)) between 2 and 120),
  photo_path text not null unique,
  notes text null check (notes is null or char_length(notes) <= 500),
  delivered_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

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

  insert into public.delivery_proofs (shipment_id, driver_id, recipient_name, photo_path, notes, delivered_at)
  values (p_shipment_id, p_driver_id, v_recipient, v_photo, v_notes, v_delivered_at);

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
