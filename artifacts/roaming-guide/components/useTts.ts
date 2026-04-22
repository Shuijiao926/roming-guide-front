import { useCallback, useEffect, useRef } from "react";
import { Platform } from "react-native";
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";

const API_BASE =
  Platform.OS === "web"
    ? "/api"
    : `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

type WebState = { audio: HTMLAudioElement | null; url: string | null };

export function useTts() {
  const isWeb = Platform.OS === "web";
  const webRef = useRef<WebState>({ audio: null, url: null });
  const nativeRef = useRef<AudioPlayer | null>(null);
  const tokenRef = useRef(0);

  useEffect(() => {
    if (!isWeb) {
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    }
    return () => {
      if (isWeb && webRef.current.audio) {
        webRef.current.audio.pause();
        if (webRef.current.url) URL.revokeObjectURL(webRef.current.url);
        webRef.current = { audio: null, url: null };
      }
      if (!isWeb && nativeRef.current) {
        try {
          nativeRef.current.remove();
        } catch {}
        nativeRef.current = null;
      }
    };
  }, [isWeb]);

  const stop = useCallback(() => {
    tokenRef.current += 1;
    if (isWeb && webRef.current.audio) {
      webRef.current.audio.pause();
      webRef.current.audio.currentTime = 0;
    } else if (!isWeb && nativeRef.current) {
      try {
        nativeRef.current.pause();
      } catch {}
    }
  }, [isWeb]);

  const speak = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      stop();
      const myToken = ++tokenRef.current;
      try {
        const res = await fetch(`${API_BASE}/openai/tts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed, voice: "shimmer" }),
        });
        if (!res.ok) return;
        if (myToken !== tokenRef.current) return;

        if (isWeb) {
          const blob = await res.blob();
          if (myToken !== tokenRef.current) return;
          if (webRef.current.url) URL.revokeObjectURL(webRef.current.url);
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          webRef.current = { audio, url };
          await audio.play().catch(() => {});
        } else {
          const ab = await res.arrayBuffer();
          if (myToken !== tokenRef.current) return;
          const bytes = new Uint8Array(ab);
          let binary = "";
          for (let i = 0; i < bytes.length; i++)
            binary += String.fromCharCode(bytes[i]);
          const b64 =
            typeof btoa !== "undefined"
              ? btoa(binary)
              : Buffer.from(binary, "binary").toString("base64");
          const path = `${FileSystem.cacheDirectory}tts-${Date.now()}.mp3`;
          await FileSystem.writeAsStringAsync(path, b64, {
            encoding: FileSystem.EncodingType.Base64,
          });
          if (myToken !== tokenRef.current) return;
          if (nativeRef.current) {
            try {
              nativeRef.current.remove();
            } catch {}
          }
          const player = createAudioPlayer({ uri: path });
          nativeRef.current = player;
          player.play();
        }
      } catch {}
    },
    [isWeb, stop],
  );

  return { speak, stop };
}
