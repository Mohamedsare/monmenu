alter publication supabase_realtime add table commandes, paiements;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/webp', 'image/jpeg', 'image/png']);

-- Chemin des fichiers : <restaurant_id>/<nom>.webp
create policy "photos ajouter" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = public.mon_restaurant()::text);
create policy "photos lire les siennes" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = public.mon_restaurant()::text);
create policy "photos supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = public.mon_restaurant()::text);
