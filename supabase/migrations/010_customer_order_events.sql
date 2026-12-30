-- Keep the internal audit table restricted to operations staff. Expose only state and time.
create function zenso_private.my_order_events(target uuid)
returns table(order_status public.fulfillment_state,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select h.order_status,h.created_at from public.order_status_history h
 join public.orders o on o.id=h.order_id
 where o.id=target and o.customer_id=auth.uid() and zenso_private.actor()='customer'
 order by h.created_at,h.order_status
$$;
create function public.my_order_events(target uuid)
returns table(order_status public.fulfillment_state,created_at timestamptz)
language sql stable security invoker set search_path='' as $$
 select * from zenso_private.my_order_events(target)
$$;
revoke all on function public.my_order_events(uuid),zenso_private.my_order_events(uuid) from public,anon;
grant execute on function public.my_order_events(uuid),zenso_private.my_order_events(uuid) to authenticated;
