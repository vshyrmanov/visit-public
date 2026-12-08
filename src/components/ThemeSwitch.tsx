import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { MoonIcon, SunIcon } from "@/components/Icons";

export function ThemeSwitch() {
  const theme = useSettings((s) => s.theme);
  const toggleTheme = useSettings((s) => s.toggleTheme);
  const t = useT();

  const label = theme === "dark" ? t("theme.toLight") : t("theme.toDark");

  return (
    <button
      type="button"
      className="icon-btn"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
