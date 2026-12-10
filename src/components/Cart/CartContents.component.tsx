'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useCart } from '@/hooks/useCart';
import Button from '@/components/UI/Button.component';
import CartItem from '@/components/Cart/CartItem.component';
import CartSkeleton from '@/components/Cart/CartSkeleton.component';
import CartSummary from '@/components/Cart/CartSummary.component';

/**
 * Cart page body: picks the loading, empty or filled state.
 * Data and actions come from useCart; each row and the summary render themselves.
 * Quantity changes show at once and sync in the background, so nothing blocks the page.
 */
const CartContents = () => {
  const isCheckoutPage = usePathname() === '/kasse';
  const { items, subtotal, isInitialLoad, isSyncing, hasError, setQuantity } =
    useCart();

  const renderBody = () => {
    if (isInitialLoad) return <CartSkeleton />;

    if (!items.length) {
      return (
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4 text-text">
            Ingen produkter i handlekurven
          </h2>
          <Link href="/produkter" passHref>
            <Button variant="primary">Fortsett å handle</Button>
          </Link>
        </div>
      );
    }

    return (
      <>
        <ul className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <CartItem
              key={item.key}
              item={item}
              onQuantityChange={(quantity) => setQuantity(item.key, quantity)}
            />
          ))}
        </ul>
        <CartSummary
          subtotal={subtotal}
          isSyncing={isSyncing}
          showCheckoutLink={!isCheckoutPage}
        />
      </>
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl py-6 md:py-8">
      {hasError && (
        <p role="alert" className="mb-4 rounded-md border border-error p-3 text-error">
          Kunne ikke oppdatere handlekurven. Prøv igjen.
        </p>
      )}
      {renderBody()}
    </div>
  );
};

export default CartContents;
