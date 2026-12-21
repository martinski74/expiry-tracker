import React, { createContext, useContext, useEffect, useMemo } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
import { lightTheme, darkTheme, ThemeColors } from "./colors";
import { STORAGE_KEYS, useStoredValue } from "../hooks/useStoredValue";

export type ThemeMode = "light" | "dark";

type ThemeContextValue = {
  colors: ThemeColors;
  isDark: boolean;
  setTheme: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [storedTheme, setStoredTheme] = useStoredValue<ThemeMode | null>(
    STORAGE_KEYS.theme,
    null
  );

  const themeMode: ThemeMode | null =
    storedTheme === "light" || storedTheme === "dark" ? storedTheme : null;
  const isDark = themeMode != null ? themeMode === "dark" : scheme === "dark";

  useEffect(() => {
    if (Platform.OS === "web") return;
    // null resets the override so native UI follows the device again.
    Appearance.setColorScheme(themeMode);
  }, [themeMode]);

  const value = useMemo(
    () => ({
      colors: isDark ? darkTheme : lightTheme,
      isDark,
      setTheme: (mode: ThemeMode) => setStoredTheme(mode),
    }),
    [isDark, setStoredTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
