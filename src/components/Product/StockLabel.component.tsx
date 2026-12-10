import type { IProductStock } from '@/types/product';

const getLabel = ({ stockStatus, stockQuantity }: IProductStock) => {
  switch (stockStatus) {
    case 'IN_STOCK':
      // Without tracked stock there is no number, only the status
      return {
        text: stockQuantity && stockQuantity > 0 ? `${stockQuantity} på lager` : 'På lager',
        className: 'text-success',
      };
    case 'OUT_OF_STOCK':
      return { text: 'Utsolgt', className: 'text-error' };
    case 'ON_BACKORDER':
      return { text: 'Kan restbestilles', className: 'text-text-muted' };
    default:
      return null;
  }
};

/**
 * Small stock line for product cards: "N på lager", "På lager", "Utsolgt" or
 * "Kan restbestilles". Renders nothing when the stock status is unknown.
 */
const StockLabel = (stock: IProductStock) => {
  const label = getLabel(stock);
  if (!label) return null;

  return (
    <p className={`mt-1 text-center text-sm font-medium ${label.className}`}>{label.text}</p>
  );
};

export default StockLabel;
