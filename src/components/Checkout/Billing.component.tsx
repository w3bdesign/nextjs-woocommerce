// Imports
import {
  SubmitHandler,
  useForm,
  useFormContext,
  FormProvider,
} from 'react-hook-form';

// Components
import { InputField } from '@/components/Input/InputField.component';
import Button from '@/components/UI/Button.component';

// Constants
import { INPUT_FIELDS } from '@/utils/constants/INPUT_FIELDS';

// Types
import type { ICheckoutDataProps } from '@/types/checkout';

interface IBillingProps {
  handleFormSubmit: SubmitHandler<ICheckoutDataProps>;
  /** Disable ordering, e.g. while cart changes are still being saved. */
  isSubmitDisabled?: boolean;
}

const OrderButton = ({ disabled }: { disabled: boolean }) => {
  const { register } = useFormContext();

  return (
    <div className="w-full p-2">
      <input
        placeholder="paymentMethod"
        type="hidden"
        value="cod"
        {...register('paymentMethod')}
      />
      <div className="mt-4 flex justify-center">
        <Button type="submit" buttonDisabled={disabled}>
          BESTILL
        </Button>
      </div>
    </div>
  );
};

const Billing = ({ handleFormSubmit, isSubmitDisabled = false }: IBillingProps) => {
  const methods = useForm<ICheckoutDataProps>();

  return (
    <section className="text-text container p-4 py-2 mx-auto mb-32 md:mb-0">
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(handleFormSubmit)} noValidate>
          <div className="mx-auto lg:w-1/2 flex flex-wrap">
            {INPUT_FIELDS.map(({ id, label, name, customValidation, type, autoComplete, inputMode }) => (
              <InputField
                key={id}
                inputLabel={label}
                inputName={name}
                customValidation={customValidation}
                type={type}
                autoComplete={autoComplete}
                inputMode={inputMode}
              />
            ))}
            <OrderButton disabled={isSubmitDisabled} />
          </div>
        </form>
      </FormProvider>
    </section>
  );
};

export default Billing;
