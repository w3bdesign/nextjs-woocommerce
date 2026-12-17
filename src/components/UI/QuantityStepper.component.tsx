interface IQuantityStepperProps {
  value: number;
  /** Called with the new quantity, always between 1 and `max`. */
  onChange: (quantity: number) => void;
  /** Product name, used in the accessible labels. */
  name: string;
  /** Highest allowed quantity, e.g. the stock. No limit when left out. */
  max?: number;
  disabled?: boolean;
}

const buttonClasses =
  'flex h-full w-10 items-center justify-center text-lg text-text transition-colors hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-40';

/**
 * − / number / + control for a quantity of at least 1.
 * Used on the product page and for each cart line.
 */
const QuantityStepper = ({
  value,
  onChange,
  name,
  max,
  disabled = false,
}: IQuantityStepperProps) => {
  const clamp = (quantity: number) =>
    max === undefined ? quantity : Math.min(quantity, max);

  return (
    <div className="inline-flex h-10 items-center overflow-hidden rounded-md border border-border">
      <button
        type="button"
        className={buttonClasses}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= 1}
        aria-label={`Reduser antall ${name}`}
      >
        −
      </button>
      <input
        type="number"
        min="1"
        max={max}
        inputMode="numeric"
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const rawValue = event.target.value.trim();
          // An emptied or invalid field falls back to 1 rather than 0
          if (!/^\d+$/.test(rawValue)) {
            onChange(1);
            return;
          }
          const quantity = Number.parseInt(rawValue, 10);
          onChange(clamp(Number.isSafeInteger(quantity) && quantity >= 1 ? quantity : 1));
        }}
        className="h-full w-12 border-x border-border bg-transparent text-center text-sm text-text focus:outline-hidden focus:ring-2 focus:ring-inset focus:ring-primary [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        aria-label={`Antall ${name}`}
      />
      <button
        type="button"
        className={buttonClasses}
        onClick={() => onChange(value + 1)}
        disabled={disabled || (max !== undefined && value >= max)}
        aria-label={`Øk antall ${name}`}
      >
        +
      </button>
    </div>
  );
};

export default QuantityStepper;
