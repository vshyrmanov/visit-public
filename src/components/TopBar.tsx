import { useT } from "@/i18n/useT";
import { LangSwitch } from "@/components/LangSwitch";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { UserMenu } from "@/components/UserMenu";
import { CloseIcon, MenuIcon } from "@/components/Icons";

type Props = {
  navOpen: boolean;
  onToggleNav: () => void;
};

export function TopBar({ navOpen, onToggleNav }: Props) {
  const t = useT();

  return (
    <header className="topbar">
      {}
      <button
        type="button"
        className="icon-btn burger"
        onClick={onToggleNav}
        aria-label={navOpen ? t("nav.close") : t("nav.open")}
        aria-expanded={navOpen}
      >
        {navOpen ? <CloseIcon /> : <MenuIcon />}
      </button>

      <div className="topbar-brand">
        <span className="topbar-mark" aria-hidden="true">
          {t("app.mark")}
        </span>
        {t("app.name")}
      </div>

      <div className="topbar-spacer" />

      <div className="topbar-tools">
        <LangSwitch />
        <ThemeSwitch />
        <UserMenu />
      </div>
    </header>
  );
}
