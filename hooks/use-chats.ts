import type { RealtimeChannel } from "@supabase/supabase-js";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useAuth } from "./use-auth";
import { ChatRoom } from "@/types/room";
import { Message } from "@/types/message";
import {
  fetchLastMessageForRoom,
  fetchMessages,
  fetchRoomsForUser,
  sendChatMessage,
  startDirectChat,
} from "@/services/chat.service";
import { supabase } from "@/lib/supabase";

export function useConversations() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchConversations = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const rooms = await fetchRoomsForUser(user.id);

      const roomsWithLastMessage: ChatRoom[] = await Promise.all(
        rooms.map(async (room) => ({
          ...room,
          last_message: await fetchLastMessageForRoom(room.id),
        })),
      );

      setConversations(
        roomsWithLastMessage.sort(
          (a, b) =>
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
        ),
      );
    } catch (e) {
      console.warn("Unable to load conversations:", e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => {
    void fetchConversations();
  }, [fetchConversations]));

  const startConversation = async (
    otherUserId: string,
  ): Promise<string | null> => {
    if (!user) return null;
    try {
      return await startDirectChat(otherUserId);
    } catch (e) {
      console.error("startConversation error:", e);
      return null;
    }
  };

  return {
    conversations,
    loading,
    startConversation,
  };
}

const closingRoomChannels = new Map<string, Promise<void>>();

export function useMessages(roomId: string | null, userId: string | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [allConnectedUsers, setAllConnectedUsers] = useState(1);

  useFocusEffect(useCallback(() => {
    if (!roomId || !userId) return;

    const topic = `room:${roomId}:messages`;
    let active = true;
    let channel: RealtimeChannel | undefined;
    let latestLoad = 0;
    const liveMessages = new Map<string, Message>();

    setAllConnectedUsers(1);
    setError(null);
    setLoading(true);

    const refresh = async () => {
      const load = ++latestLoad;
      try {
        const history = await fetchMessages(roomId);
        if (!active || load !== latestLoad) return;

        for (const message of history) liveMessages.delete(message.id);
        setMessages([...history, ...liveMessages.values()]);
        setError(null);
      } catch (error) {
        if (active && load === latestLoad) setError(error as Error);
      } finally {
        if (active && load === latestLoad) setLoading(false);
      }
    };

    const subscribe = async () => {
      // Supabase returns the existing channel until its removal finishes.
      await closingRoomChannels.get(topic);
      if (!active) return;

      const roomChannel = supabase.channel(topic, {
        config: { presence: { key: userId } },
      });
      channel = roomChannel;

      roomChannel
        .on("presence", { event: "sync" }, () => {
          if (active) setAllConnectedUsers(Object.keys(roomChannel.presenceState()).length);
        })
        .on("broadcast", { event: "new_message" }, ({ payload }) => {
          if (!active || !payload?.id || payload.room_id !== roomId) return;
          const message = payload as Message;
          liveMessages.set(message.id, message);
          setMessages((previous) => previous.some((item) => item.id === message.id)
            ? previous
            : [...previous, message]);
        })
        .subscribe((status) => {
          if (!active || status !== "SUBSCRIBED") return;
          void roomChannel.track({ userId }).catch((error) => {
            console.warn("Unable to track chat presence:", error);
          });
          void refresh();
        });
    };

    void refresh();
    void subscribe().catch((error) => {
      if (active) setError(error as Error);
    });

    return () => {
      active = false;
      if (!channel) return;

      const closing = supabase.removeChannel(channel)
        .then(() => undefined)
        .catch((error) => console.warn("Unable to remove chat channel:", error));
      closingRoomChannels.set(topic, closing);
      void closing.then(() => {
        if (closingRoomChannels.get(topic) === closing) closingRoomChannels.delete(topic);
      });
    };
  }, [roomId, userId]));

  const sendMessage = useCallback(
    async (content: string): Promise<boolean> => {
      const text = content.trim();
      if (!roomId || !text || !userId) return false;
      try {
        await sendChatMessage({
          room_id: roomId,
          sender_id: userId,
          type: "text",
          content: text,
        });
        return true;
      } catch (e) {
        setError(e as Error);
        return false;
      }
    },
    [roomId, userId],
  );

  return {
    isOtherUserOnline: allConnectedUsers > 1,
    messages,
    loading,
    error,
    sendMessage,
  };
}
