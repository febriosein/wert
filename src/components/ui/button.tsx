import { forwardRef, type ButtonHTMLAttributes, type AnchorHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "strong" | "secondary" | "ghost" | "danger" | "danger-soft" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "xl";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap select-none " +
  "disabled:opacity-50 disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:pointer-events-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const variants: Record<ButtonVariant, string> = {
  // The one raised "key" on a screen: it sinks when pressed.
  primary: "keycap bg-primary text-primary-foreground hover:bg-primary-hover",
  strong: "pressable bg-primary-strong text-white dark:text-primary-foreground hover:brightness-110 shadow-xs",
  secondary:
    "pressable bg-surface text-foreground border border-border hover:bg-surface-muted hover:border-border-strong/40 shadow-xs",
  ghost: "pressable text-foreground hover:bg-surface-muted",
  danger: "pressable bg-danger text-white hover:bg-danger-hover shadow-xs",
  "danger-soft": "pressable text-danger-text hover:bg-danger-subtle",
  link: "text-brand-text underline-offset-4 hover:underline px-0! h-auto!",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] rounded-md [&_svg]:size-4",
  md: "h-10 px-4 text-sm rounded-lg [&_svg]:size-[18px]",
  lg: "h-12 px-5 text-[15px] rounded-xl [&_svg]:size-5",
  xl: "h-14 px-7 text-base rounded-2xl [&_svg]:size-5",
};

export function buttonClasses({
  variant = "secondary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", loading, icon, className, children, disabled, type = "button", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  external?: boolean;
  prefetch?: boolean;
}

export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  icon,
  external,
  className,
  children,
  prefetch,
  ...props
}: ButtonLinkProps) {
  const classes = buttonClasses({ variant, size, className });
  if (external || href.startsWith("http") || href.startsWith("/api/")) {
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...props}
      >
        {icon}
        {children}
      </a>
    );
  }
  return (
    <Link href={href} prefetch={prefetch} className={classes} {...props}>
      {icon}
      {children}
    </Link>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: "ghost" | "secondary" | "danger-soft";
  size?: "sm" | "md" | "lg";
}

const iconSizes = {
  sm: "size-8 rounded-md [&_svg]:size-4",
  md: "size-10 rounded-lg [&_svg]:size-[18px]",
  lg: "size-11 rounded-xl [&_svg]:size-5",
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = "ghost", size = "md", className, children, type = "button", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "pressable inline-flex items-center justify-center shrink-0 text-muted-foreground hover:text-foreground",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "ghost" && "hover:bg-surface-muted",
        variant === "secondary" && "bg-surface border border-border hover:bg-surface-muted shadow-xs",
        variant === "danger-soft" && "hover:bg-danger-subtle hover:text-danger-text",
        iconSizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
