import { useCallback, useMemo, useRef, useState } from "react";
import { useT } from "@/i18n/useT";
import { useDismiss } from "@/hooks/useDismiss";
import { ChevronDownIcon } from "@/components/Icons";

export type MultiSelectOption = {
  id: string;
  label: string;
  disabled?: boolean;
};

type Props = {
  id: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
};

const SEARCH_FROM = 8;

export function MultiSelect({
  id,
  options,
  value,
  onChange,
  placeholder,
  disabled,
  invalid,
  describedBy,
}: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);
  useDismiss(open, close, [wrapRef]);

  const selected = useMemo(() => {
    const byId = new Map(options.map((o) => [o.id, o]));
    return value.map((v) => byId.get(v)).filter((o): o is MultiSelectOption => o !== undefined);
  }, [options, value]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return q ? options.filter((o) => o.label.toLocaleLowerCase().includes(q)) : options;
  }, [options, query]);

  function toggle(optionId: string) {
    onChange(value.includes(optionId) ? value.filter((v) => v !== optionId) : [...value, optionId]);
  }

  return (
    <div className="multi" ref={wrapRef}>
      <button
        id={id}
        type="button"
        className="input multi-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {selected.length === 0 ? (
          <span className="multi-placeholder">{placeholder}</span>
        ) : (
          <span className="chips">
            {selected.map((o) => (
              <span key={o.id} className="chip">
                {o.label}
              </span>
            ))}
          </span>
        )}
        <ChevronDownIcon size={16} className="multi-chevron" />
      </button>

      {open && (
        <div className="popover multi-popover">
          {options.length >= SEARCH_FROM && (
            <input
              className="input multi-search"
              type="search"
              value={query}
              placeholder={t("common.search")}
              aria-label={t("common.search")}
              autoFocus
              onChange={(event) => setQuery(event.target.value)}
            />
          )}

          <ul className="multi-list" role="listbox" aria-multiselectable="true">
            {visible.length === 0 && <li className="multi-empty">{t("multi.noMatches")}</li>}
            {visible.map((o) => {
              const checked = value.includes(o.id);
              const locked = o.disabled && !checked;
              return (
                <li key={o.id} role="option" aria-selected={checked}>
                  <label className="multi-option" data-disabled={locked || undefined}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={locked}
                      onChange={() => toggle(o.id)}
                    />
                    <span>{o.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
