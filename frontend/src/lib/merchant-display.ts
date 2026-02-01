/**
 * Shared merchant display names and helper for showing merchant name everywhere (Signal Feed, etc.)
 */

export const MERCHANT_DISPLAY_NAMES: string[] = [
  'Acme Commerce', 'Bella Boutique', 'TechGear Store', 'Urban Fashion Co', 'Green Valley Shop',
  'Prime Electronics', 'Style Hub', 'QuickCart Retail', 'Global Merchants', 'NextGen Store',
  'Fashion Forward', 'Home & Living', 'SportMax', 'Beauty Lane', 'Gadget World',
  'Artisan Market', 'Fresh Foods Co', 'Pet Paradise', 'Book Nook', 'Garden Supply',
];

function looksLikeId(s: string): boolean {
  return /^MERCH[_\-]?\d*$/i.test(s) || /^merch[-_]?\w*$/i.test(s);
}

/**
 * Returns a human-readable merchant name. Uses merchantName if it's not an ID; otherwise
 * picks a stable name from the pool based on merchantId hash.
 */
export function getMerchantDisplayName(merchantId?: string, merchantName?: string): string | null {
  if (!merchantId && !merchantName) return null;
  if (merchantName && !looksLikeId(merchantName)) return merchantName;
  if (merchantId && looksLikeId(merchantId)) {
    const hash = merchantId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return MERCHANT_DISPLAY_NAMES[hash % MERCHANT_DISPLAY_NAMES.length];
  }
  return merchantName ?? merchantId ?? null;
}
