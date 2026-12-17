import { type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { tr } from "@/lib/i18n";

export function Btn({
  variant = "primary",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "danger" | "ghost";
}) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:opacity-50",
        variant === "primary" && "bg-primary text-primary-foreground hover:brightness-110",
        variant === "outline" &&
          "border-2 border-border bg-card text-card-foreground hover:bg-muted",
        variant === "danger" && "bg-destructive text-destructive-foreground",
        variant === "ghost" && "hover:bg-muted hover:text-card-foreground",
        className,
      )}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      data-robin-card
      className={cn(
        "rounded-xl border-2 border-border bg-card p-4 text-card-foreground shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CountBadge({
  n,
  label,
  message,
}: {
  n: number;
  label?: string;
  message?: boolean;
}) {
  const { s } = useStore();
  if (!n) return null;
  return (
    <span
      className={`absolute right-2 top-2 grid place-items-center rounded-full px-1.5 text-xs font-bold ${message ? "h-6 min-w-6 bg-red-600 text-white" : "min-w-6 bg-badge text-badge-foreground"}`}
      aria-label={label ?? tr(s.lang, "{count} unread", { count: n })}
    >
      {n}
    </span>
  );
}
