import { useMemo } from "react";
import { getCountryCallingCode } from "libphonenumber-js";
import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { countryOptions, formatAsYouType, type CountryCode } from "@/lib/phone";

export type PhoneValue = {
  country: CountryCode;
  national: string;
};

type Props = {
  id: string;
  value: PhoneValue;
  onChange: (value: PhoneValue) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
};

export function PhoneField({ id, value, onChange, disabled, invalid, describedBy }: Props) {
  const t = useT();
  const lang = useSettings((s) => s.lang);

  const options = useMemo(() => countryOptions(lang), [lang]);

  return (
    <div className="phone-field" data-invalid={invalid || undefined}>
      <label className="phone-code">
        <span aria-hidden="true">+{getCountryCallingCode(value.country)}</span>
        <select
          className="phone-select"
          value={value.country}
          disabled={disabled}
          aria-label={t("phone.country")}
          onChange={(event) =>
            onChange({ country: event.target.value as CountryCode, national: value.national })
          }
        >
          {options.map((option) => (
            <option key={option.code} value={option.code}>
              {option.name} ({option.dial})
            </option>
          ))}
        </select>
      </label>
      <input
        id={id}
        className="phone-input"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        placeholder={t("phone.placeholder")}
        value={value.national}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) =>
          onChange({ country: value.country, national: formatAsYouType(event.target.value, value.country) })
        }
      />
    </div>
  );
}
