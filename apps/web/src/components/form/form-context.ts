import { createFormHookContexts } from "@tanstack/react-form";

// Lets a shared input find the form field it sits in.
export const { fieldContext, formContext, useFieldContext } = createFormHookContexts();
