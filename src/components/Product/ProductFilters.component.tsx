import { Dispatch, SetStateAction } from 'react';
import { Product, ProductType } from '@/types/product';
import { formatPrice } from '@/utils/functions/price';

import Button from '@/components/UI/Button.component';
import Checkbox from '@/components/UI/Checkbox.component';
import RangeSlider from '@/components/UI/RangeSlider.component';

interface ProductFiltersProps {
  selectedSizes: string[];
  setSelectedSizes: Dispatch<SetStateAction<string[]>>;
  selectedColors: string[];
  setSelectedColors: Dispatch<SetStateAction<string[]>>;
  priceRange: [number, number];
  setPriceRange: Dispatch<SetStateAction<[number, number]>>;
  productTypes: ProductType[];
  toggleProductType: (id: string) => void;
  products: Product[];
  resetFilters: () => void;
}

const ProductFilters = ({
  selectedSizes,
  setSelectedSizes,
  selectedColors,
  setSelectedColors,
  priceRange,
  setPriceRange,
  productTypes,
  toggleProductType,
  products,
  resetFilters,
}: ProductFiltersProps) => {
  // Get unique sizes from all products
  const sizes = Array.from(
    new Set(
      products.flatMap(
        (product: Product) =>
          product.allPaSizes?.nodes.map(
            (node: { name: string }) => node.name,
          ) || [],
      ),
    ),
  ).sort((a, b) => a.localeCompare(b));

  // Get unique colors from all products - combined iteration for performance
  const availableColors: Array<{ name: string; slug: string }> = [];
  const seenSlugs = new Set<string>();

  for (const product of products) {
    const colorNodes = product.allPaColors?.nodes || [];
    for (const color of colorNodes) {
      if (!seenSlugs.has(color.slug)) {
        seenSlugs.add(color.slug);
        availableColors.push(color);
      }
    }
  }

  availableColors.sort((a, b) => a.name.localeCompare(b.name));

  const colors = availableColors.map((color) => ({
    name: color.name,
    class: `bg-${color.slug}-500`,
  }));

  const selectedSizeSet = new Set(selectedSizes);
  const selectedColorSet = new Set(selectedColors);

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  };

  const toggleColor = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color],
    );
  };

  return (
    <div className="w-full md:w-64 shrink-0">
      <div className="bg-surface px-8 pb-8 sm:px-6 sm:pb-6 rounded-lg shadow-sm">
        <fieldset className="mb-8">
          <legend className="font-semibold mb-4 text-text">PRODUKT TYPE</legend>
          <div className="space-y-2">
            {productTypes.map((type) => (
              <Checkbox
                key={type.id}
                id={type.id}
                label={type.name}
                checked={type.checked}
                onChange={() => toggleProductType(type.id)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="mb-8">
          <legend className="font-semibold mb-4 text-text">PRIS</legend>
          <RangeSlider
            id="price-range"
            label="Pris"
            min={0}
            max={1000}
            value={priceRange[1]}
            startValue={priceRange[0]}
            onChange={(value) => setPriceRange([priceRange[0], value])}
            formatValue={formatPrice}
          />
        </fieldset>

        {sizes.length > 0 && (
          <fieldset className="mb-8">
            <legend className="font-semibold mb-4 text-text">STØRRELSE</legend>
            <div className="grid grid-cols-3 gap-2">
              {sizes.map((size) => (
                <Button
                  key={size}
                  handleButtonClick={() => toggleSize(size)}
                  variant="filter"
                  selected={selectedSizeSet.has(size)}
                  pressed={selectedSizeSet.has(size)}
                >
                  {size}
                </Button>
              ))}
            </div>
          </fieldset>
        )}

        {colors.length > 0 && (
          <fieldset className="mb-8">
            <legend className="font-semibold mb-4 text-text">FARGE</legend>
            <div className="grid grid-cols-3 gap-2">
              {colors.map((color) => (
                <button
                  type="button"
                  key={color.name}
                  onClick={() => toggleColor(color.name)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs ${
                    color.class
                  } ${
                    selectedColorSet.has(color.name)
                      ? 'ring-2 ring-offset-2 ring-primary'
                      : ''
                  }`}
                  title={color.name}
                  aria-pressed={selectedColorSet.has(color.name)}
                  aria-label={`Filtrer etter farge: ${color.name}`}
                />
              ))}
            </div>
          </fieldset>
        )}

        <Button handleButtonClick={resetFilters} variant="reset">
          Resett filter
        </Button>
      </div>
    </div>
  );
};

export default ProductFilters;
