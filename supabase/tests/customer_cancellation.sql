-- Run as a single transaction. No fixture is committed.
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

select set_config('request.jwt.claims','{}',true);

insert into public.orders(id,order_number,customer_id,assigned_to,payment_status) values
('b31ff216-dc54-4b87-919b-58bf34b81460','CANCEL-006-0','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81462','pending'),
('b31ff216-dc54-4b87-919b-58bf34b81461','CANCEL-006-1','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81462','pending'),
('b31ff216-dc54-4b87-919b-58bf34b81462','CANCEL-006-2','b31ff216-dc54-4b87-919b-58bf34b81461','b31ff216-dc54-4b87-919b-58bf34b81462','pending'),
('b31ff216-dc54-4b87-919b-58bf34b81463','CANCEL-006-3','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81462','paid'),
('b31ff216-dc54-4b87-919b-58bf34b81464','CANCEL-006-4','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81462','pending');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81462","session_id":"b31ff216-dc54-4b87-919b-58bf34b81462","role":"authenticated"}',true);
update public.orders set order_status='confirmed' where order_number in ('CANCEL-006-1','CANCEL-006-4');
update public.orders set order_status='processing' where order_number='CANCEL-006-4';
do $$ begin
 perform public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81460',now(),'staff');
 raise exception 'Staff called customer RPC';
exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
do $$ declare reason text; begin
 foreach reason in array array[null,'',E' \n\t',repeat('x',501)] loop
  begin
   perform public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81460',now(),reason);
   raise exception 'Invalid reason accepted';
  exception when check_violation then null; end;
 end loop;
 update public.orders set order_status='cancelled' where id='b31ff216-dc54-4b87-919b-58bf34b81460';
 assert not found;
 assert not public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81460',now()-interval '1 hour','stale');
 assert not public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81462',now(),'another customer');
 assert not public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81463',now(),'paid');
 assert not public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81464',now(),'processing');
 assert public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81460',now(),'  Wrong size  ');
 assert public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81461',now(),'Duplicate order');
 assert not public.cancel_own_order('b31ff216-dc54-4b87-919b-58bf34b81460',now(),'repeated');
 assert exists(select from public.orders where id='b31ff216-dc54-4b87-919b-58bf34b81460' and order_status='cancelled' and customer_cancellation_reason='Wrong size');
end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81461","session_id":"b31ff216-dc54-4b87-919b-58bf34b81461","role":"authenticated"}',true);
do $$ begin
 assert not exists(select from public.orders where id='b31ff216-dc54-4b87-919b-58bf34b81460');
 assert not exists(select from public.order_status_history where order_id='b31ff216-dc54-4b87-919b-58bf34b81460');
end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81462","session_id":"b31ff216-dc54-4b87-919b-58bf34b81462","role":"authenticated"}',true);
do $$ begin
 assert (select count(*) from public.order_status_history where order_id='b31ff216-dc54-4b87-919b-58bf34b81460' and order_status='cancelled' and changed_by='b31ff216-dc54-4b87-919b-58bf34b81460' and customer_cancellation_reason='Wrong size')=1;
end $$;
select 'Cancellation checks complete' as result;
rollback;
