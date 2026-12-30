-- Public subscriptions are write-only. Do not reveal whether an address already exists.
create table public.newsletter_subscriptions (
 id uuid primary key default gen_random_uuid(),
 email text not null unique check (email=lower(btrim(email)) and length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
 created_at timestamptz not null default now()
);
alter table public.newsletter_subscriptions enable row level security;
revoke all on public.newsletter_subscriptions from public,anon,authenticated;
grant select on public.newsletter_subscriptions to authenticated;
create policy admin_read_subscriptions on public.newsletter_subscriptions for select to authenticated
 using ((select zenso_private.actor()) in ('admin','super_admin'));

create function zenso_private.subscribe_newsletter(address text) returns void language sql security definer set search_path='' as $$
 insert into public.newsletter_subscriptions(email) values(lower(btrim(address))) on conflict(email) do nothing
$$;
create function public.subscribe_newsletter(address text) returns void language sql security invoker set search_path='' as $$
 select zenso_private.subscribe_newsletter(address)
$$;

-- Expose only ranked active product ids. Do not disclose counts or order records.
create function zenso_private.top_styles() returns table(style_id uuid, position_no bigint)
language sql stable security definer set search_path='' as $$
 select i.product_id, row_number() over(order by sum(i.quantity) desc,i.product_id)
 from public.order_items i join public.orders o on o.id=i.order_id
 join public.products p on p.id=i.product_id join public.categories c on c.id=p.category_id
 where o.order_status='delivered' and o.payment_status='paid' and p.is_active and c.is_active
 group by i.product_id order by 2 limit 100
$$;
create function public.top_styles() returns table(style_id uuid,position_no bigint)
language sql stable security invoker set search_path='' as $$
 select * from zenso_private.top_styles() order by position_no
$$;
revoke all on function zenso_private.subscribe_newsletter(text), public.subscribe_newsletter(text), zenso_private.top_styles(), public.top_styles() from public;
grant execute on function zenso_private.subscribe_newsletter(text), public.subscribe_newsletter(text), zenso_private.top_styles(), public.top_styles() to anon,authenticated;
