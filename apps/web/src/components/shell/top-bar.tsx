import { useLocation } from "@tanstack/react-router";
import { ChevronRight, PanelLeft } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import { findMenuPage } from "./menu";

export function TopBar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const path = useLocation({ select: (location) => location.pathname });
  const page = findMenuPage(path);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur-md md:rounded-t-xl md:px-6">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Toggle sidebar"
        onClick={onToggleSidebar}
        className="-ml-1.5"
      >
        <PanelLeft />
      </Button>
      <Separator orientation="vertical" className="mr-1 h-4 data-vertical:self-center" />

      {page && (
        <div className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          {page.groupLabel && (
            <>
              <span className="hidden md:inline">{page.groupLabel}</span>
              <ChevronRight className="hidden size-3.5 md:block" />
            </>
          )}
          <span className="truncate font-medium text-foreground">{page.label}</span>
        </div>
      )}

      <div className="ml-auto">
        <ThemeToggle />
      </div>
    </header>
  );
}
