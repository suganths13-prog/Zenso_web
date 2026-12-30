-- Reuse orders, cart, line snapshots, customer ownership and inventory audit.
alter table public.orders
 add column checkout_key uuid,
 add column razorpay_order_id text unique,
 add column razorpay_payment_id text unique,
 add column gateway_method text,
 add column reserved_until timestamptz,
 add column restored_at timestamptz,
 add column refund_id text unique,
 add column refund_amount numeric(15,2) check(refund_amount>0 and refund_amount<=total_amount),
 add column refund_status text check(refund_status in ('requested','pending','processed','failed','review')),
 add column refund_by uuid references public.profiles,
 add column collected_by uuid references public.profiles,
 add column collected_at timestamptz,
 add column checkout_phone text,
 add unique(customer_id,checkout_key);
create index checkout_expiry on public.orders(reserved_until) where reserved_until is not null;
create index refund_admin on public.orders(refund_by);
create index cod_admin on public.orders(collected_by);
create table public.payment_events(
 event_id text primary key,order_id uuid not null references public.orders,
 event_type text not null, reference text, actor uuid references public.profiles,
 created_at timestamptz not null default clock_timestamp()
);
create index payment_events_order on public.payment_events(order_id,created_at);
create index payment_actor on public.payment_events(actor);
alter table public.payment_events enable row level security;
revoke all on public.payment_events from public,authenticated,anon;
grant select on public.payment_events to authenticated;
create policy admin_view on public.payment_events for select to authenticated using ((select zenso_private.actor()) in ('admin','super_admin'));

insert into public.system_settings(name,value) values('checkout','{"cod":false,"delivery":0}') on conflict do nothing;
create function zenso_private.checkout_options() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('cod',coalesce((value->>'cod')::boolean,false),'delivery',coalesce((value->>'delivery')::numeric,0))
 from public.system_settings where name='checkout'
$$;
create function public.checkout_options() returns jsonb language sql stable security invoker set search_path='' as $$
 select zenso_private.checkout_options()
$$;
create function zenso_private.configure_checkout(cod boolean,delivery numeric) returns void language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(zenso_private.actor() in ('admin','super_admin'),false) then raise insufficient_privilege;end if;
 if cod is null or delivery is null or delivery not between 0 and 100000 or round(delivery,2)<>delivery then raise check_violation; end if;
 update public.system_settings set value=jsonb_build_object('cod',cod,'delivery',delivery) where name='checkout';
 if not found then raise check_violation;end if;
end $$;
create function public.configure_checkout(cod boolean,delivery numeric) returns void language sql security invoker set search_path='' as $$
 select zenso_private.configure_checkout(cod,delivery)
$$;

-- Use an explicit stock transaction label in the existing audit trigger.
create or replace function zenso_private.stock_log() returns trigger language plpgsql security definer set search_path='' as $$
declare previous int:=coalesce(old.stock_quantity,0); current_qty int:=coalesce(new.stock_quantity,0);
begin
 if tg_op='UPDATE' and old.price_adjustment<>new.price_adjustment then
 insert into public.product_audit(product_id,sku,action,before_price,after_price,performed_by)
 values(new.product_id,new.sku,'variant_price_changed',to_jsonb(old.price_adjustment),to_jsonb(new.price_adjustment),auth.uid());
 end if;
 if tg_op<>'UPDATE' or previous<>current_qty then
 insert into public.inventory_movements(variant_id,variant_snapshot,sku,change_type,previous_quantity,new_quantity,quantity_change,reason,performed_by)
 values(new.id,coalesce(new.id,old.id),coalesce(new.sku,old.sku),
 case tg_op when 'INSERT' then 'opening' when 'DELETE' then 'removal' else case when current_setting('zenso.order_movement',true)='on' then 'order' else 'adjustment' end end,
 previous,current_qty,current_qty-previous,
 coalesce(nullif(trim(current_setting('zenso.stock_reason',true)),''),case tg_op when 'INSERT' then 'Opening balance' when 'DELETE' then 'Variant removed' else 'Product edit' end),auth.uid());
 end if;
 -- Invalidate an editor's version even for a stock-only adjustment.
 update public.products set updated_at=now() where id=coalesce(new.product_id,old.product_id);
 return null;
end $$;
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
 -- A payment-state change in this statement requires backend privileges.
 if new.order_status='cancelled' and new.payment_method='razorpay'
 and new.payment_status in ('failed','refunded') and old.payment_status is distinct from new.payment_status
 and old.order_status in ('pending','confirmed','processing','packed') then return new;end if;
 if old.refund_status in ('requested','pending','review') then raise insufficient_privilege; end if;
 if old.payment_method='razorpay' and old.payment_status<>'paid' and new.order_status<>'cancelled'
 then raise insufficient_privilege using message='Await verified capture';end if;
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

-- Any eligible cancellation (including the existing customer RPC) releases exactly once.
create function zenso_private.release_order() returns trigger language plpgsql security definer set search_path='' as $$
declare item record;
begin
 if old.checkout_key is not null and old.restored_at is null and old.order_status<>'cancelled' and new.order_status='cancelled' then
  perform set_config('zenso.stock_reason','Release '||old.order_number,true);
  perform set_config('zenso.order_movement','on',true);
  for item in select variant_id,quantity from public.order_items where order_id=old.id order by variant_id loop
   update public.product_variants set stock_quantity=stock_quantity+item.quantity where id=item.variant_id;
   if not found then raise check_violation;end if;
  end loop;
  perform set_config('zenso.order_movement','off',true);
  perform set_config('zenso.stock_reason','',true);
  new.restored_at:=clock_timestamp();new.reserved_until:=null;
  if new.payment_status='pending' and new.payment_method='razorpay' then new.payment_status:='failed';end if;
 end if;
 return new;
end $$;
create trigger release_order before update of order_status on public.orders for each row execute function zenso_private.release_order();
create function zenso_private.keep_reserved_variant() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.order_items i join public.orders o on o.id=i.order_id where i.variant_id=old.id
 and o.checkout_key is not null and o.order_status not in ('cancelled','delivered')) then raise check_violation using message='Variant has open orders';end if;
 return old;
end $$;
create trigger keep_reserved_variant before delete on public.product_variants for each row execute function zenso_private.keep_reserved_variant();

create function zenso_private.place_order(buyer uuid,token uuid,destination uuid,phone_number text,instructions text,method text,quote jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare cart uuid; addr public.addresses; config jsonb; entry record; actual jsonb:='[]';
 gross numeric:=0; savings numeric:=0; fee numeric; oid uuid; number text; line_count int;
begin
 if buyer is null or token is null or method is null or method not in ('cod','razorpay') then raise check_violation;end if;
 if method='cod' then
  if buyer is distinct from auth.uid() or zenso_private.actor() is distinct from 'customer'::public.zenso_role then raise insufficient_privilege;end if;
 elsif coalesce(auth.role(),'')<>'service_role' then raise insufficient_privilege;end if;
 perform 1 from public.profiles where id=buyer and role='customer' and is_active and email_verified and btrim(full_name)<>'' and email is not null for share;
 if not found then raise insufficient_privilege;end if;
 select id into cart from public.carts where user_id=buyer for update;
 select id into oid from public.orders where customer_id=buyer and checkout_key=token;
 if found then return oid;end if;
 if cart is null or phone_number is null or phone_number!~'^[6-9][0-9]{9}$' or length(instructions)>500 then raise check_violation;end if;
 select * into addr from public.addresses where id=destination and user_id=buyer for share;
 if not found or addr.phone!~'^([+]?91)?[6-9][0-9]{9}$' or addr.pincode!~'^[1-9][0-9]{5}$'
 or btrim(addr.full_name)='' or btrim(addr.house_number)='' or btrim(addr.street)='' or btrim(addr.city)='' or btrim(addr.state)=''
 then raise check_violation using message='Invalid address';end if;
 select value into config from public.system_settings where name='checkout' for share;
 fee:=(config->>'delivery')::numeric;
 if fee is null or fee not between 0 and 100000 or fee<>round(fee,2) or (method='cod' and (config->>'cod')::boolean is not true) then raise check_violation;end if;
 perform 1 from public.cart_items where cart_id=cart order by variant_id for update;
 select count(*) into line_count from public.cart_items where cart_id=cart;
 if line_count=0 then raise check_violation;end if;
 for entry in
  select i.variant_id,i.quantity,v.stock_quantity,(p.base_price+v.price_adjustment) as full_price,
  (coalesce(p.sale_price,p.base_price)+v.price_adjustment) as net
  from public.cart_items i join public.product_variants v on v.id=i.variant_id and v.product_id=i.product_id
  join public.products p on p.id=i.product_id join public.categories c on c.id=p.category_id
  where i.cart_id=cart and p.is_active and v.is_active and c.is_active order by v.id
  for update of v,p for share of c
 loop
  if entry.stock_quantity<entry.quantity or entry.net<0 then raise check_violation;end if;
  gross:=gross+entry.full_price*entry.quantity;
  savings:=savings+(entry.full_price-entry.net)*entry.quantity;
  actual:=actual||jsonb_build_array(jsonb_build_array(entry.variant_id,entry.quantity,entry.net*100));
 end loop;
 if line_count<>jsonb_array_length(actual) or gross-savings+fee<=0
 or quote is distinct from jsonb_build_object('fee',fee*100,'lines',actual) then raise check_violation using message='Review bag';end if;
 insert into public.orders(customer_id,checkout_key,address_id,checkout_phone,subtotal,discount,delivery_charge,payment_method,customer_notes,reserved_until)
 values(buyer,token,destination,phone_number,gross,savings,fee,method,nullif(btrim(instructions),''),case when method='razorpay' then now()+interval '15 minutes' end)
 returning id,order_number into oid,number;
 insert into public.order_items(order_id,product_id,variant_id,quantity,unit_price)
 select oid,i.product_id,i.variant_id,i.quantity,coalesce(p.sale_price,p.base_price)+v.price_adjustment
 from public.cart_items i join public.products p on p.id=i.product_id join public.product_variants v on v.id=i.variant_id where i.cart_id=cart;
 perform set_config('zenso.stock_reason','Order '||number,true);
 perform set_config('zenso.order_movement','on',true);
 update public.product_variants v set stock_quantity=v.stock_quantity-i.quantity from public.cart_items i where i.cart_id=cart and i.variant_id=v.id;
 perform set_config('zenso.order_movement','off',true);
 perform set_config('zenso.stock_reason','',true);
 delete from public.cart_items where cart_id=cart;
 return oid;
end $$;
create function public.place_order(buyer uuid,token uuid,destination uuid,phone_number text,instructions text,method text,quote jsonb)
returns uuid language sql security invoker set search_path='' as $$
 select zenso_private.place_order(buyer,token,destination,phone_number,instructions,method,quote)
$$;

create function zenso_private.collect_cod(target uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(zenso_private.actor() in ('admin','super_admin'),false) then raise insufficient_privilege;end if;
 update public.orders set payment_status='paid',collected_by=auth.uid(),collected_at=now()
 where id=target and payment_method='cod' and payment_status='pending' and order_status='delivered';
 if not found then raise check_violation;end if;
 insert into public.payment_events(event_id,order_id,event_type,actor) values('cod:'||target,target,'cod_collected',auth.uid());
end $$;
create function public.collect_cod(target uuid) returns void language sql security invoker set search_path='' as $$
 select zenso_private.collect_cod(target)
$$;

-- Payment transitions and event deduplication share the same transaction.
create function public.gateway_change(target uuid,action text,event_key text,details jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare o public.orders; pid text:=details->>'payment'; gid text:=details->>'gateway'; rid text:=details->>'refund'; who uuid:=(details->>'actor')::uuid;
begin
 select * into o from public.orders where id=target and payment_method='razorpay' and checkout_key is not null for update;
 if not found or event_key is null or length(event_key) not between 1 and 200 then raise check_violation;end if;
 insert into public.payment_events(event_id,order_id,event_type,reference,actor)
 values(event_key,target,action,coalesce(rid,pid,gid),who) on conflict do nothing;
 if not found then return false;end if;
 if action='claim' then
  if o.razorpay_order_id is not null or o.reserved_until is null or o.reserved_until<=now() then raise check_violation;end if;
  return true;
 elsif action='bind' then
  if gid is null or o.razorpay_order_id is not null or o.reserved_until is null or o.reserved_until<=now() then raise check_violation;end if;
  update public.orders set razorpay_order_id=gid where id=target;
  return true;
 elsif action='abort' then
  if o.payment_status='pending' then
   update public.orders set payment_status='failed',order_status='cancelled' where id=target;
  end if;
  return true;
 end if;
 if gid is null or gid is distinct from o.razorpay_order_id or pid is null or (details->>'amount')::numeric is distinct from o.total_amount*100 then raise check_violation;end if;
 if action='failed' then
  if o.payment_status='pending' then update public.orders set order_status='cancelled',payment_status='failed' where id=target;end if;
 elsif action='captured' then
  if o.razorpay_payment_id is not null and pid<>o.razorpay_payment_id then raise check_violation;end if;
  if o.payment_status in ('pending','failed') then
   if o.reserved_until<=now() and o.payment_status='pending' then
    update public.orders set payment_status='failed',order_status='cancelled' where id=target;
   end if;
   update public.orders set razorpay_payment_id=pid,gateway_method=details->>'channel',payment_status='paid',reserved_until=null,
   refund_status=case when order_status='cancelled' then 'review' else refund_status end where id=target;
  end if;
 elsif action in ('request','pending','processed','refund_failed') then
  if pid is distinct from o.razorpay_payment_id then raise check_violation;end if;
  if o.payment_status='refunded' then return true;end if;
  if o.payment_status<>'paid' then raise check_violation;end if;
  if action='request' then
   if o.order_status not in ('pending','confirmed','processing','packed','cancelled') or o.refund_status in ('pending','requested')
   or not exists(select from public.profiles where id=who and is_active and role in ('admin','super_admin')) then raise insufficient_privilege;end if;
   update public.orders set refund_status='requested',refund_amount=total_amount,refund_by=who where id=target;
  else
   if rid is null or (o.refund_id is not null and o.refund_id<>rid and o.refund_status<>'failed') then raise check_violation;end if;
   if action='processed' then
    update public.orders set refund_status='processed',refund_id=rid,refund_amount=total_amount,payment_status='refunded',
    order_status=case when order_status in ('shipped','delivered') then order_status else 'cancelled'::public.fulfillment_state end where id=target;
   elsif action='refund_failed' or o.refund_status is distinct from 'failed' then
    update public.orders set refund_status=case when action='refund_failed' then 'failed' else 'pending' end,refund_id=rid,refund_amount=total_amount where id=target;
   end if;
  end if;
 else raise check_violation;end if;
 return true;
end $$;
revoke all on function public.gateway_change(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.gateway_change(uuid,text,text,jsonb) to service_role;
grant usage on schema zenso_private to service_role;
grant select on public.orders to service_role;

do $$
declare sig text;
begin
 foreach sig in array array['checkout_options()','configure_checkout(boolean,numeric)','place_order(uuid,uuid,uuid,text,text,text,jsonb)','collect_cod(uuid)'] loop
  execute 'revoke all on function public.'||sig||',zenso_private.'||sig||' from public,anon';
  execute 'grant execute on function public.'||sig||',zenso_private.'||sig||' to authenticated';
 end loop;
end $$;
grant execute on function public.place_order(uuid,uuid,uuid,text,text,text,jsonb),zenso_private.place_order(uuid,uuid,uuid,text,text,text,jsonb) to service_role;
revoke all on function zenso_private.release_order(),zenso_private.keep_reserved_variant() from public,anon,authenticated;

-- Expire abandoned online orders even while the website is idle.
create function zenso_private.expire_reservations() returns void language plpgsql security definer set search_path='' as $$
declare oid uuid;
begin
 for oid in select id from public.orders where reserved_until<=now() and payment_status='pending' and payment_method='razorpay'
 order by reserved_until limit 100 for update skip locked loop
  perform public.gateway_change(oid,'abort','expired:'||oid,'{}');
 end loop;
end $$;
revoke all on function zenso_private.expire_reservations() from public,anon,authenticated;
create extension if not exists pg_cron;
select cron.schedule('zenso-reservations','* * * * *','select zenso_private.expire_reservations()');
