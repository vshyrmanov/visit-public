import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { router } from "@/routes/router";
import { useAuth } from "@/store/authStore";
import { queryClient } from "@/lib/queryClient";
import "react-day-picker/style.css";
import "@/styles/globals.css";

import "@/store/settingsStore";

import "@/store/registrySync";

void useAuth.getState().init();

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error('У index.html немає елемента з id="root"');
}

createRoot(rootElement).render(
  <StrictMode>
    {}
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
