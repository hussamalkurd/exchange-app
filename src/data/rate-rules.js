// Sanity rules for the company's buy/sell rates. Shared by the site, the admin page and the API.

/** Highest allowed distance between our rate and the official rate (0.3 = 30%). */
export const MAX_DEVIATION = 0.3

/**
 * Returns an Arabic description of what's wrong with a buy/sell pair, or null if it looks fine.
 * `official` is the official price of the same pair, or undefined when it isn't known.
 */
export function quoteProblem(buy, sell, official) {
  if (sell < buy) return 'سعر البيع أقل من سعر الشراء'
  if (official > 0) {
    const off = (v) => Math.abs(v / official - 1) > MAX_DEVIATION
    if (off(buy) || off(sell)) return `السعر بعيد أكثر من ${MAX_DEVIATION * 100}٪ عن السعر الرسمي (${Number(official.toPrecision(4))})`
  }
  return null
}
