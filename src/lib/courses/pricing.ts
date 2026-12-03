import { formatCurrency } from '@/lib/utils';

export type PricingStatus = 'free' | 'paid' | 'discounted' | 'invalid';

export interface CoursePricingInput {
  price?: number | string | null;
  offer_price?: number | string | null;
  is_free?: boolean | number | null;
  currency?: string | null;
  pricing_status?: PricingStatus | string | null;
  has_offer?: boolean | null;
  discount_percentage?: number | null;
  pricing?: {
    price?: number | string | null;
    offer_price?: number | string | null;
    is_free?: boolean | number | null;
    currency?: string | null;
    pricing_status?: PricingStatus | string | null;
  } | null;
}

export interface CoursePricingResolution {
  status: PricingStatus;
  isFree: boolean;
  hasOffer: boolean;
  originalPrice: number | null;
  effectivePrice: number | null;
  offerPrice: number | null;
  discountPercentage: number;
  currency: string;
  displayLabel: string;
  isAvailableForPurchase: boolean;
}

function parseFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Authoritative client-side pricing resolver matching backend `normalizeCoursePricing`.
 * Never converts missing/null prices on paid courses into 0 / FREE.
 */
export function resolveCoursePricing(input?: CoursePricingInput | null): CoursePricingResolution {
  const source = input?.pricing ? { ...input, ...input.pricing } : input || {};
  const currency = typeof source.currency === 'string' && source.currency.trim()
    ? source.currency.trim().toUpperCase()
    : 'INR';

  const explicitFree = source.is_free === true || source.is_free === 1;
  const rawPrice = parseFiniteNumber(source.price);
  const rawOfferPrice = parseFiniteNumber(source.offer_price);

  if (explicitFree || (rawPrice !== null && rawPrice === 0)) {
    return {
      status: 'free',
      isFree: true,
      hasOffer: false,
      originalPrice: 0,
      effectivePrice: 0,
      offerPrice: null,
      discountPercentage: 0,
      currency,
      displayLabel: 'FREE',
      isAvailableForPurchase: true,
    };
  }

  if (rawPrice === null || rawPrice < 0) {
    return {
      status: 'invalid',
      isFree: false,
      hasOffer: false,
      originalPrice: null,
      effectivePrice: null,
      offerPrice: null,
      discountPercentage: 0,
      currency,
      displayLabel: 'Price Unavailable',
      isAvailableForPurchase: false,
    };
  }

  const hasValidOffer =
    rawOfferPrice !== null &&
    rawOfferPrice >= 0 &&
    rawOfferPrice < rawPrice;

  if (hasValidOffer && rawOfferPrice !== null) {
    const discountPercentage = Math.max(
      1,
      Math.round(((rawPrice - rawOfferPrice) / rawPrice) * 100)
    );
    return {
      status: 'discounted',
      isFree: false,
      hasOffer: true,
      originalPrice: rawPrice,
      effectivePrice: rawOfferPrice,
      offerPrice: rawOfferPrice,
      discountPercentage,
      currency,
      displayLabel: formatCurrency(rawOfferPrice, currency),
      isAvailableForPurchase: true,
    };
  }

  return {
    status: 'paid',
    isFree: false,
    hasOffer: false,
    originalPrice: rawPrice,
    effectivePrice: rawPrice,
    offerPrice: null,
    discountPercentage: 0,
    currency,
    displayLabel: formatCurrency(rawPrice, currency),
    isAvailableForPurchase: true,
  };
}
