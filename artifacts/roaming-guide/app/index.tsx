import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { LinearGradient } from "expo-linear-gradient";

export default function SplashScreen() {
  const colors = useColors();
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 800, easing: Easing.out(Easing.ease) });

    const timer = setTimeout(() => {
      opacity.value = withTiming(0, { duration: 500, easing: Easing.in(Easing.ease) }, () => {
        router.replace("/(tabs)/");
      });
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.muted, colors.background]}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[styles.content, animatedStyle]}>
        <Feather name="wind" size={48} color={colors.primary} style={styles.icon} />
        <Animated.Text style={[styles.title, { color: colors.foreground }]}>
          Human Roaming Guide
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
  },
  icon: {
    marginBottom: 24,
    opacity: 0.8,
  },
  title: {
    fontSize: 24,
    fontWeight: "500",
    letterSpacing: 0.5,
  },
});
