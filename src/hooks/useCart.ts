import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { v4 as uuidv4 } from 'uuid';

import { syncCartStore, useCartQuery } from '@/hooks/useCartQuery';
import { useHasMounted } from '@/hooks/useHasMounted';
import { useCartStore } from '@/stores/cartStore';
import type { IProductRootObject } from '@/utils/functions/functions';
import { parsePrice } from '@/utils/functions/price';
import { UPDATE_CART } from '@/utils/gql/GQL_MUTATIONS';

/** Quiet time after the last change before it is sent, so quick clicks become one request. */
export const UPDATE_DELAY_MS = 400;

/** Quantities the shopper picked that WooCommerce has not confirmed yet, by cart key. */
type Pending = Record<string, number>;

/**
 * Show pending quantities right away: removed lines disappear and the line price
 * is rescaled from the server's unit price. The server's numbers replace these
 * estimates once it confirms. `toFixed(2)` keeps `parsePrice` from reading
 * three decimals as a thousands separator.
 */
export const applyPending = (items: IProductRootObject[], pending: Pending) =>
  items.flatMap((item) => {
    const quantity = pending[item.key];
    if (quantity === undefined || quantity === item.quantity) return [item];
    if (quantity === 0) return [];
    const unitPrice = parsePrice(item.subtotal) / item.quantity;
    return [{ ...item, quantity, subtotal: (unitPrice * quantity).toFixed(2) }];
  });

/** Total number of items across cart lines. */
const countItems = (items: IProductRootObject[]) =>
  items.reduce((sum, item) => sum + item.quantity, 0);

/**
 * Cart subtotal as the sum of the line subtotals, for while changes are pending.
 * WooCommerce's subtotal is that same sum (shipping and coupons are not part of
 * it), so the estimate matches what the server sends back.
 */
const sumSubtotals = (items: IProductRootObject[]) =>
  items.reduce((sum, item) => sum + parsePrice(item.subtotal), 0).toFixed(2);

/**
 * Cart data and actions for the cart and checkout pages.
 *
 * The cart lives in the browser's WooCommerce session, so the server cannot know its
 * contents. `isInitialLoad` stays true on the server, during hydration and until the
 * first fetch returns, so the server HTML matches the first client render and an
 * existing cart never flashes as empty.
 *
 * Quantity changes show at once, on the page and in the header badge (through the
 * store's `pendingCount`). They are sent together after UPDATE_DELAY_MS of quiet,
 * and at most one request runs at a time. UPDATE_CART returns the cart, which
 * Apollo writes into the cache (Cart is a cache singleton), so nothing is refetched;
 * it is also written to the store right away, so the badge never shows the old count.
 * If an update fails, the pending changes are dropped and the cart is refetched.
 */
export const useCart = () => {
  const { data, loading, refetch } = useCartQuery({ clearEmptyCart: true });
  const setSyncing = useCartStore((state) => state.setSyncing);
  const [updateCart, { loading: isUpdating }] = useMutation(UPDATE_CART);

  const hasMounted = useHasMounted();

  const [pending, setPending] = useState<Pending>({});
  const [hasError, setHasError] = useState(false);

  // The timer and request callbacks read these, so they always see the latest values.
  const pendingRef = useRef<Pending>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const changedSinceSendRef = useRef(false);
  const actionsRef = useRef({ updateCart, refetch });

  useEffect(() => {
    actionsRef.current = { updateCart, refetch };
  });

  /** Send all pending quantities; repeat while new changes arrived during the request. */
  const flush = useCallback(async () => {
    timerRef.current = null;
    // A running request sends the newer changes itself when it finishes
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      while (Object.keys(pendingRef.current).length) {
        changedSinceSendRef.current = false;
        const items = Object.entries(pendingRef.current).map(([key, quantity]) => ({
          key,
          quantity,
        }));
        const result = await actionsRef.current.updateCart({
          variables: { input: { clientMutationId: uuidv4(), items } },
        });
        if (!changedSinceSendRef.current) {
          // The cache now holds the server's cart, so the estimates can go.
          // Update the store in the same tick, so the badge goes straight to
          // the server's count. This also works after the page is left.
          syncCartStore(result?.data?.updateItemQuantities, { clearEmptyCart: true });
          useCartStore.getState().setPendingCount(null);
          pendingRef.current = {};
          setPending({});
        } else if (timerRef.current !== null) {
          // The newest change is still waiting for its own timer
          break;
        }
      }
    } catch {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = null;
      pendingRef.current = {};
      setPending({});
      // Back to the last confirmed count until the refetch arrives
      useCartStore.getState().setPendingCount(null);
      setHasError(true);
      actionsRef.current.refetch();
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const isSyncing = isUpdating || Object.keys(pending).length > 0;

  // Let the checkout form know an update is still on its way
  useEffect(() => {
    setSyncing(isSyncing);
  }, [isSyncing, setSyncing]);

  // Leaving the page: send a change still waiting for its timer instead of losing it
  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        void flush();
      }
      setSyncing(false);
    },
    [flush, setSyncing],
  );

  const serverItems: IProductRootObject[] = data?.cart?.contents?.nodes ?? [];

  /** Set a cart line to an exact quantity; 0 removes it. Shown at once, sent shortly after. */
  const setQuantity = (cartKey: string, quantity: number) => {
    if (!serverItems.length || quantity < 0) return;
    setHasError(false);
    pendingRef.current = { ...pendingRef.current, [cartKey]: quantity };
    setPending(pendingRef.current);
    useCartStore
      .getState()
      .setPendingCount(countItems(applyPending(serverItems, pendingRef.current)));
    changedSinceSendRef.current = true;
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, UPDATE_DELAY_MS);
  };

  const items = applyPending(serverItems, pending);

  return {
    items,
    // The server's subtotal once confirmed; until then, the sum of the shown lines
    subtotal: Object.keys(pending).length
      ? sumSubtotals(items)
      : data?.cart?.subtotal || '0',
    isInitialLoad: !hasMounted || (loading && !data),
    isSyncing,
    hasError,
    setQuantity,
  };
};
