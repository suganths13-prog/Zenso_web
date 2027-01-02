-- Keep existing IDs, images and publication choices intact.
insert into public.categories(name,slug,display_order,is_active) values
 ('Trousers','trousers',13,true),
 ('Sweatshirts','sweatshirts',14,true),
 ('Ethnic Wear','ethnic-wear',15,true)
on conflict (slug) do nothing;

-- Expose only published product IDs ranked by units sold in the past month.
create or replace function zenso_private.trending_styles()
returns table(style_id uuid,position_no bigint)
language sql stable security definer set search_path=''
as $$
 select i.product_id,row_number() over(order by sum(i.quantity) desc,i.product_id)
 from public.order_items i join public.orders o on o.id=i.order_id
 join public.products p on p.id=i.product_id join public.categories c on c.id=p.category_id
 where o.created_at>=now()-interval '30 days' and o.payment_status='paid'
 and o.order_status<>'cancelled' and p.is_active and c.is_active
 group by i.product_id order by 2 limit 100
$$;
create or replace function public.trending_styles()
returns table(style_id uuid,position_no bigint)
language sql stable security invoker set search_path=''
begin atomic
 select * from zenso_private.trending_styles() order by position_no;
end;
revoke all on function zenso_private.trending_styles(),public.trending_styles() from public;
grant execute on function zenso_private.trending_styles(),public.trending_styles() to anon, authenticated;
