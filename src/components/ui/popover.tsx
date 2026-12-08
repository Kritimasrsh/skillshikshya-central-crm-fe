import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as React from "react";
import { cn } from "@/lib/utils";

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverAnchor = PopoverPrimitive.Anchor;

function PopoverContent({
  className,
  align = "start",
  sideOffset = 4,
  portal = true,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content> & { portal?: boolean }) {
  const content = (
    <PopoverPrimitive.Content
      align={align}
      sideOffset={sideOffset}
      className={cn(
        // Never taller than the room left on screen; the list inside scrolls.
        !portal && "max-h-(--radix-popover-content-available-height) overflow-y-auto overscroll-contain",
        "bg-popover text-popover-foreground ring-foreground/10 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-50 w-72 rounded-lg p-1 shadow-md ring-1 duration-100 outline-none",
        className,
      )}
      {...props}
    />
  );
  // Portaling escapes clipping containers, but a portaled popover lands outside
  // a modal Dialog's focus trap (its search input becomes untypeable). Callers
  // inside a Dialog pass portal={false} to render within the trap.
  return portal ? <PopoverPrimitive.Portal>{content}</PopoverPrimitive.Portal> : content;
}

export { Popover, PopoverTrigger, PopoverAnchor, PopoverContent };
