import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getClient,
  listClients,
  lookupClients,
  matchClients,
  updateClient,
  type ClientListParams,
} from "@/api/clients";
import type { ClientLookupKey, ClientMatchParams, ClientUpdateInput } from "@/api/types";
import { visitKeys } from "@/queries/visits";
import { activityKeys } from "@/queries/activities";

export const clientKeys = {
  all: ["clients"] as const,
  list: (params: ClientListParams) => ["clients", "list", params] as const,
  detail: (id: string) => ["clients", "detail", id] as const,
  match: (params: ClientMatchParams) => ["clients", "match", params] as const,
  lookup: (keys: ClientLookupKey[]) => ["clients", "lookup", keys] as const,
};

export function useClients(params: ClientListParams, enabled = true) {
  return useQuery({
    queryKey: clientKeys.list(params),
    queryFn: ({ signal }) => listClients(params, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useClient(id: string | undefined) {
  return useQuery({
    queryKey: clientKeys.detail(id ?? ""),
    queryFn: ({ signal }) => getClient(id!, signal),
    enabled: Boolean(id),
  });
}

export function useUpdateClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ClientUpdateInput }) => updateClient(id, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: clientKeys.all }),
        queryClient.invalidateQueries({ queryKey: visitKeys.all }),
        queryClient.invalidateQueries({ queryKey: activityKeys.all }),
      ]),
  });
}

export function useClientMatch(params: ClientMatchParams, enabled: boolean) {
  return useQuery({
    queryKey: clientKeys.match(params),
    queryFn: ({ signal }) => matchClients(params, signal),
    enabled,
    staleTime: 0,
  });
}

export function useClientLookup(keys: ClientLookupKey[]) {
  return useQuery({
    queryKey: clientKeys.lookup(keys),
    queryFn: ({ signal }) => lookupClients(keys, signal),
    enabled: keys.length > 0,
    placeholderData: keepPreviousData,
  });
}
