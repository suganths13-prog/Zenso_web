-- Public buckets hold published assets only. Never upload drafts to these buckets.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp']),
('category-images','category-images',true,5242880,array['image/jpeg','image/png','image/webp']),
('product-3d-models','product-3d-models',true,26214400,array['model/gltf-binary','model/gltf+json']),
('customer-avatars','customer-avatars',false,2097152,array['image/jpeg','image/png','image/webp']);

create policy published_media_admin on storage.objects for all to authenticated using (
 bucket_id in ('product-images','category-images','product-3d-models')
 and (select zenso_private.actor()) in ('admin','super_admin')
) with check (
 (select zenso_private.actor()) in ('admin','super_admin') and
 ((bucket_id in ('product-images','category-images') and name ~* '^published/[a-z0-9_-]+[.](png|jpe?g|webp)$')
 or (bucket_id='product-3d-models' and name ~* '^published/[a-z0-9_-]+[.](glb|gltf)$'))
);
create policy own_avatar on storage.objects for all to authenticated using (
 bucket_id='customer-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text
 and (select zenso_private.actor())='customer'
) with check (
 bucket_id='customer-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text
 and name ~* '^[0-9a-f-]+/[a-z0-9_-]+[.](png|jpe?g|webp)$'
 and (select zenso_private.actor())='customer'
);
