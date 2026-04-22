import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useChat } from "@/components/ChatContext";

type Settings = {
  personaName: string;
  voice: "Gentle" | "Warm" | "Calm";
  tone: "Healing" | "Playful" | "Quiet";
  proactiveFreq: number; // 0 to 100
  syncEnabled: boolean;
  notificationsEnabled: boolean;
  micEnabled: boolean;
  appearance: "System" | "Light" | "Dark";
};

const DEFAULT_SETTINGS: Settings = {
  personaName: "Roaming Companion",
  voice: "Gentle",
  tone: "Healing",
  proactiveFreq: 50,
  syncEnabled: false,
  notificationsEnabled: true,
  micEnabled: true,
  appearance: "System",
};

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { clearMessages } = useChat();
  const isWeb = Platform.OS === "web";

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const saved = await AsyncStorage.getItem("user_settings");
      if (saved) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
      }
    } catch (e) {
      console.error("Failed to load settings", e);
    }
  };

  const updateSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    Haptics.selectionAsync();
    setSettings((prev) => {
      const updated = { ...prev, [key]: value };
      AsyncStorage.setItem("user_settings", JSON.stringify(updated));
      return updated;
    });
  };

  const handleClearMemories = () => {
    if (Platform.OS === "web") {
      const confirm = window.confirm("Are you sure you want to clear all memories and conversations? This cannot be undone.");
      if (confirm) {
        clearMessages();
        alert("Memories cleared");
      }
    } else {
      Alert.alert(
        "Clear Memories",
        "Are you sure you want to clear all memories and conversations? This cannot be undone.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Clear",
            style: "destructive",
            onPress: () => {
              clearMessages();
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            },
          },
        ]
      );
    }
  };

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title}</Text>
      <View style={[styles.sectionContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );

  const Row = ({
    title,
    children,
    isLast = false,
  }: {
    title: string;
    children: React.ReactNode;
    isLast?: boolean;
  }) => (
    <View
      style={[
        styles.row,
        !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
      ]}
    >
      <Text style={[styles.rowTitle, { color: colors.foreground }]}>{title}</Text>
      {children}
    </View>
  );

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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Profile & Settings</Text>

        <Section title="COMPANION PREFERENCE">
          <Row title="Name">
            <TextInput
              style={[styles.input, { color: colors.foreground, backgroundColor: colors.background }]}
              value={settings.personaName}
              onChangeText={(val) => updateSetting("personaName", val)}
              placeholder="Companion Name"
              placeholderTextColor={colors.mutedForeground}
            />
          </Row>
          <Row title="Voice">
            <View style={styles.segmentedControl}>
              {(["Gentle", "Warm", "Calm"] as const).map((opt) => (
                <Pressable
                  key={opt}
                  style={[
                    styles.segmentBtn,
                    settings.voice === opt && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => updateSetting("voice", opt)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: settings.voice === opt ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {opt}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Row>
          <Row title="Tone">
            <View style={styles.segmentedControl}>
              {(["Healing", "Playful", "Quiet"] as const).map((opt) => (
                <Pressable
                  key={opt}
                  style={[
                    styles.segmentBtn,
                    settings.tone === opt && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => updateSetting("tone", opt)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: settings.tone === opt ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {opt}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Row>
          <Row title="Proactive Frequency" isLast>
            <View style={styles.sliderContainer}>
              <Text style={[styles.sliderLabel, { color: colors.mutedForeground }]}>Quiet</Text>
              <View style={[styles.sliderTrack, { backgroundColor: colors.muted }]}>
                <View
                  style={[
                    styles.sliderFill,
                    { backgroundColor: colors.primary, width: `${settings.proactiveFreq}%` },
                  ]}
                />
              </View>
              <Text style={[styles.sliderLabel, { color: colors.mutedForeground }]}>Freq</Text>
            </View>
          </Row>
        </Section>

        <Section title="DATA & STORAGE">
          <Pressable onPress={handleClearMemories}>
            <Row title="Clear Memories">
              <Feather name="trash-2" size={18} color={colors.destructive} />
            </Row>
          </Pressable>
          <Row title="Podcast Storage">
            <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>42.5 MB</Text>
          </Row>
          <Row title="Microphone Access">
            <Switch
              value={settings.micEnabled}
              onValueChange={(val) => updateSetting("micEnabled", val)}
              trackColor={{ false: colors.muted, true: colors.primary }}
              thumbColor={Platform.OS === "ios" ? undefined : colors.background}
            />
          </Row>
          <Row title="Notifications" isLast>
            <Switch
              value={settings.notificationsEnabled}
              onValueChange={(val) => updateSetting("notificationsEnabled", val)}
              trackColor={{ false: colors.muted, true: colors.primary }}
              thumbColor={Platform.OS === "ios" ? undefined : colors.background}
            />
          </Row>
        </Section>

        <Section title="GENERAL SETTINGS">
          <Row title="Cross-Platform Sync">
            <Switch
              value={settings.syncEnabled}
              onValueChange={(val) => updateSetting("syncEnabled", val)}
              trackColor={{ false: colors.muted, true: colors.primary }}
              thumbColor={Platform.OS === "ios" ? undefined : colors.background}
            />
          </Row>
          <Row title="Appearance">
            <View style={styles.segmentedControl}>
              {(["System", "Light", "Dark"] as const).map((opt) => (
                <Pressable
                  key={opt}
                  style={[
                    styles.segmentBtn,
                    settings.appearance === opt && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => updateSetting("appearance", opt)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: settings.appearance === opt ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {opt}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Row>
          <Pressable onPress={() => setShowAbout(true)}>
            <Row title="About Human Roaming Guide" isLast>
              <Feather name="chevron-right" size={20} color={colors.mutedForeground} />
            </Row>
          </Pressable>
        </Section>
      </ScrollView>

      {/* About Modal */}
      <Modal visible={showAbout} transparent animationType="fade" onRequestClose={() => setShowAbout(false)}>
        <View style={styles.modalOverlay}>
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAbout(false)} />

          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalIcon, { backgroundColor: colors.muted }]}>
              <Feather name="wind" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Human Roaming Guide</Text>
            <Text style={[styles.modalVersion, { color: colors.mutedForeground }]}>Version 1.0.0</Text>
            <Text style={[styles.modalTagline, { color: colors.foreground }]}>
              A warm, anthropomorphic AI companion app — your private roaming companion.
            </Text>

            <Pressable
              style={[styles.modalBtn, { backgroundColor: colors.muted }]}
              onPress={() => setShowAbout(false)}
            >
              <Text style={[styles.modalBtnText, { color: colors.foreground }]}>Close</Text>
            </Pressable>
          </View>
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
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  sectionContent: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    minHeight: 56,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: "400",
  },
  rowValue: {
    fontSize: 16,
  },
  input: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    fontSize: 16,
    minWidth: 150,
    textAlign: "right",
  },
  segmentedControl: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.05)",
    borderRadius: 8,
    padding: 2,
  },
  segmentBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "500",
  },
  sliderContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: 160,
  },
  sliderLabel: {
    fontSize: 12,
  },
  sliderTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  sliderFill: {
    height: "100%",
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
    marginBottom: 4,
  },
  modalVersion: {
    fontSize: 14,
    marginBottom: 16,
  },
  modalTagline: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 32,
    opacity: 0.8,
  },
  modalBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  modalBtnText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
