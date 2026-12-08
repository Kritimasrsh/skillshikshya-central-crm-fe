import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent bg-clip-padding text-sm font-medium tracking-[-0.16px] outline-none transition-all duration-150 ease-smooth select-none active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
  {
    variants: {
      variant: {
        // The SkillShikshya green: a gradient, flat on hover.
        default:
          "bg-[linear-gradient(180deg,#1daa7e_0%,#1a8463_100%)] text-white shadow-xs hover:bg-[linear-gradient(180deg,#1daa7e_0%,#1daa7e_100%)]",
        brand:
          "bg-[linear-gradient(180deg,#1daa7e_0%,#1a8463_100%)] text-white shadow-xs hover:bg-[linear-gradient(180deg,#1daa7e_0%,#1daa7e_100%)]",
        destructive:
          "bg-destructive text-white hover:bg-error-hover focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        outline:
          "border-border bg-card shadow-xs hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        secondary:
          "bg-primary-accent text-primary-700 hover:bg-primary-100 aria-expanded:bg-primary-100",
        ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 has-[>svg]:px-3",
        sm: "h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 has-[>svg]:px-2",
        lg: "h-11 px-5 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Shows a spinner over the label and disables the button, keeping its width. */
    loading?: boolean;
  }) {
  if (asChild) {
    return (
      <Slot data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <button
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }), loading && "relative")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <span className="invisible inline-flex items-center gap-[inherit]">{children}</span>
          <Spinner className="absolute" />
        </>
      ) : (
        children
      )}
    </button>
  );
}

export { Button, buttonVariants };
