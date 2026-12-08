import { useCallback } from "react";
import { useSettings } from "@/store/settingsStore";
import { DICTS, type TKey } from "@/i18n/dictionaries";

export type TVars = Record<string, string | number>;

function interpolate(text: string, vars?: TVars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function useT() {
  const lang = useSettings((s) => s.lang);
  return useCallback((key: TKey, vars?: TVars) => interpolate(DICTS[lang][key], vars), [lang]);
}
