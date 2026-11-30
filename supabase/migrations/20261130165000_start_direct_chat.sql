create function public.start_direct_chat(p_participant_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  chat_id uuid;
begin
  if caller_id is null then
    raise exception 'Sign in to start a chat' using errcode = '42501';
  end if;

  if p_participant_id is null or p_participant_id = caller_id then
    raise exception 'Select another participant' using errcode = '22023';
  end if;

  -- Concurrent requests from either participant must reuse the same room.
  perform pg_advisory_xact_lock(hashtextextended(
    least(caller_id, p_participant_id)::text || ':' || greatest(caller_id, p_participant_id)::text,
    0
  ));

  select room.id into chat_id
  from public.chat_rooms as room
  join public.chat_room_participants as caller on caller.room_id = room.id
  join public.chat_room_participants as participant on participant.room_id = room.id
  where caller.profile_id = caller_id
    and participant.profile_id = p_participant_id
    and not exists (
      select 1 from public.chat_room_participants as member
      where member.room_id = room.id
        and member.profile_id not in (caller_id, p_participant_id)
    )
  order by room.updated_at desc nulls last, room.id
  limit 1;

  if chat_id is null then
    -- Returning the inserted room here would require membership before it exists.
    chat_id := gen_random_uuid();
    insert into public.chat_rooms (id) values (chat_id);
    insert into public.chat_room_participants (room_id, profile_id)
    values (chat_id, caller_id), (chat_id, p_participant_id);
  end if;

  return chat_id;
end;
$$;

revoke execute on function public.start_direct_chat(uuid) from public, anon;
grant execute on function public.start_direct_chat(uuid) to authenticated;
