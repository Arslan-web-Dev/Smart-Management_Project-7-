-- SmartManage assessment ownership migration.
-- Additive only: existing legacy assessment rows are preserved with owner_id = null
-- and become inaccessible until an administrator explicitly backfills them.
--
-- Apply this migration once in the Supabase SQL editor (or with the Supabase CLI).
-- Do not disable Row Level Security and do not run the earlier budget migration again.

alter table public.assessments
  add column if not exists owner_id uuid references auth.users(id) on delete cascade;

create index if not exists assessments_owner_created_idx
  on public.assessments(owner_id, created_at desc);

alter table public.assessments enable row level security;

drop policy if exists "Owners can read their assessments" on public.assessments;
create policy "Owners can read their assessments"
  on public.assessments
  for select
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "Owners can create their assessments" on public.assessments;
create policy "Owners can create their assessments"
  on public.assessments
  for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "Owners can update their assessments" on public.assessments;
create policy "Owners can update their assessments"
  on public.assessments
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Owners can delete their assessments" on public.assessments;
create policy "Owners can delete their assessments"
  on public.assessments
  for delete
  to authenticated
  using (owner_id = auth.uid());

comment on column public.assessments.owner_id is
  'Supabase Auth user that owns this assessment. Legacy null-owner rows are intentionally hidden by RLS.';
