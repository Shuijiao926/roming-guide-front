import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { fetch as expoFetch } from "expo/fetch";

export type MessageType = "text" | "voice" | "podcast";
export type MessageRole = "user" | "ai";

export type Message = {
  id: string;
  role: MessageRole;
  type: MessageType;
  content: string;
  timestamp: number;
  duration?: number;
  podcastId?: string;
};

const INITIAL_MESSAGES: Message[] = [
  {
    id: "1",
    role: "ai",
    type: "text",
    content: "Good morning. Did you remember to drink some warm water today?",
    timestamp: Date.now() - 1000 * 60 * 60 * 2,
  },
  {
    id: "2",
    role: "user",
    type: "text",
    content: "Yes, I just had some. The morning mist looks beautiful.",
    timestamp: Date.now() - 1000 * 60 * 60 * 1.5,
  },
  {
    id: "3",
    role: "ai",
    type: "voice",
    content: "Voice note",
    duration: 12,
    timestamp: Date.now() - 1000 * 60 * 60 * 1.4,
  },
  {
    id: "4",
    role: "user",
    type: "text",
    content: "That's so calming, thank you.",
    timestamp: Date.now() - 1000 * 60 * 60 * 1.3,
  },
  {
    id: "5",
    role: "ai",
    type: "podcast",
    content: "I've prepared a brief morning meditation for you.",
    podcastId: "p1",
    timestamp: Date.now() - 1000 * 60 * 5,
  },
];

type ChatContextType = {
  messages: Message[];
  addMessage: (msg: Omit<Message, "id" | "timestamp">) => void;
  clearMessages: () => void;
  isResponding: boolean;
};

const ChatContext = createContext<ChatContextType | undefined>(undefined);

function makeId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function getApiBase() {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) {
    const cleaned = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${cleaned}/api`;
  }
  return "/api";
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const messagesRef = useRef<Message[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    try {
      const saved = await AsyncStorage.getItem("chat_messages");
      if (saved) {
        setMessages(JSON.parse(saved));
      } else {
        setMessages([...INITIAL_MESSAGES].reverse());
      }
    } catch (e) {
      console.error(e);
      setMessages([...INITIAL_MESSAGES].reverse());
    } finally {
      setIsLoaded(true);
    }
  };

  const saveMessages = async (newMessages: Message[]) => {
    try {
      await AsyncStorage.setItem("chat_messages", JSON.stringify(newMessages));
    } catch (e) {
      console.error(e);
    }
  };

  const streamAIReply = async (userText: string) => {
    const placeholderId = makeId();
    const placeholder: Message = {
      id: placeholderId,
      role: "ai",
      type: "text",
      content: "",
      timestamp: Date.now(),
    };

    setMessages((prev) => {
      const updated = [placeholder, ...prev];
      return updated;
    });
    setIsResponding(true);

    // Build conversation history from current messages (excluding voice/podcast),
    // newest-last for the API.
    const history = [...messagesRef.current]
      .reverse()
      .filter((m) => m.type === "text")
      .map((m) => ({
        role: m.role === "ai" ? ("assistant" as const) : ("user" as const),
        content: m.content,
      }));

    history.push({ role: "user", content: userText });

    let accumulated = "";

    try {
      const res = await expoFetch(`${getApiBase()}/openai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ messages: history }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const payload = trimmed.slice(5).trim();
          if (!payload) continue;
          try {
            const evt = JSON.parse(payload);
            if (evt.content) {
              accumulated += evt.content;
              setMessages((prev) => {
                const next = prev.map((m) =>
                  m.id === placeholderId ? { ...m, content: accumulated } : m,
                );
                return next;
              });
            }
            if (evt.done) {
              // finalize
            }
          } catch {
            // ignore parse errors
          }
        }
      }

      if (!accumulated) {
        accumulated = "I'm here, just taking a breath. Tell me a little more?";
      }

      const finalized = messagesRef.current.map((m) =>
        m.id === placeholderId ? { ...m, content: accumulated } : m,
      );
      saveMessages(finalized);
    } catch (e) {
      const fallback = "The line went a little quiet. I'm still here when you're ready.";
      accumulated = fallback;
      setMessages((prev) => {
        const next = prev.map((m) =>
          m.id === placeholderId ? { ...m, content: fallback } : m,
        );
        saveMessages(next);
        return next;
      });
    } finally {
      setIsResponding(false);
    }
  };

  const addMessage = (msg: Omit<Message, "id" | "timestamp">) => {
    const newMessage: Message = {
      ...msg,
      id: makeId(),
      timestamp: Date.now(),
    };
    setMessages((prev) => {
      const updated = [newMessage, ...prev];
      saveMessages(updated);
      return updated;
    });

    if (msg.role === "user" && msg.type === "text") {
      streamAIReply(msg.content);
    }
  };

  const clearMessages = () => {
    setMessages([]);
    AsyncStorage.removeItem("chat_messages");
  };

  if (!isLoaded) return null;

  return (
    <ChatContext.Provider value={{ messages, addMessage, clearMessages, isResponding }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
