-- SmartManage complete fresh-install schema.
--
-- For an existing project, apply the incremental migrations instead:
--   1. supabase/migrations/20261202000000_budget_maker.sql
--   2. supabase/migrations/20261203000000_assessment_ownership.sql
--
-- This file is for a new Supabase project. It creates the same tables and
-- owner-scoped Row Level Security policies. Never disable RLS.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Budget Maker
-- ---------------------------------------------------------------------------
create table if not exists public.budget_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 140),
  client_name text not null default '',
  status text not null default 'planning' check (status in ('planning','active','on_hold','completed')),
  approved_budget bigint not null check (approved_budget >= 0),
  currency_code text not null default 'PKR' check (currency_code = 'PKR'),
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table if not exists public.budget_team_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.budget_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  role_title text not null,
  monthly_rate bigint not null default 0 check (monthly_rate >= 0),
  allocation_percent numeric(5,2) not null default 100 check (allocation_percent > 0 and allocation_percent <= 100),
  created_at timestamptz not null default now()
);

create table if not exists public.budget_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.budget_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 200),
  description text not null default '',
  assignee_id uuid references public.budget_team_members(id) on delete set null,
  status text not null default 'todo' check (status in ('todo','in_progress','done','blocked')),
  estimated_hours numeric(10,2) not null default 0 check (estimated_hours >= 0),
  hourly_rate bigint not null default 0 check (hourly_rate >= 0),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budget_expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.budget_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 200),
  category text not null,
  amount bigint not null check (amount > 0),
  expense_date date not null default current_date,
  is_recurring boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Feasibility Advisor
-- ---------------------------------------------------------------------------
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  business_name text not null,
  category text not null,
  city text not null,
  input_data jsonb not null,
  result_data jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists budget_projects_owner_updated_idx on public.budget_projects(owner_id, updated_at desc);
create index if not exists budget_members_project_idx on public.budget_team_members(project_id);
create index if not exists budget_tasks_project_status_idx on public.budget_tasks(project_id, status);
create index if not exists budget_expenses_project_date_idx on public.budget_expenses(project_id, expense_date desc);
create index if not exists assessments_owner_created_idx on public.assessments(owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.budget_projects enable row level security;
alter table public.budget_team_members enable row level security;
alter table public.budget_tasks enable row level security;
alter table public.budget_expenses enable row level security;
alter table public.assessments enable row level security;

drop policy if exists "Owners manage their budget projects" on public.budget_projects;
create policy "Owners manage their budget projects"
  on public.budget_projects for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Owners manage their team members" on public.budget_team_members;
create policy "Owners manage their team members"
  on public.budget_team_members for all to authenticated
  using (
    owner_id = auth.uid()
    and exists (
      select 1 from public.budget_projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  )
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.budget_projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners manage their budget tasks" on public.budget_tasks;
create policy "Owners manage their budget tasks"
  on public.budget_tasks for all to authenticated
  using (
    owner_id = auth.uid()
    and exists (
      select 1 from public.budget_projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  )
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.budget_projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners manage their budget expenses" on public.budget_expenses;
create policy "Owners manage their budget expenses"
  on public.budget_expenses for all to authenticated
  using (
    owner_id = auth.uid()
    and exists (
      select 1 from public.budget_projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  )
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.budget_projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can read their assessments" on public.assessments;
create policy "Owners can read their assessments"
  on public.assessments for select to authenticated
  using (owner_id = auth.uid());

drop policy if exists "Owners can create their assessments" on public.assessments;
create policy "Owners can create their assessments"
  on public.assessments for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "Owners can update their assessments" on public.assessments;
create policy "Owners can update their assessments"
  on public.assessments for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Owners can delete their assessments" on public.assessments;
create policy "Owners can delete their assessments"
  on public.assessments for delete to authenticated
  using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_budget_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists budget_projects_updated_at on public.budget_projects;
create trigger budget_projects_updated_at
  before update on public.budget_projects
  for each row execute function public.set_budget_updated_at();

drop trigger if exists budget_tasks_updated_at on public.budget_tasks;
create trigger budget_tasks_updated_at
  before update on public.budget_tasks
  for each row execute function public.set_budget_updated_at();

-- Existing legacy assessment rows have a null owner and are intentionally not
-- readable. To keep a row, an administrator must assign it explicitly, for
-- example: update public.assessments set owner_id = '<auth-user-uuid>' where id = '<assessment-uuid>';
