import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { useMutation } from '@apollo/client/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { applyPending, UPDATE_DELAY_MS, useCart } from '@/hooks/useCart';
import { useCartQuery } from '@/hooks/useCartQuery';
import { useCartStore } from '@/stores/cartStore';
import type { IProductRootObject } from '@/utils/functions/functions';
import { formatPrice } from '@/utils/functions/price';
import { UPDATE_CART } from '@/utils/gql/GQL_MUTATIONS';

vi.mock('@/hooks/useCartQuery', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/hooks/useCartQuery')>()),
  useCartQuery: vi.fn(),
}));
vi.mock('@apollo/client/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@apollo/client/react')>()),
  useMutation: vi.fn(),
}));

const nodes = [
  { key: 'a', quantity: 1, subtotal: 'kr100.00' },
  { key: 'b', quantity: 2, subtotal: 'kr400.00' },
] as IProductRootObject[];

/** A promise the test settles by hand, to hold a request "in flight". */
const deferred = () => {
  let resolve!: (value: unknown) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const setup = ({
  data = { cart: { total: 'kr549.00', subtotal: 'kr500.00', contents: { nodes } } } as unknown,
  loading = false,
  isUpdating = false,
  updateCart = vi.fn().mockResolvedValue({}),
} = {}) => {
  const refetch = vi.fn();
  vi.mocked(useCartQuery).mockReturnValue({ data, loading, refetch } as never);
  vi.mocked(useMutation).mockReturnValue([updateCart, { loading: isUpdating }] as never);
  const hook = renderHook(() => useCart());
  return { ...hook, refetch, updateCart };
};

const sentItems = (updateCart: ReturnType<typeof vi.fn>, call = 0) =>
  updateCart.mock.calls[call][0].variables.input.items;

/** Let the debounce timer fire and the request promise chain settle. */
const waitForSend = () =>
  act(async () => {
    vi.advanceTimersByTime(UPDATE_DELAY_MS);
  });

describe('useCart', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(useMutation).mockReset();
    useCartStore.setState({ isSyncing: false, pendingCount: null, cart: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks for a fresh cart (clearing empty carts) on mount', () => {
    const { refetch } = setup();
    expect(useCartQuery).toHaveBeenCalledWith({ clearEmptyCart: true });
    expect(useMutation).toHaveBeenCalledWith(UPDATE_CART);
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("exposes the cart items and the server's subtotal (not the total)", () => {
    const { result } = setup();
    expect(result.current.items).toEqual(nodes);
    expect(result.current.subtotal).toBe('kr500.00');
    expect(result.current.isInitialLoad).toBe(false);
    expect(result.current.isSyncing).toBe(false);
    expect(result.current.hasError).toBe(false);
  });

  it('is in its initial load until the first result arrives', () => {
    // `null`, not `undefined`: undefined would fall back to the default cart.
    const { result } = setup({ data: null, loading: true });
    expect(result.current.isInitialLoad).toBe(true);
    expect(result.current.items).toEqual([]);
    expect(result.current.subtotal).toBe('0');
  });

  it('is in its initial load during server rendering, even with cached data', () => {
    vi.mocked(useCartQuery).mockReturnValue({
      data: { cart: { total: 'kr549.00', subtotal: 'kr500.00', contents: { nodes } } },
      loading: false,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useMutation).mockReturnValue([vi.fn(), { loading: false }] as never);

    const Probe = () => createElement('p', null, `initial:${useCart().isInitialLoad}`);

    expect(renderToString(createElement(Probe))).toContain('initial:true');
  });

  it('keeps showing data (not the initial load) while refetching', () => {
    const { result } = setup({ loading: true });
    expect(result.current.isInitialLoad).toBe(false);
  });

  it('shows a new quantity and line price at once, before anything is sent', () => {
    const { result, updateCart } = setup();

    act(() => result.current.setQuantity('b', 5));

    expect(result.current.items[1]).toMatchObject({ key: 'b', quantity: 5, subtotal: '1000.00' });
    expect(result.current.isSyncing).toBe(true);
    expect(updateCart).not.toHaveBeenCalled();
  });

  it('hides a removed line at once', () => {
    const { result } = setup();
    act(() => result.current.setQuantity('a', 0));
    expect(result.current.items.map((item) => item.key)).toEqual(['b']);
  });

  it('updates the subtotal at once from the shown lines, then uses the server value', async () => {
    const { result } = setup();

    act(() => result.current.setQuantity('b', 5)); // kr100 + 5 × kr200
    expect(result.current.subtotal).toBe('1100.00');
    expect(formatPrice(result.current.subtotal)).toBe('kr 1 100,00');

    act(() => result.current.setQuantity('a', 0));
    expect(result.current.subtotal).toBe('1000.00');

    await waitForSend();
    expect(result.current.subtotal).toBe('kr500.00'); // the (mocked) server cart
  });

  it('sends quick changes together, once, with only the changed lines', async () => {
    const { result, updateCart } = setup();

    act(() => result.current.setQuantity('b', 3));
    act(() => vi.advanceTimersByTime(UPDATE_DELAY_MS - 1));
    act(() => result.current.setQuantity('b', 4));
    act(() => result.current.setQuantity('a', 0));
    await waitForSend();

    expect(updateCart).toHaveBeenCalledOnce();
    expect(updateCart.mock.calls[0][0].variables.input.clientMutationId).toEqual(
      expect.any(String),
    );
    expect(sentItems(updateCart)).toEqual([
      { key: 'b', quantity: 4 },
      { key: 'a', quantity: 0 },
    ]);
  });

  it('drops the estimates once WooCommerce confirms the change', async () => {
    const { result } = setup();

    act(() => result.current.setQuantity('b', 5));
    await waitForSend();

    // The (mocked) cache holds the server's cart again; nothing is pending
    expect(result.current.items).toEqual(nodes);
    expect(result.current.isSyncing).toBe(false);
  });

  it('sends a change made during a running request as soon as it finishes', async () => {
    const request = deferred();
    const updateCart = vi.fn().mockReturnValueOnce(request.promise).mockResolvedValue({});
    const { result } = setup({ updateCart });

    act(() => result.current.setQuantity('b', 3));
    await waitForSend();
    act(() => result.current.setQuantity('b', 6));
    await waitForSend(); // its timer fires while the first request still runs
    expect(updateCart).toHaveBeenCalledOnce();

    await act(async () => request.resolve({}));

    expect(updateCart).toHaveBeenCalledTimes(2);
    expect(sentItems(updateCart, 1)).toEqual([{ key: 'b', quantity: 6 }]);
    expect(result.current.isSyncing).toBe(false);
  });

  it('leaves a change still waiting for its timer to that timer', async () => {
    const request = deferred();
    const updateCart = vi.fn().mockReturnValueOnce(request.promise).mockResolvedValue({});
    const { result } = setup({ updateCart });

    act(() => result.current.setQuantity('b', 3));
    await waitForSend();
    act(() => result.current.setQuantity('b', 7));
    await act(async () => request.resolve({}));
    expect(updateCart).toHaveBeenCalledOnce();
    expect(result.current.items[1].quantity).toBe(7);

    await waitForSend();
    expect(updateCart).toHaveBeenCalledTimes(2);
    expect(sentItems(updateCart, 1)).toEqual([{ key: 'b', quantity: 7 }]);
  });

  it('rolls back, reports the error and refetches when an update fails', async () => {
    const updateCart = vi.fn().mockRejectedValue(new Error('boom'));
    const { result, refetch } = setup({ updateCart });
    refetch.mockClear();

    act(() => result.current.setQuantity('b', 5));
    await waitForSend();

    expect(result.current.items).toEqual(nodes);
    expect(result.current.hasError).toBe(true);
    expect(result.current.isSyncing).toBe(false);
    expect(refetch).toHaveBeenCalledOnce();

    // The next change clears the message
    act(() => result.current.setQuantity('b', 4));
    expect(result.current.hasError).toBe(false);
  });

  it('drops a change waiting for its timer when the running request fails', async () => {
    const request = deferred();
    const updateCart = vi.fn().mockReturnValueOnce(request.promise);
    const { result } = setup({ updateCart });

    act(() => result.current.setQuantity('b', 3));
    await waitForSend();
    act(() => result.current.setQuantity('b', 8));
    await act(async () => request.reject(new Error('boom')));
    await waitForSend();

    expect(updateCart).toHaveBeenCalledOnce();
    expect(result.current.items).toEqual(nodes);
  });

  it('tells the store while changes are unconfirmed, and stops on unmount', async () => {
    const { result, unmount } = setup();

    act(() => result.current.setQuantity('b', 3));
    expect(useCartStore.getState().isSyncing).toBe(true);

    await waitForSend();
    expect(useCartStore.getState().isSyncing).toBe(false);

    act(() => result.current.setQuantity('b', 4));
    unmount();
    expect(useCartStore.getState().isSyncing).toBe(false);
  });

  it('gives the header the new item count at once, before anything is sent', () => {
    const { result, updateCart } = setup();

    act(() => result.current.setQuantity('b', 5));
    expect(useCartStore.getState().pendingCount).toBe(6);

    // Remove every line: the badge should drop to 0 straight away
    act(() => result.current.setQuantity('a', 0));
    act(() => result.current.setQuantity('b', 0));
    expect(useCartStore.getState().pendingCount).toBe(0);
    expect(updateCart).not.toHaveBeenCalled();
  });

  it("hands the header the server's cart in place of the estimate once confirmed", async () => {
    const updateCart = vi.fn().mockResolvedValue({
      data: { updateItemQuantities: { cart: { contents: { nodes: [] } } } },
    });
    useCartStore.setState({
      cart: { products: [], totalProductsCount: 3, totalProductsPrice: 500 },
    });
    const { result } = setup({ updateCart });

    act(() => result.current.setQuantity('a', 0));
    act(() => result.current.setQuantity('b', 0));
    await waitForSend();

    expect(useCartStore.getState().pendingCount).toBeNull();
    expect(useCartStore.getState().cart).toBeNull();
  });

  it('keeps the estimate while a newer change still waits to be sent', async () => {
    const request = deferred();
    const updateCart = vi.fn().mockReturnValueOnce(request.promise).mockResolvedValue({});
    const { result } = setup({ updateCart });

    act(() => result.current.setQuantity('b', 3));
    await waitForSend();
    act(() => result.current.setQuantity('b', 7));
    await act(async () => request.resolve({}));

    expect(useCartStore.getState().pendingCount).toBe(8);
  });

  it('drops the estimate when an update fails', async () => {
    const updateCart = vi.fn().mockRejectedValue(new Error('boom'));
    const { result } = setup({ updateCart });

    act(() => result.current.setQuantity('b', 5));
    await waitForSend();

    expect(useCartStore.getState().pendingCount).toBeNull();
  });

  it('counts a running request as syncing', () => {
    const { result } = setup({ isUpdating: true });
    expect(result.current.isSyncing).toBe(true);
  });

  it('sends a change waiting for its timer right away when the page is left', () => {
    const { result, updateCart, unmount } = setup();

    act(() => result.current.setQuantity('b', 9));
    unmount();

    expect(updateCart).toHaveBeenCalledOnce();
    expect(sentItems(updateCart)).toEqual([{ key: 'b', quantity: 9 }]);
  });

  it('sends nothing on unmount when nothing is waiting', () => {
    const { updateCart, unmount } = setup();
    unmount();
    expect(updateCart).not.toHaveBeenCalled();
  });

  it.each([
    ['the cart is empty', { data: { cart: { contents: { nodes: [] } } } }, 'a', 2],
    ['the quantity is negative', {}, 'a', -1],
  ])('ignores changes while %s', async (_reason, options, key, quantity) => {
    const { result, updateCart } = setup(options);
    act(() => result.current.setQuantity(key, quantity));
    await waitForSend();
    expect(updateCart).not.toHaveBeenCalled();
    expect(result.current.isSyncing).toBe(false);
  });
});

describe('applyPending', () => {
  it('keeps a line whose pending quantity matches the server', () => {
    expect(applyPending(nodes, { a: 1 })[0]).toBe(nodes[0]);
  });

  it('rescales with two decimals so prices never read as thousands', () => {
    const [line] = applyPending(
      [{ key: 'x', quantity: 8, subtotal: 'kr9.00' } as IProductRootObject],
      { x: 1 },
    );
    // 9 / 8 = 1.125, which parsePrice would read as 1125
    expect(line.subtotal).toBe('1.13');
  });

  it('understands the price format the live WooCommerce backend sends', () => {
    // Exactly what swewoocommerce.dfweb.no returned for 3 × kr 699
    const [line] = applyPending(
      [{ key: 'x', quantity: 3, subtotal: 'kr&nbsp;2 097,00' } as IProductRootObject],
      { x: 5 },
    );
    expect(line.subtotal).toBe('3495.00');
    expect(formatPrice(line.subtotal)).toBe('kr 3 495,00');
  });
});
