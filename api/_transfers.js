// Storage and validation for the accounts customers send transfers to.
// The admin edits the whole list at once from /admin; the site reads it from GET /api/transfers.

import defaults from '../src/data/default-transfers.js'
import { authorize, loadDoc, saveDoc } from './_store.js'

const KEY = 'dollar-top:transfer-accounts'
const MAX_METHODS = 80
const LIMITS = { country: 40, flag: 16, title: 80, text: 4000, details: 1500, min: 80, duration: 120, notes: 1500 }

export const loadTransfers = () => loadDoc(KEY, defaults)

/** Returns { transfers } with a clean copy, or { error } describing the first problem (in Arabic). */
export function validateTransfers(input) {
  if (!input || !Array.isArray(input.methods)) return { error: 'بيانات غير صالحة' }
  if (input.methods.length > MAX_METHODS) return { error: `الحد الأقصى ${MAX_METHODS} حساب` }
  const ids = new Set()
  const methods = []
  for (const [i, m] of input.methods.entries()) {
    if (!m || typeof m !== 'object') return { error: `الحساب رقم ${i + 1} غير صالح` }
    const clean = {}
    for (const [field, max] of Object.entries(LIMITS)) {
      const value = String(m[field] ?? '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
      if (value.length > max) return { error: `الحساب رقم ${i + 1}: النص طويل جداً (${field})` }
      clean[field] = value
    }
    if (!clean.country || !clean.title) return { error: `الحساب رقم ${i + 1}: اكتب الدولة واسم الطريقة` }
    let id = String(m.id ?? '').slice(0, 40)
    if (!/^[\w-]+$/.test(id) || ids.has(id)) id = `m${Date.now().toString(36)}${i}`
    ids.add(id)
    methods.push({ id, ...clean, active: m.active !== false })
  }
  // One سعر القص for all accounts, shown exactly as typed.
  const cut = String(input.cut ?? '').trim()
  if (cut.length > 80) return { error: 'سعر القص طويل جداً' }
  return { transfers: { updatedAt: new Date().toISOString(), cut, methods } }
}

/** Framework-neutral handler for /api/transfers (GET to read, PUT to save). */
export async function handleTransfersRequest({ method, headers, body }) {
  if (method === 'GET') {
    return { status: 200, json: await loadTransfers(), cache: 'public, s-maxage=10, stale-while-revalidate=60' }
  }
  if (method !== 'PUT') return { status: 405, json: { error: 'Method not allowed' } }
  const denied = await authorize(headers, body)
  if (denied) return denied
  const { transfers, error } = validateTransfers(body)
  if (error) return { status: 400, json: { error } }
  await saveDoc(KEY, transfers)
  return { status: 200, json: transfers }
}
