import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useDismiss } from "@/hooks/useDismiss";
import { MoreIcon } from "@/components/Icons";

export type RowMenuItem = {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onSelect: () => void;
};

type Props = {
  label: string;
  items: RowMenuItem[];
};

const MENU_WIDTH = 190;

export function RowMenu({ label, items }: Props) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = position !== null;

  const close = useCallback(() => setPosition(null), []);
  useDismiss(open, close, [buttonRef, menuRef]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [open]);

  function toggle() {
    if (open) {
      close();
      return;
    }
    const rect = buttonRef.current!.getBoundingClientRect();
    const menuHeight = items.length * 38 + 12;
    const top =
      rect.bottom + 6 + menuHeight > window.innerHeight ? rect.top - 6 - menuHeight : rect.bottom + 6;
    const left = Math.max(8, rect.right - MENU_WIDTH);
    setPosition({ top, left });
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <MoreIcon size={18} />
      </button>

      {open && (
        <div
          ref={menuRef}
          className="menu row-menu"
          role="menu"
          style={{ position: "fixed", top: position.top, left: position.left, width: MENU_WIDTH }}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={item.danger ? "menu-item menu-item-danger" : "menu-item"}
              onClick={() => {
                close();
                item.onSelect();
              }}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
