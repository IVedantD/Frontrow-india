CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 80),
  gender text CHECK (gender IN ('male','female','other','prefer_not')),
  city text CHECK (char_length(city) <= 60),
  phone text CHECK (char_length(phone) <= 20),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
INSERT INTO public.profiles(user_id) SELECT id FROM auth.users ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_user_role()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  insert into public.user_roles(user_id, role) values (new.id, 'user');
  insert into public.profiles(user_id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', '')) on conflict do nothing;
  return new;
end $$;

ALTER TABLE public.bookings ADD COLUMN refund_status text CHECK (refund_status IN ('pending','refunded'));
ALTER TABLE public.bookings ADD COLUMN refund_amount numeric;
UPDATE public.bookings SET refund_status = 'pending', refund_amount = total_price WHERE status = 'cancelled';

CREATE OR REPLACE FUNCTION public.cancel_booking(_booking_id uuid)
 RETURNS bookings LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
declare b public.bookings; ev public.events;
begin
  select * into b from public.bookings where id = _booking_id for update;
  if not found or b.user_id <> auth.uid() then raise exception 'Booking not found'; end if;
  if b.status = 'cancelled' then raise exception 'This booking is already cancelled'; end if;
  select * into ev from public.events where id = b.event_id for update;
  if ev.starts_at <= now() then raise exception 'The event has started; this booking can no longer be cancelled'; end if;
  update public.events set seats_available = seats_available + b.tickets, updated_at = now() where id = b.event_id;
  update public.bookings set status = 'cancelled', cancelled_at = now(), refund_status = 'pending', refund_amount = b.total_price
    where id = _booking_id returning * into b;
  return b;
end $$;