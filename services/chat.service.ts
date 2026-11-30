import { supabase } from "@/lib/supabase";
import { Message } from "@/types/message";
import { RoomParticipantJoin, RoomRow } from "@/types/type";

export const fetchRoomsForUser = async (userId: string): Promise<RoomRow[]> => {
  const { data, error } = await supabase
    .from("chat_room_participants")
    .select(
      `
      room:chat_rooms(
        id,
        status,
        created_at,
        updated_at,
        participants:chat_room_participants(
          user:profiles(id, username, full_name, avatar_url)
        )
      )
    `,
    )
    .eq("profile_id", userId)
    .returns<RoomParticipantJoin[]>();

  if (error) throw error;

  return (data ?? [])
    .map((d) => d.room)
    .filter((room): room is RoomRow => room !== null);
};

export const fetchLastMessageForRoom = async (
  roomId: string,
): Promise<Message | null> => {
  const { data } = await supabase
    .from("messages")
    .select("*, sender:profiles(id, username, full_name, avatar_url)")
    .eq("room_id", roomId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data as Message | null) ?? null;
};

export const startDirectChat = async (participantId: string): Promise<string> => {
  const { data, error } = await supabase.rpc("start_direct_chat", {
    p_participant_id: participantId,
  });
  if (error) throw error;
  return data;
};

export const fetchMessages = async (roomId: string): Promise<Message[]> => {
  const { data, error } = await supabase
    .from("messages")
    .select("*, sender:profiles(id, username, full_name, avatar_url)")
    .eq("room_id", roomId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .returns<Message[]>();

  if (error) throw error;
  return data ?? [];
};

export const fetchMessageById = async (id: string): Promise<Message | null> => {
  const { data, error } = await supabase
    .from("messages")
    .select("*, sender:profiles(id, username, full_name, avatar_url)")
    .eq("id", id)
    .returns<Message[]>()
    .single();

  if (error) return null;
  return data ?? null;
};

export const sendChatMessage = async (payload: {
  room_id: string;
  sender_id: string;
  type: 'text' | 'media' | null;
  content: string;
  media_type?: "video" | "image";
}): Promise<void> => {
  const { error } = await supabase.from("messages").insert(payload);
  if (error) throw error;

  const { error: updateError } = await supabase
    .from("chat_rooms")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", payload.room_id);

  if (updateError) console.warn("Unable to update chat activity:", updateError);
};
