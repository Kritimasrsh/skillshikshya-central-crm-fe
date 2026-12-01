import { useQuery } from "@tanstack/react-query";
import { workspacesService } from "@/services/workspaces.service";

export function useWorkspaceOptions(enabled = true) {
  return useQuery({
    queryKey: ["workspaces"],
    queryFn: () => workspacesService.list(),
    enabled,
    staleTime: 10 * 60 * 1000,
  });
}
