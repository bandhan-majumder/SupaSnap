import AppBottomSheet, {
  BottomSheetMethods,
} from "@/components/common/bottom-sheet";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/hooks/use-auth";
import { useConversations } from "@/hooks/use-chats";
import { useUpload } from "@/hooks/use-upload";
import { getAvatarUrl, getDisplayName, getInitials } from "@/lib/utils";
import { sendChatMessage } from "@/services/chat.service";
import { ChatRoom } from "@/types/room";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

interface SendSheetProps {
  fileUri: string;
  mediaType: "video" | "image";
}

const SendSheet = React.forwardRef<BottomSheetMethods, SendSheetProps>(function SendSheet(
  { fileUri, mediaType },
  ref,
) {
  const bottomSheetRef = useRef<BottomSheetMethods>(null);
  const { t } = useTranslation();
  const { user } = useAuth();
  const { conversations } = useConversations();
  const { uploadMediaAndReturnSignedUrl } = useUpload();

  const [sendingId, setSendingId] = useState<string | null>(null);
  const userId = user?.id;

  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  React.useImperativeHandle(ref, () => ({
    open: () => bottomSheetRef.current?.open(),
    close: () => bottomSheetRef.current?.close(),
  }), []);

  const handleSend = async (conversationId: string) => {
    if (!fileUri || !userId || sendingId) return;
    setSendingId(conversationId);

    try {
      const signedUrl = await uploadMediaAndReturnSignedUrl({ fileUri, isVideo: mediaType === "video" });
      if (!signedUrl) {
        Alert.alert(t("camera.failedToSend"));
        return;
      }

      try {
        await sendChatMessage({
          room_id: conversationId,
          sender_id: userId,
          content: signedUrl,
          type: "media",
          media_type: mediaType,
        });
      } catch (error) {
        console.warn("Unable to send chat media:", error);
        Alert.alert(t("camera.failedToSendMessage"));
        return;
      }

      bottomSheetRef.current?.close();
      Alert.alert(t("camera.sent"));
    } catch (error) {
      console.warn("Unable to upload chat media:", error);
      Alert.alert(t("camera.failedToSend"));
    } finally {
      setSendingId(null);
    }
  };

  const renderConversation = ({ item }: { item: ChatRoom }) => {
    if (!userId) return null;

    const displayName = getDisplayName(item, userId);
    const avatarUrl = getAvatarUrl(item, userId);
    const isSending = sendingId === item.id;

    return (
      <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, { backgroundColor: theme.supaPrimary }]}>
            <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
          </View>
        )}

        <Text style={[styles.name, { color: theme.text }]}>{displayName}</Text>

        <TouchableOpacity
          style={styles.sendBtn}
          onPress={() => handleSend(item.id)}
          disabled={sendingId !== null}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#1D1D1C" />
          ) : (
            <Ionicons name="send" size={18} color="#1D1D1C" />
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <AppBottomSheet ref={bottomSheetRef} snapPoints={[250, 500]}>
      {!userId ? (
        <View style={{ padding: 20 }}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversation}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={[styles.header, { color: theme.text }]}>
              {conversations.length > 0 ? "Send your snap to friends" : ""}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View
                style={[styles.emptyIcon, { backgroundColor: theme.surface }]}
              >
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={32}
                  color={theme.text}
                />
              </View>

              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                No friends yet
              </Text>

              <Text
                style={[styles.emptySubtitle, { color: theme.text }]}
              >
               Add friends and send snaps directly from here
              </Text>
            </View>
          }
        />
      )}
    </AppBottomSheet>
  );
});

export default SendSheet;

const styles = StyleSheet.create({
  list: {
    padding: 12,
    gap: 10,
  },

  header: {
    fontSize: 17,
    marginBottom: 10,
    fontWeight: "600",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    color: "#fff",
    fontWeight: "600",
  },

  name: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
  },

  sendBtn: {
    backgroundColor: "#D8B38A",
    padding: 10,
    borderRadius: 20,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 40,
    paddingHorizontal: 20,
  },

  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    opacity: 0.9,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 6,
  },

  emptySubtitle: {
    fontSize: 13,
    textAlign: "center",
    opacity: 0.7,
  },
});
