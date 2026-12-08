import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { LANGS, type Lang } from "@/i18n/dictionaries";

const TITLES: Record<Lang, string> = {
  uk: "УКР",
  en: "ENG",
};

export function LangSwitch() {
  const lang = useSettings((s) => s.lang);
  const setLang = useSettings((s) => s.setLang);
  const t = useT();

  return (
    <div className="seg" role="group" aria-label={t("lang.label")}>
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          className="seg-item"
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
        >
          {TITLES[code]}
        </button>
      ))}
    </div>
  );
}
