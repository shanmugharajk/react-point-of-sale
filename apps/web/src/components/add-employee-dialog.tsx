import { revalidateLogic } from "@tanstack/react-form";
import { useRouter } from "@tanstack/react-router";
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

const employeeSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
  email: z.email({
    error: ({ input }) =>
      input === "" ? "Enter an email." : "Enter a full email, like name@shop.com.",
  }),
  password: newPasswordSchema,
});

export function AddEmployeeDialog() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button />}>Add employee</DialogTrigger>

      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add employee</DialogTitle>
          <DialogDescription>Give them the email and password to sign in with.</DialogDescription>
        </DialogHeader>

        <AddEmployeeForm onAdded={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AddEmployeeForm({ onAdded }: { onAdded: () => void }) {
  const router = useRouter();

  const form = useAppForm({
    defaultValues: { name: "", email: "", password: "" },
    // Checks fields on the first submit, then again as the person types.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: employeeSchema,
      // Adds the employee. A returned message shows on the form and keeps the dialog open.
      onSubmitAsync: async ({ value }) => {
        const { error } = await authClient.admin.createUser(value);

        if (error?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
          return "Someone already uses this email.";
        }
        if (error) return "Couldn't add the employee. Try again.";
      },
    },
    onSubmit: async () => {
      // Loads the user list again, so the new employee shows in it.
      await router.invalidate();
      toast.success("Employee added");
      onAdded();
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

        <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
          {(serverError) => serverError && <SubmitError message={serverError} />}
        </form.Subscribe>
      </FieldGroup>

      <DialogFooter className="mt-2">
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>

        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              Add employee
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
