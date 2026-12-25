// Shared by the page and the service worker. Files are stored by content hash, so an update fetches only what changed.
const OfflineFiles = (() => {
  const store = 'aetherfall-files'
  const root = new URL('./', self.location.href).href
  const listKey = root + '__offline/current'
  const keyOf = (path, hash) => root + '__offline/' + encodeURIComponent(path) + '?h=' + hash
  // Any page address in the game folder, without its query, as a path in the file list.
  function path(url) {
    const clean = url.split(/[?#]/)[0]
    if (!clean.startsWith(root)) return null
    try {
      return decodeURIComponent(clean.slice(root.length)) || 'index.html'
    } catch {
      return null
    }
  }
  const open = () => caches.open(store)
  const get = async (p, hash) => (await open()).match(keyOf(p, hash))
  const current = async () => (await (await open()).match(listKey))?.json()
  return { root, listKey, keyOf, path, open, get, current }
})()
