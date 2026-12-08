import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { archivePurpose, createPurpose, listPurposes, renamePurpose } from "@/api/purposes";

export const purposeKeys = {
  all: ["purposes"] as const,
};

export function usePurposes() {
  return useQuery({
    queryKey: purposeKeys.all,
    queryFn: ({ signal }) => listPurposes(signal),
  });
}

export function useCreatePurpose() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createPurpose(name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: purposeKeys.all }),
  });
}

export function useRenamePurpose() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renamePurpose(id, name),
    onSettled: () => queryClient.invalidateQueries({ queryKey: purposeKeys.all }),
  });
}

export function useArchivePurpose() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => archivePurpose(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: purposeKeys.all }),
  });
}
