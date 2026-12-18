import type { ComponentProps } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { Input, Select } from './ui';

type InputProps = Omit<ComponentProps<typeof Input>, 'value' | 'onChangeText' | 'error'>;

/** RHF-bound text input. Numbers are kept as strings until Zod coerces them. */
export function FormInput<T extends FieldValues>({ control, name, ...rest }: InputProps & { control: Control<T>; name: FieldPath<T> }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Input
          {...rest}
          value={field.value == null ? '' : String(field.value)}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function FormSelect<T extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder,
  required,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Select
          label={label}
          value={field.value as string | null | undefined}
          options={options}
          onChange={field.onChange}
          placeholder={placeholder}
          required={required}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
