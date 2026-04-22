/**
 * Semantic design tokens for the mobile app.
 *
 * Mist-blue (#B8C9D9) and warm apricot (#F0CDB4) as the dual signature palette.
 * Light mode: soft off-white, calm mist-blue background/accents.
 * Dark mode: dim candlelight, not pitch black.
 */

const colors = {
  light: {
    background: "#F7F9FA",
    foreground: "#2C3E50",
    
    card: "rgba(255, 255, 255, 0.85)",
    cardForeground: "#2C3E50",
    
    primary: "#B8C9D9", // Mist blue
    primaryForeground: "#1C2833",
    
    secondary: "#F0CDB4", // Warm apricot
    secondaryForeground: "#5D4037",
    
    muted: "#EAF1F5",
    mutedForeground: "#7F8C8D",
    
    accent: "#EAECEE",
    accentForeground: "#34495E",
    
    destructive: "#E74C3C",
    destructiveForeground: "#FFFFFF",
    
    border: "#D5D8DC",
    input: "#FFFFFF",
  },
  dark: {
    background: "#1C2329",
    foreground: "#EAECEE",
    
    card: "rgba(34, 43, 50, 0.85)",
    cardForeground: "#EAECEE",
    
    primary: "#7B92A7", // Darker mist blue
    primaryForeground: "#FFFFFF",
    
    secondary: "#C09575", // Darker apricot
    secondaryForeground: "#FFFFFF",
    
    muted: "#2C353C",
    mutedForeground: "#AAB7B8",
    
    accent: "#2C3E50",
    accentForeground: "#ECF0F1",
    
    destructive: "#C0392B",
    destructiveForeground: "#FFFFFF",
    
    border: "#34495E",
    input: "#273746",
  },
  radius: 20,
};

export default colors;
