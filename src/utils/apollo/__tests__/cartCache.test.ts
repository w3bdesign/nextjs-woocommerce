import { ApolloClient, ApolloLink } from '@apollo/client';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createCache } from '@/utils/apollo/ApolloClient';
import { UPDATE_CART } from '@/utils/gql/GQL_MUTATIONS';
import { GET_CART } from '@/utils/gql/GQL_QUERIES';

/** A cart with every field CartFields selects, holding one line of `quantity`. */
const cart = (quantity: number) => {
  const total = `kr${(699 * quantity).toFixed(2)}`;
  return {
    __typename: 'Cart',
    contents: {
      __typename: 'CartToCartItemConnection',
      nodes: quantity
        ? [
            {
              __typename: 'SimpleCartItem',
              key: 'key-13',
              product: {
                __typename: 'CartItemToProductConnectionEdge',
                node: {
                  __typename: 'SimpleProduct',
                  id: 'product-13',
                  databaseId: 13,
                  name: 'Test Simple',
                  description: '',
                  type: 'SIMPLE',
                  onSale: false,
                  slug: 'test-simple',
                  averageRating: 0,
                  reviewCount: 0,
                  image: null,
                  galleryImages: { __typename: 'ProductToMediaItemConnection', nodes: [] },
                },
              },
              variation: null,
              quantity,
              total,
              subtotal: total,
              subtotalTax: 'kr0.00',
            },
          ]
        : [],
    },
    subtotal: total,
    subtotalTax: 'kr0.00',
    shippingTax: 'kr0.00',
    shippingTotal: 'kr0.00',
    total,
    totalTax: 'kr0.00',
    feeTax: 'kr0.00',
    feeTotal: 'kr0.00',
    discountTax: 'kr0.00',
    discountTotal: 'kr0.00',
  };
};

/** A client on the app's cache whose backend answers UPDATE_CART with `nextCart`. */
const clientReturning = (nextCart: ReturnType<typeof cart>) =>
  new ApolloClient({
    cache: createCache(),
    link: new ApolloLink(() =>
      of({
        data: {
          updateItemQuantities: { __typename: 'UpdateItemQuantitiesPayload', cart: nextCart },
        },
      }),
    ),
  });

const update = (client: ApolloClient) =>
  client.mutate({
    mutation: UPDATE_CART,
    variables: { input: { clientMutationId: 'id', items: [{ key: 'key-13', quantity: 3 }] } },
  });

describe('cart cache', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('replaces the cached GET_CART cart with the cart UPDATE_CART returns', async () => {
    const warn = vi.spyOn(console, 'warn');
    const client = clientReturning(cart(3));
    client.writeQuery({ query: GET_CART, data: { cart: cart(1) } as never });

    await update(client);

    const data = client.readQuery({ query: GET_CART });
    expect(data?.cart.contents.nodes[0].quantity).toBe(3);
    expect(data?.cart.total).toBe('kr2097.00');
    // No "Cache data may be lost when replacing the contents field" warning
    expect(warn).not.toHaveBeenCalled();
  });

  it('empties the cached cart when the last line is removed', async () => {
    const client = clientReturning(cart(0));
    client.writeQuery({ query: GET_CART, data: { cart: cart(2) } as never });

    await update(client);

    expect(client.readQuery({ query: GET_CART })?.cart.contents.nodes).toEqual([]);
  });
});
