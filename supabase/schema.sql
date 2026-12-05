create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create unique index friend_requests_one_per_pair
  on public.friend_requests (least(sender_id, recipient_id), greatest(sender_id, recipient_id));

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index conversation_members_user_id on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_conversation_created_at
  on public.messages (conversation_id, created_at);

create or replace function public.send_friend_request(other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  existing_request_id uuid;
  existing_status text;
begin
  if current_user_id is null or other_user_id is null or current_user_id = other_user_id then
    raise exception 'Invalid friend request';
  end if;

  select id, status
    into existing_request_id, existing_status
  from public.friend_requests
  where (sender_id = current_user_id and recipient_id = other_user_id)
     or (sender_id = other_user_id and recipient_id = current_user_id);

  if existing_status = 'pending' then
    raise exception 'Friend request is already pending';
  elsif existing_status = 'accepted' then
    raise exception 'You are already friends';
  elsif existing_request_id is not null then
    update public.friend_requests
    set sender_id = current_user_id,
        recipient_id = other_user_id,
        status = 'pending',
        updated_at = now()
    where id = existing_request_id;
    return existing_request_id;
  end if;

  insert into public.friend_requests (sender_id, recipient_id)
  values (current_user_id, other_user_id)
  returning id into existing_request_id;

  return existing_request_id;
end;
$$;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    '[^a-zA-Z0-9_]',
    '',
    'g'
  ));
  if char_length(base_username) < 3 then
    base_username := 'membre';
  end if;
  final_username := base_username;
  if exists (select 1 from public.profiles where username = final_username) then
    final_username := left(base_username, 17) || '_' || left(new.id::text, 6);
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    final_username,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Nouveau membre')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members
    where conversation_id = target_conversation_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function public.create_direct_conversation(other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  conversation_id uuid;
begin
  if current_user_id is null or other_user_id is null or current_user_id = other_user_id then
    raise exception 'Invalid conversation members';
  end if;

  if not exists (
    select 1
    from public.friend_requests
    where status = 'accepted'
      and (
        (sender_id = current_user_id and recipient_id = other_user_id)
        or (sender_id = other_user_id and recipient_id = current_user_id)
      )
  ) then
    raise exception 'You can only message an accepted friend';
  end if;

  select member.conversation_id into conversation_id
  from public.conversation_members as member
  where member.user_id in (current_user_id, other_user_id)
  group by member.conversation_id
  having count(*) = 2
  limit 1;

  if conversation_id is null then
    insert into public.conversations default values returning id into conversation_id;
    insert into public.conversation_members (conversation_id, user_id)
    values (conversation_id, current_user_id), (conversation_id, other_user_id);
  end if;

  return conversation_id;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
revoke all on function public.send_friend_request(uuid) from public, anon;
grant execute on function public.send_friend_request(uuid) to authenticated;
revoke all on function public.is_conversation_member(uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid) to authenticated;
revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.friend_requests enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create policy "Profiles are visible to signed-in members"
  on public.profiles for select to authenticated
  using (true);

create policy "Members can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Members can see their own friend requests"
  on public.friend_requests for select to authenticated
  using ((select auth.uid()) in (sender_id, recipient_id));

create policy "Recipients can respond to pending requests"
  on public.friend_requests for update to authenticated
  using (recipient_id = (select auth.uid()) and status = 'pending')
  with check (
    recipient_id = (select auth.uid())
    and status in ('accepted', 'declined')
  );

create policy "Members can read their conversations"
  on public.conversations for select to authenticated
  using (public.is_conversation_member(id));

create policy "Members can read conversation participants"
  on public.conversation_members for select to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "Members can read conversation messages"
  on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "Accepted friends can send messages"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_conversation_member(conversation_id)
    and exists (
      select 1
      from public.conversation_members as other_member
      join public.friend_requests as friendship
        on friendship.status = 'accepted'
        and (
          (friendship.sender_id = (select auth.uid()) and friendship.recipient_id = other_member.user_id)
          or (friendship.sender_id = other_member.user_id and friendship.recipient_id = (select auth.uid()))
        )
      where other_member.conversation_id = messages.conversation_id
          and other_member.user_id <> (select auth.uid())
    )
  );

revoke all on public.profiles, public.friend_requests, public.conversations,
  public.conversation_members, public.messages from anon;
grant select on public.profiles to authenticated;
grant update (username, display_name, bio, updated_at) on public.profiles to authenticated;
grant select on public.friend_requests to authenticated;
grant update (status, updated_at) on public.friend_requests to authenticated;
grant select on public.conversations, public.conversation_members to authenticated;
grant select on public.messages to authenticated;
grant insert (conversation_id, sender_id, body) on public.messages to authenticated;

alter publication supabase_realtime add table public.messages;
