import type { InternalAxiosRequestConfig } from "axios";

/**
 * The workspace the user has open (its slug), e.g. "b2c" or "masterclass".
 *
 * Set by WorkspaceProvider and sent by the API client as the X-Workspace
 * header, so the backend reads and writes only that workspace's records.
 * Without it the backend picks the user's default workspace.
 */
let currentWorkspace: string | null = null;

export function setCurrentWorkspace(slug: string | null) {
  currentWorkspace = slug;
}

export function getCurrentWorkspace() {
  return currentWorkspace;
}

export function withWorkspace(config: InternalAxiosRequestConfig) {
  const slug = currentWorkspace;
  if (slug) config.headers.set("X-Workspace", slug);
  return config;
}
