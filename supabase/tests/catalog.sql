-- SQL Editor integration checks. Fixtures and audit entries roll back.
begin;
set local plpgsql.check_asserts=on;
insert into auth.users(id,email,email_confirmed_at)
values ('bb022285-bc36-43e4-a1e4-dabe904cbbaf','zenso-sql-test@example.invalid',now());
update public.profiles set role='admin' where id='bb022285-bc36-43e4-a1e4-dabe904cbbaf';
insert into auth.sessions(id,user_id) values('e709eb85-ab5f-4150-b692-cac073246c76','bb022285-bc36-43e4-a1e4-dabe904cbbaf');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"bb022285-bc36-43e4-a1e4-dabe904cbbaf","session_id":"e709eb85-ab5f-4150-b692-cac073246c76","role":"authenticated"}',true);
do $$
declare cat uuid; pid uuid; vid uuid; original timestamptz;
begin
 insert into public.categories(name,slug) values('SQL test','zenso-sql-test') returning id into cat;
 insert into public.products(category_id,name,slug,sku,base_price) values(cat,'Test','zenso-test','ZENSO-SQL-TEST',100) returning id into pid;
 begin
  insert into public.products(category_id,name,slug,sku,base_price) values(cat,'Duplicate','zenso-test-2','zenso-sql-test',120);
  raise exception 'Duplicate product SKU accepted';
 exception when unique_violation then null; end;
 begin
  insert into public.product_variants(product_id,size,colour,sku) values(pid,'M','Black','ZENSO-SQL-TEST');
  raise exception 'Duplicate cross-table SKU accepted';
 exception when unique_violation then null; end;
 begin
  delete from public.categories where id=cat;
  raise exception 'Nonempty category deleted';
 exception when foreign_key_violation then null; end;
 insert into public.product_variants(product_id,size,colour,sku,stock_quantity)
 values(pid,'M','Black','ZENSO-SQL-M',4) returning id,updated_at into vid,original;
 perform public.set_inventory(vid,original,9,'Test delivery');
 assert (select count(*) from public.inventory_movements where variant_id=vid)=2;
 begin
  perform public.set_inventory(vid,original-interval '1 day',5,'Stale edit');
  raise exception 'Stale stock edit accepted';
 exception when serialization_failure then null; end;
 begin
  update public.product_variants set stock_quantity=-1 where id=vid;
  raise exception 'Negative stock accepted';
 exception when check_violation then null; end;
 update public.products set sale_price=90 where id=pid;
 delete from public.products where id=pid;
 assert (select count(*) from public.inventory_movements where variant_snapshot=vid and variant_id is null)=3;
 assert (select count(*) from public.product_audit where product_id=pid)=3;
 delete from public.categories where id=cat;
end $$;
select 'Catalog tests passed' as result;
rollback;
