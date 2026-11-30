/**
 * Sku rules. Every content entry's file is named by its sku, so the sku is its
 * id too: what site URLs and cross-collection links (projects → products) use.
 *
 * The admin frontend keeps a copy of these rules in its own src/lib/skus.ts.
 */

/** The field holding an entry's sku. */
export const SKU_FIELD = 'sku'

/** Lowercase letters, numbers and dashes. Also keeps filenames boring and safe. */
export const SKU_PATTERN = /^[a-z0-9-]+$/

/** Shown next to the sku field when one breaks the pattern. */
export const SKU_RULE = 'can only use lowercase letters, numbers and dashes'

export const isValidSku = (value: unknown): value is string =>
  typeof value === 'string' && SKU_PATTERN.test(value)

/** The sku an entry's data gives it, if any. */
export const skuOf = (data: Record<string, unknown>): string | undefined => {
  const value = data[SKU_FIELD]
  return typeof value === 'string' ? value : undefined
}
