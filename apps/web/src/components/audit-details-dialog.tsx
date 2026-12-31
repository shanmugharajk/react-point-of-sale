import type { AuditDetails } from "@point-of-sale/api/types";
import { deepEqual } from "@tanstack/react-router";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatShopTimeWithSeconds, isIsoDateTime } from "@/utils/date";

type SavedRecord = Record<string, unknown>;
type AuditDetailsDialogProps = { title: string; description: string; details: AuditDetails };

export function AuditDetailsDialog({ title, description, details }: AuditDetailsDialogProps) {
  const { id, name, old: oldRecord, new: newRecord } = details;

  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline" size="sm" aria-label={`View details for ${name}`} />}
      >
        View details
      </DialogTrigger>

      <DialogContent className={oldRecord ? "sm:max-w-4xl" : "sm:max-w-xl"}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-y-auto rounded-lg border font-mono text-xs">
          {oldRecord && newRecord ? (
            <RecordChanges oldRecord={oldRecord} newRecord={newRecord} />
          ) : (
            <RecordFields record={newRecord ?? { id, name }} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RecordFields({ record }: { record: SavedRecord }) {
  return Object.keys(record).map((field) => (
    <div key={field} className="px-3 py-1 wrap-anywhere">
      {field}: {formatValue(record[field])}
    </div>
  ));
}

// Old on the left, new on the right. Changed fields are marked - and +.
function RecordChanges({
  oldRecord,
  newRecord,
}: {
  oldRecord: SavedRecord;
  newRecord: SavedRecord;
}) {
  if (deepEqual(oldRecord, newRecord)) return <p className="px-3 py-2">No changes.</p>;

  // Fields from both, so one that was added or removed still shows.
  const fields = Object.keys({ ...oldRecord, ...newRecord });

  return (
    <div className="grid grid-cols-2">
      <div className="border-r border-b px-3 py-2 font-medium">Old</div>
      <div className="border-b px-3 py-2 font-medium">New</div>

      {fields.map((field) => {
        const isChanged = !deepEqual(oldRecord[field], newRecord[field]);

        return (
          <div key={field} className="col-span-2 grid grid-cols-subgrid">
            <div
              className={cn("border-r px-3 py-1 wrap-anywhere", isChanged && "bg-destructive/15")}
            >
              {field in oldRecord && (
                <>
                  {isChanged && "- "}
                  {field}: {formatValue(oldRecord[field])}
                </>
              )}
            </div>
            <div className={cn("px-3 py-1 wrap-anywhere", isChanged && "bg-success/15")}>
              {field in newRecord && (
                <>
                  {isChanged && "+ "}
                  {field}: {formatValue(newRecord[field])}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Times show in shop time, like the rest of the app. Everything else shows as saved.
function formatValue(value: unknown) {
  return isIsoDateTime(value) ? formatShopTimeWithSeconds(value) : JSON.stringify(value);
}
