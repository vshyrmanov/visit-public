import { request } from "@/api/http";
import type { Client, ClientLookupKey, ClientMatchParams, ClientPage, ClientUpdateInput } from "@/api/types";

export type ClientListParams = { page: number; limit: number; q: string };

export async function listClients(params: ClientListParams, signal?: AbortSignal): Promise<ClientPage> {
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
  if (params.q) query.set("q", params.q);
  return request<ClientPage>(`/clients?${query.toString()}`, { signal });
}

export async function getClient(id: string, signal?: AbortSignal): Promise<Client> {
  const data = await request<{ client: Client }>(`/clients/${encodeURIComponent(id)}`, { signal });
  return data.client;
}

export async function updateClient(id: string, input: ClientUpdateInput): Promise<Client> {
  const data = await request<{ client: Client }>(`/clients/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
  return data.client;
}

export async function matchClients(params: ClientMatchParams, signal?: AbortSignal): Promise<Client[]> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const data = await request<{ matches: Client[] }>(`/clients/match?${query.toString()}`, { signal });
  return data.matches;
}

export async function lookupClients(keys: ClientLookupKey[], signal?: AbortSignal): Promise<(Client | null)[]> {
  const data = await request<{ results: (Client | null)[] }>("/clients/lookup", {
    method: "POST",
    body: { keys },
    signal,
  });
  return data.results;
}
