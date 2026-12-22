-- Setup guide attachments: PDFs, docs, slides, voice notes, videos, images, and links
-- (Google Docs, Notion, Loom...). Stored as a small list on the tool, like screenshot_paths.
--
-- Each item: {"kind": "file", "path": "<uid>/<uuid>-name.pdf", "name": "...", "mime": "...", "size": 123, "label": "..."}
--         or {"kind": "link", "url": "https://...", "label": "..."}

alter table public.tools
  add column guide_files jsonb not null default '[]'::jsonb
    check (jsonb_typeof(guide_files) = 'array' and jsonb_array_length(guide_files) <= 12);

grant update (guide_files) on public.tools to authenticated;

-- Private bucket; the app serves short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'guides', 'guides', false, 25 * 1024 * 1024,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain', 'text/markdown', 'text/csv',
    'audio/*', 'video/*', 'image/*'
  ]
)
on conflict (id) do nothing;

-- Same rules as the other buckets: members read, everyone writes only in their own folder.
drop policy "members read shed files" on storage.objects;
drop policy "members upload to own folder" on storage.objects;
drop policy "members update own files" on storage.objects;
drop policy "members delete own files" on storage.objects;

create policy "members read shed files"
  on storage.objects for select to authenticated
  using (bucket_id in ('screenshots', 'flows', 'guides') and public.is_member());

create policy "members upload to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('screenshots', 'flows', 'guides')
    and public.is_member()
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "members update own files"
  on storage.objects for update to authenticated
  using (bucket_id in ('screenshots', 'flows', 'guides') and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "members delete own files"
  on storage.objects for delete to authenticated
  using (bucket_id in ('screenshots', 'flows', 'guides') and (storage.foldername(name))[1] = (select auth.uid())::text);
