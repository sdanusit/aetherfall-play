// Serves the copy of the game that offline.js finished downloading. Until then every request goes to the network.
importScripts('offline-files.js')
let current
const files = () => (current ||= OfflineFiles.current())
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('message', (e) => {
  if (e.data === 'refresh') current = null
})
// Safari asks for music in byte ranges and refuses a plain full reply.
async function slice(response, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range)
  if (!m || (!m[1] && !m[2])) return response
  const blob = await response.blob()
  const start = m[1] ? Number(m[1]) : Math.max(0, blob.size - Number(m[2]))
  const end = m[1] && m[2] ? Math.min(Number(m[2]), blob.size - 1) : blob.size - 1
  if (start > end) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } })
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${blob.size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  })
}
async function answer(request, path) {
  const list = await files().catch(() => null)
  const hash = list?.files[path]?.[0]
  const hit = hash && (await OfflineFiles.get(path, hash))
  if (!hit) return fetch(request)
  const range = request.headers.get('range')
  return range ? slice(hit, range) : hit
}
self.addEventListener('fetch', (e) => {
  const path = e.request.method === 'GET' ? OfflineFiles.path(e.request.url) : null
  if (path == null || path === 'offline.json' || path === 'sw.js') return
  // offline.js marks its own downloads. They must reach the server, never the copy being replaced.
  if (new URL(e.request.url).searchParams.has('h')) return
  e.respondWith(answer(e.request, path))
})
