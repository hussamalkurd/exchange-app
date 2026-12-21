import { useEffect, useState } from 'react'
import manual from './data/manual-rates.json'

export const CURRENCIES = {
  ILS: { flag: '🇮🇱', name: 'الشيكل', tab: 'الشيكل' },
  USD: { flag: '🇺🇸', name: 'الدولار الأمريكي', tab: 'الدولار' },
  JOD: { flag: '🇯🇴', name: 'الدينار الأردني', tab: 'الدينار' },
  EGP: { flag: '🇪🇬', name: 'الجنيه المصري', tab: 'الجنيه المصري' },
  EUR: { flag: '🇪🇺', name: 'اليورو' },
  GBP: { flag: '🇬🇧', name: 'الجنيه الإسترليني' },
  SAR: { flag: '🇸🇦', name: 'الريال السعودي' },
  AED: { flag: '🇦🇪', name: 'الدرهم الإماراتي' },
}
export const CODES = Object.keys(CURRENCIES)
export const BASES = Object.keys(manual.bases).filter((c) => CURRENCIES[c])
export const MANUAL = manual

/** Company buy/sell quote for 1 `code` priced in `base`, or undefined. */
export function manualQuote(base, code) {
  return manual.bases[base]?.find((r) => r.code === code)
}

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
export function convert(official, amount, from, to) {
  if (from === to) return { value: amount, rate: 1, source: 'same' }
  const weBuy = manualQuote(to, from)
  if (weBuy) return { value: amount * weBuy.buy, rate: weBuy.buy, source: 'manual' }
  const weSell = manualQuote(from, to)
  if (weSell) return { value: amount / weSell.sell, rate: 1 / weSell.sell, source: 'manual' }
  const rate = officialRate(official, to, from)
  if (rate) return { value: amount * rate, rate, source: 'official' }
  return { value: undefined, rate: undefined, source: 'none' }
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
