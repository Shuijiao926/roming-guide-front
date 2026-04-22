import React, { useState, useMemo } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Animated, { FadeInUp } from "react-native-reanimated";

import { useColors } from "@/hooks/useColors";
import { useAudioPlayer } from "@/components/AudioPlayerContext";
import { useChat } from "@/components/ChatContext";

type MemoryType = "text" | "audio" | "image";

type Memory = {
  id: string;
  type: MemoryType;
  title: string;
  content?: string;
  duration?: number;
  date: string;
  group: string;
};

const SEED_MEMORIES: Memory[] = [
  { id: "m1", type: "text", title: "Morning Coffee Thoughts", content: "The mist was particularly thick today. I felt a sense of calm watching it roll over the hills.", date: "2023-10-24T08:00:00Z", group: "Today" },
  { id: "m2", type: "audio", title: "Wind in the trees", duration: 45, date: "2023-10-24T14:30:00Z", group: "Today" },
  { id: "m3", type: "image", title: "The winding path", date: "2023-10-23T10:15:00Z", group: "Yesterday" },
  { id: "m4", type: "text", title: "Anxious moment", content: "Felt overwhelmed about the upcoming project, but taking 5 minutes to breathe really helped.", date: "2023-10-23T16:45:00Z", group: "Yesterday" },
  { id: "m5", type: "audio", title: "Evening reflections", duration: 120, date: "2023-10-21T20:00:00Z", group: "This Week" },
  { id: "m6", type: "text", title: "Book quote", content: "“The quieter you become, the more you are able to hear.”", date: "2023-10-19T09:20:00Z", group: "This Week" },
  { id: "m7", type: "image", title: "Quiet corner", date: "2023-10-10T11:00:00Z", group: "Earlier" },
  { id: "m8", type: "text", title: "Starting fresh", content: "Decided to let go of the things I cannot control.", date: "2023-10-05T18:30:00Z", group: "Earlier" },
];

export default function MemoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { playPodcast } = useAudioPlayer();
  const { addMessage } = useChat();
  const isWeb = Platform.OS === "web";
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);

  const filteredMemories = useMemo(() => {
    if (!searchQuery.trim()) return SEED_MEMORIES;
    const lowerQuery = searchQuery.toLowerCase();
    return SEED_MEMORIES.filter(
      (m) =>
        m.title.toLowerCase().includes(lowerQuery) ||
        (m.content && m.content.toLowerCase().includes(lowerQuery))
    );
  }, [searchQuery]);

  const groupedMemories = useMemo(() => {
    const groups: { title: string; data: Memory[] }[] = [];
    filteredMemories.forEach((m) => {
      let group = groups.find((g) => g.title === m.group);
      if (!group) {
        group = { title: m.group, data: [] };
        groups.push(group);
      }
      group.data.push(m);
    });
    return groups;
  }, [filteredMemories]);

  // Flatten for FlatList sectioning
  const flatData = useMemo(() => {
    const result: (Memory | { isHeader: true; title: string; id: string })[] = [];
    groupedMemories.forEach((g) => {
      result.push({ isHeader: true, title: g.title, id: `header-${g.title}` });
      g.data.forEach((m) => result.push(m));
    });
    return result;
  }, [groupedMemories]);

  const handleGeneratePodcast = (memory: Memory) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSelectedMemory(null);
    addMessage({
      role: "ai",
      type: "podcast",
      content: `Reflections on: ${memory.title}`,
      podcastId: `gen-${memory.id}`,
    });
    router.navigate("/(tabs)/");
  };

  const renderMemoryCard = (memory: Memory) => {
    return (
      <Pressable
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => {
          Haptics.selectionAsync();
          setSelectedMemory(memory);
        }}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.typeIcon, { backgroundColor: colors.muted }]}>
            <Feather
              name={memory.type === "audio" ? "mic" : memory.type === "image" ? "image" : "file-text"}
              size={14}
              color={colors.primary}
            />
          </View>
          <Text style={[styles.cardDate, { color: colors.mutedForeground }]}>
            {new Date(memory.date).toLocaleDateString([], { month: "short", day: "numeric" })}
          </Text>
        </View>
        
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>{memory.title}</Text>
        
        {memory.type === "text" && memory.content && (
          <Text style={[styles.cardContent, { color: colors.mutedForeground }]} numberOfLines={2}>
            {memory.content}
          </Text>
        )}
        
        {memory.type === "audio" && memory.duration && (
          <View style={styles.audioPreview}>
            <Feather name="play" size={16} color={colors.primary} />
            <View style={styles.waveformPreview}>
              {[1,2,3,4,5,6,7,8].map(i => (
                <View key={i} style={[styles.waveBar, { backgroundColor: colors.primary, height: 4 + Math.random() * 8 }]} />
              ))}
            </View>
            <Text style={[styles.durationText, { color: colors.mutedForeground }]}>
              {Math.floor(memory.duration / 60)}:{Math.floor(memory.duration % 60).toString().padStart(2, "0")}
            </Text>
          </View>
        )}

        {memory.type === "image" && (
          <Image
            source={require("@/assets/images/memory.png")}
            style={styles.imagePreview}
            contentFit="cover"
          />
        )}
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: isWeb ? 67 : insets.top + 10, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Memory Gallery</Text>
        <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={18} color={colors.mutedForeground} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Search memories..."
            placeholderTextColor={colors.mutedForeground}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery("")} style={styles.clearBtn}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={flatData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: isWeb ? 84 + 100 : insets.bottom + 100 }
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => {
          if ("isHeader" in item) {
            return (
              <Animated.Text entering={FadeInUp.delay(index * 50).duration(300)} style={[styles.groupHeader, { color: colors.foreground }]}>
                {item.title}
              </Animated.Text>
            );
          }
          return (
            <Animated.View entering={FadeInUp.delay(index * 50).duration(300)}>
              {renderMemoryCard(item)}
            </Animated.View>
          );
        }}
      />

      {/* Memory Detail Modal */}
      <Modal
        visible={!!selectedMemory}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMemory(null)}
      >
        <View style={styles.modalOverlay}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedMemory(null)} />
          
          {selectedMemory && (
            <Animated.View entering={FadeInUp.duration(300)} style={[styles.modalContent, { backgroundColor: colors.background }]}>
              <View style={styles.modalHeaderRow}>
                <View style={[styles.typeIconLg, { backgroundColor: colors.muted }]}>
                  <Feather
                    name={selectedMemory.type === "audio" ? "mic" : selectedMemory.type === "image" ? "image" : "file-text"}
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <Pressable onPress={() => setSelectedMemory(null)} style={styles.closeBtn}>
                  <Feather name="x" size={24} color={colors.mutedForeground} />
                </Pressable>
              </View>

              <Text style={[styles.modalDate, { color: colors.mutedForeground }]}>
                {new Date(selectedMemory.date).toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </Text>
              
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>{selectedMemory.title}</Text>
              
              {selectedMemory.type === "text" && (
                <Text style={[styles.modalTextContent, { color: colors.foreground }]}>{selectedMemory.content}</Text>
              )}

              {selectedMemory.type === "image" && (
                <Image
                  source={require("@/assets/images/memory.png")}
                  style={styles.modalImage}
                  contentFit="cover"
                />
              )}

              {selectedMemory.type === "audio" && (
                <View style={[styles.modalAudio, { backgroundColor: colors.muted }]}>
                  <Feather name="play-circle" size={32} color={colors.primary} />
                  <Text style={[styles.modalAudioText, { color: colors.foreground }]}>Play Voice Note</Text>
                </View>
              )}

              <Pressable
                style={[styles.generateBtn, { backgroundColor: colors.primary }]}
                onPress={() => handleGeneratePodcast(selectedMemory)}
              >
                <Feather name="headphones" size={18} color={colors.primaryForeground} />
                <Text style={[styles.generateBtnText, { color: colors.primaryForeground }]}>
                  Generate podcast from this memory
                </Text>
              </Pressable>
            </Animated.View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "600",
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  clearBtn: {
    padding: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  groupHeader: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 24,
    marginBottom: 12,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  typeIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cardDate: {
    fontSize: 13,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  cardContent: {
    fontSize: 14,
    lineHeight: 20,
  },
  audioPreview: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 8,
  },
  waveformPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  waveBar: {
    width: 3,
    borderRadius: 1.5,
  },
  durationText: {
    fontSize: 12,
    marginLeft: 'auto',
  },
  imagePreview: {
    height: 120,
    width: "100%",
    borderRadius: 12,
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 48 : 24,
    minHeight: "50%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  typeIconLg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    padding: 8,
    marginRight: -8,
    marginTop: -8,
  },
  modalDate: {
    fontSize: 14,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 24,
  },
  modalTextContent: {
    fontSize: 16,
    lineHeight: 26,
    marginBottom: 32,
  },
  modalImage: {
    width: "100%",
    height: 200,
    borderRadius: 16,
    marginBottom: 32,
  },
  modalAudio: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    marginBottom: 32,
    gap: 16,
  },
  modalAudioText: {
    fontSize: 16,
    fontWeight: "500",
  },
  generateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 16,
    gap: 8,
    marginTop: "auto",
  },
  generateBtnText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
