import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import Cart from '@/components/Header/Cart.component';
import { useCartStore } from '@/stores/cartStore';

const confirmedCart = { products: [], totalProductsCount: 3, totalProductsPrice: 300 };

describe('Header Cart', () => {
  beforeEach(() => {
    useCartStore.setState({ cart: null, pendingCount: null });
  });

  it('shows no badge for an empty cart', () => {
    render(<Cart />);
    expect(screen.queryByText(/^\d+$/)).not.toBeInTheDocument();
  });

  it('shows the confirmed item count', () => {
    useCartStore.setState({ cart: confirmedCart });
    render(<Cart />);
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('shows an unconfirmed count at once, and hides the badge when it is 0', () => {
    useCartStore.setState({ cart: confirmedCart });
    render(<Cart />);

    act(() => useCartStore.setState({ pendingCount: 5 }));
    expect(screen.getByText('5')).toBeInTheDocument();

    // Every item removed on the cart page, before WooCommerce has answered
    act(() => useCartStore.setState({ pendingCount: 0 }));
    expect(screen.queryByText(/^\d+$/)).not.toBeInTheDocument();
  });
});
