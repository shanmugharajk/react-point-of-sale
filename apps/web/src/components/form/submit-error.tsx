import { useStore } from "@tanstack/react-form";
import { CircleAlert } from "lucide-react";

import { Alert, AlertTitle } from "@/components/ui/alert";

import { useFormContext } from "./form-context";

// Shows the message a form's onSubmitAsync returned. Shows nothing when there is none.
export function SubmitError() {
  const form = useFormContext();
  const message = useStore(form.store, (state) => state.errorMap.onSubmit);

  if (!message) return null;

  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{message}</AlertTitle>
    </Alert>
  );
}
