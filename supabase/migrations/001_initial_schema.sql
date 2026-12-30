create schema zenso_private;
revoke all on schema zenso_private from public, anon, authenticated;
create type public.zenso_role as enum ('customer','staff','admin','super_admin');
create function zenso_private.touch() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end $$;

create table public.profiles (
id uuid primary key references auth.users(id) on delete cascade,
full_name text not null default '' check(length(full_name)<=120),
email text unique, phone text unique, avatar_url text check(length(avatar_url)<=2048),
role public.zenso_role not null default 'customer', is_active boolean not null default true,
email_verified boolean not null default false, phone_verified boolean not null default false,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public,anon,authenticated;
create trigger set_updated before update on public.profiles for each row execute function zenso_private.touch();

create table public.staff_profiles (
id uuid primary key default gen_random_uuid(),
user_id uuid not null unique references public.profiles on delete cascade,
employee_code text not null unique check(btrim(employee_code)<>''),
designation text, department text, assigned_order_scope text not null default 'assigned' check(assigned_order_scope='assigned'),
joining_date date not null default current_date,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.staff_profiles enable row level security;
revoke all on public.staff_profiles from public,anon,authenticated;
create trigger set_updated before update on public.staff_profiles for each row execute function zenso_private.touch();

create table public.categories (
id uuid primary key default gen_random_uuid(),
name text not null check(btrim(name)<>''), slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
description text, image_url text, display_order int not null default 0, is_active boolean not null default false,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.categories enable row level security;
revoke all on public.categories from public,anon,authenticated;
create trigger set_updated before update on public.categories for each row execute function zenso_private.touch();

create table public.products (
id uuid primary key default gen_random_uuid(),
category_id uuid not null references public.categories on delete restrict,
name text not null check(btrim(name)<>''), slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
description text, short_description text, base_price numeric(12,2) not null check(base_price>=0 and base_price<'Infinity'),
sale_price numeric(12,2) check(sale_price between 0 and base_price),
sku text not null unique check(btrim(sku)<>''), material text, fit text,
is_featured boolean not null default false, is_active boolean not null default false,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.products enable row level security;
revoke all on public.products from public,anon,authenticated;
create trigger set_updated before update on public.products for each row execute function zenso_private.touch();

create table public.product_images (
id uuid primary key default gen_random_uuid(),
product_id uuid not null references public.products on delete cascade, image_url text not null,
image_type text not null check(image_type in ('front','back','side','detail','transparent')), display_order int not null default 0,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.product_images enable row level security;
revoke all on public.product_images from public,anon,authenticated;
create trigger set_updated before update on public.product_images for each row execute function zenso_private.touch();

create table public.product_variants (
id uuid primary key default gen_random_uuid(),
product_id uuid not null references public.products on delete cascade,
size text not null check(btrim(size)<>''), colour text not null check(btrim(colour)<>''), sku text unique not null check(btrim(sku)<>''),
price_adjustment numeric(12,2) not null default 0 check(price_adjustment<'Infinity'),
stock_quantity int not null default 0 check(stock_quantity>=0), is_active boolean not null default true, unique(id,product_id),
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.product_variants enable row level security;
revoke all on public.product_variants from public,anon,authenticated;
create trigger set_updated before update on public.product_variants for each row execute function zenso_private.touch();

create table public.product_3d_assets (
id uuid primary key default gen_random_uuid(),
product_id uuid not null references public.products on delete cascade, model_url text not null, thumbnail_url text,
format text not null check(lower(format) in ('glb','gltf')), file_size bigint not null check(file_size between 1 and 26214400), is_active boolean not null default false,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.product_3d_assets enable row level security;
revoke all on public.product_3d_assets from public,anon,authenticated;
create trigger set_updated before update on public.product_3d_assets for each row execute function zenso_private.touch();

create table public.addresses (
id uuid primary key default gen_random_uuid(),
user_id uuid not null default auth.uid() references public.profiles on delete cascade,
full_name text not null, phone text not null check(phone ~ '^[+]?[0-9]{10,15}$'), house_number text not null,
street text not null, area text, landmark text, city text not null, district text, state text not null,
pincode text not null check(pincode ~ '^[0-9]{6}$'), is_default boolean not null default false,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.addresses enable row level security;
revoke all on public.addresses from public,anon,authenticated;
create trigger set_updated before update on public.addresses for each row execute function zenso_private.touch();

create table public.carts (
id uuid primary key default gen_random_uuid(),
user_id uuid not null unique default auth.uid() references public.profiles on delete cascade,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.carts enable row level security;
revoke all on public.carts from public,anon,authenticated;
create trigger set_updated before update on public.carts for each row execute function zenso_private.touch();

create table public.cart_items (
id uuid primary key default gen_random_uuid(),
cart_id uuid not null references public.carts on delete cascade, product_id uuid not null references public.products on delete cascade,
variant_id uuid not null, quantity int not null check(quantity between 1 and 999),
foreign key(variant_id,product_id) references public.product_variants(id,product_id) on delete cascade, unique(cart_id,variant_id),
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.cart_items enable row level security;
revoke all on public.cart_items from public,anon,authenticated;
create trigger set_updated before update on public.cart_items for each row execute function zenso_private.touch();

create table public.orders (
id uuid primary key default gen_random_uuid(),
customer_id uuid not null references public.profiles, assigned_to uuid references public.staff_profiles(user_id) on delete set null,
status text not null default 'pending' check(status in ('pending','processing','dispatched','delivered','cancelled')),
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.orders enable row level security;
revoke all on public.orders from public,anon,authenticated;
create trigger set_updated before update on public.orders for each row execute function zenso_private.touch();

create table public.system_settings (
id uuid primary key default gen_random_uuid(),
name text not null unique, value jsonb not null,
created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.system_settings enable row level security;
revoke all on public.system_settings from public,anon,authenticated;
create trigger set_updated before update on public.system_settings for each row execute function zenso_private.touch();

create index profiles_role on public.profiles(role,is_active);
create index categories_sort on public.categories(display_order) where is_active;
create index products_category on public.products(category_id,is_active);
create index images_order on public.product_images(product_id,display_order);
create unique index variant_options on public.product_variants(product_id,lower(trim(size)),lower(trim(colour)));
create index models_product on public.product_3d_assets(product_id);
create index addresses_owner on public.addresses(user_id);
create unique index one_default on public.addresses(user_id) where is_default;
create index items_product on public.cart_items(product_id);
create index items_variant on public.cart_items(variant_id,product_id);
create index orders_owner on public.orders(customer_id);
create index orders_staff on public.orders(assigned_to,status);

-- Only Auth controls contact details and verification. Ignore all role metadata.
create function zenso_private.sync_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,full_name,email,phone,email_verified,phone_verified)
 values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),120),nullif(new.email,''),nullif(new.phone,''),new.email_confirmed_at is not null,new.phone_confirmed_at is not null)
 on conflict(id) do update set email=excluded.email,phone=excluded.phone,email_verified=excluded.email_verified,phone_verified=excluded.phone_verified;
 return new;
end $$;
revoke all on function zenso_private.sync_profile() from public,anon,authenticated;
create trigger zenso_profile after insert or update of email,phone,email_confirmed_at,phone_confirmed_at on auth.users
for each row execute function zenso_private.sync_profile();
insert into public.profiles(id,email,phone,email_verified,phone_verified)
select id,nullif(email,''),nullif(phone,''),email_confirmed_at is not null,phone_confirmed_at is not null from auth.users on conflict do nothing;
