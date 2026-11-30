/**
 * Sku rules. Every content entry's file is named by its sku, so the sku is its
 * id too: what site URLs and links (projects → products) use.
 *
 * Mirrors the backend's src/lib/skus.ts, which has the final say.
 */

/** The field holding an entry's sku. */
export const SKU_FIELD = 'sku'

/** Lowercase letters, numbers and dashes. */
export const SKU_PATTERN = /^[a-z0-9-]+$/

/** Shown next to the sku field when one breaks the pattern. */
export const SKU_RULE = 'can only use lowercase letters, numbers and dashes'

/** Shown under the sku field. */
export const SKU_HINT = 'Lowercase letters, numbers and dashes. Also its web address.'

export const isValidSku = (value: unknown): value is string =>
  typeof value === 'string' && SKU_PATTERN.test(value)

/** "Columbia City Market!" → "columbia-city-market" */
export const toSku = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
