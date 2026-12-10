'use client';

// Imports
import { useMemo, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';

// Utils
import { filteredVariantPrice } from '@/utils/functions/functions';
import { formatPrice } from '@/utils/functions/price';

// Components
import AddToCart from '@/components/Product/AddToCart.component';
import QuantityStepper from '@/components/UI/QuantityStepper.component';

// Types
import type { ISingleProductProps, ISingleProduct } from '@/types/product';

const PLACEHOLDER_FALLBACK = 'https://via.placeholder.com/600';

const noopSubscribe = () => () => {};

/** `false` during SSR and hydration, `true` afterwards — without setState in an effect. */
const useIsClient = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

/** Parse only on the client so the server and hydration render both stay empty. */
const useStrippedDescription = (html: string): string | null => {
  const isClient = useIsClient();

  return useMemo(
    () =>
      isClient
        ? new DOMParser().parseFromString(html, 'text/html').body.textContent
        : null,
    [html, isClient],
  );
};

/** Resolve the product image source URL */
const getImageSrc = (image: ISingleProduct['image']): string =>
  image?.sourceUrl ||
  process.env.NEXT_PUBLIC_PLACEHOLDER_LARGE_IMAGE_URL ||
  PLACEHOLDER_FALLBACK;

/** Get the current sale price based on whether the product has variations */
const getCurrentSalePrice = (
  hasVariations: boolean,
  price: string,
  salePrice: string | undefined,
): string | undefined =>
  hasVariations ? filteredVariantPrice(price, '') : salePrice;

/** Get the original (regular) price based on whether the product has variations */
const getOriginalSalePrice = (
  hasVariations: boolean,
  price: string,
  regularPrice: string | undefined,
): string | undefined =>
  hasVariations ? filteredVariantPrice(price, 'right') : regularPrice;

// --- Sub-components ---

const ProductImage = ({
  image,
  alt,
}: {
  image: ISingleProduct['image'];
  alt: string;
}) => (
  <div className="mb-6 md:mb-0 group">
    <div className="max-w-xl mx-auto aspect-[3/4] relative overflow-hidden bg-surface-alt">
      <Image
        id="product-image"
        src={getImageSrc(image)}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, 672px"
        className="object-cover object-center transition duration-300 group-hover:scale-105"
      />
    </div>
  </div>
);

const PriceDisplay = ({
  onSale,
  hasVariations,
  price,
  salePrice,
  regularPrice,
}: {
  onSale: boolean;
  hasVariations: boolean;
  price: string;
  salePrice: string | undefined;
  regularPrice: string | undefined;
}) => {
  if (!onSale) {
    return <p className="text-xl font-bold text-text">{price}</p>;
  }

  const currentPrice = getCurrentSalePrice(hasVariations, price, salePrice);
  const originalPrice = getOriginalSalePrice(hasVariations, price, regularPrice);

  return (
    <div className="flex flex-col md:flex-row items-center md:items-start gap-2">
      <p className="text-xl font-bold text-error">{currentPrice}</p>
      <p className="text-xl text-text-light line-through">{originalPrice}</p>
    </div>
  );
};

const StockStatus = ({ quantity }: { quantity: number }) => (
  <div className="mb-6 mx-auto md:mx-0">
    <div className="p-2 bg-green-50 border border-success rounded-lg max-w-56">
      <p className="text-lg text-success font-semibold text-center md:text-left">
        {quantity} på lager
      </p>
    </div>
  </div>
);

const VariationSelector = ({
  variations,
  onSelect,
}: {
  variations: NonNullable<ISingleProduct['variations']>;
  onSelect: (id: number) => void;
}) => (
  <div className="mb-6 mx-auto md:mx-0 w-full max-w-56">
    <label
      htmlFor="variant"
      className="block text-lg font-medium mb-2 text-center md:text-left"
    >
      Varianter
    </label>
    <select
      id="variant"
      name="variant"
      className="w-full px-4 py-2 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
      onChange={(e) => onSelect(Number(e.target.value))}
    >
      {variations.nodes.map(({ id, name, databaseId, stockQuantity }) => (
        <option key={id} value={databaseId}>
          {name.split('- ').pop()} - ({stockQuantity} på lager)
        </option>
      ))}
    </select>
  </div>
);

// --- Product Details ---

const ProductDetails = ({
  product,
  hasVariations,
  price,
  salePrice,
  regularPrice,
  descriptionText,
  selectedVariation,
  onSelectVariation,
  quantity,
  onQuantityChange,
}: {
  product: ISingleProduct;
  hasVariations: boolean;
  /** Always a string: `formatPrice` returns 'N/A' for missing prices. */
  price: string;
  salePrice: string | undefined;
  regularPrice: string | undefined;
  descriptionText: string | null;
  selectedVariation: number | undefined;
  onSelectVariation: (id: number) => void;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}) => {
  const resolvedVariationId = hasVariations ? selectedVariation : void 0;
  // Stock of what would be bought; no limit when WooCommerce does not track it
  const stock = hasVariations
    ? product.variations?.nodes.find(
        ({ databaseId }) => databaseId === resolvedVariationId,
      )?.stockQuantity
    : product.stockQuantity;
  const maxQuantity = stock && stock > 0 ? stock : undefined;
  const clampedQuantity =
    maxQuantity === undefined ? quantity : Math.min(quantity, maxQuantity);

  return (
    <div className="flex flex-col">
      <h1 className="text-2xl md:text-3xl font-light text-center md:text-left mb-4 text-text">
        {product.name}
      </h1>

      <div className="text-center md:text-left mb-6">
        <PriceDisplay
          onSale={product.onSale}
          hasVariations={hasVariations}
          price={price}
          salePrice={salePrice}
          regularPrice={regularPrice}
        />
      </div>

      <p className="text-lg mb-6 text-center md:text-left text-text-muted">
        {descriptionText}
      </p>

      {Boolean(product.stockQuantity) && (
        <StockStatus quantity={product.stockQuantity} />
      )}

      {product.variations && (
        <VariationSelector
          variations={product.variations}
          onSelect={onSelectVariation}
        />
      )}

      <div className="w-full mx-auto md:mx-0 max-w-56 flex items-center gap-3">
        <QuantityStepper
          value={clampedQuantity}
          onChange={onQuantityChange}
          name={product.name}
          max={maxQuantity}
        />
        <div className="flex-1">
          <AddToCart
            product={product}
            variationId={resolvedVariationId}
            quantity={clampedQuantity}
            fullWidth={true}
          />
        </div>
      </div>
    </div>
  );
};

// --- Main Component ---

const SingleProduct = ({ product }: ISingleProductProps) => {
  // Track user-selected variation separately; defaults to first variation from the prop
  const defaultVariationId = product.variations?.nodes[0]?.databaseId;
  const [userSelectedVariation, setUserSelectedVariation] = useState<
    number | undefined
  >(undefined);

  // When the product prop changes, the default updates automatically.
  // Use the user's explicit selection if available, otherwise fall back to the prop-derived default.
  const selectedVariation = userSelectedVariation ?? defaultVariationId;

  // Reset user selection when the product changes (new product = new default)
  const productId = product.databaseId;
  const [quantity, setQuantity] = useState(1);
  const [prevProductId, setPrevProductId] = useState(productId);
  if (productId !== prevProductId) {
    setPrevProductId(productId);
    setUserSelectedVariation(undefined);
    setQuantity(1);
  }

  const price = formatPrice(product.price);
  const regularPrice = formatPrice(product.regularPrice);
  const salePrice = formatPrice(product.salePrice);
  const descriptionText = useStrippedDescription(product.description);
  const hasVariations = Boolean(product.variations);

  return (
    <section className="bg-surface mb-32 md:mb-12">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:grid md:grid-cols-2 md:gap-8">
          <ProductImage image={product.image} alt={product.name} />
          <ProductDetails
            product={product}
            hasVariations={hasVariations}
            price={price}
            salePrice={salePrice}
            regularPrice={regularPrice}
            descriptionText={descriptionText}
            selectedVariation={selectedVariation}
            onSelectVariation={setUserSelectedVariation}
            quantity={quantity}
            onQuantityChange={setQuantity}
          />
        </div>
      </div>
    </section>
  );
};

export default SingleProduct;
