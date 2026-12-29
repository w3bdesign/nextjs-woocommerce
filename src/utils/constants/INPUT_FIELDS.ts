import type { IInputRootObject } from '@/components/Input/InputField.component';

interface ICheckoutField
  extends Pick<IInputRootObject, 'customValidation' | 'autoComplete' | 'inputMode'> {
  id: number;
  label: string;
  name: string;
  type: string;
}

// Names have no minimum length: Li, Per and Ola are all real names
export const INPUT_FIELDS: ICheckoutField[] = [
  {
    id: 0,
    label: 'Fornavn',
    name: 'firstName',
    customValidation: { required: true },
    type: 'text',
    autoComplete: 'given-name',
  },
  {
    id: 1,
    label: 'Etternavn',
    name: 'lastName',
    customValidation: { required: true },
    type: 'text',
    autoComplete: 'family-name',
  },
  {
    id: 2,
    label: 'Adresse',
    name: 'address1',
    customValidation: { required: true, minLength: 4 },
    type: 'text',
    autoComplete: 'address-line1',
  },
  {
    id: 3,
    label: 'Postnummer',
    name: 'postcode',
    customValidation: { required: true, minLength: 4, pattern: '[+0-9]{4,6}' },
    type: 'text',
    autoComplete: 'postal-code',
    inputMode: 'numeric',
  },
  {
    id: 4,
    label: 'Sted',
    name: 'city',
    customValidation: { required: true, minLength: 2 },
    type: 'text',
    autoComplete: 'address-level2',
  },
  {
    id: 5,
    label: 'Epost',
    name: 'email',
    customValidation: { required: true },
    type: 'email',
    autoComplete: 'email',
  },
  {
    id: 6,
    label: 'Telefon',
    name: 'phone',
    customValidation: { required: true, minLength: 8, pattern: '[+0-9]{8,12}' },
    type: 'tel',
    autoComplete: 'tel',
  },
];
