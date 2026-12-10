import { useEffect } from 'react';
import { useQuery } from '@apollo/client';

import { useCartStore } from '@/stores/cartStore';
import { getFormattedCart } from '@/utils/functions/functions';
import { GET_CART } from '@/utils/gql/GQL_QUERIES';

/** Fetch the cart and synchronize successful results with the cart store. */
export const useCartQuery = ({ clearEmptyCart = false } = {}) => {
  const setCart = useCartStore((state) => state.setCart);
  const syncWithWooCommerce = useCartStore(
    (state) => state.syncWithWooCommerce,
  );
  const clearWooCommerceSession = useCartStore(
    (state) => state.clearWooCommerceSession,
  );
  const result = useQuery(GET_CART, {
    notifyOnNetworkStatusChange: true,
  });
  const { data, loading, error } = result;

  useEffect(() => {
    if (loading || error || !data?.cart) return;

    const updatedCart = getFormattedCart(data);
    if (updatedCart) {
      syncWithWooCommerce(updatedCart);
    } else if (!data.cart.contents?.nodes?.length) {
      // The server cart is empty: drop any stale persisted cart so the header badge matches.
      if (clearEmptyCart) {
        clearWooCommerceSession();
      } else {
        setCart(null);
      }
    }
  }, [
    data,
    loading,
    error,
    clearEmptyCart,
    setCart,
    syncWithWooCommerce,
    clearWooCommerceSession,
  ]);

  return result;
};
