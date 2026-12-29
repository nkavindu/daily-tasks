-- Daily tasks: tables and security rules.
-- Run once in a new Supabase project: SQL Editor > New query > paste > Run.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  repeat text not null check (repeat in ('daily', 'once')),
  -- A task shows on every day from start_date to end_date.
  -- 'once' tasks start and end on the same day; 'daily' tasks have no end until stopped.
  start_date date not null,
  end_date date,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (repeat = 'daily' or (end_date is not null and end_date = start_date))
);

create index tasks_user_dates on public.tasks (user_id, start_date, end_date);

-- One row for each day a task was marked done.
create table public.completions (
  task_id uuid not null references public.tasks (id) on delete cascade,
  day date not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, day)
);

create index completions_user_day on public.completions (user_id, day);

-- Security: a logged-in person can reach only their own rows.
alter table public.tasks enable row level security;
alter table public.completions enable row level security;

revoke all on public.tasks, public.completions from anon, authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, delete on public.completions to authenticated;

create policy "Own tasks" on public.tasks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Read own completions" on public.completions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Mark own tasks" on public.completions
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and t.user_id = (select auth.uid())
    )
  );

create policy "Unmark own tasks" on public.completions
  for delete to authenticated
  using ((select auth.uid()) = user_id);
