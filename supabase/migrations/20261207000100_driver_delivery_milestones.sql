-- Driver milestone updates are transactional and scoped to the authenticated assigned driver.
create or replace function public.twale_update_driver_milestone(
  p_shipment_id uuid,
  p_driver_id uuid,
  p_next_status text,
  p_description text default null
)
returns table (shipment_id uuid, tracking_code text, status text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := p_driver_id;
  v_current_status text;
  v_tracking_code text;
  v_description text;
begin
  if v_user_id is null then
    raise exception 'A driver identity is required.';
  end if;

  if p_next_status not in ('picked_up', 'in_transit', 'delivered') then
    raise exception 'This delivery milestone is not supported.';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = v_user_id and p.account_type = 'driver'
  ) then
    raise exception 'A driver account is required.';
  end if;

  if not exists (
    select 1 from public.driver_profiles d
    where d.user_id = v_user_id and d.verification_status = 'verified'
  ) then
    raise exception 'Driver verification is required.';
  end if;

  select s.status, s.tracking_code
    into v_current_status, v_tracking_code
  from public.shipments s
  where s.id = p_shipment_id and s.assigned_driver_id = v_user_id
  for update;

  if not found then
    raise exception 'This delivery is not assigned to your account.';
  end if;

  if not (
    (v_current_status = 'assigned' and p_next_status = 'picked_up') or
    (v_current_status = 'picked_up' and p_next_status = 'in_transit') or
    (v_current_status = 'in_transit' and p_next_status = 'delivered')
  ) then
    raise exception 'This delivery milestone is out of sequence or already completed.';
  end if;

  update public.shipments
  set status = p_next_status
  where id = p_shipment_id and assigned_driver_id = v_user_id;

  v_description := nullif(left(trim(coalesce(p_description, '')), 400), '');
  if v_description is null then
    v_description := case p_next_status
      when 'picked_up' then 'Driver confirmed parcel pickup.'
      when 'in_transit' then 'Driver confirmed the parcel is in transit.'
      when 'delivered' then 'Driver confirmed delivery completion.'
    end;
  end if;

  insert into public.shipment_events (shipment_id, actor_id, event_type, description)
  values (p_shipment_id, v_user_id, p_next_status, v_description);

  return query select p_shipment_id, v_tracking_code, p_next_status;
end;
$$;

revoke all on function public.twale_update_driver_milestone(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.twale_update_driver_milestone(uuid, uuid, text, text) to service_role;
