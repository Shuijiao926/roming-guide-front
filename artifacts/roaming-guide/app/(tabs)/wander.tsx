import React, { useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

import { useColors } from "@/hooks/useColors";
import { useAudioPlayer } from "@/components/AudioPlayerContext";
import { useChat } from "@/components/ChatContext";
import { useMood, MOOD_LABELS, MOOD_REPLIES, type MoodLevel } from "@/components/MoodContext";
import Animated, { FadeInUp } from "react-native-reanimated";

const MOOD_LEVELS: MoodLevel[] = [1, 2, 3, 4, 5];

const PRE_SEEDED_PODCASTS = [
  { id: "p1", title: "Morning Mist Meditation", duration: 320, date: "2023-10-24" },
  { id: "p2", title: "Forest Path Reflections", duration: 450, date: "2023-10-22" },
  { id: "p3", title: "Evening Calm Down", duration: 280, date: "2023-10-20" },
];

const RITUALS = [
  {
    id: "morning",
    title: "Morning Wake-up",
    icon: "sun",
    script: "Take a deep breath. Feel the morning air filling your lungs. Today is a blank page. Let's write it gently together.",
    aiMessage: "Good morning. I'm ready whenever you are. Shall we start our day?",
  },
  {
    id: "night",
    title: "Good Night Soothing",
    icon: "moon",
    script: "The day is done. Release the tension in your shoulders. You did enough today. Rest now.",
    aiMessage: "It's time to rest. Close your eyes. I'll be here tomorrow.",
  },
  {
    id: "healing",
    title: "Emotional Healing",
    icon: "heart",
    script: "It's okay to feel overwhelmed. Sit with me for a moment. There's no rush, no pressure.",
    aiMessage: "I'm here to listen. You can share whatever is on your mind.",
  },
];

export default function WanderScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { playPodcast, currentPodcast, isPlaying, togglePlayPause } = useAudioPlayer();
  const { addMessage } = useChat();
  const { todayLevel, trail, setToday } = useMood();
  const isWeb = Platform.OS === "web";
  
  const [selectedRitual, setSelectedRitual] = useState<typeof RITUALS[0] | null>(null);

  const handleSetMood = (level: MoodLevel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const isFirst = todayLevel === null;
    setToday(level);
    if (isFirst) {
      addMessage({ role: "ai", type: "text", content: MOOD_REPLIES[level] });
    }
  };

  const handlePlayHero = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    playPodcast({
      id: "hero-1",
      title: "The Winding Path Ahead",
      duration: 600,
      date: new Date().toISOString(),
    });
  };

  const handleStartRitual = (ritual: typeof RITUALS[0]) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addMessage({
      role: "ai",
      type: "text",
      content: ritual.aiMessage,
    });
    setSelectedRitual(null);
    router.navigate("/(tabs)/");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: isWeb ? 67 + 20 : insets.top + 20,
            paddingBottom: isWeb ? 84 + 100 : insets.bottom + 100,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Wander Hub</Text>

        {/* Daily Mood Check-in */}
        <Animated.View entering={FadeInUp.delay(50).duration(400)} style={styles.section}>
          <View style={[styles.moodCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.moodPrompt, { color: colors.foreground }]}>
              {todayLevel ? `Today feels ${MOOD_LABELS[todayLevel].toLowerCase()}` : "How are you today?"}
            </Text>
            <Text style={[styles.moodHint, { color: colors.mutedForeground }]}>
              {todayLevel ? "Tap again to change." : "No pressure. Pick what fits."}
            </Text>
            <View style={styles.moodRow}>
              {MOOD_LEVELS.map((lvl) => {
                const selected = todayLevel === lvl;
                const opacity = 0.25 + lvl * 0.15;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => handleSetMood(lvl)}
                    style={styles.moodOption}
                    accessibilityLabel={MOOD_LABELS[lvl]}
                  >
                    <View
                      style={[
                        styles.moodDot,
                        {
                          backgroundColor: colors.primary,
                          opacity,
                          borderColor: selected ? colors.foreground : "transparent",
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.moodLabel,
                        {
                          color: selected ? colors.foreground : colors.mutedForeground,
                          fontWeight: selected ? "600" : "400",
                        },
                      ]}
                    >
                      {MOOD_LABELS[lvl]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={[styles.trailDivider, { backgroundColor: colors.border }]} />
            <Text style={[styles.trailLabel, { color: colors.mutedForeground }]}>This week's trail</Text>
            <View style={styles.trailRow}>
              {trail.map((t) => (
                <View key={t.key} style={styles.trailCell}>
                  <View
                    style={[
                      styles.trailDot,
                      t.level
                        ? {
                            backgroundColor: colors.primary,
                            opacity: 0.25 + t.level * 0.15,
                          }
                        : {
                            backgroundColor: "transparent",
                            borderColor: colors.border,
                            borderWidth: StyleSheet.hairlineWidth,
                          },
                      t.isToday && { borderColor: colors.foreground, borderWidth: 1.5 },
                    ]}
                  />
                  <Text style={[styles.trailDay, { color: colors.mutedForeground }]}>{t.date}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>

        {/* Today's Roam */}
        <Animated.View entering={FadeInUp.delay(100).duration(400)} style={styles.section}>
          <Pressable style={styles.heroCard} onPress={handlePlayHero}>
            <Image
              source={require("@/assets/images/today-roam.png")}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.15)" }]} />
            <BlurView intensity={20} tint="dark" style={styles.heroContent}>
              <View>
                <Text style={styles.heroSubtitle}>Today's Roam</Text>
                <Text style={styles.heroTitle}>The Winding Path Ahead</Text>
                <Text style={styles.heroCopy}>A gentle exploration of uncertainty and finding peace in not knowing the destination.</Text>
              </View>
              <View style={styles.heroPlayButton}>
                <Feather name="play" size={20} color="#fff" />
              </View>
            </BlurView>
          </Pressable>
        </Animated.View>

        {/* Ritual Companion */}
        <Animated.View entering={FadeInUp.delay(200).duration(400)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Ritual Companion</Text>
          <View style={styles.ritualRow}>
            {RITUALS.map((ritual, idx) => (
              <Pressable
                key={ritual.id}
                style={[styles.ritualCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedRitual(ritual);
                }}
              >
                <View style={[styles.ritualIcon, { backgroundColor: colors.muted }]}>
                  <Feather name={ritual.icon as any} size={24} color={colors.primary} />
                </View>
                <Text style={[styles.ritualTitle, { color: colors.foreground }]}>{ritual.title}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {/* My Podcasts */}
        <Animated.View entering={FadeInUp.delay(300).duration(400)} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>My Podcasts</Text>
          <View style={[styles.podcastList, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {PRE_SEEDED_PODCASTS.map((podcast, idx) => {
              const isThisPlaying = currentPodcast?.id === podcast.id && isPlaying;
              return (
                <View key={podcast.id}>
                  <View style={styles.podcastItem}>
                    <Pressable
                      style={styles.podcastPlayBtn}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        if (currentPodcast?.id === podcast.id) {
                          togglePlayPause();
                        } else {
                          playPodcast(podcast);
                        }
                      }}
                    >
                      <Feather
                        name={isThisPlaying ? "pause" : "play"}
                        size={20}
                        color={colors.primary}
                      />
                    </Pressable>
                    <View style={styles.podcastInfo}>
                      <Text style={[styles.podcastTitle, { color: colors.foreground }]}>{podcast.title}</Text>
                      <Text style={[styles.podcastMeta, { color: colors.mutedForeground }]}>
                        {Math.floor(podcast.duration / 60)} min • {podcast.date}
                      </Text>
                    </View>
                    <Pressable style={styles.podcastActionBtn}>
                      <Feather name="share" size={18} color={colors.mutedForeground} />
                    </Pressable>
                  </View>
                  {idx < PRE_SEEDED_PODCASTS.length - 1 && (
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  )}
                </View>
              );
            })}
          </View>
        </Animated.View>
      </ScrollView>

      {/* Ritual Modal */}
      <Modal
        visible={!!selectedRitual}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedRitual(null)}
      >
        <View style={styles.modalOverlay}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedRitual(null)} />
          
          <Animated.View entering={FadeInUp.duration(300)} style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalIcon, { backgroundColor: colors.muted }]}>
              <Feather name={selectedRitual?.icon as any} size={32} color={colors.primary} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{selectedRitual?.title}</Text>
            <Text style={[styles.modalScript, { color: colors.foreground }]}>{selectedRitual?.script}</Text>
            
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalBtn, { backgroundColor: colors.muted }]}
                onPress={() => setSelectedRitual(null)}
              >
                <Text style={[styles.modalBtnText, { color: colors.foreground }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={() => selectedRitual && handleStartRitual(selectedRitual)}
              >
                <Text style={[styles.modalBtnText, { color: colors.primaryForeground }]}>Begin</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "600",
    marginBottom: 24,
    letterSpacing: -0.5,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  moodCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  moodPrompt: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 4,
  },
  moodHint: {
    fontSize: 13,
    marginBottom: 18,
  },
  moodRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  moodOption: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  moodDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
  },
  moodLabel: {
    fontSize: 12,
  },
  trailDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 20,
    marginBottom: 14,
  },
  trailLabel: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  trailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  trailCell: {
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  trailDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  trailDay: {
    fontSize: 11,
  },
  heroCard: {
    height: 200,
    borderRadius: 20,
    overflow: "hidden",
  },
  heroContent: {
    flex: 1,
    padding: 20,
    justifyContent: "space-between",
    flexDirection: "row",
    alignItems: "flex-end",
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heroTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 6,
  },
  heroCopy: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    maxWidth: "85%",
    lineHeight: 20,
  },
  heroPlayButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  ritualRow: {
    flexDirection: "row",
    gap: 12,
  },
  ritualCard: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
  },
  ritualIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  ritualTitle: {
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 18,
  },
  podcastList: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  podcastItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  podcastPlayBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.03)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  podcastInfo: {
    flex: 1,
  },
  podcastTitle: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  podcastMeta: {
    fontSize: 13,
  },
  podcastActionBtn: {
    padding: 8,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 72,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 12,
  },
  modalScript: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 32,
    opacity: 0.8,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  modalBtnText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
