import AppBottomSheet, {
  BottomSheetMethods,
} from "@/components/common/bottom-sheet";
import UserPickerSheet from "@/components/screens/chats/user-picker-sheet";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/hooks/use-auth";
import { useConversations } from "@/hooks/use-chats";
import { useColorScheme } from "@/hooks/use-color-scheme";
import {
  formatTime,
  getAvatarUrl,
  getDisplayName,
  getInitials,
} from "@/lib/utils";
import { fetchProfileByUsername } from "@/services/profile.service";
import { Profile } from "@/types/profile";
import { ChatRoom } from "@/types/room";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

export default function ChatListScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? Colors.dark : Colors.light;

  const currentUserId = user?.id ?? "";

  const {
    conversations,
    loading: convLoading,
    startConversation,
  } = useConversations();

  const [searchUserName, setSearchUserName] = useState("");
  const [searchResult, setSearchResult] = useState<Profile | null | "not_found">(null);
  const [searching, setSearching] = useState(false);
  const [startingChat, setStartingChat] = useState(false);

  const bottomSheetRef = useRef<BottomSheetMethods>(null);

  const handleSearch = useCallback(async () => {
    const username = searchUserName.trim();
    if (!username) return;
    setSearching(true);
    const result = await fetchProfileByUsername(username);
    setSearchResult(result ?? "not_found");
    setSearching(false);
  }, [searchUserName]);

  const handleStartChat = async () => {
    if (startingChat || !searchResult || searchResult === "not_found") return;
    if (searchResult.id === currentUserId) {
      Alert.alert(t("common.error"), t("chats.cannotStartChatWithYourself"));
      return;
    }

    Keyboard.dismiss();
    setStartingChat(true);
    const conversationId = await startConversation(searchResult.id);
    setStartingChat(false);

    if (!conversationId) {
      Alert.alert(t("common.error"), t("chats.failedToStartConversation"));
      return;
    }

    bottomSheetRef.current?.close();
    setSearchUserName("");
    setSearchResult(null);
    router.push(`/chat/${conversationId}`);
  };

  const renderConversation = ({ item }: { item: ChatRoom }) => {
    const displayName = getDisplayName(item, user!.id);
    const avatarUrl = getAvatarUrl(item, user!.id);

    return (
      <TouchableOpacity
        style={styles.conversationItem}
        activeOpacity={0.7}
        onPress={() => router.push(`/chat/${item.id}`)}
      >
        {avatarUrl ? (
          <Image
            source={{ uri: avatarUrl }}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.avatar, { backgroundColor: theme.supaPrimary }]}>
            <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
          </View>
        )}

        <View style={styles.conversationInfo}>
          <View style={styles.conversationHeader}>
            <Text
              style={[styles.userName, { color: theme.text }]}
              numberOfLines={1}
            >
              {displayName}
            </Text>
            {item.last_message && (
              <Text style={[styles.timeText, { color: theme.secondaryText }]}>
                {
                  //@ts-ignore
                  formatTime(item.last_message.created_at)
                }
              </Text>
            )}
          </View>

          {item.last_message ? (
            <Text
              style={[styles.lastMessage, { color: theme.secondaryText }]}
              numberOfLines={1}
            >
              {item.last_message.sender_id === currentUserId ? "You: " : ""}
              {item.last_message.type !== "text"
                ? item.last_message.media_type === "image"
                  ? "image"
                  : "video"
                : item.last_message.content}
            </Text>
          ) : (
            <Text
              style={[
                styles.lastMessage,
                { color: theme.secondaryText, fontStyle: "italic" },
              ]}
            >
              {t("chat.noMessagesYet")}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons
        name="chatbubbles-outline"
        size={56}
        color={theme.secondaryText}
      />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>
        {t("chats.noChatsYet")}
      </Text>
      <Text style={[styles.emptySubtitle, { color: theme.secondaryText }]}>
        Tap the icon above to start a conversation
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Chats</Text>
        <TouchableOpacity
          style={[
            styles.addButton,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
          onPress={() => bottomSheetRef.current?.open()}
        >
          <Ionicons name="person-add" size={20} color={theme.accentText} />
        </TouchableOpacity>
      </View>

      <View style={[styles.divider, { backgroundColor: theme.border }]} />

      {convLoading ? (
        <ActivityIndicator
          size="large"
          color={theme.tint}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversation}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />
      )}
      <AppBottomSheet ref={bottomSheetRef} snapPoints={[200, 500]}>
        <UserPickerSheet
          theme={theme}
          searchUserName={searchUserName}
          setSearchUserName={setSearchUserName}
          handleSearch={handleSearch}
          searching={searching}
          startingChat={startingChat}
          searchResult={searchResult}
          handleStartChat={handleStartChat}
          getInitials={getInitials}
          currentUserId={currentUserId}
        />
      </AppBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
  },

  addButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  divider: {
    height: 1,
    width: "100%",
  },

  loader: {
    marginTop: 40,
  },

  listContent: {
    padding: 12,
    gap: 8,
    flexGrow: 1,
  },

  conversationItem: {
    flexDirection: "row",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },

  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },

  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },

  avatarText: {
    color: "#000",
    fontWeight: "bold",
    fontSize: 16,
  },

  conversationInfo: {
    flex: 1,
    marginLeft: 12,
  },

  conversationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  userName: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    marginRight: 8,
  },

  timeText: {
    fontSize: 12,
  },

  lastMessage: {
    fontSize: 14,
    marginTop: 3,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
    gap: 8,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 8,
  },

  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 40,
  },
});
