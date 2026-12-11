create type public.app_role as enum ('admin','user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_new_user_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  insert into public.user_roles(user_id, role) values (new.id, 'user');
  return new;
end $$;
create trigger on_auth_user_created_role after insert on auth.users for each row execute function public.handle_new_user_role();

create type public.event_category as enum ('concert','conference','sports','theatre','comedy','festival');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  event_code text not null unique,
  name text not null,
  venue text not null,
  city text not null default '',
  category event_category not null,
  starts_at timestamptz not null,
  ticket_price numeric(10,2) not null check (ticket_price >= 0),
  seats_available integer not null check (seats_available >= 0),
  description text not null default '',
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_starts_at_idx on public.events (starts_at);
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
grant all on public.events to service_role;
alter table public.events enable row level security;
create policy "anyone reads events" on public.events for select to anon, authenticated using (true);
create policy "admins insert events" on public.events for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "admins update events" on public.events for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "admins delete events" on public.events for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  event_id uuid not null references public.events(id) on delete cascade,
  tickets integer not null check (tickets >= 1),
  unit_price numeric(10,2) not null,
  total_price numeric(12,2) not null,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  booked_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create index bookings_user_idx on public.bookings (user_id, booked_at desc);
create index bookings_event_idx on public.bookings (event_id);
grant select on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "users read own bookings" on public.bookings for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.book_event(_event_id uuid, _tickets integer)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare ev public.events; b public.bookings; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'You must be signed in to book'; end if;
  if _tickets is null or _tickets < 1 then raise exception 'Tickets must be a whole number of at least 1'; end if;
  select * into ev from public.events where id = _event_id for update;
  if not found then raise exception 'Event not found'; end if;
  if ev.starts_at <= now() then raise exception 'This event has already started and cannot be booked'; end if;
  if _tickets > ev.seats_available then raise exception 'Only % seats available', ev.seats_available; end if;
  update public.events set seats_available = seats_available - _tickets, updated_at = now() where id = _event_id;
  insert into public.bookings(user_id, event_id, tickets, unit_price, total_price)
    values (uid, _event_id, _tickets, ev.ticket_price, ev.ticket_price * _tickets) returning * into b;
  return b;
end $$;

create or replace function public.cancel_booking(_booking_id uuid)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare b public.bookings; ev public.events;
begin
  select * into b from public.bookings where id = _booking_id for update;
  if not found or b.user_id <> auth.uid() then raise exception 'Booking not found'; end if;
  if b.status = 'cancelled' then raise exception 'This booking is already cancelled'; end if;
  select * into ev from public.events where id = b.event_id for update;
  if ev.starts_at <= now() then raise exception 'The event has started; this booking can no longer be cancelled'; end if;
  update public.events set seats_available = seats_available + b.tickets, updated_at = now() where id = b.event_id;
  update public.bookings set status = 'cancelled', cancelled_at = now() where id = _booking_id returning * into b;
  return b;
end $$;

create or replace function public.add_seats(_event_id uuid, _seats integer)
returns public.events language plpgsql security definer set search_path = public as $$
declare ev public.events;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  if _seats is null or _seats < 1 then raise exception 'Seats must be a whole number of at least 1'; end if;
  update public.events set seats_available = seats_available + _seats, updated_at = now() where id = _event_id returning * into ev;
  if not found then raise exception 'Event not found'; end if;
  return ev;
end $$;
revoke execute on function public.book_event(uuid,integer), public.cancel_booking(uuid), public.add_seats(uuid,integer) from public, anon;
grant execute on function public.book_event(uuid,integer), public.cancel_booking(uuid), public.add_seats(uuid,integer) to authenticated;

insert into public.events (event_code,name,venue,city,category,starts_at,ticket_price,seats_available,description) values
('NEON-2027','Neon Nights: Arijit Live','Jio World Garden','Mumbai','concert', now() + interval '12 days', 2499, 420,'An evening of soaring ballads under a canopy of light.'),
('DEVCON-27','DevSummit India 2027','KTPO Convention Centre','Bengaluru','conference', now() + interval '20 days', 1499, 800,'Two days of talks on AI, cloud and craft.'),
('IPL-MI-CSK','Mumbai vs Chennai — Clash Night','Wankhede Stadium','Mumbai','sports', now() + interval '8 days', 1800, 1200,'The rivalry that stops a nation.'),
('HAMLET-DL','Hamlet: Reimagined','Kamani Auditorium','New Delhi','theatre', now() + interval '15 days', 900, 6,'A bold, modern staging of Shakespeare.'),
('LOL-PUNE','Laugh Riot Stand-up Special','Phoenix Marketcity','Pune','comedy', now() + interval '5 days', 699, 0,'Five comics. One mic. Zero filters.'),
('SUNBURN-GOA','Sunburn Beach Festival','Vagator Beach','Goa','festival', now() + interval '30 days', 3999, 2500,'Three days of electronic music by the sea.'),
('JAZZ-KOL','Jazz by the Hooghly','Princep Ghat Amphitheatre','Kolkata','concert', now() + interval '40 days', 1200, 150,'Smoky saxophones on a riverside evening.'),
('PROKAB-HYD','Pro Kabaddi Finals','Gachibowli Stadium','Hyderabad','sports', now() + interval '25 days', 500, 900,'Raid, tackle, roar.');