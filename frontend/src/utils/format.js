// JOD has 3 decimals, we show 2
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "JOD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatPrice = (value) => currency.format(value ?? 0);

// same as orderController in the backend
export const FREE_DELIVERY_FROM = 100;
export const DELIVERY_FEE = 3;
export const deliveryFeeFor = (itemsTotal) => (itemsTotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE);
