import { createFormHookContexts } from "@tanstack/react-form";

// Lets shared parts find the form and field they sit in.
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();
