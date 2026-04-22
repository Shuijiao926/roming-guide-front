import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import React, { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useAudioPlayer } from "./AudioPlayerContext";
import { useColors } from "@/hooks/useColors";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function GlobalPlayer() {
  const { currentPodcast, isPlaying, progress, togglePlayPause, stopPodcast, setProgress } =
    useAudioPlayer();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  // Simulate playback
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && currentPodcast) {
      interval = setInterval(() => {
        setProgress(Math.min(progress + 1 / currentPodcast.duration, 1));
        if (progress >= 1) {
          stopPodcast();
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, progress, currentPodcast, setProgress, stopPodcast]);

  if (!currentPodcast) return null;

  const bottomInset = isWeb ? 84 : insets.bottom + 50; // Tab bar height approx

  return (
    <View style={[styles.container, { bottom: bottomInset }]}>
      {isIOS ? (
        <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card, opacity: 0.95 }]} />
      )}
      <View style={[styles.content, { borderTopColor: colors.border }]}>
        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
            {currentPodcast.title}
          </Text>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { backgroundColor: colors.secondary, width: `${progress * 100}%` },
              ]}
            />
          </View>
        </View>
        <Pressable onPress={togglePlayPause} style={styles.button}>
          <Feather name={isPlaying ? "pause" : "play"} size={20} color={colors.foreground} />
        </Pressable>
        <Pressable onPress={stopPodcast} style={styles.button}>
          <Feather name="x" size={20} color={colors.mutedForeground} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  info: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: "rgba(0,0,0,0.05)",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 2,
  },
  button: {
    padding: 8,
  },
});
