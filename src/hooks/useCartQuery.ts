import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';

import { useCartStore } from '@/stores/cartStore';
import { getFormattedCart } from '@/utils/functions/functions';
import type { IFormattedCartProps } from '@/types/graphql';
import { GET_CART } from '@/utils/gql/GQL_QUERIES';

/**
 * Write a cart from WooCommerce (a GET_CART or UPDATE_CART result) into the cart
 * store. Does nothing when the result has no cart.
 */
export const syncCartStore = (
  data: IFormattedCartProps | null | undefined,
  { clearEmptyCart = false } = {},
) => {
  if (!data?.cart) return;
  const { setCart, syncWithWooCommerce, clearWooCommerceSession } =
    useCartStore.getState();

  const updatedCart = getFormattedCart(data);
  if (updatedCart) {
    syncWithWooCommerce(updatedCart);
  } else if (clearEmptyCart) {
    // getFormattedCart returns undefined only for an empty cart.
    clearWooCommerceSession();
  } else {
    // Drop any stale persisted cart so the header badge matches the server.
    setCart(null);
  }
};

/** Fetch the cart and synchronize successful results with the cart store. */
export const useCartQuery = ({ clearEmptyCart = false } = {}) => {
  const result = useQuery(GET_CART, {
    notifyOnNetworkStatusChange: true,
  });
  const { data, loading, error } = result;

  useEffect(() => {
    if (loading || error) return;
    syncCartStore(data, { clearEmptyCart });
  }, [data, loading, error, clearEmptyCart]);

  return result;
};
