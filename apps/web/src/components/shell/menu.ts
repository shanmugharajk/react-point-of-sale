import type { Role } from "@point-of-sale/schemas/users";
import { History, House, type LucideIcon, Users } from "lucide-react";

import type { FileRouteTypes } from "@/routeTree.gen";

type MenuItem = { label: string; to: FileRouteTypes["to"]; icon: LucideIcon; roles: Role[] };
type MenuGroup = { label?: string; items: MenuItem[] };

// The sidebar's pages and who sees each one. Hiding a link protects nothing: the page and the API check the role too.
const menu: MenuGroup[] = [
  { items: [{ label: "Home", to: "/", icon: House, roles: ["admin", "employee"] }] },
  {
    label: "Admin",
    items: [
      { label: "Users", to: "/users", icon: Users, roles: ["admin"] },
      { label: "Activity", to: "/activity", icon: History, roles: ["admin"] },
    ],
  },
];

// A group with nothing for this role is left out, heading included.
export function filterMenuByRole(role: Role) {
  return menu
    .map((group) => ({ ...group, items: group.items.filter((item) => item.roles.includes(role)) }))
    .filter((group) => group.items.length > 0);
}

// Finds a page's name and group, to show where you are in the top bar.
export function findMenuPage(path: string) {
  for (const group of menu) {
    const item = group.items.find((item) => item.to === path);

    if (item) return { label: item.label, groupLabel: group.label };
  }
}
