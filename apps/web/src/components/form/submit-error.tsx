import { CircleAlert } from "lucide-react";

import { Alert, AlertTitle } from "@/components/ui/alert";

export function SubmitError({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{message}</AlertTitle>
    </Alert>
  );
}
