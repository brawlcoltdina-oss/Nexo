drop policy if exists "Members can send friend requests" on public.friend_requests;
revoke insert (sender_id, recipient_id) on public.friend_requests from authenticated;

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

revoke all on function public.send_friend_request(uuid) from public, anon;
grant execute on function public.send_friend_request(uuid) to authenticated;
