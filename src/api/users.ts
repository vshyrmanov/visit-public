import { request } from "@/api/http";
import type { CreateUserInput, ManagedUser, UpdateUserInput } from "@/api/types";

export async function listUsers(signal?: AbortSignal): Promise<ManagedUser[]> {
  const data = await request<{ users: ManagedUser[] }>("/users", { signal });
  return data.users;
}

export async function getUser(id: string, signal?: AbortSignal): Promise<ManagedUser> {
  const data = await request<{ user: ManagedUser }>(`/users/${encodeURIComponent(id)}`, { signal });
  return data.user;
}

export async function createUser(input: CreateUserInput): Promise<ManagedUser> {
  const data = await request<{ user: ManagedUser }>("/users", { method: "POST", body: input });
  return data.user;
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<ManagedUser> {
  const data = await request<{ user: ManagedUser }>(`/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
  return data.user;
}

export async function deactivateUser(id: string): Promise<void> {
  await request<void>(`/users/${encodeURIComponent(id)}`, { method: "DELETE" });
}
