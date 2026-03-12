-- ============================================================
-- BrandBridge — Storage Buckets
-- Migration: 0002_storage_buckets.sql
-- ============================================================

-- listing-proofs: sellers upload proof screenshots / documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-proofs',
  'listing-proofs',
  false, -- not public; accessed via signed URLs
  10485760, -- 10 MB
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'application/pdf'
  ]
) on conflict (id) do nothing;

-- avatars: user profile pictures
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true, -- publicly readable
  2097152, -- 2 MB
  array['image/jpeg', 'image/png', 'image/webp']
) on conflict (id) do nothing;


-- ─── Storage RLS ─────────────────────────────────────────────────────────────

-- listing-proofs: sellers can upload to their own folder; admins can read all
create policy "Sellers upload their own proofs"
  on storage.objects for insert
  with check (
    bucket_id = 'listing-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Sellers can view their own proofs"
  on storage.objects for select
  using (
    bucket_id = 'listing-proofs'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or exists (
        select 1 from public.profiles
        where id = auth.uid() and role = 'admin'
      )
    )
  );

create policy "Sellers can delete their own proofs"
  on storage.objects for delete
  using (
    bucket_id = 'listing-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- avatars: any authenticated user can upload their own
create policy "Users upload their own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Avatars are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users can update their own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
