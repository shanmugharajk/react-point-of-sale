import type { AppRouter } from "@point-of-sale/api/types";
import type { TRPCClientError } from "@trpc/client";

// The message a form shows when its save fails.
export function failedSaveMessage(error: TRPCClientError<AppRouter>) {
  // No answer came back, so the save may have worked.
  if (!error.data) return "This may or may not have saved. Check before you try again.";

  // The server says why it refused these.
  if (error.data.code === "CONFLICT" || error.data.code === "NOT_FOUND") return error.message;

  return "Couldn't save. Try again.";
}
