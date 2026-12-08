import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createVisit, deleteVisit, getVisit, listVisits, updateVisit } from "@/api/visits";
import type { Visit, VisitInput, VisitListParams, VisitPage, VisitUpdateInput } from "@/api/types";

export const visitKeys = {
  all: ["visits"] as const,
  list: (params: VisitListParams) => ["visits", "list", params] as const,
  detail: (id: string) => ["visits", "detail", id] as const,
};

export function useVisits(params: VisitListParams) {
  return useQuery({
    queryKey: visitKeys.list(params),
    queryFn: ({ signal }) => listVisits(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useVisit(id: string | undefined) {
  const queryClient = useQueryClient();
  return useQuery<Visit, Error, Visit, ReturnType<typeof visitKeys.detail>>({
    queryKey: visitKeys.detail(id ?? ""),
    queryFn: ({ signal }) => getVisit(id!, signal),
    enabled: Boolean(id),
    placeholderData: (): Visit | undefined => {
      if (!id) return undefined;
      const pages = queryClient.getQueriesData<VisitPage>({ queryKey: [...visitKeys.all, "list"] });
      for (const [, page] of pages) {
        const found = page?.items.find((visit) => visit.id === id);
        if (found) return found;
      }
      return undefined;
    },
  });
}

export function useCreateVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VisitInput) => createVisit(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: visitKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["clients"] }),
      ]),
  });
}

export function useUpdateVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: VisitUpdateInput }) => updateVisit(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: visitKeys.all }),
  });
}

export function useDeleteVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteVisit(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: visitKeys.all }),
  });
}
