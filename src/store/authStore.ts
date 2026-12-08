import { create } from "zustand";
import * as authApi from "@/api/auth";
import { onSessionLost } from "@/api/http";
import { queryClient } from "@/lib/queryClient";
import type { PublicUser } from "@/api/types";

export type AuthStatus = "checking" | "authenticated" | "guest";

type AuthState = {
  status: AuthStatus;
  user: PublicUser | null;

  init: () => Promise<void>;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useAuth = create<AuthState>()((set) => ({
  status: "checking",
  user: null,

  init: async () => {
    try {
      const user = await authApi.me();
      set({ status: "authenticated", user });
    } catch {
      set({ status: "guest", user: null });
    }
  },

  signIn: async (login, password) => {
    const user = await authApi.login(login, password);
    set({ status: "authenticated", user });
  },

  signOut: async () => {
    try {
      await authApi.logout();
    } catch {
    } finally {
      queryClient.clear();
      set({ status: "guest", user: null });
    }
  },
}));

onSessionLost(() => {
  queryClient.clear();
  useAuth.setState({ status: "guest", user: null });
});

try {
  localStorage.removeItem("visit.auth");
} catch {
}
