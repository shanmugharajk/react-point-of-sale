import { CircleCheck } from "lucide-react";
import { Toaster as Sonner } from "sonner";

// Shows short messages at the bottom right. They follow the app's colours in light and dark.
export function Toaster() {
  return (
    <Sonner
      className="[--border-radius:var(--radius)]! [--normal-bg:var(--popover)]! [--normal-border:var(--border)]! [--normal-text:var(--popover-foreground)]!"
      icons={{ success: <CircleCheck className="size-4 text-success" /> }}
    />
  );
}
