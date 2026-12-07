-- Account-scoped in-app notifications generated from trusted database events.
create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('shipment','payment','offer','verification','payout')),
  title text not null check (char_length(title) between 1 and 120),
  message text not null check (char_length(message) between 1 and 500),
  reference_type text null,
  reference_id uuid null,
  created_at timestamptz not null default now(),
  read_at timestamptz null
);

create index if not exists user_notifications_user_created_idx
  on public.user_notifications(user_id, created_at desc);
create index if not exists user_notifications_user_unread_idx
  on public.user_notifications(user_id, created_at desc) where read_at is null;

alter table public.user_notifications enable row level security;
revoke all on public.user_notifications from anon, authenticated;
grant select, insert, update, delete on public.user_notifications to service_role;

create or replace function public.twale_add_user_notification(
  p_user_id uuid,
  p_category text,
  p_title text,
  p_message text,
  p_reference_type text default null,
  p_reference_id uuid default null
)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.user_notifications(user_id, category, title, message, reference_type, reference_id)
  select p_user_id, p_category, left(p_title,120), left(p_message,500), p_reference_type, p_reference_id
  where p_user_id is not null;
$$;

create or replace function public.twale_notify_shipment_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_sender uuid;
  v_driver uuid;
  v_tracking text;
  v_title text;
  v_message text;
begin
  select sender_id, assigned_driver_id, tracking_code
    into v_sender, v_driver, v_tracking
  from public.shipments where id = new.shipment_id;
  if not found then return new; end if;

  v_title := case new.event_type
    when 'draft_created' then 'Shipment created'
    when 'quote_issued' then 'Delivery quote ready'
    when 'payment_confirmed' then 'Payment confirmed'
    when 'assigned' then 'Driver assigned'
    when 'picked_up' then 'Parcel picked up'
    when 'in_transit' then 'Parcel in transit'
    when 'delivered' then 'Delivery completed'
    when 'delivery_failed' then 'Delivery attempt needs attention'
    when 'cancelled' then 'Shipment cancelled'
    when 'returned' then 'Shipment returned'
    else 'Shipment update'
  end;
  v_message := case new.event_type
    when 'draft_created' then 'Shipment ' || v_tracking || ' has been saved to your account.'
    when 'quote_issued' then 'An approved delivery quote is available for shipment ' || v_tracking || '.'
    when 'payment_confirmed' then 'Payment for shipment ' || v_tracking || ' has been confirmed.'
    when 'assigned' then 'A verified delivery partner has been assigned to shipment ' || v_tracking || '.'
    when 'picked_up' then 'Shipment ' || v_tracking || ' has been picked up.'
    when 'in_transit' then 'Shipment ' || v_tracking || ' is now in transit.'
    when 'delivered' then 'Shipment ' || v_tracking || ' has been marked delivered.'
    when 'delivery_failed' then 'There is an update requiring attention for shipment ' || v_tracking || '.'
    when 'cancelled' then 'Shipment ' || v_tracking || ' has been cancelled.'
    when 'returned' then 'Shipment ' || v_tracking || ' has been returned.'
    else 'There is a new recorded update for shipment ' || v_tracking || '.'
  end;

  perform public.twale_add_user_notification(v_sender, 'shipment', v_title, v_message, 'shipment', new.shipment_id);
  if v_driver is not null and v_driver is distinct from v_sender then
    perform public.twale_add_user_notification(v_driver, 'shipment', v_title, v_message, 'shipment', new.shipment_id);
  end if;
  return new;
end;
$$;

drop trigger if exists twale_shipment_event_notification on public.shipment_events;
create trigger twale_shipment_event_notification
after insert on public.shipment_events
for each row execute function public.twale_notify_shipment_event();

create or replace function public.twale_notify_delivery_offer()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tracking text;
begin
  if new.status <> 'offered' then return new; end if;
  select tracking_code into v_tracking from public.shipments where id = new.shipment_id;
  perform public.twale_add_user_notification(
    new.driver_id, 'offer', 'New delivery offer',
    'Twale Operations sent you a delivery offer for shipment ' || coalesce(v_tracking, 'in your offers') || '.',
    'shipment', new.shipment_id
  );
  return new;
end;
$$;

drop trigger if exists twale_delivery_offer_notification on public.delivery_offers;
create trigger twale_delivery_offer_notification
after insert on public.delivery_offers
for each row execute function public.twale_notify_delivery_offer();

create or replace function public.twale_notify_payment_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tracking text;
  v_title text;
  v_message text;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;
  -- Successful payments are announced by the shipment's payment_confirmed event to avoid duplicate alerts.
  if new.status = 'success' then return new; end if;
  select tracking_code into v_tracking from public.shipments where id = new.shipment_id;
  v_title := case new.status
    when 'success' then 'Payment confirmed'
    when 'pending' then 'Payment initiated'
    when 'failed' then 'Payment needs attention'
    else 'Payment status updated'
  end;
  v_message := case new.status
    when 'success' then 'Your payment for shipment ' || coalesce(v_tracking, 'booking') || ' has been confirmed.'
    when 'pending' then 'Your payment for shipment ' || coalesce(v_tracking, 'booking') || ' is awaiting confirmation.'
    when 'failed' then 'Your payment for shipment ' || coalesce(v_tracking, 'booking') || ' was not confirmed. You can review it in Payments.'
    else 'The payment status for shipment ' || coalesce(v_tracking, 'booking') || ' has changed.'
  end;
  perform public.twale_add_user_notification(new.payer_id, 'payment', v_title, v_message, 'payment', new.id);
  return new;
end;
$$;

drop trigger if exists twale_payment_status_notification on public.payment_records;
create trigger twale_payment_status_notification
after insert or update of status on public.payment_records
for each row execute function public.twale_notify_payment_status();

create or replace function public.twale_notify_driver_payout()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tracking text;
  v_title text;
  v_message text;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;
  select tracking_code into v_tracking from public.shipments where id = new.shipment_id;
  if new.status = 'paid' then
    v_title := 'Driver payout recorded as paid';
    v_message := 'The payout for completed shipment ' || coalesce(v_tracking, 'delivery') || ' has been marked paid by Operations.';
  else
    v_title := 'New driver payout record';
    v_message := 'A payout record has been created for completed shipment ' || coalesce(v_tracking, 'delivery') || '.';
  end if;
  perform public.twale_add_user_notification(new.driver_id, 'payout', v_title, v_message, 'payout', new.id);
  return new;
end;
$$;

drop trigger if exists twale_driver_payout_notification on public.driver_payouts;
create trigger twale_driver_payout_notification
after insert or update of status on public.driver_payouts
for each row execute function public.twale_notify_driver_payout();

create or replace function public.twale_notify_driver_verification()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_title text;
  v_message text;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;
  v_title := case new.status
    when 'pending' then 'Driver documents received'
    when 'approved' then 'Driver account verified'
    when 'rejected' then 'Driver documents need an update'
    else 'Driver verification updated'
  end;
  v_message := case new.status
    when 'pending' then 'Your verification documents were submitted and are awaiting Operations review.'
    when 'approved' then 'Your driver account has been verified. Eligible delivery offers can now be sent to you.'
    when 'rejected' then 'Operations requested updated verification documents. Open Driver verification to review the next steps.'
    else 'Your driver verification status has changed. Open Driver verification for details.'
  end;
  perform public.twale_add_user_notification(new.driver_id, 'verification', v_title, v_message, 'verification', new.id);
  return new;
end;
$$;

drop trigger if exists twale_driver_verification_notification on public.driver_verification_submissions;
create trigger twale_driver_verification_notification
after insert or update of status on public.driver_verification_submissions
for each row execute function public.twale_notify_driver_verification();

revoke all on function public.twale_add_user_notification(uuid,text,text,text,text,uuid) from public, anon, authenticated;
revoke all on function public.twale_notify_shipment_event() from public, anon, authenticated;
revoke all on function public.twale_notify_delivery_offer() from public, anon, authenticated;
revoke all on function public.twale_notify_payment_status() from public, anon, authenticated;
revoke all on function public.twale_notify_driver_payout() from public, anon, authenticated;
revoke all on function public.twale_notify_driver_verification() from public, anon, authenticated;
grant execute on function public.twale_add_user_notification(uuid,text,text,text,text,uuid) to service_role;
