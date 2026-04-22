import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import {
  AudioModule,
  RecordingPresets,
  useAudioRecorder,
} from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";

const API_BASE =
  Platform.OS === "web"
    ? "/api"
    : `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

type WebRecorder = {
  mediaRecorder: MediaRecorder;
  chunks: Blob[];
  stream: MediaStream;
  mime: string;
};

export function useVoiceRecorder() {
  const isWeb = Platform.OS === "web";
  const nativeRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const webRef = useRef<WebRecorder | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  useEffect(() => {
    return () => {
      if (webRef.current) {
        webRef.current.stream.getTracks().forEach((t) => t.stop());
        webRef.current = null;
      }
    };
  }, []);

  const start = useCallback(async (): Promise<boolean> => {
    try {
      if (isWeb) {
        if (typeof navigator === "undefined" || !navigator.mediaDevices) {
          return false;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mime = MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "";
        const mediaRecorder = mime
          ? new MediaRecorder(stream, { mimeType: mime })
          : new MediaRecorder(stream);
        const chunks: Blob[] = [];
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        mediaRecorder.start();
        webRef.current = { mediaRecorder, chunks, stream, mime: mime || "audio/webm" };
        setIsRecording(true);
        return true;
      }
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) return false;
      await nativeRecorder.prepareToRecordAsync();
      nativeRecorder.record();
      setIsRecording(true);
      return true;
    } catch {
      return false;
    }
  }, [isWeb, nativeRecorder]);

  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    setIsRecording(false);
    setIsTranscribing(true);
    try {
      let audioB64 = "";
      let format: "webm" | "mp3" | "wav" = "webm";

      if (isWeb) {
        const w = webRef.current;
        if (!w) return null;
        const blob: Blob = await new Promise((resolve) => {
          w.mediaRecorder.onstop = () => {
            resolve(new Blob(w.chunks, { type: w.mime }));
          };
          w.mediaRecorder.stop();
        });
        w.stream.getTracks().forEach((t) => t.stop());
        webRef.current = null;
        if (blob.size < 500) return null;
        const ab = await blob.arrayBuffer();
        const bytes = new Uint8Array(ab);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        audioB64 = btoa(binary);
        format = w.mime.includes("mp4") ? "mp3" : "webm";
      } else {
        await nativeRecorder.stop();
        const uri = nativeRecorder.uri;
        if (!uri) return null;
        audioB64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        format = uri.endsWith(".wav") ? "wav" : uri.endsWith(".mp3") ? "mp3" : "webm";
      }

      if (!audioB64) return null;
      const res = await fetch(`${API_BASE}/openai/transcribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: audioB64, format }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { text?: string };
      return json.text?.trim() || null;
    } catch {
      return null;
    } finally {
      setIsTranscribing(false);
    }
  }, [isWeb, nativeRecorder]);

  const cancel = useCallback(async () => {
    try {
      if (isWeb && webRef.current) {
        webRef.current.mediaRecorder.stop();
        webRef.current.stream.getTracks().forEach((t) => t.stop());
        webRef.current = null;
      } else if (!isWeb) {
        await nativeRecorder.stop();
      }
    } catch {}
    setIsRecording(false);
    setIsTranscribing(false);
  }, [isWeb, nativeRecorder]);

  return { isRecording, isTranscribing, start, stopAndTranscribe, cancel };
}
