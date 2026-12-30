-- The customer never receives general UPDATE access to orders.
alter table public.orders add column customer_cancellation_reason text
 check (customer_cancellation_reason is null or
 (order_status='cancelled' and char_length(customer_cancellation_reason) between 1 and 500
 and customer_cancellation_reason ~ '[^[:space:]]'));
alter table public.order_status_history add column customer_cancellation_reason text
 check (customer_cancellation_reason is null or order_status='cancelled');

create or replace function zenso_private.guard_order() returns trigger language plpgsql security definer set search_path='' as $$
declare actor public.zenso_role:=zenso_private.actor();
begin
 if tg_op='UPDATE' and new.assigned_to is distinct from old.assigned_to and actor='staff' then
   raise insufficient_privilege using message='Admin assignment required';
 end if;
 if new.assigned_to is not null and (tg_op='INSERT' or new.assigned_to is distinct from old.assigned_to)
 and not exists(select from public.profiles where id=new.assigned_to and role='staff' and is_active and email_verified)
 then raise check_violation using message='Select active staff'; end if;
 if tg_op='INSERT' then
  if new.order_status<>'pending' then raise check_violation using message='Start at pending'; end if;
  return new;
 end if;
 if new.order_status is not distinct from old.order_status then return new; end if;
 if actor='customer' then
  if old.customer_id is distinct from auth.uid() or new.order_status<>'cancelled'
    or old.order_status not in ('pending','confirmed') or old.payment_status='paid'
    or new.customer_cancellation_reason is null
  then raise insufficient_privilege using message='Customer cancellation unavailable'; end if;
  return new;
 end if;
 if actor is null or actor not in ('staff','admin','super_admin') then raise insufficient_privilege; end if;
 if new.order_status='cancelled' then
  if old.order_status not in ('pending','confirmed','processing','packed')
    or (actor='staff' and old.order_status not in ('pending','confirmed'))
    or old.payment_status='paid'
  then raise insufficient_privilege using message='Cancellation restricted'; end if;
 elsif (old.order_status,new.order_status) not in (('pending','confirmed'),('confirmed','processing'),('processing','packed'),('packed','shipped'),('shipped','delivered'))
 then raise insufficient_privilege using message='Invalid transition';
 elsif old.payment_status in ('failed','refunded') or
 (new.order_status in ('shipped','delivered') and old.payment_status<>'paid' and lower(old.payment_method) not in ('cod','cash on delivery','cash_on_delivery'))
 then raise insufficient_privilege using message='Payment review required'; end if;
 return new;
end $$;

create or replace function zenso_private.record_order_status() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' or old.order_status is distinct from new.order_status then
  insert into public.order_status_history(order_id,previous_status,order_status,changed_by,actor_name,customer_cancellation_reason)
   values(new.id,old.order_status,new.order_status,auth.uid(),
    coalesce((select coalesce(nullif(full_name,''),role::text) from public.profiles where id=auth.uid()),'System'),new.customer_cancellation_reason);
 end if;
 return null;
end $$;

create function zenso_private.cancel_own_order(target uuid, expected timestamptz, reason text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if zenso_private.actor() is distinct from 'customer'::public.zenso_role then
  raise insufficient_privilege using message='Active customer required';
 end if;
 if reason is null or char_length(reason)>500 or reason !~ '[^[:space:]]' then
  raise check_violation using message='A cancellation reason is required (1-500 characters)';
 end if;
 update public.orders set order_status='cancelled', customer_cancellation_reason=btrim(reason)
 where id=target and customer_id=auth.uid() and updated_at=expected
 and order_status in ('pending','confirmed') and payment_status<>'paid';
 return found;
end $$;
create function public.cancel_own_order(target uuid, expected timestamptz, reason text)
returns boolean language sql security invoker set search_path='' as $$
 select zenso_private.cancel_own_order(target,expected,reason)
$$;
revoke all on function public.cancel_own_order(uuid,timestamptz,text),zenso_private.cancel_own_order(uuid,timestamptz,text) from public,anon;
grant execute on function public.cancel_own_order(uuid,timestamptz,text),zenso_private.cancel_own_order(uuid,timestamptz,text) to authenticated;
