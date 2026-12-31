import { useStore } from "@tanstack/react-form";

import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";

import { useFormContext } from "./form-context";
import { SubmitError } from "./submit-error";

// The end of a form on a page: its submit error, then its button.
export function FormFooter({ submitLabel }: { submitLabel: string }) {
  const form = useFormContext();
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);

  return (
    <>
      <SubmitError />

      <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2">
        {submitLabel}
      </Button>
    </>
  );
}

// The end of a form in a dialog: its submit error, then Cancel and its button.
export function DialogFormFooter({ submitLabel }: { submitLabel: string }) {
  const form = useFormContext();
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);

  return (
    <>
      <SubmitError />

      <DialogFooter className="mt-1">
        <DialogClose disabled={isSubmitting} render={<Button variant="outline" />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </>
  );
}
