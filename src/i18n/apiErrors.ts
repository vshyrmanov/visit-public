import { isApiError } from "@/api/http";
import type { TKey } from "@/i18n/dictionaries";

export function apiErrorKey(err: unknown, fallback: TKey = "errors.unknown"): TKey {
  if (isApiError(err, "NETWORK_ERROR")) return "errors.network";
  if (isApiError(err, "FORBIDDEN")) return "errors.forbidden";
  if (isApiError(err, "USER_PROTECTED")) return "errors.userProtected";
  return fallback;
}
