import { createFileRoute } from "@tanstack/react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/trpc";
import { formatShopTime } from "@/utils/date";

export const Route = createFileRoute("/_signed-in/_admin/activity")({
  loader: () => trpc.auditLog.list.query(),
  component: Activity,
});

const actionLabels = { added: "Added" };

function Activity() {
  const entries = Route.useLoaderData();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="min-w-0 space-y-1 pb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Activity</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Who changed what, newest first.</p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Who</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="text-muted-foreground">
                {formatShopTime(entry.createdAt)}
              </TableCell>
              <TableCell className="font-medium">{entry.actorName ?? "Setup command"}</TableCell>
              <TableCell>
                {actionLabels[entry.action]} {entry.recordType}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {Object.values(entry.newValues ?? {}).join(", ")}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </main>
  );
}
