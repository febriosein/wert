import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const inputClasses =
  "w-full h-11 rounded-lg border border-input bg-surface px-3.5 text-[16px] sm:text-[15px] text-foreground " +
  "placeholder:text-subtle-foreground transition-[border-color,box-shadow] duration-150 " +
  "hover:border-foreground/60 focus:outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/20 " +
  "aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/15 disabled:opacity-60";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref
) {
  return <input ref={ref} className={cn(inputClasses, className)} {...props} />;
});

interface FieldProps {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, hint, error, optional, children, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
        {label}
        {optional && <span className="ml-1 font-normal text-muted-foreground">(opsional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="flex items-start gap-1.5 text-[13px] text-danger-text">
          <AlertCircle className="size-4 shrink-0 mt-px" aria-hidden />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-[13px] text-muted-foreground leading-snug">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function InlineAlert({
  tone = "danger",
  children,
  className,
}: {
  tone?: "danger" | "warning" | "success" | "info";
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm leading-snug",
        tone === "danger" && "bg-danger-subtle text-danger-text",
        tone === "warning" && "bg-warning-subtle text-warning-text",
        tone === "success" && "bg-brand-subtle text-brand-subtle-foreground",
        tone === "info" && "bg-surface-muted text-muted-foreground",
        className
      )}
    >
      <AlertCircle className="size-[18px] shrink-0 mt-px" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
