import type { ComponentProps, PropsWithChildren, ReactElement } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Form } from "./form";
import { DialogFormFooter } from "./form-footer";

type FormDialogProps = PropsWithChildren<{
  form: ComponentProps<typeof Form>["form"] & {
    reset: () => void;
    state: { isSubmitting: boolean };
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactElement;
  title: string;
  description: string;
  submitLabel: string;
  className?: string;
}>;

// A form in a dialog, with the button that opens it. The form's save closes it.
export function FormDialog({
  form,
  open,
  onOpenChange,
  trigger,
  title,
  description,
  submitLabel,
  className,
  children,
}: FormDialogProps) {
  function handleOpenChange(nextOpen: boolean) {
    // A save can't be called back, so stay open until it ends.
    if (form.state.isSubmitting) return;

    form.reset();
    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />

      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <Form form={form}>
          {children}
          <DialogFormFooter submitLabel={submitLabel} />
        </Form>
      </DialogContent>
    </Dialog>
  );
}
