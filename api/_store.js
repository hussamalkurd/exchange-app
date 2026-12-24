// Storage and validation for the company's manual buy/sell rates.
// Uses Upstash Redis over its REST API (connected through Vercel Storage).
// Without Redis env vars (local dev), falls back to an in-memory copy.

import { createHash, timingSafeEqual } from 'node:crypto'
import defaults from '../src/data/default-rates.js'
import { quoteProblem } from '../src/data/rate-rules.js'
import { getOfficialRates } from './_boi.js'

const KEY = 'dollar-top:manual-rates'
const BASES = ['ILS', 'JOD', 'EGP', 'USD', 'EUR']
const CODES = ['ILS', 'USD', 'JOD', 'EGP', 'EUR']
const MAX_LOGIN_FAILURES = 10
const LOCKOUT_SECONDS = 15 * 60

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
export const hasStorage = Boolean(REDIS_URL && REDIS_TOKEN)

const memory = new Map() // local dev only

async function redis(...command) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(8000),
  })
  const data = await res.json()
  if (!res.ok || data.error) throw new Error(`Redis: ${data.error || res.status}`)
  return data.result
}

/** Reads a JSON document from Redis (or memory in dev), falling back to `fallback`. */
export async function loadDoc(key, fallback) {
  if (!hasStorage) return memory.get(key) ?? fallback
  const raw = await redis('GET', key)
  return raw ? JSON.parse(raw) : fallback
}

export async function saveDoc(key, value) {
  if (!hasStorage) { memory.set(key, value); return }
  await redis('SET', key, JSON.stringify(value))
}

export const loadRates = () => loadDoc(KEY, defaults)
export const saveRates = (rates) => saveDoc(KEY, rates)

/** Returns { rates } with a clean copy, or { error } describing the first problem (in Arabic). */
export function validateRates(input) {
  if (!input || typeof input !== 'object' || typeof input.bases !== 'object') return { error: 'بيانات غير صالحة' }
  const bases = {}
  for (const [base, rows] of Object.entries(input.bases)) {
    if (!BASES.includes(base)) return { error: `عملة أساسية غير معروفة: ${base}` }
    if (!Array.isArray(rows)) return { error: `بيانات ${base} غير صالحة` }
    const seen = new Set()
    bases[base] = []
    for (const row of rows) {
      const code = row?.code
      if (!CODES.includes(code) || code === base) return { error: `عملة غير صالحة في ${base}: ${code}` }
      if (seen.has(code)) return { error: `العملة ${code} مكررة في ${base}` }
      seen.add(code)
      const buy = Number(row.buy)
      const sell = Number(row.sell)
      const ok = (n) => Number.isFinite(n) && n > 0 && n < 1e6
      if (!ok(buy) || !ok(sell)) return { error: `سعر غير صالح لـ ${code} مقابل ${base}` }
      bases[base].push({ code, buy, sell })
    }
  }
  return { rates: { demo: Boolean(input.demo), updatedAt: new Date().toISOString(), bases } }
}

const digest = (s) => createHash('sha256').update(String(s)).digest()

/** Checks the admin password with a per-IP lockout. Returns 'ok' | 'wrong' | 'locked' | 'unset'. */
export async function checkPassword(password, ip) {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected) return 'unset'
  const failKey = `dollar-top:login-fail:${ip || 'unknown'}`
  if (hasStorage && Number(await redis('GET', failKey)) >= MAX_LOGIN_FAILURES) return 'locked'
  if (timingSafeEqual(digest(password), digest(expected))) return 'ok'
  if (hasStorage) {
    await redis('INCR', failKey)
    await redis('EXPIRE', failKey, LOCKOUT_SECONDS)
  }
  return 'wrong'
}

export function clientIp(headers) {
  return String(headers['x-forwarded-for'] || '').split(',')[0].trim() || headers['x-real-ip'] || ''
}

/**
 * Checks the admin password for a write request. Returns an error response to send,
 * a success response for `{ checkOnly: true }`, or null when the write may go ahead.
 */
export async function authorize(headers, body) {
  const password = String(headers.authorization || '').replace(/^Bearer\s+/i, '')
  const auth = await checkPassword(password, clientIp(headers))
  if (auth === 'unset') return { status: 503, json: { error: 'لم يتم ضبط كلمة سر لوحة التحكم (ADMIN_PASSWORD) على Vercel' } }
  if (auth === 'locked') return { status: 429, json: { error: 'محاولات كثيرة خاطئة. حاول بعد ربع ساعة' } }
  if (auth !== 'ok') return { status: 401, json: { error: 'كلمة السر غير صحيحة' } }
  if (body?.checkOnly) return { status: 200, json: { ok: true, storage: hasStorage } }
  if (!hasStorage && process.env.VERCEL) return { status: 503, json: { error: 'قاعدة البيانات غير مربوطة بالمشروع على Vercel' } }
  return null
}

/** Framework-neutral handler for /api/rates (GET to read, PUT to save). */
export async function handleRatesRequest({ method, headers, body }) {
  if (method === 'GET') {
    const rates = await loadRates()
    return { status: 200, json: rates, cache: 'public, s-maxage=10, stale-while-revalidate=60' }
  }
  if (method !== 'PUT') return { status: 405, json: { error: 'Method not allowed' } }

  const denied = await authorize(headers, body)
  if (denied) return denied

  const { rates, error } = validateRates(body)
  if (error) return { status: 400, json: { error } }
  const official = await getOfficialRates().catch(() => null) // if the bank is down, only the buy/sell order is checked
  for (const [base, rows] of Object.entries(rates.bases)) {
    for (const { code, buy, sell } of rows) {
      const rate = official ? official.ils[code] / official.ils[base] : undefined
      const problem = quoteProblem(buy, sell, Number.isFinite(rate) ? rate : undefined)
      if (problem) return { status: 400, json: { error: `${code} مقابل ${base}: ${problem}` } }
    }
  }
  await saveRates(rates)
  return { status: 200, json: rates }
}
