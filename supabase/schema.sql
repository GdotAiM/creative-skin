-- Creative Skin backend (Supabase project hazrgbwbhqvudhikiegd, eu-west-2). Applied as migrations; kept here for reference.
-- NEVER commit the service_role / secret key. Only the publishable key lives in supabase-config.js.

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;
create policy admins_select_self on public.admins for select to authenticated using (user_id = (select auth.uid()));

create table public.works (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  caption text,
  style text not null check (style in ('realism','portrait','memorial','floral','lettering','anime')),
  also_styles text[] not null default '{}' check (also_styles <@ array['realism','portrait','memorial','floral','lettering','anime']::text[]),
  placement text,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  alt_text text,
  width int check (width is null or width > 0),
  height int check (height is null or height > 0)
);
create index works_published_sort_idx on public.works (sort_order, created_at desc) where published;
alter table public.works enable row level security;
revoke all on public.works from anon, authenticated;
grant select on public.works to anon, authenticated;
grant insert, update, delete on public.works to authenticated;
create policy works_select_anon on public.works for select to anon using (published);
create policy works_select_authenticated on public.works for select to authenticated
  using (published or exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy works_insert_admin on public.works for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy works_update_admin on public.works for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy works_delete_admin on public.works for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

-- Storage: public-read bucket, writes for admins only
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('works','works', true, 5242880, array['image/webp','image/jpeg','image/png']);
create policy works_objects_select_admin on storage.objects for select to authenticated
  using (bucket_id = 'works' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy works_objects_insert_admin on storage.objects for insert to authenticated
  with check (bucket_id = 'works' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy works_objects_update_admin on storage.objects for update to authenticated
  using (bucket_id = 'works' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (bucket_id = 'works' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy works_objects_delete_admin on storage.objects for delete to authenticated
  using (bucket_id = 'works' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
