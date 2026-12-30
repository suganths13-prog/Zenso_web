begin;
set local plpgsql.check_asserts=on;
set local role anon;
select public.subscribe_newsletter('Test-007@example.invalid');
select public.subscribe_newsletter('test-007@example.invalid');
do $$ begin
 begin perform public.subscribe_newsletter('abc');raise exception 'Accepted bad email';exception when check_violation then null; end;
 begin perform * from public.newsletter_subscriptions; raise exception 'Leaked addresses'; exception when insufficient_privilege then null; end;
 assert not exists(select from public.categories where not is_active);
 assert not exists(select from public.products where not is_active);
 perform * from public.top_styles();
end $$;
reset role;
do $$ begin assert (select count(*) from public.newsletter_subscriptions where email='test-007@example.invalid')=1; end $$;
select 'Storefront checks complete' as result;
rollback;
