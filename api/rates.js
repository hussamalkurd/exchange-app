import { handleRatesRequest } from './_store.js'

// GET /api/rates  -> current manual buy/sell rates (public)
// PUT /api/rates  -> save rates (Authorization: Bearer <ADMIN_PASSWORD>)
export default async function handler(req, res) {
  try {
    const out = await handleRatesRequest({ method: req.method, headers: req.headers, body: req.body })
    res.setHeader('Cache-Control', out.cache || 'no-store')
    res.status(out.status).json(out.json)
  } catch (err) {
    console.error('rates:', err)
    res.setHeader('Cache-Control', 'no-store')
    res.status(500).json({ error: 'حدث خطأ في الخادم' })
  }
}
