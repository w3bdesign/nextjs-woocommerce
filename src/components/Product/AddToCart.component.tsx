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

/** Result of an add, reported to the parent so it can show a mobile status line. */
export type TAddToCartStatus = 'added' | 'error';

/** How long the mobile "Lagt til" label and a mobile error stay before resetting. */
const MOBILE_STATUS_MS = 4000;

/** Matches Tailwind's `max-md:` variant. */
const isMobileViewport = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  !window.matchMedia('(min-width: 768px)').matches;

const AddToCart = ({
  product,
  variationId,
  fullWidth = false,
  quantity = 1,
  onStatusChange,
}: ISingleProductProps & {
  quantity?: number;
  /** Called after each add attempt. Used for the mobile-only status line. */
  onStatusChange?: (status: TAddToCartStatus) => void;
}) => {
  const { isLoading: isCartLoading } = useCartStore();
  const [requestError, setRequestError] = useState<boolean>(false);
  // Drives the mobile-only "Lagt til" label; hidden at md and up
  const [justAdded, setJustAdded] = useState<boolean>(false);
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
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), MOBILE_STATUS_MS);
      onStatusChange?.('added');
      // Delayed refetch to ensure WooCommerce backend has settled
      setTimeout(() => {
        refetch();
      }, 2000);
    },

    onError: () => {
      setRequestError(true);
      onStatusChange?.('error');
      // On mobile the button comes back so the shopper can retry; desktop keeps it disabled
      if (isMobileViewport()) {
        setTimeout(() => setRequestError(false), MOBILE_STATUS_MS);
      }
    },
  });

  const handleAddToCart = () => {
    // While mobile shows "Lagt til", a tap would silently add the product again
    if (justAdded && isMobileViewport()) return;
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
      {/* Desktop keeps its original labels; mobile gets clearer Norwegian ones */}
      <span className="max-md:hidden">
        {isCartLoading ? 'Loading...' : 'KJØP'}
      </span>
      <span className="md:hidden inline-flex items-center justify-center gap-2">
        {isCartLoading && 'Laster …'}
        {!isCartLoading && justAdded && (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M4 10.5 8 14.5 16 6" />
            </svg>
            Lagt til
          </>
        )}
        {!isCartLoading && !justAdded && 'Legg i handlekurv'}
      </span>
    </Button>
  );
};

export default AddToCart;
