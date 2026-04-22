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

export type MemoryType = "text" | "audio" | "image";

export type Memory = {
  id: string;
  type: MemoryType;
  title: string;
  content?: string;
  duration?: number;
  date: string;
};

const STORAGE_KEY = "@roaming/saved_memories";

const SEED_MEMORIES: Memory[] = [
  { id: "m1", type: "text", title: "Morning Coffee Thoughts", content: "The mist was particularly thick today. I felt a sense of calm watching it roll over the hills.", date: "2026-04-22T08:00:00Z" },
  { id: "m2", type: "audio", title: "Wind in the trees", duration: 45, date: "2026-04-22T14:30:00Z" },
  { id: "m3", type: "image", title: "The winding path", date: "2026-04-21T10:15:00Z" },
  { id: "m4", type: "text", title: "Anxious moment", content: "Felt overwhelmed about the upcoming project, but taking 5 minutes to breathe really helped.", date: "2026-04-21T16:45:00Z" },
  { id: "m5", type: "audio", title: "Evening reflections", duration: 120, date: "2026-04-19T20:00:00Z" },
  { id: "m6", type: "text", title: "Book quote", content: "\u201CThe quieter you become, the more you are able to hear.\u201D", date: "2026-04-17T09:20:00Z" },
  { id: "m7", type: "image", title: "Quiet corner", date: "2026-04-08T11:00:00Z" },
  { id: "m8", type: "text", title: "Starting fresh", content: "Decided to let go of the things I cannot control.", date: "2026-04-03T18:30:00Z" },
];

function groupForDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const today = startOfDay(now);
  const dayDiff = Math.floor((today - startOfDay(d)) / 86400000);
  if (dayDiff <= 0) return "Today";
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff <= 7) return "This Week";
  return "Earlier";
}

type Ctx = {
  memories: (Memory & { group: string })[];
  saveTextMemory: (input: { title: string; content: string }) => Memory;
  removeMemory: (id: string) => void;
};

const MemoryCtx = createContext<Ctx | null>(null);

export function MemoryProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Memory[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v) {
          try {
            const parsed = JSON.parse(v) as Memory[];
            if (Array.isArray(parsed)) setSaved(parsed);
          } catch {}
        }
      })
      .finally(() => setLoaded(true));
  }, []);

  const persist = useCallback((next: Memory[]) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const saveTextMemory = useCallback(
    ({ title, content }: { title: string; content: string }): Memory => {
      const mem: Memory = {
        id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: "text",
        title: title.trim() || "A quiet moment",
        content: content.trim(),
        date: new Date().toISOString(),
      };
      setSaved((prev) => {
        const next = [mem, ...prev];
        persist(next);
        return next;
      });
      return mem;
    },
    [persist],
  );

  const removeMemory = useCallback(
    (id: string) => {
      setSaved((prev) => {
        const next = prev.filter((m) => m.id !== id);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const memories = useMemo(() => {
    const all = [...saved, ...SEED_MEMORIES];
    all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return all.map((m) => ({ ...m, group: groupForDate(m.date) }));
  }, [saved]);

  const value = useMemo<Ctx>(
    () => ({ memories, saveTextMemory, removeMemory }),
    [memories, saveTextMemory, removeMemory],
  );

  if (!loaded) return null;
  return <MemoryCtx.Provider value={value}>{children}</MemoryCtx.Provider>;
}

export function useMemories(): Ctx {
  const ctx = useContext(MemoryCtx);
  if (!ctx) throw new Error("useMemories must be used within a MemoryProvider");
  return ctx;
}
