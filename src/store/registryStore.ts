import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { idbStorage } from "@/lib/idb";
import type { RegistryMeta, RegistryPerson } from "@/lib/registry/types";

type RegistryState = {
  meta: RegistryMeta | null;
  people: RegistryPerson[];
  hydrated: boolean;

  replace: (meta: RegistryMeta, people: RegistryPerson[]) => void;
  clear: () => void;
};

export const useRegistry = create<RegistryState>()(
  persist(
    (set) => ({
      meta: null,
      people: [],
      hydrated: false,

      replace: (meta, people) => set({ meta, people }),
      clear: () => set({ meta: null, people: [] }),
    }),
    {
      name: "visit.registry",
      storage: createJSONStorage(() => idbStorage),
      partialize: (state) => ({ meta: state.meta, people: state.people }),
      version: 1,
      onRehydrateStorage: () => () => {
        useRegistry.setState({ hydrated: true });
      },
    },
  ),
);
