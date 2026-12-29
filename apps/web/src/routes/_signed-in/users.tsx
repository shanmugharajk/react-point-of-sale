import { createFileRoute } from "@tanstack/react-router";

import { authClient } from "@/auth";
import { AddEmployeeDialog } from "@/components/add-employee-dialog";
import { AdminOnly } from "@/components/admin-only";
import { ResetPasswordDialog } from "@/components/reset-password-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_signed-in/users")({
  // Employees get no list. The API refuses them too.
  loader: async ({ context }) => {
    if (context.user.role !== "admin") return null;

    const { data, error } = await authClient.admin.listUsers({ query: { sortBy: "name" } });

    if (error) throw new Error("Could not load users", { cause: error });

    return data.users;
  },
  component: Users,
});

function Users() {
  const users = Route.useLoaderData();

  if (!users) return <AdminOnly />;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">Everyone who can sign in.</p>
        </div>
        <AddEmployeeDialog />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">{user.name}</TableCell>
              <TableCell className="text-muted-foreground">{user.email}</TableCell>
              <TableCell className="text-muted-foreground capitalize">{user.role}</TableCell>
              <TableCell className="text-right">
                {user.role === "employee" && <ResetPasswordDialog employee={user} />}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}
