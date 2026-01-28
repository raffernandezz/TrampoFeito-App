import React, { createContext, useContext, useId } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  Controller,
  FormProvider,
  useFormContext,
  useFormState,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import { Label } from './label';

const Form = FormProvider;

type FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = {
  name: TName;
};

const FormFieldContext = createContext<FormFieldContextValue>(
  {} as FormFieldContextValue
);

export function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ ...props }: ControllerProps<TFieldValues, TName>) {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  );
}

function useFormField() {
  const fieldContext = useContext(FormFieldContext);
  const itemContext = useContext(FormItemContext);
  const { getFieldState } = useFormContext();
  const formState = useFormState({ name: fieldContext.name });
  const fieldState = getFieldState(fieldContext.name, formState);

  if (!fieldContext) {
    throw new Error('useFormField should be used within <FormField>');
  }

  const { id } = itemContext;

  return {
    id,
    name: fieldContext.name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    ...fieldState,
  };
}

type FormItemContextValue = {
  id: string;
};

const FormItemContext = createContext<FormItemContextValue>(
  {} as FormItemContextValue
);

export function FormItem({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  const id = useId();

  return (
    <FormItemContext.Provider value={{ id }}>
      <View style={[styles.formItem, style]}>{children}</View>
    </FormItemContext.Provider>
  );
}

export function FormLabel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  const { error } = useFormField();

  return (
    <Label style={[error ? styles.errorLabel : undefined, style].filter(Boolean) as any}>{children}</Label>
  );
}

export function FormControl({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

export function FormDescription({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  const { formDescriptionId } = useFormField();

  return (
    <Text style={[styles.description, style]} id={formDescriptionId}>
      {children}
    </Text>
  );
}

export function FormMessage({ style }: { style?: any }) {
  const { error, formMessageId } = useFormField();
  const body = error ? String(error?.message ?? '') : null;

  if (!body) {
    return null;
  }

  return (
    <Text style={[styles.message, style]} id={formMessageId}>
      {body}
    </Text>
  );
}

const styles = StyleSheet.create({
  formItem: {
    marginBottom: 16,
  },
  errorLabel: {
    color: '#dc2626',
  },
  description: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  message: {
    fontSize: 12,
    color: '#dc2626',
    marginTop: 4,
  },
});

export { Form, useFormField };
