// The site is switched off: every API call is refused. Revert this commit to bring it back.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.status(503).json({ error: 'الموقع متوقف' })
}
