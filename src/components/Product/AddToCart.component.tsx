'use client';
// Imports
import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { v4 as uuidv4 } from 'uuid';

// Components
import Button from '@/components/UI/Button.component';

// State
import { useCartStore } from '@/stores/cartStore';

// Hooks
import { useCartQuery } from '@/hooks/useCartQuery';
import { useHasMounted } from '@/hooks/useHasMounted';

// Types
import type {
  ISingleProduct,
  ISingleProductProps,
  IVariationDetail,
} from '@/types/product';

// GraphQL
import { GET_CART } from '@/utils/gql/GQL_QUERIES';
import { ADD_TO_CART } from '@/utils/gql/GQL_MUTATIONS';

// Re-export types for backward compatibility
export type IProduct = ISingleProduct;
export type IProductRootObject = ISingleProductProps;
export type IVariationNodes = IVariationDetail;

/**
 * Handles the Add to cart functionality.
 * Uses GraphQL for product data
 * @param {ISingleProductProps} product // Product data
 * @param {number} variationId // Variation ID
 * @param {boolean} fullWidth // Whether the button should be full-width
 * @param {number} quantity // How many to add, 1 by default
 */

const AddToCart = ({
  product,
  variationId,
  fullWidth = false,
  quantity = 1,
}: ISingleProductProps & { quantity?: number }) => {
  const { isLoading: isCartLoading } = useCartStore();
  const [requestError, setRequestError] = useState<boolean>(false);
  // The server-rendered button has no click handler yet; a click before hydration would be lost
  const hasMounted = useHasMounted();

  const productQueryInput = {
    clientMutationId: uuidv4(), // Generate a unique id.
    productId: product?.databaseId,
    quantity,
    ...(variationId ? { variationId } : {}),
  };

  // Get cart data query
  const { refetch } = useCartQuery();

  // Add to cart mutation
  const [addToCart, { loading: addToCartLoading }] = useMutation(ADD_TO_CART, {
    variables: {
      input: productQueryInput,
    },
    refetchQueries: [{ query: GET_CART }],
    onCompleted: () => {
      // Delayed refetch to ensure WooCommerce backend has settled
      setTimeout(() => {
        refetch();
      }, 2000);
    },

    onError: () => {
      setRequestError(true);
    },
  });

  const handleAddToCart = () => {
    addToCart();
  };

  return (
    <Button
      handleButtonClick={() => handleAddToCart()}
      buttonDisabled={
        !hasMounted || addToCartLoading || requestError || isCartLoading
      }
      fullWidth={fullWidth}
    >
      {isCartLoading ? 'Loading...' : 'KJØP'}
    </Button>
  );
};

export default AddToCart;
