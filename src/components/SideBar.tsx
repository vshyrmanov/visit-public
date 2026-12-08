import { NavLink } from "react-router";
import { useT } from "@/i18n/useT";
import type { TKey } from "@/i18n/dictionaries";
import type { Role } from "@/api/types";
import { useAuth } from "@/store/authStore";
import { ActivityIcon, CalendarIcon, ClientsIcon, SettingsIcon, UsersIcon } from "@/components/Icons";
import { ACTIVITY_ROLES, SETTINGS_ROLES, USERS_ROLES } from "@/lib/permissions";

type NavItem = {
  to: string;
  labelKey: TKey;
  Icon: typeof CalendarIcon;
  roles?: readonly Role[];
};

const ITEMS: NavItem[] = [
  { to: "/visits", labelKey: "nav.visits", Icon: CalendarIcon },
  { to: "/clients", labelKey: "nav.clients", Icon: ClientsIcon },
  { to: "/activity", labelKey: "nav.activity", Icon: ActivityIcon, roles: ACTIVITY_ROLES },
  { to: "/admin/users", labelKey: "nav.users", Icon: UsersIcon, roles: USERS_ROLES },
  { to: "/settings", labelKey: "nav.settings", Icon: SettingsIcon, roles: SETTINGS_ROLES },
];

type Props = {
  open: boolean;
  onNavigate: () => void;
};

export function SideBar({ open, onNavigate }: Props) {
  const t = useT();
  const role = useAuth((s) => s.user?.role);

  const visible = ITEMS.filter((item) => !item.roles || (role && item.roles.includes(role)));

  return (
    <aside className="sidebar" data-open={open}>
      <nav className="nav">
        {visible.map(({ to, labelKey, Icon }) => (
          <NavLink key={to} to={to} className="nav-link" onClick={onNavigate}>
            <Icon size={17} />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
