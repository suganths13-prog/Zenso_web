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

insert into public.orders(id,customer_id) values('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81460');
update public.categories set is_active=true where id='b31ff216-dc54-4b87-919b-58bf34b81460';
update public.products set is_active=true where id='b31ff216-dc54-4b87-919b-58bf34b81460';
update public.product_variants set is_active=true,stock_quantity=4 where id='b31ff216-dc54-4b87-919b-58bf34b81460';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
do $$ declare lines jsonb:='[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":2}]';begin
 assert exists(select from public.my_order_events(auth.uid()) where order_status='pending');
 assert not exists(select from public.order_status_history);
 update public.profiles set full_name='QA',contact_phone='9000000001' where id=auth.uid(); assert found;
 begin update public.profiles set role='admin' where id=auth.uid();raise exception 'Escalation';exception when insufficient_privilege then null;end;
 insert into public.wishlist_items(product_id) values('b31ff216-dc54-4b87-919b-58bf34b81460');
 assert exists(select from public.wishlist_items);
 perform public.edit_customer_bag(lines,'move');
 assert not exists(select from public.wishlist_items);
 perform public.edit_customer_bag(lines,'merge');
 assert (select quantity from public.cart_items)=2;
 perform public.edit_customer_bag(lines,'add');
 assert (select quantity from public.cart_items)=4;
 begin perform public.edit_customer_bag(lines,'add');raise exception 'Excess stock';exception when check_violation then null;end;
 begin update public.cart_items set quantity=5;raise exception 'Direct stock bypass';exception when check_violation then null;end;
 perform public.edit_customer_bag(lines,'decrease');
 assert (select quantity from public.cart_items)=3;
 insert into public.wishlist_items(product_id) values('b31ff216-dc54-4b87-919b-58bf34b81460');
 insert into public.addresses(id,full_name,phone,house_number,street,city,state,pincode) values('b31ff216-dc54-4b87-919b-58bf34b81463','QA','9000000000','1','Street','City','State','641001');
 perform public.default_address('b31ff216-dc54-4b87-919b-58bf34b81460');
 perform public.default_address('b31ff216-dc54-4b87-919b-58bf34b81463');
 update public.addresses set city='Updated' where id='b31ff216-dc54-4b87-919b-58bf34b81463' and is_default;
 assert found;
end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81461","session_id":"b31ff216-dc54-4b87-919b-58bf34b81461","role":"authenticated"}',true);
do $$ begin
 assert not exists(select from public.my_order_events('b31ff216-dc54-4b87-919b-58bf34b81460'));
 assert not exists(select from public.cart_items);assert not exists(select from public.wishlist_items);
 assert not exists(select from public.addresses);
 begin perform public.default_address('b31ff216-dc54-4b87-919b-58bf34b81463');raise exception 'Address leakage';exception when insufficient_privilege then null;end;
 delete from public.wishlist_items;assert not found;
end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81462","session_id":"b31ff216-dc54-4b87-919b-58bf34b81462","role":"authenticated"}',true);
do $$ begin begin perform public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":1}]','add');raise exception 'Staff access';exception when insufficient_privilege then null;end;end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
do $$ begin
 delete from public.addresses where id='b31ff216-dc54-4b87-919b-58bf34b81463';assert found;
 delete from public.wishlist_items;assert found;
 perform public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":1}]','remove');assert not exists(select from public.cart_items);
end $$;
select 'Shopping checks complete' as result;
rollback;
