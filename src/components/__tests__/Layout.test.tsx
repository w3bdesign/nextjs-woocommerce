import { fireEvent, render, screen, within } from '@testing-library/react';
import { useApolloClient } from '@apollo/client/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentType, FocusEventHandler } from 'react';

import Providers from '@/app/providers';
import AlgoliaSearchBox from '@/components/AlgoliaSearch/AlgoliaSearchBox.component';
import MobileSearch from '@/components/AlgoliaSearch/MobileSearch.component';
import Footer from '@/components/Footer/Footer.component';
import Hero from '@/components/Index/Hero.component';
import Layout from '@/components/Layout/Layout.component';
import SVGMobileSearchIcon from '@/components/SVG/SVGMobileSearchIcon.component';
import client from '@/utils/apollo/ApolloClient';

// Fake Algolia: no network, and tests choose the current search query.
const search = vi.hoisted(() => ({ query: '' }));

vi.mock('algoliasearch/lite', () => ({ liteClient: vi.fn(() => ({})) }));
vi.mock('react-instantsearch', () => ({
  InstantSearch: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useSearchBox: () => ({ query: search.query }),
  SearchBox: ({
    placeholder,
    classNames,
    onFocus,
    onBlur,
  }: {
    placeholder: string;
    classNames: { input: string };
    onFocus: FocusEventHandler;
    onBlur: FocusEventHandler;
  }) => (
    <input
      type="search"
      placeholder={placeholder}
      className={classNames.input}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  ),
  Hits: ({ hitComponent: Hit }: { hitComponent: ComponentType<{ hit: object }> }) => (
    <Hit
      hit={{
        product_image: '/hit.jpg',
        product_name: 'Test Simple',
        regular_price: '699',
        sale_price: '',
        on_sale: false,
        short_description: 'Kort',
        slug: 'test-simple',
      }}
    />
  ),
}));

vi.mock('@/components/Cart/CartInitializer.component', () => ({
  default: () => <span>cart-initializer</span>,
}));

afterEach(() => {
  search.query = '';
});

describe('Layout', () => {
  it('shows a page title for normal pages', () => {
    render(
      <Layout title="Produkter">
        <p>Innhold</p>
      </Layout>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Produkter' })).toBeInTheDocument();
    expect(screen.getByText('Innhold')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('Innhold');
  });

  it('keeps the page title banner on mobile by default', () => {
    render(<Layout title="Produkter" />);
    const banner = screen.getByRole('heading', { level: 1, name: 'Produkter' }).closest('section');
    expect(banner).not.toHaveClass('max-md:hidden');
  });

  it('can hide the page title banner on mobile only', () => {
    render(<Layout title="Test Simple" hideTitleOnMobile />);
    // The product page has its own h1, so the banner is plain text
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    const banner = screen.getByText('Test Simple').closest('section');
    // max-md:hidden only applies below 768px, so desktop keeps the banner
    expect(banner).toHaveClass('max-md:hidden');
  });

  it('renders the front page without a page title', () => {
    render(
      <Layout title="Hjem">
        <p>Forside</p>
      </Layout>,
    );
    expect(screen.queryByRole('heading', { name: 'Hjem' })).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('Forside');
  });

  it.each(['Hjem', 'Produkter'])('starts with a skip link to the main content on %s', (title) => {
    render(<Layout title={title} />);
    const skipLink = screen.getAllByRole('link')[0];
    expect(skipLink).toHaveTextContent('Hopp til hovedinnhold');
    expect(skipLink).toHaveAttribute('href', `#${screen.getByRole('main').id}`);
  });

  it('has navigation links, cart links and a footer', () => {
    render(<Layout title="Kategorier" />);

    const header = screen.getByRole('banner');
    expect(within(header).getAllByRole('link', { name: 'NETTBUTIKK' })[0]).toHaveAttribute('href', '/');
    expect(within(header).getByRole('link', { name: 'Produkter' })).toHaveAttribute('href', '/produkter');
    expect(within(header).getByRole('link', { name: 'Kategorier' })).toHaveAttribute('href', '/kategorier');
    expect(screen.getAllByRole('link', { name: 'Handlekurv' })).toHaveLength(2);
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Daniel / w3bdesign');
  });
});

describe('Footer', () => {
  it('shows the current year', () => {
    render(<Footer />);
    expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()}`))).toBeInTheDocument();
  });
});

describe('Hero', () => {
  it('shows the campaign heading, image and a link to the products', () => {
    render(<Hero />);
    expect(screen.getByRole('heading', { level: 1, name: 'Stripete Zig Zag Pute Sett' })).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', '/images/hero.jpg');
    expect(screen.getByRole('link', { name: 'Se Utvalget' })).toHaveAttribute('href', '/produkter');
  });
});

describe('SVGMobileSearchIcon', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['smoothly', false, 'smooth'],
    ['at once with reduced motion', true, 'auto'],
  ])('scrolls %s to the search field and focuses it', (_case, matches, behavior) => {
    vi.stubGlobal('matchMedia', () => ({ matches }));
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <>
        <MobileSearch />
        <SVGMobileSearchIcon />
      </>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Søk' }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior });
    expect(screen.getByPlaceholderText('Søk etter produkter')).toHaveFocus();
  });
});

describe.each([
  ['AlgoliaSearchBox', AlgoliaSearchBox],
  ['MobileSearch', MobileSearch],
])('%s', (_name, SearchComponent) => {
  it('highlights the search field while it has focus', () => {
    render(<SearchComponent />);
    const input = screen.getByPlaceholderText('Søk etter produkter');

    expect(input).toHaveClass('border-border');
    fireEvent.focus(input);
    expect(input).toHaveClass('border-primary');
    fireEvent.blur(input);
    expect(input).toHaveClass('border-border');
  });

  it('shows results only when there is a query', () => {
    const { rerender } = render(<SearchComponent />);
    expect(screen.queryByText('Test Simple')).not.toBeInTheDocument();

    search.query = 'test';
    rerender(<SearchComponent />);
    expect(screen.getByText('Test Simple')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/produkt/Test-Simple');
  });
});

describe('Providers', () => {
  it('provides the Apollo client and initialises the cart', () => {
    // Render the comparison instead of assigning an outer variable during render,
    // which the React purity rules forbid.
    const Consumer = () => (
      <p>{useApolloClient() === client ? 'shared client' : 'other client'}</p>
    );

    render(
      <Providers>
        <Consumer />
      </Providers>,
    );

    expect(screen.getByText('shared client')).toBeInTheDocument();
    expect(screen.getByText('cart-initializer')).toBeInTheDocument();
  });
});
