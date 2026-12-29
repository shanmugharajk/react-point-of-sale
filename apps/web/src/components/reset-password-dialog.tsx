import { revalidateLogic } from "@tanstack/react-form";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { authClient, newPasswordSchema } from "@/auth";
import { SubmitError } from "@/components/form/submit-error";
import { useAppForm } from "@/components/form/use-app-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";

type Employee = { id: string; name: string };

const resetPasswordSchema = z.object({ newPassword: newPasswordSchema });

export function ResetPasswordDialog({ employee }: { employee: Employee }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" aria-label={`Reset password for ${employee.name}`} />
        }
      >
        Reset password
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            This signs {employee.name} out everywhere. Give them the new password to sign in with.
          </DialogDescription>
        </DialogHeader>

        <ResetPasswordForm employee={employee} onReset={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordForm({ employee, onReset }: { employee: Employee; onReset: () => void }) {
  const form = useAppForm({
    defaultValues: { newPassword: "" },
    // Checks the field on the first submit, then again as the person types.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: resetPasswordSchema,
      // Resets the password. A returned message shows on the form and keeps the dialog open.
      onSubmitAsync: async ({ value }) => {
        const { error } = await authClient.admin.setUserPassword({
          userId: employee.id,
          newPassword: value.newPassword,
        });

        if (error) return "Couldn't reset the password. Try again.";
      },
    },
    onSubmit: () => {
      toast.success(`Password reset for ${employee.name}`);
      onReset();
    },
  });

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.AppField name="newPassword">
          {(field) => (
            <field.TextField label="New password" type="password" autoComplete="new-password" />
          )}
        </form.AppField>

        <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
          {(serverError) => serverError && <SubmitError message={serverError} />}
        </form.Subscribe>
      </FieldGroup>

      <DialogFooter className="mt-2">
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>

        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              Reset password
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
