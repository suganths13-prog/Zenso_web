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
insert into public.addresses(id,user_id,full_name,phone,house_number,street,city,state,pincode)
values('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460','Test recipient','9000000000','5','Test','Test','Test','641001');
do $$ begin insert into public.orders(customer_id,address_id) values('b31ff216-dc54-4b87-919b-58bf34b81461','b31ff216-dc54-4b87-919b-58bf34b81460'); raise exception 'Expected denial'; exception when foreign_key_violation then null; end $$;
insert into public.categories(id,name,slug) values('b31ff216-dc54-4b87-919b-58bf34b81460','QA','qa-orders-005');
insert into public.products(id,name,category_id,base_price,sku,slug)
 values('b31ff216-dc54-4b87-919b-58bf34b81460','Snapshot','b31ff216-dc54-4b87-919b-58bf34b81460',100,'QA-ORD-005','qa-orders-005');
insert into public.product_variants(id,product_id,size,colour,sku)
 values('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460','M','Cherry','QA-ORD-005-M');
insert into public.orders(id,order_number,customer_id,address_id,assigned_to,subtotal,discount,delivery_charge,payment_method,payment_status)
 values('b31ff216-dc54-4b87-919b-58bf34b81460','QA-ORD-A','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81462',200,10,30,'COD','pending'),
 ('b31ff216-dc54-4b87-919b-58bf34b81461','QA-ORD-B','b31ff216-dc54-4b87-919b-58bf34b81461',null,null,0,0,0,'online','paid'),
 ('b31ff216-dc54-4b87-919b-58bf34b81462','QA-ORD-C','b31ff216-dc54-4b87-919b-58bf34b81461',null,'b31ff216-dc54-4b87-919b-58bf34b81462',0,0,0,'online','pending');
insert into public.order_items(order_id,product_id,variant_id,quantity,unit_price) values
 ('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460',2,100),('b31ff216-dc54-4b87-919b-58bf34b81461','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460',1,100);
do $$ begin insert into public.order_items(order_id,product_id,variant_id,quantity,unit_price) values('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81461',1,100); raise exception 'Expected denial'; exception when foreign_key_violation then null; end $$;
update public.products set name='Changed' where id='b31ff216-dc54-4b87-919b-58bf34b81460';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81462","session_id":"b31ff216-dc54-4b87-919b-58bf34b81462","role":"authenticated"}',true);
do $$ begin
 assert (select count(*) from public.orders)=2;
 assert (select count(*) from public.order_items)=1;
 assert (select count(*) from public.order_status_history)=2;
 assert (select count(*) from public.addresses)=0;
 assert exists(select from public.orders where total_amount=220 and customer_phone='9000000000' and delivery_address like '%641001%');
 assert exists(select from public.order_items where product_name_snapshot='Snapshot' and size='M' and color='Cherry' and total_price=200);
 assert not exists(select from public.profiles where id='b31ff216-dc54-4b87-919b-58bf34b81460');
 update public.orders set order_status='confirmed' where order_number='QA-ORD-B'; assert not found;
end $$;
do $$ begin update public.orders set payment_status='paid' where order_number='QA-ORD-A'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin update public.orders set assigned_to=null where order_number='QA-ORD-A'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin update public.orders set order_status='packed' where order_number='QA-ORD-A'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin delete from public.order_status_history; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
update public.orders set order_status='cancelled' where order_number='QA-ORD-C';
do $$ begin update public.orders set order_status='confirmed' where order_number='QA-ORD-C'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
update public.orders set order_status='confirmed' where order_number='QA-ORD-A';
update public.orders set order_status='processing' where order_number='QA-ORD-A';
do $$ begin update public.orders set order_status='cancelled' where order_number='QA-ORD-A'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
update public.orders set order_status='packed' where order_number='QA-ORD-A';
update public.orders set order_status='shipped' where order_number='QA-ORD-A';
update public.orders set order_status='delivered' where order_number='QA-ORD-A';
do $$ begin update public.orders set order_status='cancelled' where order_number='QA-ORD-A'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin assert (select count(*) from public.order_status_history where order_id='b31ff216-dc54-4b87-919b-58bf34b81460' and changed_by='b31ff216-dc54-4b87-919b-58bf34b81462')=5; end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81463","session_id":"b31ff216-dc54-4b87-919b-58bf34b81463","role":"authenticated"}',true);
update public.orders set assigned_to='b31ff216-dc54-4b87-919b-58bf34b81462' where order_number='QA-ORD-B';
do $$ begin update public.orders set order_status='cancelled' where order_number='QA-ORD-B'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
do $$ begin update public.orders set payment_status='paid' where order_number='QA-ORD-C'; raise exception 'Expected denial'; exception when insufficient_privilege then null; end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81462","session_id":"b31ff216-dc54-4b87-919b-58bf34b81462","role":"authenticated"}',true);
do $$ begin assert (select count(*) from public.orders)=3; end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
do $$ begin
 assert (select count(*) from public.order_items)=1;
 assert (select count(*) from public.orders)=1;
 assert not exists(select from public.order_status_history);
 update public.orders set order_status='confirmed'; assert not found;
end $$;
reset role;
select 'Order checks complete' as result;
rollback;
