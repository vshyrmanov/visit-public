import { request } from "@/api/http";
import type { ActivityPage } from "@/api/types";

export async function listActivities(page: number, limit: number, signal?: AbortSignal): Promise<ActivityPage> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return request<ActivityPage>(`/activities?${query.toString()}`, { signal });
}
