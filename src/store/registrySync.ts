import { useAuth } from "@/store/authStore";
import { useRegistry } from "@/store/registryStore";
import { forgetClientsQuery } from "@/pages/clients/clientsSearch";

function sync(): void {
  const { status, user } = useAuth.getState();
  if (status === "guest") forgetClientsQuery();

  const registry = useRegistry.getState();
  if (!registry.hydrated || !registry.meta) return;

  if (status === "guest") registry.clear();
  else if (status === "authenticated" && user && registry.meta.ownerId !== user.id) registry.clear();
}

useAuth.subscribe(sync);
useRegistry.subscribe(sync);
