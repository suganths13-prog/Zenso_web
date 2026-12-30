-- Preserve the verification state of the phone managed by auth.users.
alter table public.profiles add column contact_phone text check(contact_phone ~ '^[+]?[0-9]{10,15}$');
grant update(contact_phone) on public.profiles to authenticated;

create table public.wishlist_items(
 user_id uuid not null default auth.uid() references public.profiles on delete cascade,
 product_id uuid not null references public.products on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,product_id)
);
create index wishlist_product on public.wishlist_items(product_id);
alter table public.wishlist_items enable row level security;
revoke all on public.wishlist_items from public,anon,authenticated;
grant select,delete,insert(product_id) on public.wishlist_items to authenticated;
create policy personal on public.wishlist_items for all to authenticated
 using(user_id=(select auth.uid()) and (select zenso_private.actor())='customer')
 with check(user_id=(select auth.uid()) and (select zenso_private.actor())='customer'
 and exists(select 1 from public.products p where p.id=product_id and p.is_active));

-- Cover writes via PostgREST as well as the application. No inventory reservation.
create function zenso_private.check_bag_line() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from public.product_variants v join public.products p on p.id=v.product_id
 join public.categories c on c.id=p.category_id where v.id=new.variant_id and p.id=new.product_id
 and c.is_active and p.is_active and v.is_active and v.stock_quantity>=new.quantity
 and coalesce(p.sale_price,p.base_price)+v.price_adjustment>=0 for share of v,p,c)
 then raise check_violation using message='Unavailable variant or quantity'; end if;
 return new;
end $$;
revoke all on function zenso_private.check_bag_line() from public,anon,authenticated;
create trigger check_bag_line before insert or update on public.cart_items
 for each row execute function zenso_private.check_bag_line();

-- Lock the customer's cart before a read-modify-write. Merging is retry-safe.
create function public.edit_customer_bag(lines jsonb, operation text) returns int
language plpgsql security invoker set search_path='' as $$
declare cart uuid; line jsonb; vid uuid; pid uuid; qty int; previous int; capacity int; adjusted int:=0;
begin
 if zenso_private.actor() is distinct from 'customer'::public.zenso_role then raise insufficient_privilege; end if;
 if operation is null or operation not in ('add','remove','decrease','move','merge')
 or lines is null or jsonb_typeof(lines)<>'array' or jsonb_array_length(lines) not between 1 and 40
 or (operation<>'merge' and jsonb_array_length(lines)<>1) then raise invalid_parameter_value; end if;
 insert into public.carts(user_id) values(auth.uid()) on conflict(user_id) do update set updated_at=now() returning id into cart;
 for line in select value from jsonb_array_elements(lines) loop
  vid:=(line->>'variant')::uuid;qty:=(line->>'quantity')::integer;
  if vid is null or qty is null or qty not between 1 and 999 then raise invalid_parameter_value; end if;
  select quantity into previous from public.cart_items where cart_id=cart and variant_id=vid for update;
  if operation='remove' or (operation='decrease' and previous=1) then
   delete from public.cart_items where cart_id=cart and variant_id=vid;
   continue;
  end if;
  select v.product_id,least(999,v.stock_quantity) into pid,capacity from public.product_variants v
   join public.products p on p.id=v.product_id join public.categories c on c.id=p.category_id
   where v.id=vid and v.is_active and p.is_active and c.is_active and coalesce(p.sale_price,p.base_price)+v.price_adjustment>=0;
  if not found or capacity<1 then
   if operation='merge' then adjusted:=adjusted+1;continue;end if;
   raise check_violation;
  end if;
  if operation='merge' then
   if qty>capacity then adjusted:=adjusted+1;end if;
   qty:=least(capacity,greatest(qty,coalesce(previous,0)));
  elsif operation='decrease' then
   if previous is null then raise check_violation;end if;
   qty:=least(capacity,previous-1);
  else qty:=qty+coalesce(previous,0);
  end if;
  if qty>capacity then raise check_violation;end if;
  insert into public.cart_items(cart_id,product_id,variant_id,quantity) values(cart,pid,vid,qty)
   on conflict(cart_id,variant_id) do update set quantity=excluded.quantity;
  if operation='move' then delete from public.wishlist_items where user_id=auth.uid() and product_id=pid;end if;
 end loop;
 return adjusted;
end $$;

create function public.default_address(target uuid) returns void language plpgsql security invoker set search_path='' as $$
begin
 if zenso_private.actor() is distinct from 'customer'::public.zenso_role then raise insufficient_privilege;end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 update public.addresses set is_default=false where user_id=auth.uid() and is_default;
 update public.addresses set is_default=true where id=target and user_id=auth.uid();
 if not found then raise insufficient_privilege;end if;
end $$;
revoke all on function public.default_address(uuid),public.edit_customer_bag(jsonb,text) from public,anon;
grant execute on function public.default_address(uuid),public.edit_customer_bag(jsonb,text) to authenticated;
