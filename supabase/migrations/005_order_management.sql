-- Forward migration from 004. Orders are created by a trusted backend, not browser roles.
drop trigger check_status on public.orders;
drop function zenso_private.check_transition();
alter table public.orders drop constraint orders_status_check;
alter table public.orders rename column status to order_status;
update public.orders set order_status='shipped' where order_status='dispatched';
create type public.fulfillment_state as enum ('pending','confirmed','processing','packed','shipped','delivered','cancelled');
create type public.payment_state as enum ('pending','paid','failed','refunded');
alter table public.orders alter column order_status drop default;
alter table public.orders alter column order_status type public.fulfillment_state using order_status::public.fulfillment_state;
alter table public.orders alter column order_status set default 'pending',
 add column order_number text not null unique default ('ZN-'||upper(replace(gen_random_uuid()::text,'-',''))) check(order_number ~ '^[A-Za-z0-9_-]{1,48}$'),
 add column address_id uuid references public.addresses(id) on delete set null,
 add column customer_name text, add column customer_phone text, add column customer_email text,
 add column registered_at timestamptz, add column delivery_address text,
 add column subtotal numeric(14,2) not null default 0 check(subtotal>=0 and subtotal<'Infinity'),
 add column discount numeric(14,2) not null default 0 check(discount between 0 and subtotal),
 add column delivery_charge numeric(14,2) not null default 0 check(delivery_charge>=0 and delivery_charge<'Infinity'),
 add column total_amount numeric(15,2) generated always as (subtotal-discount+delivery_charge) stored,
 add column payment_method text not null default 'unspecified' check(length(trim(payment_method)) between 1 and 60),
 add column payment_status public.payment_state not null default 'pending',
 add column customer_notes text check(length(customer_notes)<=2000);
create index orders_address on public.orders(address_id);
create index orders_recent on public.orders(created_at desc,id);
create index orders_queue on public.orders(assigned_to,created_at desc);
update public.orders o set customer_name=p.full_name,customer_phone=p.phone,customer_email=p.email,registered_at=p.created_at
from public.profiles p where p.id=o.customer_id;

-- Snapshot only fulfillment fields. Never grant employees access to the address book.
create function zenso_private.order_contact() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient public.addresses;
begin
 select full_name,phone,email,created_at into new.customer_name,new.customer_phone,new.customer_email,new.registered_at
 from public.profiles where id=new.customer_id and role='customer';
 if not found then raise foreign_key_violation using message='Customer required'; end if;
 new.delivery_address:=null;
 if new.address_id is not null then
  select * into recipient from public.addresses where id=new.address_id and user_id=new.customer_id;
  if not found then raise foreign_key_violation using message='Delivery address must belong to customer'; end if;
  new.customer_phone:=recipient.phone;
  new.delivery_address:=concat_ws(', ',recipient.full_name,recipient.house_number,recipient.street,
   nullif(recipient.area,''),nullif(recipient.landmark,''),recipient.city,recipient.district,recipient.state,recipient.pincode);
 end if;
 return new;
end $$;
create trigger order_contact before insert on public.orders for each row execute function zenso_private.order_contact();

create table public.order_items(
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders on delete restrict,
 product_id uuid references public.products on delete set null, variant_id uuid,
 foreign key(variant_id,product_id) references public.product_variants(id,product_id) on delete set null (variant_id),
 product_name_snapshot text not null check(trim(product_name_snapshot)<>''), image_url text,
 size text not null, color text not null, quantity int not null check(quantity between 1 and 999),
 unit_price numeric(12,2) not null check(unit_price>=0 and unit_price<'Infinity'),
 total_price numeric(15,2) generated always as (quantity*unit_price) stored,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index order_lines on public.order_items(order_id);
create index line_products on public.order_items(product_id);
create index line_variants on public.order_items(variant_id,product_id);
create trigger set_updated before update on public.order_items for each row execute function zenso_private.touch();
create function zenso_private.line_snapshot() returns trigger language plpgsql set search_path='' as $$
begin
 select p.name,v.size,v.colour into new.product_name_snapshot,new.size,new.color
 from public.products p join public.product_variants v on v.product_id=p.id
 where p.id=new.product_id and v.id=new.variant_id;
 if not found then raise foreign_key_violation using message='Variant and product do not match'; end if;
 select image_url into new.image_url from public.product_images where product_id=new.product_id order by display_order,id limit 1;
 return new;
end $$;
create trigger line_snapshot before insert on public.order_items for each row execute function zenso_private.line_snapshot();

create table public.order_status_history(
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders on delete restrict,
 previous_status public.fulfillment_state,order_status public.fulfillment_state not null,
 changed_by uuid references public.profiles on delete set null, actor_name text not null,
 created_at timestamptz not null default clock_timestamp(),
 check(previous_status is distinct from order_status)
);
create index order_timeline on public.order_status_history(order_id,created_at);
create index history_actor on public.order_status_history(changed_by);
insert into public.order_status_history(order_id,order_status,actor_name)
 select id,order_status,'Migration baseline' from public.orders;

alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
revoke all on public.orders,public.order_items,public.order_status_history from public,anon,authenticated;
grant select on public.orders,public.order_items,public.order_status_history to authenticated;
grant update(order_status,assigned_to) on public.orders to authenticated;
-- Keep order_view and assigned_transition from 002. Limit admin writes to updates.
drop policy manage_orders on public.orders;
create policy admin_read_orders on public.orders for select to authenticated using ((select zenso_private.actor()) in ('admin','super_admin'));
create policy admin_update_orders on public.orders for update to authenticated using ((select zenso_private.actor()) in ('admin','super_admin'));
create policy visible_items on public.order_items for select to authenticated using (
 exists(select from public.orders o where o.id=order_id));
create policy visible_history on public.order_status_history for select to authenticated using (
 (select zenso_private.actor()) in ('staff','admin','super_admin') and exists(select from public.orders o where o.id=order_id));

create function zenso_private.guard_order() returns trigger language plpgsql security definer set search_path='' as $$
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
create trigger order_guard before insert or update of assigned_to,order_status on public.orders for each row execute function zenso_private.guard_order();
create function zenso_private.record_order_status() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' or old.order_status is distinct from new.order_status then
  insert into public.order_status_history(order_id,previous_status,order_status,changed_by,actor_name)
   values(new.id,old.order_status,new.order_status,auth.uid(),
    coalesce((select coalesce(nullif(full_name,''),role::text) from public.profiles where id=auth.uid()),'System'));
 end if;
 return null;
end $$;
create trigger order_audit after insert or update of order_status on public.orders for each row execute function zenso_private.record_order_status();
revoke all on function zenso_private.order_contact(),zenso_private.line_snapshot(),zenso_private.guard_order(),zenso_private.record_order_status() from public,anon,authenticated;

-- Allow an assigned employee to load only the exact image referenced by an order line.
create policy fulfillment_image on storage.objects for select to authenticated using (
 bucket_id='product-images' and (select zenso_private.actor())='staff' and
 exists(select from public.order_items i where i.image_url='/media/product-images/'||storage.objects.name)
);
