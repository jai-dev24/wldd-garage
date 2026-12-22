-- Storage: screenshots + uploaded flow files. Both private; the app serves signed URLs.
-- Object paths are "<user_id>/<anything>", so users can only write in their own folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('screenshots', 'screenshots', false, 5 * 1024 * 1024, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('flows', 'flows', false, 2 * 1024 * 1024, null)
on conflict (id) do nothing;

create policy "members read shed files"
  on storage.objects for select to authenticated
  using (bucket_id in ('screenshots', 'flows') and public.is_member());

create policy "members upload to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('screenshots', 'flows')
    and public.is_member()
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "members update own files"
  on storage.objects for update to authenticated
  using (bucket_id in ('screenshots', 'flows') and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "members delete own files"
  on storage.objects for delete to authenticated
  using (bucket_id in ('screenshots', 'flows') and (storage.foldername(name))[1] = (select auth.uid())::text);
