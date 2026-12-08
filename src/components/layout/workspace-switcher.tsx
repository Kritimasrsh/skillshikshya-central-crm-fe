import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWorkspace } from "@/context/workspace";
import { cn } from "@/lib/utils";

function Badge({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "bg-primary-100 text-primary-700 flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold",
        className,
      )}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Pick the workspace the whole app shows. Hidden for people with only one. */
export function WorkspaceSwitcher({
  collapsed,
  hideWhenCollapsed,
  onPicked,
}: {
  collapsed: boolean;
  hideWhenCollapsed: string;
  onPicked?: () => void;
}) {
  const { workspace, workspaces, setWorkspace } = useWorkspace();
  const [open, setOpen] = useState(false);
  if (workspaces.length < 2 || !workspace) return null;

  return (
    <DropdownMenu onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={collapsed ? workspace.name : undefined}
          aria-label="Workspace"
          className={cn(
            "flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-md border border-white/25 p-1.5 text-left text-sm transition-colors outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white/50",
            open && "bg-white/10",
            collapsed && "md:justify-center md:border-0 md:p-1",
          )}
        >
          <Badge name={workspace.name} className="bg-white text-[#1a926c]" />
          <span className={cn("min-w-0 flex-1 truncate font-medium", hideWhenCollapsed)}>{workspace.name}</span>
          <ChevronsUpDown className={cn("size-4 shrink-0 opacity-70", hideWhenCollapsed)} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={collapsed ? "right" : "bottom"} align="start" className="w-56">
        <DropdownMenuLabel className="text-xs font-normal text-neutral-500">Workspaces</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {workspaces.map((w) => (
          <DropdownMenuItem
            key={w.slug}
            onSelect={() => {
              setWorkspace(w.slug);
              onPicked?.();
            }}
          >
            <Badge name={w.name} className="size-6" />
            <span className="flex-1 truncate">{w.name}</span>
            {w.slug === workspace.slug && <Check className="size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
