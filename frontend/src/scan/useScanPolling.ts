import { useQuery } from "@tanstack/react-query";
import * as api from "../api/client";
import { useAuth } from "../auth/AuthContext";

/**
 * Polls GET /api/scans/{id} every 1.5s while the scan is still
 * IN_PROGRESS, React Query's refetchInterval handles the interval and
 * its own cleanup, exactly the pattern it exists for. Stops polling
 * (returns false) once COMPLETED or FAILED, no further requests after
 * the scan is actually done.
 */
export function useScanPolling(scanId: number | undefined) {
  const { token } = useAuth();

  return useQuery({
    queryKey: ["scan", scanId],
    queryFn: () => api.getScan(token!, scanId!),
    enabled: scanId !== undefined && token !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "IN_PROGRESS" ? 1500 : false;
    },
  });
}
