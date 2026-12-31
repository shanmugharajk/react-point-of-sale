import { editUserSchema } from "@point-of-sale/schemas/users";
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

type User = { id: string; name: string; email: string };

export function EditUserDialog({ user }: { user: User }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const form = useAppForm({
    defaultValues: { userId: user.id, name: user.name, email: user.email },
    // Checks fields on the first submit, then again as the person types.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: editUserSchema,
      // Saves, then closes the dialog. A returned message shows on the form instead.
      onSubmitAsync: async ({ value }) => {
        const [, error] = await safe(trpc.users.edit.mutate(value));

        // Checks the session again, which opens the login page.
        if (error?.data?.code === "UNAUTHORIZED") return router.invalidate();
        if (error) return failedSaveMessage(error);

        setIsOpen(false);
        toast.success("User saved");

        // Loads the user list again, so it shows the new name and email.
        void router.invalidate();
      },
    },
  });

  return (
    <FormDialog
      form={form}
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="outline" size="sm" aria-label={`Edit ${user.name}`}>
          Edit
        </Button>
      }
      title="Edit user"
      description="If you change the email, they sign in with the new one. Their password stays the same."
      submitLabel="Save"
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
    </FormDialog>
  );
}
