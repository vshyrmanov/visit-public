import { createBrowserRouter, Navigate } from "react-router";
import { GuestOnly, RequireAuth, RequireRole } from "@/routes/guards";
import { AppLayout } from "@/layouts/AppLayout";
import { LoginPage } from "@/pages/LoginPage";
import { VisitsPage } from "@/pages/visits/VisitsPage";
import { VisitFormPage } from "@/pages/visits/VisitFormPage";
import { VisitDrawerRoute } from "@/pages/visits/VisitDrawer";
import { ClientsPage } from "@/pages/clients/ClientsPage";
import { ClientPage } from "@/pages/clients/ClientPage";
import { RegistryPersonPage } from "@/pages/clients/RegistryPersonPage";
import { VISIT_WRITE_ROLES } from "@/api/types";
import { UsersPage } from "@/pages/admin/UsersPage";
import { UserFormPage } from "@/pages/admin/UserFormPage";
import { PurposesPage } from "@/pages/settings/PurposesPage";
import { ActivityPage } from "@/pages/activity/ActivityPage";
import { ACTIVITY_ROLES } from "@/lib/permissions";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: (
      <GuestOnly>
        <LoginPage />
      </GuestOnly>
    ),
  },
  {
    path: "/",
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/visits" replace /> },
      {
        path: "visits",
        element: <VisitsPage />,
        children: [{ path: ":visitId", element: <VisitDrawerRoute /> }],
      },
      { path: "clients", element: <ClientsPage /> },
      { path: "clients/registry/:row", element: <RegistryPersonPage /> },
      {
        path: "clients/:id",
        element: <ClientPage />,
        children: [{ path: "visits/:visitId", element: <VisitDrawerRoute /> }],
      },
      {
        element: <RequireRole roles={VISIT_WRITE_ROLES} />,
        children: [
          { path: "visits/new", element: <VisitFormPage /> },
          { path: "visits/:id/edit", element: <VisitFormPage /> },
        ],
      },
      {
        element: <RequireRole roles={["superadmin"]} />,
        children: [
          { path: "admin/users", element: <UsersPage /> },
          { path: "admin/users/new", element: <UserFormPage /> },
          { path: "admin/users/:id", element: <UserFormPage /> },
        ],
      },
      {
        path: "activity",
        element: (
          <RequireRole roles={ACTIVITY_ROLES}>
            <ActivityPage />
          </RequireRole>
        ),
      },
      {
        path: "settings",
        element: <RequireRole roles={["superadmin", "manager"]} />,
        children: [
          { index: true, element: <Navigate to="purposes" replace /> },
          { path: "purposes", element: <PurposesPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
