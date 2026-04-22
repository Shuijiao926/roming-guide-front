import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

import { useColors } from "@/hooks/useColors";
import { Message, useChat } from "@/components/ChatContext";
import { useAudioPlayer } from "@/components/AudioPlayerContext";
import { useVoiceRecorder } from "@/components/useVoiceRecorder";
import { useTts } from "@/components/useTts";
import { useMemories } from "@/components/MemoryContext";

const SPEAK_PREF_KEY = "@roaming/speak_enabled";

function ChatBubble({
  message,
  onLongPress,
}: {
  message: Message;
  onLongPress?: (m: Message) => void;
}) {
  const colors = useColors();
  const { playPodcast } = useAudioPlayer();
  const isUser = message.role === "user";
  const canSave = message.type === "text" && !!message.content;

  const renderContent = () => {
    if (message.type === "text") {
      return (
        <Text style={[styles.messageText, { color: isUser ? colors.primaryForeground : colors.foreground }]}>
          {message.content}
        </Text>
      );
    }
    if (message.type === "voice") {
      return (
        <View style={styles.voiceContainer}>
          <Feather name="play" size={16} color={isUser ? colors.primaryForeground : colors.foreground} />
          <View style={styles.voiceBars}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <View
                key={i}
                style={[
                  styles.voiceBar,
                  { backgroundColor: isUser ? colors.primaryForeground : colors.primary },
                  { height: 4 + Math.random() * 12 },
                ]}
              />
            ))}
          </View>
          <Text style={[styles.duration, { color: isUser ? colors.primaryForeground : colors.mutedForeground }]}>
            0:{message.duration?.toString().padStart(2, "0")}
          </Text>
        </View>
      );
    }
    if (message.type === "podcast") {
      return (
        <View style={styles.podcastContainer}>
          <View style={styles.podcastIcon}>
            <Feather name="headphones" size={24} color={colors.primary} />
          </View>
          <View style={styles.podcastInfo}>
            <Text style={[styles.podcastTitle, { color: colors.foreground }]}>{message.content}</Text>
            <Pressable
              style={[styles.playButton, { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                playPodcast({
                  id: message.podcastId || "1",
                  title: message.content,
                  duration: 180,
                  date: new Date(message.timestamp).toISOString(),
                });
              }}
            >
              <Feather name="play" size={14} color={colors.primaryForeground} />
              <Text style={[styles.playText, { color: colors.primaryForeground }]}>Play</Text>
            </Pressable>
          </View>
        </View>
      );
    }
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(300)}
      style={[
        styles.bubbleWrapper,
        isUser ? styles.bubbleWrapperUser : styles.bubbleWrapperAI,
      ]}
    >
      <Pressable
        onLongPress={canSave && onLongPress ? () => onLongPress(message) : undefined}
        delayLongPress={350}
        style={[
          styles.bubble,
          isUser
            ? [styles.bubbleUser, { backgroundColor: colors.primary }]
            : [styles.bubbleAI, { backgroundColor: colors.card }],
        ]}
      >
        {renderContent()}
      </Pressable>
    </Animated.View>
  );
}

export default function ConversationScreen() {
  const { messages, addMessage } = useChat();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [inputText, setInputText] = useState("");
  const inputRef = useRef<TextInput>(null);
  const voice = useVoiceRecorder();
  const tts = useTts();
  const { saveTextMemory } = useMemories();
  const [speakEnabled, setSpeakEnabled] = useState(true);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSpokenRef = useRef<string | null>(null);

  const handleSaveMemory = (m: Message) => {
    if (m.type !== "text" || !m.content) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const date = new Date(m.timestamp);
    const title =
      m.role === "ai"
        ? `Companion at ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
        : `A thought on ${date.toLocaleDateString([], { month: "short", day: "numeric" })}`;
    saveTextMemory({ title, content: m.content });
    setSavedToast("Saved to Memory Gallery");
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setSavedToast(null), 1800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(SPEAK_PREF_KEY)
      .then((v) => {
        if (v === "0") setSpeakEnabled(false);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!speakEnabled || messages.length === 0) return;
    const latest = messages[0];
    if (
      latest.role !== "assistant" ||
      latest.type !== "text" ||
      !latest.content ||
      latest.isStreaming
    )
      return;
    if (lastSpokenRef.current === latest.id) return;
    lastSpokenRef.current = latest.id;
    tts.speak(latest.content);
  }, [messages, speakEnabled, tts]);

  const toggleSpeak = () => {
    Haptics.selectionAsync();
    setSpeakEnabled((prev) => {
      const next = !prev;
      AsyncStorage.setItem(SPEAK_PREF_KEY, next ? "1" : "0").catch(() => {});
      if (!next) tts.stop();
      return next;
    });
  };

  const handleMicPress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (voice.isRecording) {
      const text = await voice.stopAndTranscribe();
      if (text) {
        addMessage({ role: "user", type: "text", content: text });
      }
    } else if (!voice.isTranscribing) {
      await voice.start();
    }
  };

  const isWeb = Platform.OS === "web";
  const headerHeight = isWeb ? 67 : insets.top + 44;

  const handleSend = () => {
    if (!inputText.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addMessage({
      role: "user",
      type: "text",
      content: inputText.trim(),
    });
    setInputText("");
  };

  const renderHeader = () => (
    <View
      style={[
        styles.header,
        {
          paddingTop: isWeb ? 20 : insets.top,
          height: headerHeight,
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.headerTitleContainer}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Roaming Companion</Text>
        <View style={styles.statusContainer}>
          <View style={[styles.statusDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.statusText, { color: colors.mutedForeground }]}>Online</Text>
        </View>
      </View>
      <Pressable
        style={styles.settingsButton}
        onPress={toggleSpeak}
        accessibilityLabel={speakEnabled ? "Mute companion voice" : "Unmute companion voice"}
      >
        <Feather
          name={speakEnabled ? "volume-2" : "volume-x"}
          size={20}
          color={speakEnabled ? colors.primary : colors.mutedForeground}
        />
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {renderHeader()}
      {savedToast && (
        <Animated.View
          entering={FadeInDown.duration(200)}
          style={[
            styles.toast,
            {
              top: headerHeight + 12,
              backgroundColor: colors.foreground,
            },
          ]}
          pointerEvents="none"
        >
          <Feather name="bookmark" size={14} color={colors.background} />
          <Text style={[styles.toastText, { color: colors.background }]}>{savedToast}</Text>
        </Animated.View>
      )}
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ChatBubble message={item} onLongPress={handleSaveMemory} />
          )}
          inverted
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: isWeb ? 84 + 20 : 20 },
          ]}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
        />

        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              paddingBottom: Platform.OS === "ios" ? insets.bottom : 16,
            },
          ]}
        >
          <View style={styles.suggestions}>
            {["I'm feeling anxious", "Tell me a story", "Let's meditate"].map((sug, i) => (
              <Pressable
                key={i}
                style={[styles.suggestionChip, { backgroundColor: colors.muted }]}
                onPress={() => {
                  setInputText(sug);
                  inputRef.current?.focus();
                }}
              >
                <Text style={[styles.suggestionText, { color: colors.foreground }]}>{sug}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.inputRow}>
            <Pressable
              style={[
                styles.iconButton,
                {
                  backgroundColor: voice.isRecording
                    ? colors.primary
                    : colors.muted,
                  opacity: voice.isTranscribing ? 0.6 : 1,
                },
              ]}
              onPress={handleMicPress}
              disabled={voice.isTranscribing}
            >
              <Feather
                name={voice.isRecording ? "square" : "mic"}
                size={20}
                color={voice.isRecording ? colors.primaryForeground : colors.foreground}
              />
            </Pressable>
            <TextInput
              ref={inputRef}
              style={[
                styles.input,
                {
                  backgroundColor: colors.card,
                  color: colors.foreground,
                  borderColor: colors.border,
                },
              ]}
              placeholder="Share your thoughts..."
              placeholderTextColor={colors.mutedForeground}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
            />
            <Pressable
              style={[
                styles.sendButton,
                { backgroundColor: inputText.trim() ? colors.primary : colors.muted },
              ]}
              onPress={handleSend}
              disabled={!inputText.trim()}
            >
              <Feather
                name="arrow-up"
                size={20}
                color={inputText.trim() ? colors.primaryForeground : colors.mutedForeground}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
  },
  settingsButton: {
    padding: 8,
  },
  toast: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    zIndex: 20,
  },
  toastText: {
    fontSize: 13,
    fontWeight: "500",
  },
  keyboardView: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  bubbleWrapper: {
    width: "100%",
    marginBottom: 16,
    flexDirection: "row",
  },
  bubbleWrapperUser: {
    justifyContent: "flex-end",
  },
  bubbleWrapperAI: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "80%",
    borderRadius: 20,
    padding: 12,
    paddingHorizontal: 16,
  },
  bubbleUser: {
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  voiceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  voiceBars: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  voiceBar: {
    width: 3,
    borderRadius: 1.5,
  },
  duration: {
    fontSize: 12,
    marginLeft: 4,
  },
  podcastContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 200,
  },
  podcastIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  podcastInfo: {
    flex: 1,
  },
  podcastTitle: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 8,
  },
  playButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  playText: {
    fontSize: 12,
    fontWeight: "600",
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  suggestions: {
    flexDirection: "row",
    marginBottom: 8,
    gap: 8,
  },
  suggestionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  suggestionText: {
    fontSize: 13,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
