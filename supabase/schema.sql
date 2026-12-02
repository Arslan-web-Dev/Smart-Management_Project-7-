create extension if not exists pgcrypto;
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  category text not null,
  city text not null,
  input_data jsonb not null,
  result_data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists assessments_created_at_idx on public.assessments(created_at desc);
-- This starter schema is for a single-user academic prototype.
-- Add user_id, Supabase Auth ownership checks and RLS policies before multi-user deployment.
