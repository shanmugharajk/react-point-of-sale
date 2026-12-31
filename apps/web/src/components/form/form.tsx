import type { ComponentType, PropsWithChildren } from "react";

import { FieldGroup } from "@/components/ui/field";

type FormProps = PropsWithChildren<{
  form: { AppForm: ComponentType<PropsWithChildren>; handleSubmit: () => Promise<void> };
}>;

// The form around every set of fields. Pass it what useAppForm returns.
export function Form({ form, children }: FormProps) {
  return (
    <form.AppForm>
      <form
        // Our own messages show instead of the browser's.
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FieldGroup>{children}</FieldGroup>
      </form>
    </form.AppForm>
  );
}
