import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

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
    timestamp: Date.now() - 1000 * 60 * 60 * 2, // 2 hours ago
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
  }
];

type ChatContextType = {
  messages: Message[];
  addMessage: (msg: Omit<Message, "id" | "timestamp">) => void;
  clearMessages: () => void;
};

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    try {
      const saved = await AsyncStorage.getItem("chat_messages");
      if (saved) {
        setMessages(JSON.parse(saved));
      } else {
        setMessages(INITIAL_MESSAGES.reverse()); // Store reversed for inverted FlatList
      }
    } catch (e) {
      console.error(e);
      setMessages(INITIAL_MESSAGES.reverse());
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

  const addMessage = (msg: Omit<Message, "id" | "timestamp">) => {
    const newMessage: Message = {
      ...msg,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
    };
    setMessages((prev) => {
      const updated = [newMessage, ...prev];
      saveMessages(updated);
      return updated;
    });

    // Simulate AI response if user sends text
    if (msg.role === "user") {
      setTimeout(() => {
        const aiResponse: Message = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          role: "ai",
          type: "text",
          content: "I hear you. I'm here with you.",
          timestamp: Date.now(),
        };
        setMessages((prev) => {
          const updated = [aiResponse, ...prev];
          saveMessages(updated);
          return updated;
        });
      }, 1500);
    }
  };

  const clearMessages = () => {
    setMessages([]);
    AsyncStorage.removeItem("chat_messages");
  };

  if (!isLoaded) return null;

  return (
    <ChatContext.Provider value={{ messages, addMessage, clearMessages }}>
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
