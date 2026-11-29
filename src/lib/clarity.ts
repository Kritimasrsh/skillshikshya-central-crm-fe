/** Microsoft Clarity (session recordings and heatmaps), production builds only. */
const CLARITY_PROJECT_ID = "zl5ryzsm2g";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

export function loadClarity(projectId: string = CLARITY_PROJECT_ID) {
  if (!import.meta.env.PROD || !projectId || window.clarity) return;

  // Same as Clarity's tracking snippet: queue calls until the tag loads.
  const queue: ClarityFn = (...args: unknown[]) => {
    (queue.q = queue.q || []).push(args);
  };
  window.clarity = queue;

  const tag = document.createElement("script");
  tag.async = true;
  tag.src = `https://www.clarity.ms/tag/${projectId}`;
  const first = document.getElementsByTagName("script")[0];
  if (first?.parentNode) first.parentNode.insertBefore(tag, first);
  else document.head.appendChild(tag);
}
