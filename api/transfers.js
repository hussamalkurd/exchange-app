import { handleTransfersRequest } from './_transfers.js'

// GET /api/transfers  -> accounts for receiving transfers (public)
// PUT /api/transfers  -> save the list (Authorization: Bearer <ADMIN_PASSWORD>)
export default async function handler(req, res) {
  try {
    const out = await handleTransfersRequest({ method: req.method, headers: req.headers, body: req.body })
    res.setHeader('Cache-Control', out.cache || 'no-store')
    res.status(out.status).json(out.json)
  } catch (err) {
    console.error('transfers:', err)
    res.setHeader('Cache-Control', 'no-store')
    res.status(500).json({ error: 'حدث خطأ في الخادم' })
  }
}
