import { loginSchema } from "@point-of-sale/schemas/users";
import { revalidateLogic } from "@tanstack/react-form";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Store } from "lucide-react";

import { authClient } from "@/auth";
import { Form } from "@/components/form/form";
import { useAppForm } from "@/components/form/use-app-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    const { data: session } = await authClient.getSession();

    if (session) throw redirect({ to: "/" });
  },
  component: Login,
});

function signInErrorMessage(status: number) {
  if (status === 401) return "Wrong email or password.";
  if (status === 429) return "Too many tries. Wait 10 seconds, then try again.";

  // 0 means no connection. 502 and up come from a proxy when the server is down.
  if (status === 0 || status >= 502) return "Can't reach the server. Try again.";

  return "Couldn't sign in. Try again.";
}

function Login() {
  const navigate = Route.useNavigate();

  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    // Checks fields on the first submit, then again as the person types.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: loginSchema,
      // Signs in, then opens the home page. A returned message shows on the form instead.
      onSubmitAsync: async ({ value }) => {
        const { error } = await authClient.signIn.email(value);

        if (error) return signInErrorMessage(error.status);

        await navigate({ to: "/" });
      },
    },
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

        <CardContent className="**:data-[slot=input]:h-9">
          <Form form={form}>
            <form.AppField name="email">
              {(field) => <field.TextField label="Email" type="email" autoComplete="username" />}
            </form.AppField>

            <form.AppField name="password">
              {(field) => (
                <field.TextField label="Password" type="password" autoComplete="current-password" />
              )}
            </form.AppField>

            <form.FormFooter submitLabel="Sign in" />
          </Form>
        </CardContent>
      </Card>
    </main>
  );
}
