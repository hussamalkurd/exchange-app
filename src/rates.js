import { useEffect, useState } from 'react'
import defaultManual from './data/default-rates.js'
import { quoteProblem } from './data/rate-rules.js'

export const CURRENCIES = {
  ILS: { flag: '🇮🇱', name: 'الشيكل', tab: 'الشيكل' },
  USD: { flag: '🇺🇸', name: 'الدولار الأمريكي', tab: 'الدولار' },
  JOD: { flag: '🇯🇴', name: 'الدينار الأردني', tab: 'الدينار' },
  EGP: { flag: '🇪🇬', name: 'الجنيه المصري', tab: 'الجنيه المصري' },
  EUR: { flag: '🇪🇺', name: 'اليورو', tab: 'اليورو' },
}
export const CODES = Object.keys(CURRENCIES)
// The pairs the company prices, as [currency, priced in]. The site and /admin show exactly these rows.
export const PAIRS = [['USD', 'ILS'], ['JOD', 'ILS'], ['USD', 'EGP'], ['EUR', 'USD']]
export const BASES = [...new Set(PAIRS.map(([, base]) => base))]
const isPair = (base, code) => PAIRS.some(([c, b]) => c === code && b === base)

/**
 * Company buy/sell quote for 1 `code` priced in `base`, or undefined.
 * Quotes that break the sanity rules (e.g. a typo like 325 instead of 3.25) are hidden from customers.
 */
export function manualQuote(manual, base, code, official) {
  if (!isPair(base, code)) return undefined // older saved prices for other pairs are ignored
  // A price saved the other way round (e.g. pound in dollars) is flipped: our buy = 1 / their sell.
  const flip = manual?.bases?.[code]?.find((r) => r.code === base)
  const q = manual?.bases?.[base]?.find((r) => r.code === code)
    ?? (flip && { code, buy: round(1 / flip.sell), sell: round(1 / flip.buy) })
  return q && !quoteProblem(q.buy, q.sell, officialRate(official, base, code)) ? q : undefined
}

const round = (n) => Number(n.toFixed(n >= 10 ? 2 : n >= 1 ? 3 : n >= 0.1 ? 4 : 5))

/** Official cross rate: price of 1 `code` in `base`, or undefined if unknown. */
export function officialRate(official, base, code) {
  const a = official?.ils?.[code]
  const b = official?.ils?.[base]
  return a && b ? a / b : undefined
}

/**
 * Convert `amount` of `from` into `to`.
 * Prefers the company's own quote (we buy `from` at our buy rate, or sell `to` at our sell rate),
 * and falls back to the official central bank rate.
 */
export function convert(manual, official, amount, from, to) {
  if (from === to) return { value: amount, rate: 1, source: 'same' }
  const weBuy = manualQuote(manual, to, from, official)
  if (weBuy) return { value: amount * weBuy.buy, rate: weBuy.buy, source: 'manual' }
  const weSell = manualQuote(manual, from, to, official)
  if (weSell) return { value: amount / weSell.sell, rate: 1 / weSell.sell, source: 'manual' }
  const rate = officialRate(official, to, from)
  if (rate) return { value: amount * rate, rate, source: 'official' }
  return { value: undefined, rate: undefined, source: 'none' }
}

/** Company rates saved from the admin page. Starts with the bundled copy, then loads the live one. */
export function useManualRates() {
  const [rates, setRates] = useState(defaultManual)
  useEffect(() => {
    let alive = true
    fetch('/api/rates')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((data) => alive && data?.bases && setRates(data))
      .catch(() => {})
    return () => { alive = false }
  }, [])
  return rates
}

/** Fetches the official rates once per page load. */
export function useOfficialRates() {
  const [state, setState] = useState({ status: 'loading' })
  useEffect(() => {
    let alive = true
    fetch('/api/official-rates')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((data) => alive && setState({ status: 'ready', ...data }))
      .catch(() => alive && setState({ status: 'error' }))
    return () => { alive = false }
  }, [])
  return state
}

const fmtCache = {}
/** Formats a rate with enough precision for small values (e.g. 0.0185). */
export function formatRate(n) {
  if (n === undefined) return '—'
  const digits = n >= 100 ? 2 : n >= 1 ? 3 : n >= 0.1 ? 4 : 5
  fmtCache[digits] ??= new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: digits })
  return fmtCache[digits].format(n)
}
