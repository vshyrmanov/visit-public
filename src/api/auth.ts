import { request } from "@/api/http";
import type { PublicUser } from "@/api/types";

type UserResponse = { user: PublicUser };

export async function login(login: string, password: string): Promise<PublicUser> {
  const data = await request<UserResponse>("/auth/login", {
    method: "POST",
    body: { login, password },
  });
  return data.user;
}

export async function me(): Promise<PublicUser> {
  const data = await request<UserResponse>("/auth/me");
  return data.user;
}

export async function logout(): Promise<void> {
  await request<void>("/auth/logout", { method: "POST" });
}
