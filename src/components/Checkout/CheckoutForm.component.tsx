'use client';
/*eslint complexity: ["error", 20]*/
// Imports
import { useState, useEffect } from 'react';
import { useMutation } from '@apollo/client/react';

// Components
import Billing from '@/components/Checkout/Billing.component';
import CartContents from '@/components/Cart/CartContents.component';
import LoadingSpinner from '@/components/LoadingSpinner/LoadingSpinner.component';

// GraphQL
import { CHECKOUT_MUTATION } from '@/utils/gql/GQL_MUTATIONS';
import { useCartStore } from '@/stores/cartStore';
import { useCartQuery } from '@/hooks/useCartQuery';

// Utils
import { createCheckoutData } from '@/utils/functions/functions';

// Types
import type { ICheckoutDataProps } from '@/types/checkout';

const CheckoutForm = () => {
  const { cart, clearWooCommerceSession, isSyncing } = useCartStore();
  const [requestError, setRequestError] = useState<Error | null>(null);
  const [orderCompleted, setorderCompleted] = useState<boolean>(false);

  // Get cart data query
  const { refetch } = useCartQuery({ clearEmptyCart: true });

  // Checkout GraphQL mutation
  const [checkout, { loading: checkoutLoading }] = useMutation(
    CHECKOUT_MUTATION,
    {
      onCompleted: () => {
        clearWooCommerceSession();
        setorderCompleted(true);
        refetch();
      },
      onError: (error) => {
        setRequestError(error);
        refetch();
      },
    },
  );

  useEffect(() => {
    refetch();
  }, [refetch]);

  const handleFormSubmit = (submitData: ICheckoutDataProps) => {
    // Never order a cart whose quantity changes WooCommerce has not confirmed yet
    if (isSyncing) return;
    const checkOutData = createCheckoutData(submitData);
    setRequestError(null);
    checkout({
      variables: {
        input: checkOutData,
      },
    });
    // Delayed refetch to ensure WooCommerce backend has settled
    setTimeout(() => {
      refetch();
    }, 2000);
  };

  return (
    <>
      {cart && !orderCompleted ? (
        <div className="container mx-auto">
          {/*	Order*/}
          <CartContents />
          {/*Payment Details*/}
          <Billing
            handleFormSubmit={handleFormSubmit}
            isSubmitDisabled={isSyncing}
          />
          {/*Error display*/}
          {requestError && (
            <div className="h-32 text-xl text-center text-error" role="alert">
              En feil har oppstått.
            </div>
          )}
          {/* Checkout Loading*/}
          {checkoutLoading && (
            <div className="text-xl text-center text-text">
              Behandler ordre, vennligst vent ...
              <LoadingSpinner />
            </div>
          )}
        </div>
      ) : (
        <>
          {!cart && !orderCompleted && (
            <h1 className="text-2xl m-12 mt-24 font-semibold text-center text-text">
              Ingen produkter i handlekurven
            </h1>
          )}
          {orderCompleted && (
            <div className="container h-24 m-12 mx-auto mt-24 text-xl text-center text-primary">
              Takk for din ordre!
            </div>
          )}
        </>
      )}
    </>
  );
};

export default CheckoutForm;
