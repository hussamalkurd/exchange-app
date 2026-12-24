// Small fetch helper for the admin page. GET adds a cache-buster; writes send the password.
export async function api(method, password, body, path = '/api/rates') {
  const res = await fetch(`${path}${method === 'GET' ? `?fresh=${Date.now()}` : ''}`, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(password && { Authorization: `Bearer ${password}` }) },
    body: body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `خطأ ${res.status}`)
  return data
}
