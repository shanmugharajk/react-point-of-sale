import { resetPasswordSchema } from "@point-of-sale/schemas/users";
import { revalidateLogic } from "@tanstack/react-form";
import { useRouter } from "@tanstack/react-router";
import { safe } from "@trpc/client";
import { useState } from "react";
import { toast } from "sonner";

import { failedSaveMessage } from "@/components/form/failed-save-message";
import { FormDialog } from "@/components/form/form-dialog";
import { useAppForm } from "@/components/form/use-app-form";
import { Button } from "@/components/ui/button";
import { trpc } from "@/trpc";

type Employee = { id: string; name: string };

export function ResetPasswordDialog({ employee }: { employee: Employee }) {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);

  const form = useAppForm({
    defaultValues: { employeeId: employee.id, newPassword: "" },
    // Checks the field on the first submit, then again as the person types.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: resetPasswordSchema,
      // Saves, then closes the dialog. A returned message shows on the form instead.
      onSubmitAsync: async ({ value }) => {
        const [, error] = await safe(trpc.users.resetPassword.mutate(value));

        // Checks the session again, which opens the login page.
        if (error?.data?.code === "UNAUTHORIZED") return router.invalidate();
        if (error) return failedSaveMessage(error);

        setIsOpen(false);
        toast.success(`Password reset for ${employee.name}`);
      },
    },
  });

  return (
    <FormDialog
      form={form}
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="outline" size="sm" aria-label={`Reset password for ${employee.name}`}>
          Reset password
        </Button>
      }
      title="Reset password"
      description={`This signs ${employee.name} out everywhere. Give them the new password to sign in with.`}
      submitLabel="Reset password"
    >
      <form.AppField name="newPassword">
        {(field) => (
          <field.TextField label="New password" type="password" autoComplete="new-password" />
        )}
      </form.AppField>
    </FormDialog>
  );
}
