import { type PropsWithChildren, useEffect, useEffectEvent, useState } from "react";

import type { SignedInUser } from "@/auth";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

import { SidebarContent } from "./sidebar-content";
import { TopBar } from "./top-bar";

// The frame around every signed-in page. The sidebar shrinks to icons on a computer and slides in on a phone.
export function AppShell({ user, children }: PropsWithChildren<{ user: SignedInUser }>) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState(false);

  function toggleSidebar() {
    // The same width as Tailwind's md, where the sidebar appears.
    const isWideScreen = matchMedia("(width >= 48rem)").matches;

    if (isWideScreen) setIsCollapsed(!isCollapsed);
    else setIsPhoneMenuOpen(!isPhoneMenuOpen);
  }

  // Ctrl+B, or ⌘B on a Mac, opens and closes the sidebar.
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const isSidebarShortcut = event.key === "b" && (event.ctrlKey || event.metaKey);

    if (isSidebarShortcut) {
      // Some browsers open their bookmarks with the same keys.
      event.preventDefault();
      toggleSidebar();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);

    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <div className="flex min-h-svh bg-sidebar">
      <aside
        data-collapsed={isCollapsed || undefined}
        className="group/sidebar peer sticky top-0 z-20 hidden h-svh w-64 shrink-0 flex-col p-2 text-sidebar-foreground transition-[width] duration-200 ease-linear data-collapsed:w-16 md:flex"
      >
        <SidebarContent user={user} isCollapsed={isCollapsed} />

        {/* The sidebar's edge. Clicking it does the same as the button in the top bar. */}
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
          onClick={toggleSidebar}
          className="absolute inset-y-0 -right-2 w-4 cursor-w-resize group-data-collapsed/sidebar:cursor-e-resize after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 hover:after:bg-border"
        />
      </aside>

      <Sheet open={isPhoneMenuOpen} onOpenChange={setIsPhoneMenuOpen}>
        <SheetContent className="bg-sidebar text-sidebar-foreground">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SidebarContent user={user} onNavigate={() => setIsPhoneMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col bg-background md:m-2 md:ml-0 md:rounded-xl md:shadow-sm md:peer-data-collapsed:ml-2">
        <TopBar onToggleSidebar={toggleSidebar} />
        {children}
      </div>
    </div>
  );
}
