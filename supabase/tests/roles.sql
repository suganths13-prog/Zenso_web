begin;
set local plpgsql.check_asserts=on;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460@example.invalid',now(),'{"role":"super_admin"}'),
('b31ff216-dc54-4b87-919b-58bf34b81461','b31ff216-dc54-4b87-919b-58bf34b81461@example.invalid',now(),'{"role":"super_admin"}'),
('b31ff216-dc54-4b87-919b-58bf34b81462','b31ff216-dc54-4b87-919b-58bf34b81462@example.invalid',now(),'{"role":"super_admin"}'),
('b31ff216-dc54-4b87-919b-58bf34b81463','b31ff216-dc54-4b87-919b-58bf34b81463@example.invalid',now(),'{"role":"super_admin"}'),
('b31ff216-dc54-4b87-919b-58bf34b81464','b31ff216-dc54-4b87-919b-58bf34b81464@example.invalid',now(),'{"role":"super_admin"}'),
('b31ff216-dc54-4b87-919b-58bf34b81465','b31ff216-dc54-4b87-919b-58bf34b81465@example.invalid',now(),'{"role":"super_admin"}');
insert into auth.sessions(id,user_id,created_at,updated_at) select id,id,now(),now() from public.profiles where id in ('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81461','b31ff216-dc54-4b87-919b-58bf34b81462','b31ff216-dc54-4b87-919b-58bf34b81463','b31ff216-dc54-4b87-919b-58bf34b81464','b31ff216-dc54-4b87-919b-58bf34b81465');
do $$ begin assert (select count(*) from public.profiles where role='customer' and id in ('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81461','b31ff216-dc54-4b87-919b-58bf34b81462','b31ff216-dc54-4b87-919b-58bf34b81463','b31ff216-dc54-4b87-919b-58bf34b81464','b31ff216-dc54-4b87-919b-58bf34b81465'))=6; end $$;
update public.profiles set role='super_admin' where id='b31ff216-dc54-4b87-919b-58bf34b81464';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81464","session_id":"b31ff216-dc54-4b87-919b-58bf34b81464","role":"authenticated"}',true);
select public.manage_account('b31ff216-dc54-4b87-919b-58bf34b81463','admin',true);
insert into public.system_settings(name,value) values('test-rls','true');
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81463","session_id":"b31ff216-dc54-4b87-919b-58bf34b81463","role":"authenticated"}',true);
select public.manage_account('b31ff216-dc54-4b87-919b-58bf34b81462','staff',true,'TEMP-ZEN-123');
select public.manage_account('b31ff216-dc54-4b87-919b-58bf34b81465','customer',false);
do $$ begin assert (select count(*) from public.system_settings)=0;
assert exists(select 1 from public.staff_profiles where user_id='b31ff216-dc54-4b87-919b-58bf34b81462'); end $$;
do $$ begin perform public.manage_account('b31ff216-dc54-4b87-919b-58bf34b81461','admin',true); raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
reset role;
insert into public.orders(customer_id,assigned_to) values('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81462'),('b31ff216-dc54-4b87-919b-58bf34b81461',null);
set local role authenticated;
insert into public.categories(name,slug,is_active) values ('Test','z-rls',true),('Hidden','z-hidden',false);
insert into public.products(category_id,name,slug,sku,base_price,is_active) select id,name,slug,slug,100,true from public.categories where slug in ('z-rls','z-hidden');
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81462","session_id":"b31ff216-dc54-4b87-919b-58bf34b81462","role":"authenticated"}',true);
do $$ begin perform public.manage_account('b31ff216-dc54-4b87-919b-58bf34b81461','admin',true); raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin insert into public.categories(name,slug) values('denied','denied'); raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin assert (select count(*) from public.orders)=1;
assert (select count(*) from public.assigned_contacts())=1;
assert (select count(*) from public.profiles)=1; end $$;
update public.orders set order_status='confirmed';
do $$ begin assert exists(select from public.orders where order_status='confirmed'); end $$;
do $$ begin update public.orders set order_status='delivered'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin update public.orders set customer_id='b31ff216-dc54-4b87-919b-58bf34b81461',order_status='shipped'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
insert into public.carts(user_id) values('b31ff216-dc54-4b87-919b-58bf34b81460');
insert into public.addresses(full_name,phone,house_number,street,city,state,pincode) values('Test','9000000000','5','Test','Test','Test','641001');
update public.profiles set full_name='Own name';
do $$ begin assert (select count(*) from public.profiles where full_name='Own name')=1;
assert (select count(*) from public.products where slug in ('z-rls','z-hidden'))=1; end $$;
do $$ begin update public.profiles set role='admin'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin update public.profiles set is_active=true; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public.manage_account('b31ff216-dc54-4b87-919b-58bf34b81460','staff',true,'123'); raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81461","session_id":"b31ff216-dc54-4b87-919b-58bf34b81461","role":"authenticated"}',true);
do $$ begin assert (select count(*) from public.carts)=0;
assert (select count(*) from public.addresses)=0;
assert (select count(*) from public.profiles)=1;
delete from public.addresses; assert not found; end $$;
do $$ begin insert into public.carts(user_id) values('b31ff216-dc54-4b87-919b-58bf34b81460'); raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81465","session_id":"b31ff216-dc54-4b87-919b-58bf34b81465","role":"authenticated"}',true);
do $$ begin assert zenso_private.actor() is null; assert (select count(*) from public.profiles)=0; end $$;
reset role;
delete from auth.sessions where id='b31ff216-dc54-4b87-919b-58bf34b81460';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
do $$ begin assert zenso_private.actor() is null; assert not exists(select from public.carts); end $$;
reset role;
select 'RLS checks complete' as result;
rollback;
