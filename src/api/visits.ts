import { request } from "@/api/http";
import type { Visit, VisitInput, VisitListParams, VisitPage, VisitUpdateInput } from "@/api/types";

export async function listVisits(params: VisitListParams, signal?: AbortSignal): Promise<VisitPage> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    sort: params.sort,
    order: params.order,
  });
  if (params.q) query.set("q", params.q);
  if (params.clientId) query.set("clientId", params.clientId);
  return request<VisitPage>(`/visits?${query.toString()}`, { signal });
}

export async function getVisit(id: string, signal?: AbortSignal): Promise<Visit> {
  const data = await request<{ visit: Visit }>(`/visits/${encodeURIComponent(id)}`, { signal });
  return data.visit;
}

export async function createVisit(input: VisitInput): Promise<Visit> {
  const data = await request<{ visit: Visit }>("/visits", { method: "POST", body: input });
  return data.visit;
}

export async function updateVisit(id: string, input: VisitUpdateInput): Promise<Visit> {
  const data = await request<{ visit: Visit }>(`/visits/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
  return data.visit;
}

export async function deleteVisit(id: string): Promise<void> {
  await request<void>(`/visits/${encodeURIComponent(id)}`, { method: "DELETE" });
}
