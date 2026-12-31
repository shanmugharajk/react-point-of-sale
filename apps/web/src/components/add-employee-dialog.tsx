import { newUserSchema } from "@point-of-sale/schemas/users";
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

export function AddEmployeeDialog() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const form = useAppForm({
    defaultValues: { name: "", email: "", password: "" },
    // Checks fields on the first submit, then again as the person types.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: newUserSchema,
      // Saves, then closes the dialog. A returned message shows on the form instead.
      onSubmitAsync: async ({ value }) => {
        const [, error] = await safe(trpc.users.addEmployee.mutate(value));

        // Checks the session again, which opens the login page.
        if (error?.data?.code === "UNAUTHORIZED") return router.invalidate();
        if (error) return failedSaveMessage(error);

        setIsOpen(false);
        toast.success("Employee added");

        // Loads the user list again, so the new employee shows in it.
        void router.invalidate();
      },
    },
  });

  return (
    <FormDialog
      form={form}
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={<Button>Add employee</Button>}
      title="Add employee"
      description="Give them the email and password to sign in with."
      submitLabel="Add employee"
      className="sm:max-w-xl"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <form.AppField name="name">
          {(field) => <field.TextField label="Name" autoComplete="off" />}
        </form.AppField>

        <form.AppField name="email">
          {(field) => <field.TextField label="Email" type="email" autoComplete="off" />}
        </form.AppField>
      </div>

      <form.AppField name="password">
        {(field) => (
          <field.TextField label="Password" type="password" autoComplete="new-password" />
        )}
      </form.AppField>
    </FormDialog>
  );
}
