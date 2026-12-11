"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
type FontScale = 0.92 | 1 | 1.15 | 1.3;

interface ReaderPreferencesContextValue {
  theme: Theme;
  toggleTheme: () => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
}

const ReaderPreferencesContext = createContext<ReaderPreferencesContextValue>({
  theme: "light",
  toggleTheme: () => {},
  fontScale: 1,
  setFontScale: () => {},
});

export function ReaderPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>("light");
  const [fontScale, setFontScaleState] = useState<FontScale>(1);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("kowantara_theme") as Theme | null;
      if (savedTheme === "dark") {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
      const savedScale = Number(localStorage.getItem("kowantara_font_scale"));
      if ([0.92, 1, 1.15, 1.3].includes(savedScale)) {
        setFontScaleState(savedScale as FontScale);
        document.documentElement.style.setProperty(
          "--reader-font-scale",
          String(savedScale)
        );
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("kowantara_theme", next);
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const setFontScale = (scale: FontScale) => {
    setFontScaleState(scale);
    document.documentElement.style.setProperty(
      "--reader-font-scale",
      String(scale)
    );
    try {
      localStorage.setItem("kowantara_font_scale", String(scale));
    } catch {
      // Ignore
    }
  };

  return (
    <ReaderPreferencesContext.Provider
      value={{ theme, toggleTheme, fontScale, setFontScale }}
    >
      {children}
    </ReaderPreferencesContext.Provider>
  );
}

export function useReaderPreferences() {
  return useContext(ReaderPreferencesContext);
}
