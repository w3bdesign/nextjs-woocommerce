/*eslint complexity: ["error", 20]*/
import Link from 'next/link';
import Image from 'next/image';

import StockLabel from '@/components/Product/StockLabel.component';
import { filteredVariantPrice } from '@/utils/functions/functions';
import { formatPrice } from '@/utils/functions/price';

import type { IDisplayProduct } from '@/types/product';

interface IDisplayProductsProps {
  products: IDisplayProduct[];
}

/**
 * Displays all of the products as long as length is defined.
 * Does a map() over the props array and uses product slug for unique key values.
 * @function DisplayProducts
 * @param {IDisplayProductsProps} products Products to render
 * @returns {JSX.Element} - Rendered component
 */

const DisplayProducts = ({ products }: IDisplayProductsProps) => (
  <section className="container mx-auto bg-surface py-12 px-4 md:px-6 xl:px-8">
    <div
      id="product-container"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
    >
      {products ? (
        products.map(
          ({
            name,
            price,
            regularPrice,
            salePrice,
            onSale,
            slug,
            image,
            variations,
            stockStatus,
            stockQuantity,
          }) => {
            price = formatPrice(price);
            regularPrice = formatPrice(regularPrice);
            salePrice = formatPrice(salePrice);

            return (
              <div key={slug} className="group">
                <Link href={`/produkt/${encodeURIComponent(slug)}`}>
                  <div className="aspect-[3/4] relative overflow-hidden bg-surface-alt">
                    {image ? (
                      <Image
                        className="object-cover object-center transition duration-300 group-hover:scale-105"
                        alt={name}
                        src={
                          image.sourceUrl ||
                          process.env.NEXT_PUBLIC_PLACEHOLDER_SMALL_IMAGE_URL ||
                          ''
                        }
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      />
                    ) : (
                      <Image
                        className="object-cover object-center transition duration-300 group-hover:scale-105"
                        alt={name}
                        src={
                          process.env.NEXT_PUBLIC_PLACEHOLDER_SMALL_IMAGE_URL ||
                          ''
                        }
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      />
                    )}
                  </div>
                </Link>
                <Link href={`/produkt/${encodeURIComponent(slug)}`}>
                  <span>
                    <div className="mt-4">
                      <p className="text-xl font-bold text-center cursor-pointer hover:text-primary transition-colors duration-200">
                        {name}
                      </p>
                    </div>
                  </span>
                </Link>
                <div className="mt-2 text-center">
                  {onSale ? (
                    <div className="flex justify-center items-center gap-2">
                      <span className="text-xl font-bold text-error">
                        {variations && filteredVariantPrice(price, '')}
                        {!variations && salePrice}
                      </span>
                      <span className="text-lg text-text-muted line-through">
                        {variations && filteredVariantPrice(price, 'right')}
                        {!variations && regularPrice}
                      </span>
                    </div>
                  ) : (
                    <span className="text-lg text-text">{price}</span>
                  )}
                </div>
                <StockLabel stockStatus={stockStatus} stockQuantity={stockQuantity} />
              </div>
            );
          },
        )
      ) : (
        <div className="mx-auto text-xl font-bold text-center text-text no-underline uppercase">
          Ingen produkter funnet
        </div>
      )}
    </div>
  </section>
);

export default DisplayProducts;
