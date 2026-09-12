import type { DualPrice, Discount } from '@/types/entities';

/**
 * Shared dual-currency pricing helpers. ETB and USD are always independently
 * authored — nothing here ever derives one currency from the other.
 */

export function isFreePrice(price: DualPrice): boolean {
  return price.etb === 0 && price.usd === 0;
}

export function formatDualPrice(price: DualPrice): string {
  return `ETB ${price.etb.toLocaleString()} · $${price.usd.toFixed(2)}`;
}

/** Applies a discount's independent per-currency reduction — never a cross-currency calculation. */
export function applyDiscount(price: DualPrice, discount: Discount | undefined): DualPrice {
  if (!discount) return price;
  if (discount.kind === 'percentage' && discount.percentValue != null) {
    const factor = 1 - discount.percentValue / 100;
    return {
      etb: Math.max(0, Math.round(price.etb * factor)),
      usd: Math.max(0, Math.round(price.usd * factor * 100) / 100),
    };
  }
  if (discount.kind === 'fixed' && discount.fixedValue) {
    return {
      etb: Math.max(0, price.etb - discount.fixedValue.etb),
      usd: Math.max(0, Math.round((price.usd - discount.fixedValue.usd) * 100) / 100),
    };
  }
  return price;
}
