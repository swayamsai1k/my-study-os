-- My Study OS: proposed initial PostgreSQL schema for Phase 2.
-- Review and apply only after creating your Supabase project.
-- All user-owned tables are protected with Row Level Security.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'Asia/Kolkata',
  daily_target_minutes integer not null default 240 check (daily_target_minutes between 30 and 960),
  preferred_study_start time,
  preferred_study_end time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text,
  color text not null default '#5578f6',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  parent_topic_id uuid references public.topics(id) on delete set null,
  name text not null,
  description text,
  status text not null default 'not_started'
    check (status in ('not_started','in_progress','completed','needs_revision')),
  completion_percent integer not null default 0 check (completion_percent between 0 and 100),
  confidence smallint check (confidence between 1 and 5),
  started_on date,
  completed_on date,
  revision_due_on date,
  notes text,
  resource_links jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null,
  description text,
  study_date date not null,
  starts_at time,
  ends_at time,
  priority text not null default 'medium' check (priority in ('high','medium','low')),
  status text not null default 'not_started'
    check (status in ('not_started','in_progress','completed','missed')),
  target_minutes integer not null default 60 check (target_minutes > 0),
  actual_minutes integer not null default 0 check (actual_minutes >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.study_tasks(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  session_type text not null default 'focus' check (session_type in ('focus','short_break','long_break','manual')),
  note text,
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);

create table if not exists public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null,
  body text not null default '',
  resource_url text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reflection_date date not null,
  what_went_well text,
  improve_tomorrow text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, reflection_date)
);

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  morning_enabled boolean not null default true,
  morning_time time not null default '07:00',
  upcoming_enabled boolean not null default true,
  upcoming_minutes_before integer not null default 15 check (upcoming_minutes_before between 1 and 180),
  break_enabled boolean not null default true,
  target_enabled boolean not null default true,
  unfinished_enabled boolean not null default true,
  nightly_enabled boolean not null default true,
  nightly_time time not null default '21:30',
  weekly_enabled boolean not null default true,
  weekly_day smallint not null default 0 check (weekly_day between 0 and 6),
  weekly_time time not null default '18:00',
  updated_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists subjects_user_idx on public.subjects(user_id);
create index if not exists topics_user_subject_idx on public.topics(user_id, subject_id);
create index if not exists tasks_user_date_idx on public.study_tasks(user_id, study_date);
create index if not exists sessions_user_started_idx on public.study_sessions(user_id, started_at desc);
create index if not exists notes_user_updated_idx on public.study_notes(user_id, updated_at desc);
create index if not exists reflections_user_date_idx on public.daily_reflections(user_id, reflection_date desc);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);

-- Enable RLS on every table containing private user data.
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.study_tasks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.study_notes enable row level security;
alter table public.daily_reflections enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "profile owner can read" on public.profiles for select using (id = auth.uid());
create policy "profile owner can insert" on public.profiles for insert with check (id = auth.uid());
create policy "profile owner can update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "subjects owner access" on public.subjects for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "topics owner access" on public.topics for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tasks owner access" on public.study_tasks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "sessions owner access" on public.study_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notes owner access" on public.study_notes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reflections owner access" on public.daily_reflections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notification preferences owner access" on public.notification_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "push subscriptions owner access" on public.push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Create a profile when a new Supabase Auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
