import { cn } from "@/lib/utils";

/** SkillShikshya mark and name in the Orbit style. */
export function Logo({ markOnly = false, className }: { markOnly?: boolean; className?: string }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span className="bg-primary font-heading flex size-8 shrink-0 items-center justify-center rounded-[9px] text-sm font-semibold tracking-tight text-white">
        SC
      </span>
      {!markOnly && (
        <span className="font-heading min-w-0 truncate text-lg leading-tight font-semibold tracking-tight">
          SkillShikshya
        </span>
      )}
    </span>
  );
}
