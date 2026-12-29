import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AddToCart from '@/components/Product/AddToCart.component';
import SingleProduct from '@/components/Product/SingleProduct.component';
import type { ISingleProduct } from '@/types/product';

vi.mock('@/components/Product/AddToCart.component', () => ({
  default: vi.fn(() => <button type="button">KJØP</button>),
}));

const makeProduct = (overrides: Partial<ISingleProduct> = {}): ISingleProduct =>
  ({
    databaseId: 13,
    name: 'Test Simple',
    description: '<p>Myk <strong>bomull</strong></p>',
    onSale: false,
    price: 'kr699.00',
    regularPrice: 'kr699.00',
    salePrice: undefined,
    stockQuantity: 5,
    image: { sourceUrl: '/shirt.jpg' },
    ...overrides,
  }) as ISingleProduct;

const VARIATIONS = {
  __typename: 'ProductToProductVariationConnection',
  nodes: [
    { id: 'v1', databaseId: 101, name: 'Shirt - S', stockQuantity: 3 },
    { id: 'v2', databaseId: 102, name: 'Shirt - M', stockQuantity: 7 },
  ],
} as ISingleProduct['variations'];

const lastAddToCartProps = () => vi.mocked(AddToCart).mock.lastCall?.[0];

describe('SingleProduct', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('shows the name, formatted price, plain-text description and image', () => {
    render(<SingleProduct product={makeProduct()} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Test Simple' })).toBeInTheDocument();
    expect(screen.getByText('kr 699,00')).toBeInTheDocument();
    expect(screen.getByText('Myk bomull')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Test Simple' })).toHaveAttribute('src', '/shirt.jpg');
  });

  it('leaves the description out of the server HTML so hydration matches', () => {
    const html = renderToString(<SingleProduct product={makeProduct()} />);
    expect(html).toContain('Test Simple');
    expect(html).not.toContain('Myk');
  });

  it('falls back to the placeholder image', () => {
    vi.stubEnv('NEXT_PUBLIC_PLACEHOLDER_LARGE_IMAGE_URL', '');
    render(<SingleProduct product={makeProduct({ image: null as never })} />);
    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://via.placeholder.com/600');
  });

  it('shows stock status only when quantity is known', () => {
    const { rerender } = render(<SingleProduct product={makeProduct()} />);
    expect(screen.getByText('5 på lager')).toBeInTheDocument();

    rerender(<SingleProduct product={makeProduct({ stockQuantity: 0 })} />);
    expect(screen.queryByText(/på lager/)).not.toBeInTheDocument();
  });

  it('shows the sale price and the struck-through regular price', () => {
    render(
      <SingleProduct
        product={makeProduct({ onSale: true, salePrice: 'kr499.00', regularPrice: 'kr699.00' })}
      />,
    );
    expect(screen.getByText('kr 499,00')).toHaveClass('text-error');
    expect(screen.getByText('kr 699,00')).toHaveClass('line-through');
  });

  it('splits a variable product price range into sale and original price', () => {
    render(
      <SingleProduct
        product={makeProduct({
          onSale: true,
          price: 'kr198.00 - kr299.00',
          variations: VARIATIONS,
        })}
      />,
    );
    expect(screen.getByText('kr 198,00')).toHaveClass('text-error');
    expect(screen.getByText('kr 299,00')).toHaveClass('line-through');
  });

  it('adds a simple product without a variation id', () => {
    render(<SingleProduct product={makeProduct()} />);
    expect(screen.queryByLabelText('Varianter')).not.toBeInTheDocument();
    expect(lastAddToCartProps()).toMatchObject({ variationId: undefined, fullWidth: true });
  });

  it('lets the customer pick a variation and passes it to AddToCart', async () => {
    render(<SingleProduct product={makeProduct({ variations: VARIATIONS })} />);

    const select = screen.getByLabelText('Varianter');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'S - (3 på lager)',
      'M - (7 på lager)',
    ]);
    expect(lastAddToCartProps()?.variationId).toBe(101);

    await userEvent.selectOptions(select, '102');
    expect(lastAddToCartProps()?.variationId).toBe(102);
  });

  it('lets the customer choose how many to buy, starting at 1', async () => {
    const user = userEvent.setup();
    render(<SingleProduct product={makeProduct()} />);

    expect(screen.getByLabelText('Antall Test Simple')).toHaveValue(1);
    expect(lastAddToCartProps()?.quantity).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Øk antall Test Simple' }));
    await user.click(screen.getByRole('button', { name: 'Øk antall Test Simple' }));
    expect(lastAddToCartProps()?.quantity).toBe(3);

    await user.click(screen.getByRole('button', { name: 'Reduser antall Test Simple' }));
    expect(lastAddToCartProps()?.quantity).toBe(2);
  });

  it('caps the quantity at the stock of the product', () => {
    render(<SingleProduct product={makeProduct({ stockQuantity: 5 })} />);

    fireEvent.change(screen.getByLabelText('Antall Test Simple'), { target: { value: '9' } });

    expect(screen.getByLabelText('Antall Test Simple')).toHaveValue(5);
    expect(lastAddToCartProps()?.quantity).toBe(5);
    expect(screen.getByRole('button', { name: 'Øk antall Test Simple' })).toBeDisabled();
  });

  it('caps the quantity at the stock of the selected variation', async () => {
    render(<SingleProduct product={makeProduct({ variations: VARIATIONS })} />);

    await userEvent.selectOptions(screen.getByLabelText('Varianter'), '102'); // 7 in stock
    fireEvent.change(screen.getByLabelText('Antall Test Simple'), { target: { value: '6' } });
    expect(lastAddToCartProps()?.quantity).toBe(6);

    await userEvent.selectOptions(screen.getByLabelText('Varianter'), '101'); // 3 in stock
    expect(lastAddToCartProps()?.quantity).toBe(3);
  });

  it('has no upper limit when the stock is not tracked', () => {
    render(<SingleProduct product={makeProduct({ stockQuantity: null as never })} />);

    fireEvent.change(screen.getByLabelText('Antall Test Simple'), { target: { value: '40' } });

    expect(lastAddToCartProps()?.quantity).toBe(40);
    expect(screen.getByRole('button', { name: 'Øk antall Test Simple' })).toBeEnabled();
  });

  it('resets the quantity to 1 when the product changes', () => {
    const { rerender } = render(<SingleProduct product={makeProduct()} />);
    fireEvent.change(screen.getByLabelText('Antall Test Simple'), { target: { value: '4' } });

    rerender(<SingleProduct product={makeProduct({ databaseId: 14 })} />);

    expect(lastAddToCartProps()?.quantity).toBe(1);
  });

  it('resets the selected variation when the product changes', async () => {
    const { rerender } = render(<SingleProduct product={makeProduct({ variations: VARIATIONS })} />);
    await userEvent.selectOptions(screen.getByLabelText('Varianter'), '102');

    const otherVariations = {
      ...VARIATIONS,
      nodes: [{ id: 'v9', databaseId: 201, name: 'Hoodie - L', stockQuantity: 1 }],
    } as ISingleProduct['variations'];
    rerender(
      <SingleProduct product={makeProduct({ databaseId: 14, variations: otherVariations })} />,
    );

    expect(lastAddToCartProps()?.variationId).toBe(201);
  });

  // --- Mobile-only additions (hidden at md and up through md:hidden) ---

  it('labels the sale and original price for screen readers on mobile', () => {
    render(
      <SingleProduct
        product={makeProduct({ onSale: true, salePrice: 'kr499.00', regularPrice: 'kr699.00' })}
      />,
    );
    expect(screen.getByText('Nå')).toHaveClass('sr-only', 'md:hidden');
    expect(screen.getByText('Før')).toHaveClass('sr-only', 'md:hidden');
    // The labels sit before their price, so they are read as "Nå kr 499,00, Før kr 699,00"
    expect(screen.getByText('Nå').nextElementSibling).toHaveTextContent('kr 499,00');
    expect(screen.getByText('Før').nextElementSibling).toHaveTextContent('kr 699,00');
  });

  it('shows an "Om produktet" heading on mobile only when there is a description', () => {
    const { rerender } = render(<SingleProduct product={makeProduct()} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Om produktet' })).toHaveClass('md:hidden');

    rerender(<SingleProduct product={makeProduct({ databaseId: 14, description: '' })} />);
    expect(screen.queryByRole('heading', { name: 'Om produktet' })).not.toBeInTheDocument();
  });

  it('confirms an add with a link to the cart, then clears the message', () => {
    vi.useFakeTimers();
    render(<SingleProduct product={makeProduct()} />);
    const status = screen.getByRole('status');
    // An <output> live region, announced politely by screen readers
    expect(status.tagName).toBe('OUTPUT');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).not.toHaveClass('md:hidden');
    expect(status).toBeEmptyDOMElement();

    act(() => lastAddToCartProps()?.onStatusChange?.('added'));
    expect(status).toHaveTextContent('1 × Test Simple er lagt i handlekurven.');
    expect(screen.getByRole('link', { name: 'Gå til handlekurv' })).toHaveAttribute(
      'href',
      '/handlekurv',
    );

    act(() => vi.advanceTimersByTime(6000));
    expect(status).toBeEmptyDOMElement();
  });

  it('explains a failed add', () => {
    render(<SingleProduct product={makeProduct()} />);

    act(() => lastAddToCartProps()?.onStatusChange?.('error'));

    expect(screen.getByRole('status')).toHaveTextContent(
      'Kunne ikke legge varen i handlekurven. Prøv igjen om litt.',
    );
    expect(screen.queryByRole('link', { name: 'Gå til handlekurv' })).not.toBeInTheDocument();
  });

  it('restarts the 6 second timer when a new status arrives', () => {
    vi.useFakeTimers();
    render(<SingleProduct product={makeProduct()} />);

    act(() => lastAddToCartProps()?.onStatusChange?.('error'));
    act(() => vi.advanceTimersByTime(5000));
    act(() => lastAddToCartProps()?.onStatusChange?.('added'));
    act(() => vi.advanceTimersByTime(5000));

    // 10 s after the first status, but only 5 s after the second
    expect(screen.getByRole('status')).toHaveTextContent('er lagt i handlekurven');
  });
});
