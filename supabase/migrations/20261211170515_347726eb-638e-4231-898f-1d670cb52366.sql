create table public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 255),
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.contact_submissions enable row level security;
grant insert on public.contact_submissions to anon, authenticated;
grant select on public.contact_submissions to authenticated;
create policy "Anyone can send a message" on public.contact_submissions for insert to anon, authenticated with check (true);
create policy "Admins read messages" on public.contact_submissions for select to authenticated using (exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin'));