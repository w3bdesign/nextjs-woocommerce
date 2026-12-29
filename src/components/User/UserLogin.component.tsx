'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { login } from '@/utils/auth';
import { InputField } from '@/components/Input/InputField.component';
import LoadingSpinner from '@/components/LoadingSpinner/LoadingSpinner.component';
import Button from '@/components/UI/Button.component';
import { useRouter } from 'next/navigation';

interface ILoginData {
  username: string;
  password: string;
}

/**
 * User login component that handles user authentication
 * @function UserLogin
 * @returns {JSX.Element} - Rendered component with login form
 */
const UserLogin = () => {
  const methods = useForm<ILoginData>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { push } = useRouter();

  const onSubmit = async (data: ILoginData) => {
    setLoading(true);
    setError(null);
    try {
      const result = await login(data.username, data.password);
      if (result.success && result.status === 'SUCCESS') {
        push('/min-konto');
      } else {
        throw new Error('Failed to login');
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError('An unknown error occurred.');
      }
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="text-text-muted container p-4 py-2 mx-auto mb-32 md:mb-0">
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <div className="mx-auto lg:w-1/2 flex flex-wrap">
            <InputField
              inputName="username"
              inputLabel="Brukernavn eller e-post"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              customValidation={{ required: true }}
            />
            <InputField
              inputName="password"
              inputLabel="Passord"
              type="password"
              autoComplete="current-password"
              customValidation={{ required: true }}
            />

            {error && (
              <div className="w-full p-2 text-error text-sm text-center" role="alert">
                {error}
              </div>
            )}

            <div className="w-full p-2">
              <div className="mt-4 flex justify-center">
                <Button type="submit" variant="primary" buttonDisabled={loading}>
                  {loading ? <LoadingSpinner /> : 'Logg inn'}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </FormProvider>
    </section>
  );
};

export default UserLogin;
