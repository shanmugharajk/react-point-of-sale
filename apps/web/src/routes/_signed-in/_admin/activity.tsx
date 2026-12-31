import { pageSearchSchema } from "@point-of-sale/schemas/pages";
import { createFileRoute, Link } from "@tanstack/react-router";
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { AuditDetailsDialog } from "@/components/audit-details-dialog";
import { Page } from "@/components/page";
import { buttonVariants } from "@/components/ui/button";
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
const actionLabels = { added: "Added", edited: "Edited", passwordReset: "Password reset" };

function Activity() {
  const { logs, hasNextPage } = Route.useLoaderData();
  const { page } = Route.useSearch();

  return (
    <Page title="Activity" description="Who changed what, newest first.">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Performed by</TableHead>
            <TableHead>Module</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Record</TableHead>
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
                <TableCell className="whitespace-normal wrap-anywhere">
                  {log.details.name}
                </TableCell>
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
    </Page>
  );
}

function PageLinks({ page, hasNextPage }: { page: number; hasNextPage: boolean }) {
  const linkStyle = cn(
    buttonVariants({ variant: "outline", size: "sm" }),
    "aria-disabled:pointer-events-none aria-disabled:opacity-50",
  );

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-2 pt-4">
      <span className="text-sm text-muted-foreground">Page {page}</span>

      <div className="flex gap-2">
        <Link
          from={Route.fullPath}
          search={{ page: Math.max(page - 1, 1) }}
          disabled={page === 1}
          className={linkStyle}
        >
          <ChevronLeftIcon />
          Previous
        </Link>

        <Link
          from={Route.fullPath}
          search={{ page: page + 1 }}
          disabled={!hasNextPage}
          className={linkStyle}
        >
          Next
          <ChevronRightIcon />
        </Link>
      </div>
    </nav>
  );
}
