import { useForm } from "@tanstack/react-form";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { authClient } from "@/auth.ts";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    const { data: session } = await authClient.getSession();

    if (session) throw redirect({ to: "/" });
  },
  component: Login,
});

const inputStyle =
  "mt-2 block w-full rounded-md border border-gray-300 px-3 py-1.5 outline-indigo-600 focus:outline-2";

function signInErrorMessage(status: number) {
  // 400 is an incomplete email such as owner@shop. 401 is a wrong email or password.
  if (status === 400 || status === 401) return "Wrong email or password.";
  if (status === 429) return "Too many tries. Wait 10 seconds, then try again.";

  return "Can't reach the server. Try again.";
}

function Login() {
  const navigate = Route.useNavigate();

  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: {
      // Signs in. A returned message shows on the form and keeps the person on this page.
      onSubmitAsync: async ({ value }) => {
        const { error } = await authClient.signIn.email(value);

        if (error) return signInErrorMessage(error.status);
      },
    },
    onSubmit: () => navigate({ to: "/" }),
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
        className="w-full max-w-sm space-y-5 rounded-xl border border-gray-200 bg-white p-6"
      >
        <h1 className="text-2xl font-semibold tracking-tight">Point of Sale</h1>

        <form.Field name="email">
          {(field) => (
            <label className="block text-sm font-medium">
              Email
              <input
                type="email"
                autoComplete="username"
                required
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                className={inputStyle}
              />
            </label>
          )}
        </form.Field>

        <form.Field name="password">
          {(field) => (
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                className={inputStyle}
              />
            </label>
          )}
        </form.Field>

        <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
          {(signInError) =>
            signInError && (
              <p
                role="alert"
                className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {signInError}
              </p>
            )
          }
        </form.Subscribe>

        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Sign in
            </button>
          )}
        </form.Subscribe>
      </form>
    </main>
  );
}
