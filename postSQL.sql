create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    username text unique,
    avatar_url text,
    bio text,
    created_at timestamptz default now()
);

-- Trigger for auto profile creation
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (new.id, split_part(new.email, '@', 1), new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();


create table public.friends (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.profiles(id) on delete cascade,
    friend_id uuid references public.profiles(id) on delete cascade,
    status text check (status in ('pending', 'accepted')),
    created_at timestamptz default now(),
    unique(user_id, friend_id)
);

create table public.posts (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.profiles(id) on delete cascade,
    image_url text not null,
    caption text,
    created_at timestamptz default now()
);

create table public.reactions (
    id uuid primary key default gen_random_uuid(),
    post_id uuid references public.posts(id) on delete cascade,
    user_id uuid references public.profiles(id) on delete cascade,
    reaction_type text, -- ❤️ 😂 👍
    created_at timestamptz default now()
);

create table public.comments (
    id uuid primary key default gen_random_uuid(),
    post_id uuid references public.posts(id) on delete cascade,
    user_id uuid references public.profiles(id) on delete cascade,
    content text,
    created_at timestamptz default now()
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.friends enable row level security;
alter table public.posts enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;

-- Basic Policies (Can be refined later)
create policy "Public profiles are viewable by everyone" on profiles for select using (true);
create policy "Users can update their own profiles" on profiles for update using (auth.uid() = id);

create policy "Users can view posts from friends" on posts for select using (
  auth.uid() = user_id or 
  auth.uid() in (
    select friend_id from friends where user_id = auth.uid() and status = 'accepted'
    union
    select user_id from friends where friend_id = auth.uid() and status = 'accepted'
  )
);

create policy "Users can insert their own posts" on posts for insert with check (auth.uid() = user_id);
create policy "Users can insert reactions" on reactions for insert with check (auth.uid() = user_id);
create policy "Users can insert comments" on comments for insert with check (auth.uid() = user_id);