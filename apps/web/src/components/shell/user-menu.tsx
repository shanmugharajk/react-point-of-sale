import { useRouter } from "@tanstack/react-router";
import { cn } from "cn";
import { ChevronsUpDown, LogOut } from "lucide-react";
import { toast } from "sonner";

import { authClient, type SignedInUser } from "@/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Shows who is signed in. Opens a menu to sign out.
export function UserMenu({ user }: { user: SignedInUser }) {
  const router = useRouter();

  async function signOut() {
    const { error } = await authClient.signOut();

    // Checks the session again, which opens the login page if they're signed out.
    await router.invalidate();

    if (error && router.state.location.pathname !== "/login") {
      toast.error("Couldn't sign out. Try again before leaving this computer.");
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-12 w-full items-center gap-2 overflow-hidden rounded-md p-2 ring-ring outline-hidden transition-[height,padding] group-data-collapsed/sidebar:h-8 group-data-collapsed/sidebar:p-0 hover:bg-sidebar-accent focus-visible:ring-2">
        <Person name={user.name} detail={user.role} detailClassName="capitalize" />
        <ChevronsUpDown className="ml-auto size-4 shrink-0 group-data-collapsed/sidebar:hidden" />
      </DropdownMenuTrigger>

      <DropdownMenuContent side="top" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-2 font-normal">
            <Person name={user.name} detail={user.email} />
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOut}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type PersonProps = { name: string; detail: string; detailClassName?: string };

function Person({ name, detail, detailClassName }: PersonProps) {
  return (
    <>
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-primary/10 text-xs font-medium text-link dark:bg-primary/20"
      >
        {initials(name)}
      </span>
      <span className="grid min-w-0 text-left text-sm leading-tight">
        <span className="truncate font-medium text-foreground">{name}</span>
        <span className={cn("truncate text-xs text-muted-foreground", detailClassName)}>
          {detail}
        </span>
      </span>
    </>
  );
}

// "Bob Smith" gives "BS", and "Alice" gives "A".
function initials(name: string) {
  const [first = "", second = ""] = name.split(/\s+/);

  return (first.charAt(0) + second.charAt(0)).toUpperCase();
}
