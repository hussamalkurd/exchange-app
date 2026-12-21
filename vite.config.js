import { defineConfig } from 'vite'
import { getOfficialRates } from './api/_boi.js'

// In `npm run dev`, serve /api/official-rates the same way the Vercel function does.
const devApi = {
  name: 'dev-official-rates',
  configureServer(server) {
    server.middlewares.use('/api/official-rates', async (_req, res) => {
      try {
        const data = await getOfficialRates()
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(data))
      } catch (err) {
        res.statusCode = 502
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: String(err) }))
      }
    })
  },
}

export default defineConfig({ plugins: [devApi] })
