import { getOfficialRates } from './_boi.js'

// GET /api/official-rates -> { source, date, ils: { USD: 3.327, ... } }
// Cached at Vercel's edge for 30 minutes; a stale copy is served for up to a day if the bank is down.
export default async function handler(req, res) {
  try {
    const data = await getOfficialRates()
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400')
    res.status(200).json(data)
  } catch (err) {
    console.error('official-rates:', err)
    res.setHeader('Cache-Control', 'no-store')
    res.status(502).json({ error: 'official rates unavailable' })
  }
}
