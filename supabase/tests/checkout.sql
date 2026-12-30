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

update public.profiles set full_name='QA' where id=auth.uid();
select public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":2}]','add');
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81463","session_id":"b31ff216-dc54-4b87-919b-58bf34b81463","role":"authenticated"}',true);
select public.configure_checkout(true,20);
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
do $$ declare q jsonb:='{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}';oid uuid;begin
 begin perform public.place_order(auth.uid(),'b31ff216-dc54-4b87-919b-58bf34b81462','b31ff216-dc54-4b87-919b-58bf34b81461','9000000000','','cod',q);raise exception 'Foreign address';exception when check_violation then null;end;
 begin perform public.place_order(auth.uid(),'b31ff216-dc54-4b87-919b-58bf34b81462',auth.uid(),'9000000000','','cod','{}');raise exception 'Quote bypass';exception when check_violation then null;end;
 update public.addresses set pincode='000000' where id=auth.uid();
 begin perform public.place_order(auth.uid(),'b31ff216-dc54-4b87-919b-58bf34b81462',auth.uid(),'9000000000','','cod',q);raise exception 'Bad PIN';exception when check_violation then null;end;
 update public.addresses set pincode='641001' where id=auth.uid();
 oid:=public.place_order(auth.uid(),'b31ff216-dc54-4b87-919b-58bf34b81462',auth.uid(),'9000000000','note','cod',q);
 assert public.place_order(auth.uid(),'b31ff216-dc54-4b87-919b-58bf34b81462',auth.uid(),'9000000000','note','cod',q)=oid;
 assert exists(select from public.orders where id=oid and payment_status='pending' and total_amount=220 and delivery_address is not null);
 assert exists(select from public.order_items where order_id=oid and quantity=2 and unit_price=100);
 assert not exists(select from public.cart_items);
 assert (select stock_quantity from public.product_variants where id=auth.uid())=2;
 assert public.cancel_own_order(oid,now(),'cancel');
 assert not public.cancel_own_order(oid,now(),'repeat');
 assert (select stock_quantity from public.product_variants where id=auth.uid())=4;
 begin perform public.gateway_change(oid,'captured','bad','{}');raise exception 'Access bypass';exception when insufficient_privilege then null;end;
end $$;
select public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":2}]','add');
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81461","session_id":"b31ff216-dc54-4b87-919b-58bf34b81461","role":"authenticated"}',true);
do $$ begin assert not exists(select from public.orders where checkout_key='b31ff216-dc54-4b87-919b-58bf34b81462');end $$;
reset role;
select set_config('request.jwt.claims','{"role":"service_role"}',true);
update public.product_variants set stock_quantity=1 where id='b31ff216-dc54-4b87-919b-58bf34b81460';
do $$ declare q jsonb:='{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}';begin
 begin perform public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81463','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','razorpay',q);raise exception 'excess';exception when check_violation then null;end;
 update public.product_variants set stock_quantity=0 where id='b31ff216-dc54-4b87-919b-58bf34b81460';
 begin perform public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81463','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','razorpay',q);raise exception 'no stock';exception when check_violation then null;end;
 update public.product_variants set stock_quantity=4 where id='b31ff216-dc54-4b87-919b-58bf34b81460';
end $$;
set local role service_role;
do $$ declare q jsonb:='{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}';oid uuid;d jsonb:='{"gateway":"order_test","payment":"pay_test","amount":22000,"channel":"upi","refund":"rfnd_test","actor":"b31ff216-dc54-4b87-919b-58bf34b81463"}';begin
 oid:=public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81463','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','razorpay',q);
 assert public.gateway_change(oid,'claim','qa:claim','{}');
 assert not public.gateway_change(oid,'claim','qa:claim','{}');
 assert public.gateway_change(oid,'bind','qa:bind',d);
 assert public.gateway_change(oid,'captured','qa:callback',d);
 assert not public.gateway_change(oid,'captured','qa:callback',d);
 assert public.gateway_change(oid,'captured','qa:hook',d);
 assert not public.gateway_change(oid,'captured','qa:hook',d);
 assert public.gateway_change(oid,'failed','qa:late-failure',d);
 assert (select payment_status='paid' from public.orders where id=oid);
 assert public.gateway_change(oid,'request','qa:request',d);
 assert public.gateway_change(oid,'pending','qa:pending',d);
 assert (select payment_status='paid' from public.orders where id=oid);
 assert public.gateway_change(oid,'processed','qa:processed',d);
 assert (select payment_status='refunded' and order_status='cancelled' from public.orders where id=oid);
end $$;
reset role;
do $$ begin assert (select stock_quantity from public.product_variants where id='b31ff216-dc54-4b87-919b-58bf34b81460')=4;end $$;

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
select public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":2}]','add');
reset role;
select set_config('request.jwt.claims','{"role":"service_role"}',true);
do $$ declare oid uuid;begin
 oid:=public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81464','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','razorpay','{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}');
 perform public.gateway_change(oid,'bind','qa:bind4','{"gateway":"order_4"}');
 perform public.gateway_change(oid,'failed','qa:failed','{"gateway":"order_4","amount":22000,"payment":"pay_four"}');
 assert (select payment_status='failed' and order_status='cancelled' and restored_at is not null from public.orders where id=oid);
 perform public.gateway_change(oid,'abort','qa:repeat4','{}');
 assert (select stock_quantity from public.product_variants where id='b31ff216-dc54-4b87-919b-58bf34b81460')=4;

end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
select public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":2}]','add');
reset role;
select set_config('request.jwt.claims','{"role":"service_role"}',true);
do $$ declare oid uuid;begin
 oid:=public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81465','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','razorpay','{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}');
 perform public.gateway_change(oid,'bind','qa:bind5','{"gateway":"order_5"}');
 perform public.gateway_change(oid,'abort','qa:cancel','{}');
 assert (select payment_status='failed' and order_status='cancelled' and restored_at is not null from public.orders where id=oid);
 perform public.gateway_change(oid,'abort','qa:repeat5','{}');
 assert (select stock_quantity from public.product_variants where id='b31ff216-dc54-4b87-919b-58bf34b81460')=4;

end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
select public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":2}]','add');
reset role;
select set_config('request.jwt.claims','{"role":"service_role"}',true);
do $$ declare oid uuid;begin
 oid:=public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81466','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','razorpay','{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}');
 perform public.gateway_change(oid,'bind','qa:bind6','{"gateway":"order_6"}');
 update public.orders set reserved_until=now()-interval '1 second' where id=oid;
 perform zenso_private.expire_reservations();
 assert (select payment_status='failed' and order_status='cancelled' and restored_at is not null from public.orders where id=oid);
 perform public.gateway_change(oid,'abort','qa:repeat6','{}');
 assert (select stock_quantity from public.product_variants where id='b31ff216-dc54-4b87-919b-58bf34b81460')=4;
 perform public.gateway_change(oid,'captured','qa:late','{"gateway":"order_6","amount":22000,"payment":"pay_late","channel":"card"}');
 assert (select order_status='cancelled' and refund_status='review' from public.orders where id=oid);
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81463","session_id":"b31ff216-dc54-4b87-919b-58bf34b81463","role":"authenticated"}',true);
select public.configure_checkout(false,20);
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
select public.edit_customer_bag('[{"variant":"b31ff216-dc54-4b87-919b-58bf34b81460","quantity":2}]','add');
do $$ begin begin perform public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81467','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','cod','{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}');raise exception 'COD disabled bypass';exception when check_violation then null;end;end $$;
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81463","session_id":"b31ff216-dc54-4b87-919b-58bf34b81463","role":"authenticated"}',true);
select public.configure_checkout(true,20);
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81460","session_id":"b31ff216-dc54-4b87-919b-58bf34b81460","role":"authenticated"}',true);
select public.place_order('b31ff216-dc54-4b87-919b-58bf34b81460','b31ff216-dc54-4b87-919b-58bf34b81467','b31ff216-dc54-4b87-919b-58bf34b81460','9000000000','','cod','{"fee":2000,"lines":[["b31ff216-dc54-4b87-919b-58bf34b81460",2,10000]]}');
select set_config('request.jwt.claims','{"sub":"b31ff216-dc54-4b87-919b-58bf34b81463","session_id":"b31ff216-dc54-4b87-919b-58bf34b81463","role":"authenticated"}',true);
do $$ declare oid uuid;begin
 select id into oid from public.orders where checkout_key='b31ff216-dc54-4b87-919b-58bf34b81467';
 begin perform public.collect_cod(oid);raise exception 'Premature collection';exception when check_violation then null;end;
 update public.orders set order_status='confirmed' where id=oid;
update public.orders set order_status='processing' where id=oid;
update public.orders set order_status='packed' where id=oid;
update public.orders set order_status='shipped' where id=oid;
update public.orders set order_status='delivered' where id=oid;
 perform public.collect_cod(oid);
 assert (select payment_status='paid' and collected_by=auth.uid() from public.orders where id=oid);
 assert (select count(*) from public.inventory_movements where variant_id='b31ff216-dc54-4b87-919b-58bf34b81460' and change_type='order')=11;
end $$;
select 'Checkout rollback checks passed' as result;
rollback;
