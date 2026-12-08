import { useCallback, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { enUS, uk } from "react-day-picker/locale";
import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { useDismiss } from "@/hooks/useDismiss";
import { formatDate, fromIso, maskDateInput, parseDisplayDate, toIso } from "@/lib/dates";
import { CalendarIcon } from "@/components/Icons";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function DateField({ id, value, onChange, min, max, disabled, invalid, describedBy }: Props) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const [open, setOpen] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, [wrapRef]);

  const text = ISO.test(value) ? formatDate(value) : value;
  const selected = ISO.test(value) ? (fromIso(value) ?? undefined) : undefined;

  function handleType(raw: string) {
    const masked = maskDateInput(raw);
    onChange(parseDisplayDate(masked) ?? masked);
  }

  function handlePick(date: Date | undefined) {
    if (!date) return;
    onChange(toIso(date));
    setOpen(false);
    inputRef.current?.focus();
  }

  const minDate = min ? (fromIso(min) ?? undefined) : undefined;
  const maxDate = max ? (fromIso(max) ?? undefined) : undefined;

  return (
    <div className="date-field" ref={wrapRef}>
      <input
        ref={inputRef}
        id={id}
        className="input date-input"
        type="text"
        inputMode="numeric"
        placeholder={t("date.placeholder")}
        value={text}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        maxLength={10}
        onChange={(event) => handleType(event.target.value)}
      />
      <button
        type="button"
        className="icon-btn date-trigger"
        disabled={disabled}
        aria-label={t("date.openCalendar")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <CalendarIcon size={17} />
      </button>

      {open && (
        <div className="popover date-popover" role="dialog" aria-label={t("date.calendar")}>
          <DayPicker
            mode="single"
            selected={selected}
            onSelect={handlePick}
            defaultMonth={selected ?? maxDate ?? new Date()}
            locale={lang === "uk" ? uk : enUS}
            weekStartsOn={1}
            captionLayout="dropdown"
            startMonth={minDate ?? new Date(1900, 0)}
            endMonth={maxDate ?? new Date(2100, 11)}
            disabled={[
              ...(minDate ? [{ before: minDate }] : []),
              ...(maxDate ? [{ after: maxDate }] : []),
            ]}
          />
        </div>
      )}
    </div>
  );
}
