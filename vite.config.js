import { defineConfig } from 'vite'
import { getOfficialRates } from './api/_boi.js'
import { handleRatesRequest } from './api/_store.js'
import { handleTransfersRequest } from './api/_transfers.js'

// In `npm run dev`, serve the /api routes the same way the Vercel functions do.
// Saved rates are kept in memory; set ADMIN_PASSWORD in the environment to try the admin page.
function send(res, status, json) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(json))
}

function readJson(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (c) => { raw += c })
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : undefined) } catch { resolve(undefined) } })
  })
}

const devApi = {
  name: 'dev-api',
  configureServer(server) {
    server.middlewares.use('/api/official-rates', async (_req, res) => {
      try { send(res, 200, await getOfficialRates()) } catch (err) { send(res, 502, { error: String(err) }) }
    })
    for (const [path, handle] of [['/api/rates', handleRatesRequest], ['/api/transfers', handleTransfersRequest]]) {
      server.middlewares.use(path, async (req, res) => {
        try {
          const body = req.method === 'PUT' ? await readJson(req) : undefined
          const out = await handle({ method: req.method, headers: req.headers, body })
          send(res, out.status, out.json)
        } catch (err) { send(res, 500, { error: String(err) }) }
      })
    }
  },
}

export default defineConfig({ plugins: [devApi] })
