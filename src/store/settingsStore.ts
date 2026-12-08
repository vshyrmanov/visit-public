import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_LANG, isLang, type Lang } from "@/i18n/dictionaries";

export type Theme = "light" | "dark";

export const SETTINGS_KEY = "visit.settings";

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

type SettingsState = {
  theme: Theme;
  lang: Lang;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setLang: (lang: Lang) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: getSystemTheme(),
      lang: DEFAULT_LANG,

      setTheme: (theme) => set({ theme }),

      toggleTheme: () => set({ theme: get().theme === "dark" ? "light" : "dark" }),

      setLang: (lang) => set({ lang }),
    }),
    {
      name: SETTINGS_KEY,
      storage: createJSONStorage(() => localStorage),

      partialize: (state) => ({ theme: state.theme, lang: state.lang }),

      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Record<"theme" | "lang", unknown>>;
        return {
          ...current,
          theme: isTheme(saved.theme) ? saved.theme : current.theme,
          lang: isLang(saved.lang) ? saved.lang : current.lang,
        };
      },
    },
  ),
);

function applyToDocument(state: Pick<SettingsState, "theme" | "lang">) {
  const root = document.documentElement;
  root.dataset.theme = state.theme;
  root.lang = state.lang;
}

applyToDocument(useSettings.getState());
useSettings.subscribe(applyToDocument);
