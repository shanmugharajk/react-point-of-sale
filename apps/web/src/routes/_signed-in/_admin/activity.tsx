import { pageSearchSchema } from "@point-of-sale/schemas/pages";
import { createFileRoute, Link } from "@tanstack/react-router";
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { AuditDetailsDialog } from "@/components/audit-details-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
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
  validateSearch: pageSearchSchema,
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: ({ deps }) => trpc.auditLog.list.query(deps),
  component: Activity,
});

const moduleLabels = { user: "User" };
const actionLabels = { added: "Added", passwordReset: "Password reset" };

function Activity() {
  const { logs, hasNextPage } = Route.useLoaderData();
  const { page } = Route.useSearch();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="min-w-0 space-y-1 pb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Activity</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Who changed what, newest first.</p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Performed by</TableHead>
            <TableHead>Module</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>
              <span className="sr-only">Details</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => {
            const userName = log.userName ?? "Setup command";
            const moduleLabel = moduleLabels[log.module];
            const actionLabel = actionLabels[log.action];
            const time = formatShopTime(log.createdAt);

            return (
              <TableRow key={log.id}>
                <TableCell className="font-medium">{userName}</TableCell>
                <TableCell>{moduleLabel}</TableCell>
                <TableCell>{actionLabel}</TableCell>
                <TableCell className="text-muted-foreground">{time}</TableCell>
                <TableCell className="text-right">
                  <AuditDetailsDialog
                    title={`${moduleLabel}: ${actionLabel}`}
                    description={`${userName}, ${time}`}
                    details={log.details}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {(page > 1 || hasNextPage) && <PageLinks page={page} hasNextPage={hasNextPage} />}
    </main>
  );
}

function PageLinks({ page, hasNextPage }: { page: number; hasNextPage: boolean }) {
  const linkStyle = cn(buttonVariants({ variant: "outline", size: "sm" }));
  const previous = (
    <>
      <ChevronLeftIcon />
      Previous
    </>
  );
  const next = (
    <>
      Next
      <ChevronRightIcon />
    </>
  );

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-2 pt-4">
      <span className="text-sm text-muted-foreground">Page {page}</span>

      <div className="flex gap-2">
        {page > 1 ? (
          <Link from={Route.fullPath} search={{ page: page - 1 }} className={linkStyle}>
            {previous}
          </Link>
        ) : (
          <Button variant="outline" size="sm" disabled>
            {previous}
          </Button>
        )}

        {hasNextPage ? (
          <Link from={Route.fullPath} search={{ page: page + 1 }} className={linkStyle}>
            {next}
          </Link>
        ) : (
          <Button variant="outline" size="sm" disabled>
            {next}
          </Button>
        )}
      </div>
    </nav>
  );
}
