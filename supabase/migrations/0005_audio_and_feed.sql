-- Audio sur les souvenirs + bucket media audio
alter table public.memories add column if not exists audio_path text;

insert into storage.buckets (id, name, public)
values ('memory-audio', 'memory-audio', false)
on conflict (id) do nothing;

drop policy if exists "memory_audio_select" on storage.objects;
create policy "memory_audio_select" on storage.objects
for select to authenticated
using (
  bucket_id = 'memory-audio'
  and public.can_access_memory((storage.foldername(name))[2]::uuid)
);

drop policy if exists "memory_audio_insert" on storage.objects;
create policy "memory_audio_insert" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'memory-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "memory_audio_delete" on storage.objects;
create policy "memory_audio_delete" on storage.objects
for delete to authenticated
using (
  bucket_id = 'memory-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);
