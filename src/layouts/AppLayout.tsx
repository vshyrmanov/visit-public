import { useState } from "react";
import { Outlet } from "react-router";
import { TopBar } from "@/components/TopBar";
import { SideBar } from "@/components/SideBar";

export function AppLayout() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="shell">
      <TopBar navOpen={navOpen} onToggleNav={() => setNavOpen((value) => !value)} />

      <div className="body-row">
        <SideBar open={navOpen} onNavigate={() => setNavOpen(false)} />

        {}
        {navOpen && (
          <div className="scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />
        )}

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
