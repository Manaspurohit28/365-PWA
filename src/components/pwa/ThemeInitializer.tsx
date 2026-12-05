"use client";

import { useEffect } from "react";
import { repository } from "@/lib/db/repository";

export function applyTheme(theme: "light" | "dark" | "system") {
  if (typeof document === "undefined") return;
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else if (theme === "light") {
    document.documentElement.classList.remove("dark");
  } else {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", prefersDark);
  }
}

export function ThemeInitializer() {
  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (!mounted) return;
      applyTheme(p?.theme ?? "light");
    });

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      repository.getProfile().then((p) => {
        if ((p?.theme ?? "light") === "system") {
          applyTheme("system");
        }
      });
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => {
      mounted = false;
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  return null;
}
