// The store sells in Jordanian dinars. JOD normally shows 3 decimals (fils);
// 2 are enough here and easier to read.
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "JOD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// 319 -> "JOD 319.00"
export const formatPrice = (value) => currency.format(value ?? 0);

// Delivery: 3 JOD, free from 100 JOD of items. Same rule as the backend
// (orderController), which is what really charges it.
export const FREE_DELIVERY_FROM = 100;
export const DELIVERY_FEE = 3;
export const deliveryFeeFor = (itemsTotal) => (itemsTotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE);
