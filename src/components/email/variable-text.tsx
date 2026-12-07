import { useEmailVariables } from "@/hooks/use-email";
import { cn } from "@/lib/utils";

/** Text with {{variables}} shown as small chips ("Thank you, [First name]"), for lists. */
export function VariableText({ text, className }: { text: string; className?: string }) {
  const { data } = useEmailVariables();
  const labels = new Map((data ?? []).map((v) => [v.key, v.label]));
  const parts = text.split(/(\{\{\s*[A-Za-z_][A-Za-z0-9_]*\s*\}\})/g);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        const key = /^\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}$/.exec(part)?.[1];
        const label = key ? labels.get(key) : undefined;
        if (!label) return part;
        return (
          <span
            key={i}
            className={cn("bg-brand-fixed-dim/25 text-brand-container rounded px-1 font-medium")}
          >
            {label}
          </span>
        );
      })}
    </span>
  );
}
