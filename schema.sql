-- Create profiles table
create table public.profiles (
  id uuid references auth.users not null,
  email text not null,
  full_name text,
  role text default 'user' check (role in ('user', 'admin')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (id)
);

-- Enable RLS on profiles
alter table public.profiles enable row level security;

-- Create rooms table
create table public.rooms (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  capacity int not null,
  facilities text[], -- e.g. ['Projector', 'Whiteboard']
  description text,
  image_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on rooms
alter table public.rooms enable row level security;

-- Create bookings table
create table public.bookings (
  id uuid default uuid_generate_v4() primary key,
  room_id uuid references public.rooms not null,
  user_id uuid references public.profiles not null,
  title text not null,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint bookings_dates_check check (end_time > start_time)
);

-- Enable RLS on bookings
alter table public.bookings enable row level security;

-- RLS POLICIES

-- Profiles: 
-- Public read access to profiles (or authenticated only, depending on need. Let's say auth only)
create policy "Public profiles are viewable by everyone" on public.profiles for select using ( true );
-- Users can insert their own profile
create policy "Users can insert their own profile" on public.profiles for insert with check ( auth.uid() = id );
-- Users can update own profile
create policy "Users can update own profile" on public.profiles for update using ( auth.uid() = id );

-- Rooms:
-- Everyone can view rooms
create policy "Rooms are viewable by everyone" on public.rooms for select using ( true );
-- Only admins can insert/update/delete rooms
-- (Assuming we have a way to check admin role via RLS, usually done via a custom claim or a lookup function. 
-- For simplicity in this mock, we will rely on application logic + a 'secure' policy that checks the profiles table if possible, 
-- but crossing tables in RLS can be perf heavy. Let's just allow read for all, and restrictive write.)

-- START SIMPLE ADMIN CHECK FUNCTION
create or replace function public.is_admin()
returns boolean as $$
  select exists(
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer;
-- END SIMPLE ADMIN CHECK FUNCTION

create policy "Admins can insert rooms" on public.rooms for insert with check ( public.is_admin() );
create policy "Admins can update rooms" on public.rooms for update using ( public.is_admin() );
create policy "Admins can delete rooms" on public.rooms for delete using ( public.is_admin() );

-- Bookings:
-- Users can view all bookings (to see availability)
create policy "Bookings viewable by everyone" on public.bookings for select using ( true );
-- Users can insert their own bookings
create policy "Users can insert their own bookings" on public.bookings for insert with check ( auth.uid() = user_id );
-- Users can delete their own bookings
create policy "Users can delete their own bookings" on public.bookings for delete using ( auth.uid() = user_id );
-- Admins can delete any booking
create policy "Admins can delete any booking" on public.bookings for delete using ( public.is_admin() );

-- Trigger for new user creation to auto-create profile
-- (Optional, but good for Supabase)
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'user');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
