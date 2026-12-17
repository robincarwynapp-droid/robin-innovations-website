import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function NoteInput({
  className,
  value,
  rows = 2,
  maxLines = 8,
  ...props
}: ComponentProps<"textarea"> & { maxLines?: number }) {
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const field = input.current;
    if (!field) return;
    const fit = () => {
      field.style.height = "auto";
      const style = getComputedStyle(field);
      const edge = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
      const padding = edge("padding-top") + edge("padding-bottom");
      const border = edge("border-top-width") + edge("border-bottom-width");
      field.style.height =
        Math.min(field.scrollHeight + border, edge("line-height") * maxLines + padding + border) +
        "px";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value, maxLines]);
  return (
    <textarea
      {...props}
      ref={input}
      rows={rows}
      value={value}
      className={cn("robin-note-input", className)}
    />
  );
}

export function NoteText({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("robin-note-text", className)}>{children}</div>;
}
