'use client';

import { Product } from '@/types/product';
import { useProductFilters } from '@/hooks/useProductFilters';
import ProductCard from '@/components/Product/ProductCard.component';
import ProductFilters from '@/components/Product/ProductFilters.component';

/** Cards in the first row of the widest grid, loaded without waiting for a scroll. */
const EAGER_CARDS = 3;

interface ProductListProps {
  products: Product[];
  title: string;
}

const ProductList = ({ products, title }: ProductListProps) => {
  const {
    sortBy,
    setSortBy,
    selectedSizes,
    setSelectedSizes,
    selectedColors,
    setSelectedColors,
    priceRange,
    setPriceRange,
    productTypes,
    toggleProductType,
    resetFilters,
    filterProducts,
  } = useProductFilters(products);

  const filteredProducts = filterProducts(products);

  return (
    <div className="flex flex-col md:flex-row gap-8">
      <ProductFilters
        selectedSizes={selectedSizes}
        setSelectedSizes={setSelectedSizes}
        selectedColors={selectedColors}
        setSelectedColors={setSelectedColors}
        priceRange={priceRange}
        setPriceRange={setPriceRange}
        productTypes={productTypes}
        toggleProductType={toggleProductType}
        products={products}
        resetFilters={resetFilters}
      />

      {/* Main Content */}
      <div className="flex-1">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-medium text-center sm:text-left text-text">
            {title}{' '}
            <span className="text-text-muted">({filteredProducts.length})</span>
          </h2>
          <output aria-live="polite" className="sr-only">
            {`Viser ${filteredProducts.length} av ${products.length} produkter`}
          </output>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 sm:gap-4">
            <label
              htmlFor="sort-select"
              className="text-sm font-medium text-text"
            >
              Sortering:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="min-w-[140px] border border-border rounded-md px-3 py-1.5 text-sm bg-surface text-text focus:ring-2 focus:ring-primary focus:border-primary"
            >
              <option value="popular">Populær</option>
              <option value="price-low">Pris: Lav til Høy</option>
              <option value="price-high">Pris: Høy til Lav</option>
              <option value="newest">Nyeste</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProducts.map((product: Product, index) => (
            <ProductCard
              key={product.databaseId}
              name={product.name}
              price={product.price}
              regularPrice={product.regularPrice}
              salePrice={product.salePrice}
              onSale={product.onSale}
              slug={product.slug}
              image={product.image}
              stockStatus={product.stockStatus}
              stockQuantity={product.stockQuantity}
              eager={index < EAGER_CARDS}
              highPriority={index === 0}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductList;
