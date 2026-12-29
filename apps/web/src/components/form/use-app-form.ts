import { createFormHook } from "@tanstack/react-form";

import { fieldContext, formContext } from "./form-context";
import { TextField } from "./text-field";

// Every form uses this hook. Inputs listed here work in all of them.
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField },
  formComponents: {},
});
