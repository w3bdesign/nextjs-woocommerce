import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePathname } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CartContents from '@/components/Cart/CartContents.component';
import CartSummary from '@/components/Cart/CartSummary.component';
import { useCart } from '@/hooks/useCart';
import type { IProductRootObject } from '@/utils/functions/functions';

vi.mock('@/hooks/useCart', () => ({ useCart: vi.fn() }));

const item = (key: string, name: string, quantity = 1) =>
  ({
    key,
    quantity,
    subtotal: `kr${(100 * quantity).toFixed(2)}`,
    total: `kr${(100 * quantity).toFixed(2)}`,
    product: { node: { name, image: null } },
  }) as unknown as IProductRootObject;

const mockCart = (overrides: Partial<ReturnType<typeof useCart>> = {}) => {
  const value = {
    items: [],
    subtotal: '0',
    isInitialLoad: false,
    isSyncing: false,
    hasError: false,
    setQuantity: vi.fn(),
    ...overrides,
  };
  vi.mocked(useCart).mockReturnValue(value);
  return value;
};

describe('CartContents', () => {
  beforeEach(() => {
    vi.mocked(useCart).mockReset();
  });

  it('shows the skeleton, never the empty message, during the initial load', () => {
    mockCart({ isInitialLoad: true });
    render(<CartContents />);

    expect(screen.getByText('Laster handlekurv…')).toBeInTheDocument();
    expect(screen.queryByText('Ingen produkter i handlekurven')).not.toBeInTheDocument();
  });

  it('shows the empty state with a link back to the products', () => {
    mockCart();
    render(<CartContents />);

    expect(
      screen.getByRole('heading', { name: 'Ingen produkter i handlekurven' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/produkter');
    // A button inside a link is invalid HTML and two tab stops
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('lists every cart item with the subtotal and checkout link', () => {
    mockCart({
      items: [item('a', 'Shirt'), item('b', 'Hoodie', 2)],
      subtotal: 'kr300.00',
    });
    render(<CartContents />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Shirt' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hoodie' })).toBeInTheDocument();
    expect(screen.getByText('kr 300,00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'GÅ TIL KASSE' })).toHaveAttribute(
      'href',
      '/kasse',
    );
  });

  it('hides the checkout link on the checkout page', () => {
    vi.mocked(usePathname).mockReturnValue('/kasse');
    mockCart({ items: [item('a', 'Shirt')], subtotal: 'kr100.00' });
    render(<CartContents />);

    expect(screen.queryByText('GÅ TIL KASSE')).not.toBeInTheDocument();
  });

  it('passes quantity changes for the right cart key to setQuantity', async () => {
    const { setQuantity } = mockCart({
      items: [item('a', 'Shirt'), item('b', 'Hoodie', 2)],
    });
    render(<CartContents />);

    await userEvent.click(screen.getByRole('button', { name: 'Øk antall Hoodie' }));
    expect(setQuantity).toHaveBeenCalledWith('b', 3);

    await userEvent.click(
      screen.getByRole('button', { name: 'Fjern Shirt fra handlekurven' }),
    );
    expect(setQuantity).toHaveBeenCalledWith('a', 0);
  });

  it('keeps the cart usable while syncing: no overlay or hint, controls enabled', () => {
    mockCart({ items: [item('a', 'Shirt', 2)], subtotal: '200.00', isSyncing: true });
    render(<CartContents />);

    expect(screen.queryByText(/Oppdaterer/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Øk antall Shirt' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Reduser antall Shirt' })).toBeEnabled();
    expect(screen.getAllByText('kr 200,00').length).toBeGreaterThan(0);
  });

  it('reports a failed update', () => {
    mockCart({ items: [item('a', 'Shirt')], hasError: true });
    render(<CartContents />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Kunne ikke oppdatere handlekurven. Prøv igjen.',
    );
  });

  it('shows no error message normally', () => {
    mockCart({ items: [item('a', 'Shirt')] });
    render(<CartContents />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('CartSummary', () => {
  it('formats the subtotal and links to checkout', () => {
    render(<CartSummary subtotal="kr1 398,00" showCheckoutLink />);
    expect(screen.getByText('Subtotal')).toBeInTheDocument();
    expect(screen.getByText('kr 1 398,00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'GÅ TIL KASSE' })).toBeInTheDocument();
  });

  it('can hide the checkout link', () => {
    render(<CartSummary subtotal="0" showCheckoutLink={false} />);
    expect(screen.getByText('kr 0,00')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows the subtotal plainly but holds checkout while changes are unconfirmed', () => {
    render(<CartSummary subtotal="300.00" showCheckoutLink isSyncing />);

    expect(screen.queryByText(/Oppdaterer/)).not.toBeInTheDocument();
    expect(screen.getByText('kr 300,00')).not.toHaveClass('opacity-60');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'GÅ TIL KASSE' })).toBeDisabled();
  });
});
