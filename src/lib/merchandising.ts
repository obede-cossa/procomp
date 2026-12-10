// Server-maintained lists of confirmed best sellers and items with nationwide free delivery.
function refs(value?: string) {
  return new Set((value ?? "").split(",").map(ref => ref.trim().toUpperCase()).filter(Boolean));
}

const bestSellers = refs(process.env.SHOP_BEST_SELLER_REFS);
const freeDelivery = refs(process.env.SHOP_FREE_DELIVERY_REFS);
const christmasDelivery = refs(process.env.SHOP_CHRISTMAS_DELIVERY_REFS);

export const isBestSeller = (ref: string) => bestSellers.has(ref.toUpperCase());
export const shipsFree = (ref: string) => freeDelivery.has(ref.toUpperCase());
export const deliversBeforeChristmas = (ref: string) => christmasDelivery.has(ref.toUpperCase());

