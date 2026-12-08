import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/store/authStore";
import type { Role } from "@/api/types";
import { BootScreen } from "@/components/BootScreen";

type Props = { children: ReactNode };

export function RequireAuth({ children }: Props) {
  const status = useAuth((s) => s.status);

  if (status === "checking") return <BootScreen />;

  if (status === "guest") return <Navigate to="/login" replace />;

  return children;
}

export function GuestOnly({ children }: Props) {
  const status = useAuth((s) => s.status);

  if (status === "checking") return <BootScreen />;
  if (status === "authenticated") return <Navigate to="/visits" replace />;

  return children;
}

export function RequireRole({ roles, children }: { roles: readonly Role[]; children?: ReactNode }) {
  const role = useAuth((s) => s.user?.role);
  if (!role || !roles.includes(role)) return <Navigate to="/visits" replace />;
  return children ?? <Outlet />;
}
