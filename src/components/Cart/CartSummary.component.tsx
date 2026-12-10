import Link from 'next/link';

import Button from '@/components/UI/Button.component';
import { formatPrice } from '@/utils/functions/price';

interface ICartSummaryProps {
  total: string;
  /** Hide the checkout link when already on the checkout page. */
  showCheckoutLink: boolean;
  /**
   * Quantity changes are not confirmed yet. The total includes tax, shipping and
   * discounts that only WooCommerce knows, so it is dimmed instead of estimated,
   * and checkout waits until the cart is confirmed.
   */
  isSyncing?: boolean;
}

/**
 * Cart subtotal and the link to checkout.
 */
const CartSummary = ({
  total,
  showCheckoutLink,
  isSyncing = false,
}: ICartSummaryProps) => (
  <div className="pt-5">
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-base font-semibold text-text">Subtotal</span>
      <span className="flex items-baseline gap-2">
        <span className="text-sm text-text-muted" aria-live="polite">
          {isSyncing ? 'Oppdaterer…' : ''}
        </span>
        <span
          className={`whitespace-nowrap text-lg font-semibold text-text transition-opacity ${
            isSyncing ? 'opacity-60' : ''
          }`}
        >
          {formatPrice(total)}
        </span>
      </span>
    </div>
    {showCheckoutLink && (
      <div className="mt-5 flex md:justify-end">
        {isSyncing ? (
          <div className="w-full md:w-auto">
            <Button variant="primary" fullWidth buttonDisabled>
              GÅ TIL KASSE
            </Button>
          </div>
        ) : (
          <Link href="/kasse" passHref className="w-full md:w-auto">
            <Button variant="primary" fullWidth>
              GÅ TIL KASSE
            </Button>
          </Link>
        )}
      </div>
    )}
  </div>
);

export default CartSummary;
