-- Apply once after 003, before uploading media. Prices are INR.
alter table public.products
 add column fabric text not null default '',
 add column care text not null default '',
 add column tags text[] not null default '{}',
 add column new_arrival boolean not null default false,
 add column tax_percent numeric(5,2) check(tax_percent between 0 and 100);
alter table public.product_3d_assets add column filename text;
alter table public.product_variants add constraint supported_size check(size in ('XS','S','M','L','XL','XXL','XXXL'));
alter table public.products add constraint product_slug_reserved check(slug <> 'new');

insert into public.categories(name,slug,display_order,is_active)
select item,lower(replace(item,' ','-')),ord::int,true
from unnest(array['Shirts','T-Shirts','Oversized T-Shirts','Polo T-Shirts','Jeans','Formal Pants','Cotton Pants','Cargos','Hoodies','Jackets','Shorts','Combo Collections']) with ordinality as t(item,ord)
on conflict(slug) do nothing;

-- Single case-insensitive namespace across products and variants, including concurrent writes.
create table zenso_private.catalog_skus(sku text primary key, owner_id uuid not null, kind text not null,unique(kind,owner_id));
insert into zenso_private.catalog_skus select upper(trim(sku)),id,'products' from public.products
 union all select upper(trim(sku)),id,'product_variants' from public.product_variants;
create function zenso_private.sync_sku() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op<>'INSERT' then delete from zenso_private.catalog_skus where kind=tg_table_name and owner_id=old.id; end if;
 if tg_op<>'DELETE' then insert into zenso_private.catalog_skus values(upper(trim(new.sku)),new.id,tg_table_name); end if;
 return null;
end $$;
create trigger product_sku after insert or update of sku or delete on public.products for each row execute function zenso_private.sync_sku();
create trigger variant_sku after insert or update of sku or delete on public.product_variants for each row execute function zenso_private.sync_sku();

create table public.inventory_movements(
 id uuid primary key default gen_random_uuid(),
 variant_id uuid references public.product_variants on delete set null,
 variant_snapshot uuid not null, sku text not null,
 change_type text not null check(change_type in ('opening','adjustment','removal','order')),
 quantity_change int not null, previous_quantity int not null check(previous_quantity>=0),
 new_quantity int not null check(new_quantity>=0), reason text not null check(length(trim(reason)) between 1 and 300),
 performed_by uuid references public.profiles on delete set null, created_at timestamptz not null default now(),
 check(quantity_change=new_quantity-previous_quantity)
);
create index movement_variant on public.inventory_movements(variant_id,created_at desc);
create index movement_history on public.inventory_movements(variant_snapshot,created_at desc);
create index movement_actor on public.inventory_movements(performed_by);
create table public.product_audit(
 id uuid primary key default gen_random_uuid(), product_id uuid not null, sku text not null,
 action text not null check(action in ('created','deleted','price_changed','variant_price_changed')),
 before_price jsonb, after_price jsonb, performed_by uuid references public.profiles on delete set null,
 created_at timestamptz not null default now()
);
create index audit_product on public.product_audit(product_id,created_at desc);
create index audit_actor on public.product_audit(performed_by);
alter table public.inventory_movements enable row level security;
revoke all on public.inventory_movements from public,anon,authenticated;
grant select on public.inventory_movements to authenticated;
create policy audit_read on public.inventory_movements for select to authenticated using ((select zenso_private.actor()) in ('admin','super_admin'));
alter table public.product_audit enable row level security;
revoke all on public.product_audit from public,anon,authenticated;
grant select on public.product_audit to authenticated;
create policy audit_read on public.product_audit for select to authenticated using ((select zenso_private.actor()) in ('admin','super_admin'));

create function zenso_private.product_log() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.base_price,old.sale_price) is not distinct from (new.base_price,new.sale_price) then return null; end if;
 insert into public.product_audit(product_id,sku,action,before_price,after_price,performed_by)
 values(coalesce(new.id,old.id),coalesce(new.sku,old.sku),case tg_op when 'INSERT' then 'created' when 'DELETE' then 'deleted' else 'price_changed' end,
 case when tg_op<>'INSERT' then jsonb_build_array(old.base_price,old.sale_price) end,
 case when tg_op<>'DELETE' then jsonb_build_array(new.base_price,new.sale_price) end,auth.uid());
 return null;
end $$;
create trigger product_log after insert or update or delete on public.products for each row execute function zenso_private.product_log();

create function zenso_private.stock_log() returns trigger language plpgsql security definer set search_path='' as $$
declare previous int:=coalesce(old.stock_quantity,0); current_qty int:=coalesce(new.stock_quantity,0);
begin
 if tg_op='UPDATE' and old.price_adjustment<>new.price_adjustment then
 insert into public.product_audit(product_id,sku,action,before_price,after_price,performed_by)
 values(new.product_id,new.sku,'variant_price_changed',to_jsonb(old.price_adjustment),to_jsonb(new.price_adjustment),auth.uid());
 end if;
 if tg_op<>'UPDATE' or previous<>current_qty then
 insert into public.inventory_movements(variant_id,variant_snapshot,sku,change_type,previous_quantity,new_quantity,quantity_change,reason,performed_by)
 values(new.id,coalesce(new.id,old.id),coalesce(new.sku,old.sku),
 case tg_op when 'INSERT' then 'opening' when 'DELETE' then 'removal' else 'adjustment' end,
 previous,current_qty,current_qty-previous,
 coalesce(nullif(trim(current_setting('zenso.stock_reason',true)),''),case tg_op when 'INSERT' then 'Opening balance' when 'DELETE' then 'Variant removed' else 'Product edit' end),auth.uid());
 end if;
 -- Invalidate an editor's version even for a stock-only adjustment.
 update public.products set updated_at=now() where id=coalesce(new.product_id,old.product_id);
 return null;
end $$;
create trigger stock_log after insert or update or delete on public.product_variants for each row execute function zenso_private.stock_log();

-- Deferred check permits simultaneous product and variant price edits.
create function zenso_private.valid_price() returns trigger language plpgsql set search_path='' as $$
declare pid uuid;
begin
 if tg_table_name='products' then pid:=new.id; else pid:=new.product_id; end if;
 if exists(select 1 from public.products p join public.product_variants v on p.id=v.product_id
 where p.id=pid and coalesce(p.sale_price,p.base_price)+v.price_adjustment<0)
 then raise check_violation using message='Negative variant price'; end if;
 return null;
end $$;
create constraint trigger price_ok after insert or update on public.products deferrable initially deferred for each row execute function zenso_private.valid_price();
create constraint trigger price_ok after insert or update on public.product_variants deferrable initially deferred for each row execute function zenso_private.valid_price();

create function public.set_inventory(variant uuid, expected timestamptz, quantity int, note text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if coalesce(zenso_private.actor() in ('admin','super_admin'),false) is false then raise insufficient_privilege; end if;
 if note is null or length(trim(note)) not between 1 and 300 then raise check_violation; end if;
 perform 1 from public.products where id=(select product_id from public.product_variants where id=variant) for update;
 perform set_config('zenso.stock_reason',trim(note),true);
 update public.product_variants set stock_quantity=quantity where id=variant and updated_at=expected and stock_quantity<>quantity;
 if not found then raise exception 'Stale or unchanged quantity' using errcode='40001'; end if;
end $$;

-- One transaction per product. Never replace a variant ID used by an existing cart.
create function public.save_catalog_product(payload jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare p public.products; v public.product_variants; pid uuid; item jsonb;
begin
 if coalesce(zenso_private.actor() in ('admin','super_admin'),false) is false then raise insufficient_privilege; end if;
 p:=jsonb_populate_record(null::public.products,payload);
 if jsonb_typeof(payload->'variants') is distinct from 'array' or jsonb_typeof(payload->'images') is distinct from 'array' then raise check_violation; end if;
 if p.id is null then
 insert into public.products(category_id,name,slug,sku,base_price,sale_price,description,short_description,material,fit,fabric,care,tags,is_active,is_featured,new_arrival,tax_percent)
 values(p.category_id,p.name,p.slug,p.sku,p.base_price,p.sale_price,p.description,p.short_description,p.material,p.fit,p.fabric,p.care,p.tags,p.is_active,p.is_featured,p.new_arrival,p.tax_percent)
 returning id into pid;
 else
 update public.products set category_id=p.category_id,name=p.name,slug=p.slug,sku=p.sku,base_price=p.base_price,sale_price=p.sale_price,
 description=p.description,short_description=p.short_description,material=p.material,fit=p.fit,fabric=p.fabric,care=p.care,tags=p.tags,is_active=p.is_active,is_featured=p.is_featured,new_arrival=p.new_arrival,tax_percent=p.tax_percent
 where id=p.id and updated_at=p.updated_at returning id into pid;
 if not found then raise exception 'Stale product' using errcode='40001'; end if;
 end if;
 delete from public.product_variants pv where pv.product_id=pid and not exists(
 select from jsonb_array_elements(payload->'variants') x where (x->>'id')::uuid=pv.id);
 for item in select * from jsonb_array_elements(payload->'variants') loop
 v:=jsonb_populate_record(null::public.product_variants,item);
 if v.id is null then
 insert into public.product_variants(product_id,size,colour,sku,price_adjustment,stock_quantity,is_active)
 values(pid,v.size,v.colour,v.sku,v.price_adjustment,v.stock_quantity,v.is_active);
 else
 update public.product_variants set size=v.size,colour=v.colour,sku=v.sku,price_adjustment=v.price_adjustment,stock_quantity=v.stock_quantity,is_active=v.is_active
 where id=v.id and product_id=pid;
 if not found then raise check_violation; end if;
 end if;
 end loop;
 delete from public.product_images where product_id=pid;
 insert into public.product_images(product_id,image_url,image_type,display_order)
 select pid,x->>'image_url',x->>'image_type',n-1 from jsonb_array_elements(payload->'images') with ordinality as t(x,n);
 delete from public.product_3d_assets where product_id=pid;
 item:=payload->'model';
 if item->>'model_url' is not null then
 insert into public.product_3d_assets(product_id,model_url,format,file_size,filename,is_active)
 values(pid,item->>'model_url',item->>'format',(item->>'file_size')::bigint,item->>'filename',true);
 end if;
 return pid;
end $$;
revoke all on function public.set_inventory(uuid,timestamptz,int,text),public.save_catalog_product(jsonb) from public,anon;
grant execute on function public.set_inventory(uuid,timestamptz,int,text),public.save_catalog_product(jsonb) to authenticated;
revoke all on function zenso_private.sync_sku(),zenso_private.stock_log(),zenso_private.product_log() from public,anon,authenticated;

-- Public delivery via /media only for rows visible under RLS. Admins retain the 003 write policy.
update storage.buckets set public=false where id in ('product-images','category-images','product-3d-models');
create policy active_catalog_files on storage.objects for select to anon,authenticated using (
 (bucket_id='product-images' and exists(select 1 from public.product_images i where i.image_url='/media/product-images/'||storage.objects.name))
 or (bucket_id='category-images' and exists(select 1 from public.categories c where c.image_url='/media/category-images/'||storage.objects.name))
 or (bucket_id='product-3d-models' and exists(select 1 from public.product_3d_assets m where m.model_url='/media/product-3d-models/'||storage.objects.name))
);
