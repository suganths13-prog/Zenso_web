-- Resolve identity without querying profiles through its own policies.
grant usage on schema zenso_private to authenticated;
create function zenso_private.actor() returns public.zenso_role
language sql stable security definer set search_path='' as $$
 select p.role from public.profiles p join auth.sessions s on s.user_id=p.id
 where p.id=auth.uid() and p.is_active and p.email_verified
 and s.id=(auth.jwt()->>'session_id')::uuid and (s.not_after is null or s.not_after>now())
$$;
revoke all on function zenso_private.actor() from public,anon;
grant execute on function zenso_private.actor() to authenticated;

grant select,update(full_name,avatar_url) on public.profiles to authenticated;
create policy profile_read on public.profiles for select to authenticated using (
 (id=(select auth.uid()) and (select zenso_private.actor()) is not null)
 or ((select zenso_private.actor()) in ('admin','super_admin') and role in ('customer','staff')) or (select zenso_private.actor())='super_admin');
create policy profile_edit on public.profiles for update to authenticated using (
 id=(select auth.uid()) and (select zenso_private.actor()) is not null);
grant select,update(employee_code,designation,department,joining_date) on public.staff_profiles to authenticated;
create policy employee_read on public.staff_profiles for select to authenticated using (
 (user_id=(select auth.uid()) and (select zenso_private.actor())='staff') or (select zenso_private.actor()) in ('admin','super_admin'));
create policy employee_edit on public.staff_profiles for update to authenticated using ((select zenso_private.actor()) in ('admin','super_admin'));

-- No public role writes. Both the current target and desired role must be in scope.
create function zenso_private.manage_account(target uuid, desired public.zenso_role, enabled boolean, employee text)
returns void language plpgsql security definer set search_path='' as $$
declare caller public.zenso_role; old_role public.zenso_role;
begin
 perform 1 from public.profiles where id in (auth.uid(),target) order by id for update;
 caller:=zenso_private.actor();
 select role into old_role from public.profiles where id=target and email_verified;
 if caller is null or caller not in ('admin','super_admin') or target=auth.uid()
 or old_role is null or desired is null or enabled is null or old_role='super_admin' or desired='super_admin'
 or (caller='admin' and (old_role='admin' or desired='admin'))
 or (desired='staff' and old_role<>'staff' and nullif(trim(employee),'') is null)
 then raise insufficient_privilege using message='Account change denied'; end if;
 update public.profiles set role=desired,is_active=enabled where id=target;
 if desired='staff' and old_role<>'staff' then
 insert into public.staff_profiles(user_id,employee_code) values(target,trim(employee));
 elsif desired<>'staff' and old_role='staff' then
 delete from public.staff_profiles where user_id=target;
 end if;
end $$;
create function public.manage_account(target uuid, desired public.zenso_role, enabled boolean, employee text default null)
returns void language sql security invoker set search_path='' as $$
 select zenso_private.manage_account(target,desired,enabled,employee)
$$;
revoke all on function zenso_private.manage_account(uuid,public.zenso_role,boolean,text),public.manage_account(uuid,public.zenso_role,boolean,text) from public,anon;
grant execute on function zenso_private.manage_account(uuid,public.zenso_role,boolean,text),public.manage_account(uuid,public.zenso_role,boolean,text) to authenticated;

grant select on public.categories to anon,authenticated;
grant insert,update,delete on public.categories to authenticated;
create policy published on public.categories for select to anon,authenticated using (is_active);
create policy catalog_admin on public.categories for all to authenticated using ((select zenso_private.actor()) in ('admin','super_admin')) with check ((select zenso_private.actor()) in ('admin','super_admin'));

grant select on public.products to anon,authenticated;
grant insert,update,delete on public.products to authenticated;
create policy published on public.products for select to anon,authenticated using (is_active and exists(select 1 from public.categories c where c.id=category_id and c.is_active));
create policy catalog_admin on public.products for all to authenticated using ((select zenso_private.actor()) in ('admin','super_admin')) with check ((select zenso_private.actor()) in ('admin','super_admin'));

grant select on public.product_images to anon,authenticated;
grant insert,update,delete on public.product_images to authenticated;
create policy published on public.product_images for select to anon,authenticated using (exists(select 1 from public.products p where p.id=product_id and p.is_active));
create policy catalog_admin on public.product_images for all to authenticated using ((select zenso_private.actor()) in ('admin','super_admin')) with check ((select zenso_private.actor()) in ('admin','super_admin'));

grant select on public.product_variants to anon,authenticated;
grant insert,update,delete on public.product_variants to authenticated;
create policy published on public.product_variants for select to anon,authenticated using (is_active and exists(select 1 from public.products p where p.id=product_id and p.is_active));
create policy catalog_admin on public.product_variants for all to authenticated using ((select zenso_private.actor()) in ('admin','super_admin')) with check ((select zenso_private.actor()) in ('admin','super_admin'));

grant select on public.product_3d_assets to anon,authenticated;
grant insert,update,delete on public.product_3d_assets to authenticated;
create policy published on public.product_3d_assets for select to anon,authenticated using (is_active and exists(select 1 from public.products p where p.id=product_id and p.is_active));
create policy catalog_admin on public.product_3d_assets for all to authenticated using ((select zenso_private.actor()) in ('admin','super_admin')) with check ((select zenso_private.actor()) in ('admin','super_admin'));

grant select,insert,update,delete on public.addresses to authenticated;
create policy personal on public.addresses for all to authenticated
 using ((select zenso_private.actor())='customer' and user_id=(select auth.uid()))
 with check ((select zenso_private.actor())='customer' and user_id=(select auth.uid()));
grant select,insert,update,delete on public.carts to authenticated;
create policy personal on public.carts for all to authenticated
 using ((select zenso_private.actor())='customer' and user_id=(select auth.uid()))
 with check ((select zenso_private.actor())='customer' and user_id=(select auth.uid()));
grant select,insert,update,delete on public.cart_items to authenticated;
create policy personal on public.cart_items for all to authenticated
 using ((select zenso_private.actor())='customer' and exists(select 1 from public.carts c where c.id=cart_id and c.user_id=(select auth.uid())))
 with check ((select zenso_private.actor())='customer' and exists(select 1 from public.carts c where c.id=cart_id and c.user_id=(select auth.uid()))
 and exists(select 1 from public.product_variants v where v.id=variant_id and v.is_active));

grant select,insert,update,delete on public.system_settings to authenticated;
create policy settings on public.system_settings for all to authenticated using ((select zenso_private.actor())='super_admin');

grant select,insert,update,delete on public.orders to authenticated;
create policy manage_orders on public.orders for all to authenticated using ((select zenso_private.actor()) in ('admin','super_admin'));
create policy order_view on public.orders for select to authenticated using (
 ((select zenso_private.actor())='customer' and customer_id=(select auth.uid())) or
 ((select zenso_private.actor())='staff' and assigned_to=(select auth.uid())));
create policy assigned_transition on public.orders for update to authenticated
 using ((select zenso_private.actor())='staff' and assigned_to=(select auth.uid()))
 with check ((select zenso_private.actor())='staff' and assigned_to=(select auth.uid()));
create function zenso_private.check_transition() returns trigger language plpgsql set search_path='' as $$
begin
 if zenso_private.actor()='staff' and (
 (new.id,new.customer_id,new.assigned_to,new.created_at) is distinct from (old.id,old.customer_id,old.assigned_to,old.created_at)
 or (old.status,new.status) not in (('pending','processing'),('processing','dispatched'),('dispatched','delivered'))
 ) then raise insufficient_privilege using message='Order transition denied'; end if;
 return new;
end $$;
create trigger check_status before update on public.orders for each row execute function zenso_private.check_transition();

-- Expose only contact fields for the caller's assigned orders.
create function zenso_private.contacts() returns table(order_id uuid,full_name text,phone text)
language sql stable security definer set search_path='' as $$
 select o.id,p.full_name,p.phone from public.orders o join public.profiles p on p.id=o.customer_id
 where o.assigned_to=auth.uid() and zenso_private.actor()='staff' and p.role='customer'
$$;
create function public.assigned_contacts() returns table(order_id uuid,full_name text,phone text)
language sql stable security invoker set search_path='' as $$ select * from zenso_private.contacts() $$;
revoke all on function public.assigned_contacts(),zenso_private.contacts() from public,anon;
grant execute on function public.assigned_contacts(),zenso_private.contacts() to authenticated;
