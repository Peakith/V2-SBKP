-- ============================================================================
-- Studio Brutaal — Project Hub · 0003 STORAGE
--
-- One PRIVATE bucket for all project files. Objects are stored under a path
-- whose FIRST segment is the project id:
--     <project_id>/deliverables/<filename>
--     <project_id>/documents/<filename>
--
-- Access is gated by can_access_project() on that leading path segment, so a
-- client can only read/download files for projects they belong to, and only
-- admins can write. Files are never public; the app serves them via short-
-- lived signed URLs generated server-side.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do nothing;

-- Read: admins, or clients who can access the project in the leading path segment
create policy "project-files read" on storage.objects
  for select using (
    bucket_id = 'project-files'
    and can_access_project(auth.uid(), (split_part(name, '/', 1))::uuid)
  );

-- Write / update / delete: admins only
create policy "project-files admin insert" on storage.objects
  for insert with check (
    bucket_id = 'project-files' and is_admin(auth.uid())
  );

create policy "project-files admin update" on storage.objects
  for update using (
    bucket_id = 'project-files' and is_admin(auth.uid())
  );

create policy "project-files admin delete" on storage.objects
  for delete using (
    bucket_id = 'project-files' and is_admin(auth.uid())
  );
