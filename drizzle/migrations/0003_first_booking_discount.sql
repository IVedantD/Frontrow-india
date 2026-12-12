alter table public.bookings
  add column discount_percent integer not null default 0 check (discount_percent between 0 and 100),
  add column discount_amount numeric(10,2) not null default 0 check (discount_amount >= 0);

create or replace function public.book_event(_event_id uuid, _tickets integer)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  ev public.events;
  b public.bookings;
  uid uuid := auth.uid();
  previous_bookings integer;
  discount integer := 0;
  subtotal numeric(10,2);
  savings numeric(10,2) := 0;
begin
  if uid is null then raise exception 'You must be signed in to book'; end if;
  if _tickets is null or _tickets < 1 then raise exception 'Tickets must be a whole number of at least 1'; end if;

  -- Serialize each user's bookings so concurrent first bookings cannot both claim the offer.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 104729));

  select * into ev from public.events where id = _event_id for update;
  if not found then raise exception 'Event not found'; end if;
  if ev.starts_at <= now() then raise exception 'This event has already started and cannot be booked'; end if;
  if _tickets > ev.seats_available then raise exception 'Only % seats available', ev.seats_available; end if;

  select count(*) into previous_bookings from public.bookings where user_id = uid;
  if previous_bookings = 0 then discount := 10; end if;

  subtotal := ev.ticket_price * _tickets;
  savings := round(subtotal * discount / 100.0, 2);

  update public.events
    set seats_available = seats_available - _tickets, updated_at = now()
    where id = _event_id;

  insert into public.bookings(
    user_id, event_id, tickets, unit_price, total_price, discount_percent, discount_amount
  ) values (
    uid, _event_id, _tickets, ev.ticket_price, subtotal - savings, discount, savings
  ) returning * into b;

  return b;
end
$$;

revoke execute on function public.book_event(uuid, integer) from public, anon;
grant execute on function public.book_event(uuid, integer) to authenticated, service_role;