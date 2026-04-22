import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export const MOOD_LABELS: Record<MoodLevel, string> = {
  1: "Heavy",
  2: "Tired",
  3: "Steady",
  4: "Light",
  5: "Bright",
};

export const MOOD_REPLIES: Record<MoodLevel, string> = {
  1: "Thank you for telling me. Let's stay close today.",
  2: "Noted. We can move slowly. No rush at all.",
  3: "Steady is a good place to be. I'm here.",
  4: "That's nice to hear. Let's keep this gentle pace.",
  5: "Lovely. Hold onto that feeling for a moment longer.",
};

export type MoodEntry = { date: string; level: MoodLevel };

const STORAGE_KEY = "@roaming/mood_entries";

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}-${d
    .getDate()
    .toString()
    .padStart(2, "0")}`;
}

type Ctx = {
  entries: Record<string, MoodLevel>;
  todayLevel: MoodLevel | null;
  trail: { date: string; key: string; level: MoodLevel | null; isToday: boolean }[];
  setToday: (level: MoodLevel) => void;
};

const MoodCtx = createContext<Ctx | null>(null);

export function MoodProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Record<string, MoodLevel>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v) {
          try {
            const parsed = JSON.parse(v);
            if (parsed && typeof parsed === "object") setEntries(parsed);
          } catch {}
        }
      })
      .finally(() => setLoaded(true));
  }, []);

  const setToday = useCallback((level: MoodLevel) => {
    const key = dateKey(new Date());
    setEntries((prev) => {
      const next = { ...prev, [key]: level };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const todayK = dateKey(new Date());
    const todayLevel = entries[todayK] ?? null;
    const trail: Ctx["trail"] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = dateKey(d);
      trail.push({
        date: d.toLocaleDateString([], { weekday: "narrow" }),
        key: k,
        level: entries[k] ?? null,
        isToday: k === todayK,
      });
    }
    return { entries, todayLevel, trail, setToday };
  }, [entries, setToday]);

  if (!loaded) return null;
  return <MoodCtx.Provider value={value}>{children}</MoodCtx.Provider>;
}

export function useMood(): Ctx {
  const ctx = useContext(MoodCtx);
  if (!ctx) throw new Error("useMood must be used within a MoodProvider");
  return ctx;
}
