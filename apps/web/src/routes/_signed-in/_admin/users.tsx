import { createFileRoute } from "@tanstack/react-router";

import { AddEmployeeDialog } from "@/components/add-employee-dialog";
import { EditUserDialog } from "@/components/edit-user-dialog";
import { Page } from "@/components/page";
import { ResetPasswordDialog } from "@/components/reset-password-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/trpc";

export const Route = createFileRoute("/_signed-in/_admin/users")({
  loader: () => trpc.users.list.query(),
  component: Users,
});

function Users() {
  const users = Route.useLoaderData();

  return (
    <Page title="Users" description="Everyone who can sign in." action={<AddEmployeeDialog />}>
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
              <TableCell>
                <div className="flex justify-end gap-2">
                  {user.role === "employee" && <ResetPasswordDialog employee={user} />}
                  <EditUserDialog user={user} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Page>
  );
}
