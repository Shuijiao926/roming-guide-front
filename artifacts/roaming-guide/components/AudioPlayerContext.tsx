import React, { createContext, useContext, useState } from "react";

type Podcast = {
  id: string;
  title: string;
  duration: number;
  date: string;
};

type AudioPlayerContextType = {
  currentPodcast: Podcast | null;
  isPlaying: boolean;
  progress: number;
  playPodcast: (podcast: Podcast) => void;
  togglePlayPause: () => void;
  stopPodcast: () => void;
  setProgress: (progress: number) => void;
};

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentPodcast, setCurrentPodcast] = useState<Podcast | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  // In a real app, this would use expo-av
  // We'll simulate progress with an interval in the global player component

  const playPodcast = (podcast: Podcast) => {
    setCurrentPodcast(podcast);
    setIsPlaying(true);
    setProgress(0);
  };

  const togglePlayPause = () => {
    if (currentPodcast) {
      setIsPlaying(!isPlaying);
    }
  };

  const stopPodcast = () => {
    setCurrentPodcast(null);
    setIsPlaying(false);
    setProgress(0);
  };

  return (
    <AudioPlayerContext.Provider
      value={{
        currentPodcast,
        isPlaying,
        progress,
        playPodcast,
        togglePlayPause,
        stopPodcast,
        setProgress,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext);
  if (context === undefined) {
    throw new Error("useAudioPlayer must be used within an AudioPlayerProvider");
  }
  return context;
}
