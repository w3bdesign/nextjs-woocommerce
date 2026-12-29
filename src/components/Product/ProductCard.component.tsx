import Link from 'next/link';
import Image from 'next/image';
import StockLabel from '@/components/Product/StockLabel.component';
import type { IProductStock } from '@/types/product';
import { formatPrice } from '@/utils/functions/price';

interface ProductCardProps extends IProductStock {
  name: string;
  price: string;
  regularPrice: string;
  salePrice?: string;
  onSale: boolean;
  slug: string;
  image?: {
    sourceUrl?: string;
  };
  /** Load the image right away, for cards visible without scrolling. */
  eager?: boolean;
  /** Fetch the image before other images. Use for one card per page at most. */
  highPriority?: boolean;
}

const ProductCard = ({
  name,
  price,
  regularPrice,
  salePrice,
  onSale,
  slug,
  image,
  stockStatus,
  stockQuantity,
  eager = false,
  highPriority = false,
}: ProductCardProps) => {
  const formattedPrice = formatPrice(price);
  const formattedRegularPrice = formatPrice(regularPrice);
  const formattedSalePrice = formatPrice(salePrice);

  return (
    <div className="group">
      <Link href={`/produkt/${slug}`}>
        <div className="aspect-3/4 overflow-hidden bg-surface-alt relative">
          {image?.sourceUrl ? (
            <Image
              src={image.sourceUrl}
              alt=""
              fill
              className="w-full h-full object-cover object-center transition duration-300 group-hover:scale-105"
              loading={eager ? 'eager' : 'lazy'}
              fetchPriority={highPriority ? 'high' : undefined}
              sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
            />
          ) : (
            <div className="h-full w-full bg-surface-alt flex items-center justify-center">
              <span className="text-text-muted">No image</span>
            </div>
          )}
        </div>
        <div className="mt-4">
          <p className="text-xl font-bold text-center cursor-pointer hover:text-primary transition-colors duration-200">
            {name}
          </p>
        </div>
      </Link>
      <div className="mt-2 text-center">
        {onSale ? (
          <div className="flex items-center justify-center gap-2">
            <span className="text-xl font-bold text-error">
              {formattedSalePrice}
            </span>
            <span className="text-lg text-text-muted line-through">
              {formattedRegularPrice}
            </span>
          </div>
        ) : (
          <span className="text-lg text-text">{formattedPrice}</span>
        )}
      </div>
      <StockLabel stockStatus={stockStatus} stockQuantity={stockQuantity} />
    </div>
  );
};

export default ProductCard;
