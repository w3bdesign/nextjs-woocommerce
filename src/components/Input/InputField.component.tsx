import type { InputHTMLAttributes } from 'react';
import { useFormContext } from 'react-hook-form';
import type { RegisterOptions } from 'react-hook-form';

interface ICustomValidation {
  required?: boolean;
  minLength?: number;
  pattern?: string;
}

export interface IInputRootObject
  extends Pick<
    InputHTMLAttributes<HTMLInputElement>,
    'autoCapitalize' | 'autoComplete' | 'inputMode' | 'spellCheck'
  > {
  inputLabel: string;
  inputName: string;
  customValidation: ICustomValidation;
  type?: string;
}

/**
 * Turn the field's validation config into react-hook-form rules with Norwegian messages.
 * HTML `pattern` is implicitly anchored to the whole value, so the RegExp is anchored too.
 */
const getValidationRules = (
  inputLabel: string,
  { required, minLength, pattern }: ICustomValidation = {},
): RegisterOptions => ({
  ...(required && { required: `${inputLabel} er påkrevd` }),
  ...(minLength && {
    minLength: {
      value: minLength,
      message: `${inputLabel} må være minst ${minLength} tegn`,
    },
  }),
  ...(pattern && {
    pattern: {
      value: new RegExp(`^(?:${pattern})$`),
      message: `${inputLabel} har ugyldig format`,
    },
  }),
});

/**
 * Input field component displays a text input in a form, with label.
 * `register` and `errors` are read from the surrounding react-hook-form `FormProvider`.
 * @param {ICustomValidation} [customValidation] - the validation rules to apply to the input field
 * @param {string} inputLabel - used for the display label
 * @param {string} inputName - the key of the value in the submitted data. Must be unique
 * @param {string} [type='text'] - the input type. defaults to text
 * Any other prop (autoComplete, inputMode, ...) is passed on to the input.
 */
export const InputField = ({
  customValidation,
  inputLabel,
  inputName,
  type,
  ...inputProps
}: Readonly<IInputRootObject>) => {
  const { register, formState: { errors } } = useFormContext();
  const hasError = Object.hasOwn(errors, inputName);
  const errorMessage = errors[inputName]?.message;

  return (
    <div className="w-full md:w-1/2 p-2">
      <label htmlFor={inputName} className="block text-sm font-medium text-text mb-1">
        {inputLabel}
        {customValidation?.required && (
          <span className="text-error ml-1" aria-hidden="true">*</span>
        )}
      </label>
      <input
        className={`bg-surface border text-text text-sm block w-full p-2.5 rounded-md transition-colors duration-200 ${
          hasError
            ? 'border-error focus:ring-error focus:border-error'
            : 'border-border focus:ring-primary focus:border-primary'
        } focus:ring-2 focus:outline-hidden`}
        id={inputName}
        placeholder={inputLabel}
        type={type ?? 'text'}
        {...inputProps}
        aria-invalid={hasError ? 'true' : 'false'}
        {...(hasError ? { 'aria-describedby': `${inputName}-error` } : {})}
        {...customValidation}
        {...register(inputName, getValidationRules(inputLabel, customValidation))}
      />
      {hasError && (
        <p
          id={`${inputName}-error`}
          className="mt-1 text-sm text-error"
          role="alert"
        >
          {typeof errorMessage === 'string' ? errorMessage : `${inputLabel} er påkrevd`}
        </p>
      )}
    </div>
  );
};
