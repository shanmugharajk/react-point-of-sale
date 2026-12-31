import { Link } from "@tanstack/react-router";

import type { SignedInUser } from "@/auth";
import { Logo } from "@/components/logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { filterMenuByRole } from "./menu";
import { UserMenu } from "./user-menu";

type SidebarContentProps = {
  user: SignedInUser;
  isCollapsed?: boolean;
  onNavigate?: () => void;
};

// Logo, menu and signed-in person, from top to bottom. The computer sidebar and the phone menu both show it.
export function SidebarContent({ user, isCollapsed = false, onNavigate }: SidebarContentProps) {
  return (
    <>
      <div className="p-2">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex h-12 items-center gap-2 overflow-hidden rounded-md p-2 ring-ring outline-hidden transition-[height,padding] group-data-collapsed/sidebar:h-8 group-data-collapsed/sidebar:p-0 hover:bg-sidebar-accent focus-visible:ring-2"
        >
          <Logo className="size-8" />
          <span className="truncate text-sm font-semibold text-foreground">Point of Sale</span>
        </Link>
      </div>

      <nav
        aria-label="Main"
        className="no-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
      >
        {filterMenuByRole(user.role).map((group) => (
          <div key={group.label ?? "top"} className="p-2">
            {group.label && (
              <div className="flex h-8 items-center px-2 text-xs font-medium whitespace-nowrap text-sidebar-foreground/70 transition-[margin,opacity] duration-200 ease-linear group-data-collapsed/sidebar:pointer-events-none group-data-collapsed/sidebar:-mt-8 group-data-collapsed/sidebar:opacity-0">
                {group.label}
              </div>
            )}

            <ul aria-label={group.label}>
              {group.items.map((item) => (
                <li key={item.to}>
                  <Tooltip disabled={!isCollapsed}>
                    <TooltipTrigger
                      render={
                        <Link
                          to={item.to}
                          // "/users" starts with "/" too. Without exact, Home would look selected on every page.
                          activeOptions={{ exact: item.to === "/", includeSearch: false }}
                          onClick={onNavigate}
                        />
                      }
                      delay={0}
                      className="flex h-8 items-center gap-2 overflow-hidden rounded-md p-2 text-sm ring-ring outline-hidden hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                    >
                      <item.icon className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-2">
        <UserMenu user={user} />
      </div>
    </>
  );
}
