import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/store/authStore";
import { useT } from "@/i18n/useT";
import { SignOutIcon, UserIcon } from "@/components/Icons";

export function UserMenu() {
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const t = useT();

  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="usermenu" ref={boxRef}>
      <button
        type="button"
        className="avatar"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("user.menu")}
      >
        <UserIcon size={17} />
      </button>

      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            {}
            <div className="menu-name">{user?.fullName || user?.login || "—"}</div>
            {user?.fullName && <div className="menu-role">{user.login}</div>}
            {}
            {user && <div className="menu-role">{t(`role.${user.role}`)}</div>}
          </div>

          {}
          <button
            type="button"
            className="menu-item menu-item-danger"
            role="menuitem"
            onClick={() => void signOut()}
          >
            <SignOutIcon size={17} />
            {t("user.signOut")}
          </button>
        </div>
      )}
    </div>
  );
}
