import type { ComponentProps } from "react";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { useFieldContext } from "./form-context";

type TextFieldProps = Pick<ComponentProps<"input">, "type" | "autoComplete"> & { label: string };

// A labelled text box that shows its own error underneath.
// It has no onBlur, because leaving the box would hide the form's submit error.
export function TextField({ label, ...inputProps }: TextFieldProps) {
  const field = useFieldContext<string>();
  const { errors, isValid } = field.state.meta;
  const errorId = `${field.name}-error`;

  return (
    <Field data-invalid={!isValid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Input
        {...inputProps}
        id={field.name}
        name={field.name}
        value={field.state.value}
        onChange={(event) => field.handleChange(event.target.value)}
        aria-invalid={!isValid}
        aria-describedby={isValid ? undefined : errorId}
      />
      <FieldError id={errorId} errors={errors} />
    </Field>
  );
}
