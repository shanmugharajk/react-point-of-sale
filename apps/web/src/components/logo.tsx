import { cn } from "cn";
import { Store } from "lucide-react";

export function Logo({ className }: { className: string }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className,
      )}
    >
      <Store className="size-1/2" />
    </div>
  );
}
