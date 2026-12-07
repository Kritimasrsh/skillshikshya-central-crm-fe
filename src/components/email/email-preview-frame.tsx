import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/** A finished email, as the lead sees it. Its links open in a new tab; scripts never run. */
export function EmailPreviewFrame({
  html,
  loading,
  className,
}: {
  html?: string;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative min-h-0 overflow-hidden rounded-lg border bg-[#f4f4f4]", className)}>
      {html ? (
        <iframe
          title="Email preview"
          srcDoc={html}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          className="block size-full"
        />
      ) : (
        <div className="space-y-3 p-6">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )}
      {loading && html && (
        <span className="bg-background/80 absolute top-2 right-2 rounded-full p-1.5 shadow-sm">
          <Spinner className="size-3.5" />
        </span>
      )}
    </div>
  );
}
