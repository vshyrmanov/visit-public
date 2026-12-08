import { request } from "@/api/http";
import type { Purpose } from "@/api/types";

export async function listPurposes(signal?: AbortSignal): Promise<Purpose[]> {
  const data = await request<{ purposes: Purpose[] }>("/purposes", { signal });
  return data.purposes;
}

export async function createPurpose(name: string): Promise<Purpose> {
  const data = await request<{ purpose: Purpose }>("/purposes", { method: "POST", body: { name } });
  return data.purpose;
}

export async function renamePurpose(id: string, name: string): Promise<Purpose> {
  const data = await request<{ purpose: Purpose }>(`/purposes/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { name },
  });
  return data.purpose;
}

export async function archivePurpose(id: string): Promise<void> {
  await request<void>(`/purposes/${encodeURIComponent(id)}`, { method: "DELETE" });
}
