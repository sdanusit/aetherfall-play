// Install to the home screen, play without a connection, and carry progress between devices.
const Offline = (() => {
  const wish = 'aetherfall.offline'
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true
  const able = /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator && 'caches' in window
  // idle, checking, loading, ready, updated, waiting (no connection yet), failed
  let state = 'idle',
    done = 0,
    total = 0,
    running = null
  // iPad and desktop browsers can hide their bars from a button. iPhone allows it only for the installed app.
  const page = document.documentElement
  const enter = page.requestFullscreen || page.webkitRequestFullscreen
  const canFill = !installed && !!enter && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled)
  const filled = () => !!(document.fullscreenElement || document.webkitFullscreenElement)
  const keep = (on) => {
    try {
      on ? sessionStorage.setItem('aetherfall.full', '1') : sessionStorage.removeItem('aetherfall.full')
    } catch {}
  }
  const fill = () => Promise.resolve(enter.call(page))
  function toggleFull() {
    if (filled()) {
      keep(false)
      return (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    }
    keep(true)
    return fill().catch(() => {
      // Refused by this browser: installing gives the same view.
      keep(false)
      location.href = 'index.html#install'
    })
  }
  // Opening a battle loads a new page, which leaves full screen. The next tap restores it.
  if (canFill && sessionStorage.getItem('aetherfall.full'))
    window.addEventListener('pointerup', () => !filled() && fill().catch(() => {}), { once: true, capture: true })
  let was = false
  for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
    document.addEventListener(type, () => {
      // Leaving by gesture or Esc is a choice too.
      if (was && !filled() && document.visibilityState === 'visible') keep(false)
      was = filled()
    })
  window.addEventListener('pagehide', () => (was = false))
  const listeners = new Set()
  function set(next) {
    state = next
    for (const fn of listeners) fn()
  }
  const wanted = () => {
    try {
      return installed || localStorage.getItem(wish) === 'true'
    } catch {
      return installed
    }
  }
  async function sync() {
    const cache = await OfflineFiles.open()
    const before = await OfflineFiles.current()
    if (before) await navigator.serviceWorker.register('sw.js')
    set(before ? 'ready' : 'checking')
    let list
    try {
      const reply = await fetch('offline.json', { cache: 'no-store' })
      if (!reply.ok) throw new Error(reply.status)
      list = await reply.json()
    } catch {
      // Offline with a finished copy is the normal case, not a problem.
      return set(before ? 'ready' : 'waiting')
    }
    const wantedKeys = new Set(Object.entries(list.files).map(([p, [hash]]) => OfflineFiles.keyOf(p, hash)))
    if (before?.build === list.build) {
      // This page already runs the newest copy, so files from older ones can go.
      for (const { url } of await cache.keys()) if (url !== OfflineFiles.listKey && !wantedKeys.has(url)) await cache.delete(url)
      return
    }
    const have = new Set((await cache.keys()).map((r) => r.url))
    const queue = []
    done = total = 0
    for (const [p, [hash, size]] of Object.entries(list.files)) {
      total += size
      if (have.has(OfflineFiles.keyOf(p, hash))) done += size
      else queue.push([p, hash, size])
    }
    set('loading')
    let broken = null
    const worker = async () => {
      while (queue.length && !broken) {
        const [p, hash, size] = queue.shift()
        try {
          const reply = await fetch(p.split('/').map(encodeURIComponent).join('/') + '?h=' + hash, { cache: 'no-store' })
          if (!reply.ok) throw new Error(p + ' ' + reply.status)
          const body = await reply.blob()
          // A truncated or half-published file must never become part of the offline copy.
          if (body.size !== size) throw new Error(p + ' size')
          await cache.put(OfflineFiles.keyOf(p, hash), new Response(body, { headers: { 'Content-Type': reply.headers.get('Content-Type') || '' } }))
          done += size
          set('loading')
        } catch (e) {
          broken = e
        }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()])
    if (broken) return set(before ? 'ready' : navigator.onLine === false ? 'waiting' : 'failed')
    // The new copy becomes current only once every file is in place.
    await cache.put(OfflineFiles.listKey, new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } }))
    await navigator.serviceWorker.register('sw.js')
    const ready = await navigator.serviceWorker.ready
    ready.active?.postMessage('refresh')
    navigator.storage?.persist?.().catch(() => {})
    set(before ? 'updated' : 'ready')
  }
  function start() {
    // A finished update waits for the next opening. Checking again now would clear files this page still uses.
    if (!able || state === 'updated') return
    running ||= sync()
      .catch(() => set('failed'))
      .finally(() => (running = null))
    return running
  }
  function request() {
    try {
      localStorage.setItem(wish, 'true')
    } catch {}
    return start()
  }
  const percent = () => (total ? Math.min(99, Math.floor((100 * done) / total)) : 0)
  const mega = (n) => Math.round(n / 1e6)
  const status = () =>
    ({
      idle: L('Not downloaded yet · about 60 MB', 'ยังไม่ได้ดาวน์โหลด · ประมาณ 60 MB'),
      checking: L('Checking files…', 'กำลังตรวจไฟล์…'),
      loading: L('Downloading ', 'กำลังดาวน์โหลด ') + percent() + '% · ' + mega(done) + ' / ' + mega(total) + ' MB',
      ready: L('✓ Ready to play offline', '✓ เล่นออฟไลน์ได้แล้ว'),
      updated: L('✓ New version downloaded · Tap Restart to use it', '✓ โหลดเวอร์ชันใหม่แล้ว · กดเปิดใหม่เพื่อใช้'),
      waiting: L('Connect to the internet once to finish downloading', 'ต้องต่อเน็ตอีกครั้งเพื่อดาวน์โหลดให้ครบ'),
      failed: L('Download stopped · Tap to try again', 'ดาวน์โหลดสะดุด · กดเพื่อลองใหม่'),
    })[state]
  const fullButton = () => (!canFill ? '' : '<button id="homeFull">' + L('⛶ Full screen', '⛶ เต็มจอ') + '</button>')
  const chip = () =>
    !able
      ? ''
      : '<button id="homeApp">' +
        (state === 'loading'
          ? '⤓ ' + percent() + '%'
          : state === 'ready'
            ? L('✓ Offline', '✓ ออฟไลน์')
            : state === 'updated'
              ? L('⟳ Update', '⟳ อัปเดต')
              : installed
                ? L('⤓ Offline', '⤓ ออฟไลน์')
                : canFill
                  ? L('⤓ Install', '⤓ ติดตั้ง')
                  : L('⛶ Play full screen', '⛶ เล่นเต็มจอ')) +
        '</button>'

  // Everything the game remembers on this device, as one line of text.
  const mine = (k) => /^(aetherfall\.|sky)/.test(k) && k !== wish
  const MARK = 'AETHERFALL1.'
  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())
  async function pack() {
    const data = {}
    for (const k of Object.keys(localStorage)) {
      if (!mine(k)) continue
      const value = localStorage.getItem(k)
      try {
        const v = JSON.parse(value)
        // Undo steps are large and only matter in the moment.
        if (v?.history) v.history = []
        data[k] = JSON.stringify(v)
      } catch {
        data[k] = value
      }
    }
    const bytes = await pipe(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('gzip'))
    let text = ''
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
    return MARK + btoa(text)
  }
  async function unpack(code) {
    const text = code.replace(/\s+/g, '')
    if (!text.startsWith(MARK)) throw new Error('not a save code')
    const bytes = Uint8Array.from(atob(text.slice(MARK.length)), (ch) => ch.charCodeAt(0))
    const data = JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('gzip'))))
    const entries = Object.entries(data)
    // Codes can come from anywhere. Accept only this game's keys, and no markup that could reach the page.
    if (!entries.length || !entries.every(([k, v]) => mine(k) && typeof v === 'string' && (k === 'aetherfall.profiles' || !/[<>]/.test(v))))
      throw new Error('unexpected content')
    return data
  }
  function restore(data) {
    const old = {}
    for (const k of Object.keys(localStorage)) if (mine(k)) old[k] = localStorage.getItem(k)
    const write = (from) => {
      for (const k of Object.keys(localStorage)) if (mine(k)) localStorage.removeItem(k)
      for (const [k, v] of Object.entries(from)) localStorage.setItem(k, v)
    }
    try {
      write(data)
      return true
    } catch {
      write(old)
      return false
    }
  }

  function render(root) {
    const steps = installed
      ? ''
      : `<h2>${L('Install on iPhone or iPad', 'ติดตั้งบน iPhone หรือ iPad')}</h2><ol class="installSteps">
        <li>${L('Tap the Share button', 'กดปุ่มแชร์')} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7L12 3L16 7M7 10H5V21H19V10H17"/></svg> ${L('next to the address in Chrome or Safari', 'ข้างช่องที่อยู่เว็บใน Chrome หรือ Safari')}</li>
        <li>${L('Choose “Add to Home Screen”, then Add', 'เลือก “เพิ่มไปยังหน้าจอโฮม” แล้วกดเพิ่ม')}</li>
        <li>${L('Open Aetherfall from its new icon. The browser bar is gone, and the game downloads itself for offline play', 'เปิดเกมจากไอคอนใหม่ แถบเบราว์เซอร์จะหายไป และเกมจะโหลดตัวเองไว้เล่นออฟไลน์')}</li></ol>`
    root.insertAdjacentHTML(
      'beforeend',
      `<section class="players install"><button id="homeBack">‹ ${L('Home', 'หน้าหลัก')}</button><h1>${installed ? L('Offline & saves', 'ออฟไลน์และเซฟ') : L('Install the game', 'ติดตั้งเกม')}</h1>
      ${steps}
      <h2>${installed ? L('Play without internet', 'เล่นแบบไม่ต่อเน็ต') : L('Offline in this browser · not needed if you install', 'เล่นออฟไลน์ในเบราว์เซอร์นี้ · ถ้าติดตั้งแล้วไม่ต้องกด')}</h2><p id="offlineStatus" role="status"></p><progress id="offlineBar" max="100" hidden></progress>
      <div class="cardTools"><button id="offlineGo" class="go"></button></div>
      <h2>${L('Move progress to another device', 'ย้ายความคืบหน้าไปอีกเครื่อง')}</h2>
      <p>${L('The installed app keeps its own saves. Copy the code here, then paste it in the app.', 'แอปที่ติดตั้งเก็บเซฟแยกจากเบราว์เซอร์ คัดลอกรหัสจากที่นี่ แล้วไปวางในแอป')}</p>
      <div class="cardTools"><button id="saveCopy">${L('Copy my save code', 'คัดลอกรหัสเซฟ')}</button></div>
      <textarea id="saveCode" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${L('Paste a save code here', 'วางรหัสเซฟที่นี่')}"></textarea>
      <div class="cardTools"><button id="savePaste">${L('Use this code', 'ใช้รหัสนี้')}</button></div><p id="saveNote" role="status"></p></section>`,
    )
    $('homeBack').onclick = () => (location.hash = 'home')
    const note = (text) => ($('saveNote').textContent = text)
    // Prepare the code first: Safari only allows copying directly inside the tap.
    let code = ''
    pack().then(
      (v) => (code = v),
      () => ($('saveCopy').disabled = true),
    )
    $('saveCopy').onclick = async () => {
      const shown = L('Copied. Open the app on the other device and paste it here.', 'คัดลอกแล้ว เปิดแอปในอีกเครื่องแล้ววางในช่องนี้')
      try {
        await navigator.clipboard.writeText(code)
        note(shown)
      } catch {
        $('saveCode').value = code
        $('saveCode').select()
        note(L('Copy the selected text by hand', 'คัดลอกข้อความที่เลือกไว้ด้วยตัวเอง'))
      }
    }
    $('savePaste').onclick = async () => {
      let data
      try {
        data = await unpack($('saveCode').value)
      } catch {
        return note(L('This is not a complete save code', 'รหัสเซฟไม่ถูกต้องหรือไม่ครบ'))
      }
      if (!confirm(L('Replace all players and saves on this device with this code?', 'แทนที่ผู้เล่นและเซฟทั้งหมดในเครื่องนี้ด้วยรหัสนี้หรือไม่'))) return
      if (!restore(data)) return note(L('Not enough storage. Nothing was changed.', 'พื้นที่เก็บข้อมูลไม่พอ ยังไม่มีอะไรถูกเปลี่ยน'))
      location.hash = 'home'
      location.reload()
    }
    $('offlineGo').onclick = () => (state === 'updated' ? location.reload() : request())
    paint()
  }
  function paint() {
    const tool = $('homeApp')
    if (tool) {
      const box = document.createElement('div')
      box.innerHTML = chip()
      tool.textContent = box.textContent
    }
    if (!$('offlineStatus')) return
    $('offlineStatus').textContent = able ? status() : L('Not available in this browser', 'เบราว์เซอร์นี้ไม่รองรับ')
    $('offlineBar').hidden = state !== 'loading'
    $('offlineBar').value = percent()
    const go = $('offlineGo')
    go.hidden = !able || ['checking', 'loading', 'ready'].includes(state)
    go.textContent = state === 'updated' ? L('Restart', 'เปิดใหม่') : L('Download for offline', 'ดาวน์โหลดไว้เล่นออฟไลน์')
  }
  listeners.add(paint)
  window.addEventListener('online', () => wanted() && state !== 'ready' && start())
  // Home-screen games are often resumed instead of opened, so look for updates then too.
  let looked = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !wanted() || Date.now() - looked < 60000) return
    looked = Date.now()
    // A check already under way may have read the old list, so look once more after it.
    Promise.resolve(running).then(start)
  })
  const updateTip = () =>
    state === 'updated'
      ? L('downloaded, restart to use it', 'โหลดเสร็จแล้ว กดเปิดใหม่เพื่อใช้')
      : state === 'loading'
        ? L('downloading now', 'กำลังดาวน์โหลด')
        : L('restart to get it', 'กดเปิดใหม่เพื่อรับ')
  // Let the first screen load before using the connection for the rest.
  if (able && wanted()) window.addEventListener('load', () => setTimeout(start, 800))
  return { canFill, filled, chip, fullButton, toggleFull, render, start, request, pack, unpack, restore, installed, able, updateTip, listen: (fn) => listeners.add(fn), state: () => state }
})()
