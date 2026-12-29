import { createFileRoute, redirect } from "@tanstack/react-router";
import { CircleAlert, Store } from "lucide-react";
import { z } from "zod";

import { authClient } from "@/auth";
import { useAppForm } from "@/components/form/use-app-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    const { data: session } = await authClient.getSession();

    if (session) throw redirect({ to: "/" });
  },
  component: Login,
});

const loginSchema = z.object({
  email: z.email({
    error: ({ input }) =>
      input === "" ? "Enter your email." : "Enter a full email, like name@shop.com.",
  }),
  password: z.string().min(1, "Enter your password."),
});

function signInErrorMessage(status: number) {
  if (status === 401) return "Wrong email or password.";
  if (status === 429) return "Too many tries. Wait 10 seconds, then try again.";

  return "Can't reach the server. Try again.";
}

function Login() {
  const navigate = Route.useNavigate();

  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validators: {
      onSubmit: loginSchema,
      // Signs in. A returned message shows on the form and keeps the person on this page.
      onSubmitAsync: async ({ value }) => {
        const { error } = await authClient.signIn.email(value);

        if (error) return signInErrorMessage(error.status);
      },
    },
    onSubmit: () => navigate({ to: "/" }),
  });

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-muted/40 p-4 dark:bg-background">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-sm [--card-spacing:--spacing(8)]">
        <CardHeader className="justify-items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Store className="size-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Point of Sale</h1>
        </CardHeader>

        <CardContent>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
          >
            <FieldGroup className="**:data-[slot=input]:h-9">
              <form.AppField name="email">
                {(field) => <field.TextField label="Email" type="email" autoComplete="username" />}
              </form.AppField>

              <form.AppField name="password">
                {(field) => (
                  <field.TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                  />
                )}
              </form.AppField>

              <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
                {(submitError) =>
                  // Text is a failed sign-in. Field errors come as an object and show under each field.
                  typeof submitError === "string" && (
                    <Alert variant="destructive">
                      <CircleAlert />
                      <AlertTitle>{submitError}</AlertTitle>
                    </Alert>
                  )
                }
              </form.Subscribe>

              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                  <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2">
                    Sign in
                  </Button>
                )}
              </form.Subscribe>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
