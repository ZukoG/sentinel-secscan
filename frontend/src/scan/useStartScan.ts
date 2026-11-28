import { useMutation } from "@tanstack/react-query";
import * as api from "../api/client";
import { useAuth } from "../auth/AuthContext";

/**
 * Website.url has no uniqueness constraint on the backend (confirmed in
 * WebsiteRepository and the schema), so registering the same URL twice
 * would create two separate rows rather than erroring. This checks the
 * user's existing websites for a matching url first and reuses that id,
 * only registering a new one when it's genuinely new, client-side
 * dedup rather than a backend change.
 */
async function registerOrReuseWebsite(token: string, url: string): Promise<number> {
  const existing = await api.listWebsites(token);
  const match = existing.find((w) => w.url === url);
  if (match) return match.id;

  const created = await api.registerWebsite(token, url);
  return created.id;
}

export function useStartScan() {
  const { token } = useAuth();

  return useMutation({
    mutationFn: async (url: string) => {
      if (!token) throw new Error("Not authenticated");
      const websiteId = await registerOrReuseWebsite(token, url);
      return api.startScan(token, websiteId);
    },
  });
}
