import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listActivities } from "@/api/activities";

export const activityKeys = {
  all: ["activities"] as const,
  page: (page: number, limit: number) => ["activities", "page", page, limit] as const,
};

export function useActivities(page: number, limit: number) {
  return useQuery({
    queryKey: activityKeys.page(page, limit),
    queryFn: ({ signal }) => listActivities(page, limit, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}
