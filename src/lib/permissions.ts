import { VISIT_WRITE_ROLES, type Role } from "@/api/types";

export const SETTINGS_ROLES = ["superadmin", "manager"] as const satisfies readonly Role[];
export const USERS_ROLES = ["superadmin"] as const satisfies readonly Role[];
export const ACTIVITY_ROLES = ["superadmin"] as const satisfies readonly Role[];

function hasRole(role: Role | undefined, allowed: readonly Role[]): boolean {
  return role !== undefined && allowed.includes(role);
}

export function canWriteVisits(role: Role | undefined): boolean {
  return hasRole(role, VISIT_WRITE_ROLES);
}
