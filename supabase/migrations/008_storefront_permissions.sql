-- Bind references at definition time. Anonymous sessions retain no private schema usage.
create or replace function public.subscribe_newsletter(address text) returns void language sql security invoker set search_path=''
begin atomic
 select zenso_private.subscribe_newsletter(address);
end;
create or replace function public.top_styles() returns table(style_id uuid,position_no bigint)
language sql stable security invoker set search_path=''
begin atomic
 select * from zenso_private.top_styles() order by position_no;
end;
