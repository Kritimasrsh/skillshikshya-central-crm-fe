import { api } from "@/lib/api";
import type { Workspace } from "@/types";

export const workspacesService = {
  /** Every workspace, for choosing which ones a user may open. */
  async list() {
    const { data } = await api.get<Workspace[]>("/workspaces/");
    return data;
  },
};
