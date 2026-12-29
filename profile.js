// Several players can share one browser. Player 1 keeps the original storage keys, so older saves still open.
const Profiles = (() => {
  const key = 'aetherfall.profiles'
  const MAX = 4,
    SLOTS = 3
  const raw = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k))
    } catch {
      return null
    }
  }
  function load() {
    const book = raw(key)
    const list = {}
    for (let id = 1; id <= MAX; id++) {
      const v = book?.list?.[id]
      if (v) list[id] = { name: String(v.name || '').slice(0, 16), face: Game.heroes.includes(v.face) ? v.face : 0 }
    }
    if (!Object.keys(list).length) list[1] = { name: '', face: 0 }
    return { active: list[book?.active] ? Number(book.active) : Number(Object.keys(list)[0]), list }
  }
  // Fixed for the life of the page, so another tab changing player cannot mix two players' saves.
  let active = load().active
  const PROGRESS = /^aetherfall\.(campaign|journey|heroes|stars|last|bonds|save|tower)\b/
  const scope = (k, id = active) => (id > 1 && PROGRESS.test(k) ? k.replace('aetherfall.', 'aetherfall.p' + id + '.') : k)
  const peek = (k, id = active) => raw(scope(k, id))
  function write(change) {
    const book = load()
    change(book)
    try {
      localStorage.setItem(key, JSON.stringify(book))
      return true
    } catch {
      return false
    }
  }
  const name = (id = active) => load().list[id]?.name || L('Player ', 'ผู้เล่น ') + id
  const face = (id = active) => load().list[id]?.face ?? 0
  const list = () => Object.keys(load().list).map(Number)
  function use(id) {
    if (!list().includes(id) || !write((book) => (book.active = id))) return false
    active = id
    return true
  }
  function save(id, label, portrait) {
    return write((book) => (book.list[id] = { name: label.trim().slice(0, 16), face: portrait }))
  }
  const vacant = () => Array.from({ length: MAX }, (_, i) => i + 1).find((id) => !list().includes(id))
  function erase(id) {
    const mine = id > 1 ? new RegExp('^aetherfall\\.p' + id + '\\.') : PROGRESS
    for (const k of Object.keys(localStorage)) if (mine.test(k)) localStorage.removeItem(k)
    write((book) => {
      delete book.list[id]
      if (!Object.keys(book.list).length) book.list[1] = { name: '', face: 0 }
      if (!book.list[book.active]) book.active = Number(Object.keys(book.list)[0])
    })
    active = load().active
  }
  // How far a player has come, for the cards on the home page.
  function progress(id = active) {
    const cleared = Game.maps.filter((_, i) => peek('aetherfall.heroes.1.clear.' + i, id) === true).length
    const stars = Game.maps.reduce((n, _, i) => n + [1, 2, 4].filter((bit) => peek('aetherfall.stars.' + i, id) & bit).length, 0)
    const slots = Game.maps.map((_, i) => peek(journeyKey(i + 1), id)?.s)
    const last = peek('aetherfall.last', id)
    const at = slots[last - 1] ? last : slots.findIndex(Boolean) + 1
    return { cleared, stars, battle: slots[at - 1] || null }
  }
  // Manual saves hold one battle each. Hero upgrades belong to the player, not to a save.
  const saveKeyOf = (n) => 'aetherfall.save.' + n
  const slot = (n) => {
    const v = read(saveKeyOf(n))
    return v?.s && (Number.isInteger(v.journey) || v.journey === 'tower') ? v : null
  }
  const slots = () => Array.from({ length: SLOTS }, (_, i) => slot(i + 1))
  const keep = (n, journey, s, id) => store(saveKeyOf(n), { journey, s, id, at: Date.now() })
  function restore(n) {
    const v = slot(n)
    if (!v || !store(journeyKey(v.journey), { s: v.s, id: v.id, history: [] })) return false
    store('aetherfall.last', v.journey)
    location.href = 'index.html?play=' + v.journey
    return true
  }
  const place = (s) =>
    (s.tower ? L('Tower · Floor ', 'หอคอย · ชั้น ') + s.tower.floor + ' ' : L('Chapter ', 'บท ') + (Math.floor(s.level / Game.CHAPTER) + 1) + L(' · Stage ', ' · ด่าน ') + ((s.level % Game.CHAPTER) + 1) + ' ') + tr(Game.maps[s.level].name) + ' · ' +
    (s.result ? L('Result', 'ผลการต่อสู้') : s.deploying ? L('Deployment', 'จัดทีม') : L('Turn ', 'เทิร์น ') + s.turn)
  const when = (at) =>
    new Date(at).toLocaleString(Locale.code === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const safe = (text) => text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])
  const totals = (p) =>
    L('Cleared ', 'ผ่านแล้ว ') + p.cleared + '/' + Game.maps.length + L('', ' ด่าน') + ' · ★ ' + p.stars + '/' + Game.maps.length * 3

  const chip = () =>
    `<button id="player"><img src="art/unit${face()}.webp" alt=""><span><b>${safe(name())}</b><small>${totals(progress())}</small></span><em>${L('Players & saves', 'ผู้เล่นและเซฟ')} ›</em></button>`
  let editing = 0
  function render(root, refresh) {
    const cards = list().map((id) => {
      const p = progress(id)
      return `<article class="${id === active ? 'on' : ''}"><img src="art/unit${face(id)}.webp" alt=""><div><h2>${safe(name(id))}</h2>
        <p>${totals(p)}</p><p>${p.battle ? place(p.battle) : L('No battle yet', 'ยังไม่ได้เริ่มเล่น')}</p>
        <div class="cardTools"><button data-use="${id}" class="go">${id === active ? L('Play as this player', 'เล่นด้วยคนนี้') : L('Choose', 'เลือกคนนี้')}</button>
        <button data-edit="${id}">${L('Edit', 'แก้ไข')}</button><button data-erase="${id}">${L('Delete', 'ลบ')}</button></div></div></article>`
    })
    const free = vacant()
    if (free) cards.push(`<button class="newPlayer" data-edit="${free}">＋<span>${L('New player', 'เพิ่มผู้เล่น')}</span></button>`)
    const known = list().includes(editing)
    const form = editing
      ? `<form id="playerForm"><label>${L('Player name', 'ชื่อผู้เล่น')} <input id="playerName" maxlength="16" autocomplete="off" value="${known ? safe(name(editing)) : ''}" placeholder="${L('Player ', 'ผู้เล่น ') + editing}"></label>
        <div class="faces">${Game.heroes.map((k) => `<label><input type="radio" name="face" value="${k}" ${k === (known ? face(editing) : 0) ? 'checked' : ''}><img src="art/unit${k}.webp" alt="${tr(Game.cast[k][0])}"></label>`).join('')}</div>
        <button class="go">${known ? L('Save', 'บันทึก') : L('Create player', 'สร้างผู้เล่น')}</button><button type="button" id="cancelPlayer">${L('Cancel', 'ยกเลิก')}</button></form>`
      : ''
    root.insertAdjacentHTML(
      'beforeend',
      `<section class="players"><button id="homeBack">‹ ${L('Home', 'หน้าหลัก')}</button><h1>${L('Who is playing?', 'ใครเป็นผู้เล่น?')}</h1>
      <div class="playerCards">${cards.join('')}</div>${form}
      <h2>${L('Saved battles · ', 'เซฟของ ') + safe(name())}</h2><div class="saveSlots">${slots()
        .map((v, i) => `<button data-load="${i + 1}" ${v ? '' : 'disabled'}><b>${L('Slot ', 'ช่อง ') + (i + 1)}</b>${v ? place(v.s) + '<small>' + when(v.at) + ' · ' + L('Load', 'กดเพื่อโหลด') + '</small>' : L('Empty', 'ว่าง')}</button>`)
        .join('')}</div>
      <p class="hallNote">${L('Press Save in a battle to fill a slot. The game also autosaves after every action. Saves stay in this browser.', 'กดปุ่ม "เซฟ" ระหว่างเล่นเพื่อบันทึกลงช่อง เกมยังบันทึกอัตโนมัติทุกคำสั่งด้วย · เซฟเก็บอยู่ในเบราว์เซอร์นี้เท่านั้น')}</p></section>`,
    )
    const edit = (id) => {
      editing = id
      refresh()
      $('playerName')?.focus()
    }
    $('homeBack').onclick = () => {
      editing = 0
      location.hash = 'home'
    }
    for (const b of root.querySelectorAll('[data-use]'))
      b.onclick = () => {
        if (use(Number(b.dataset.use))) $('homeBack').click()
      }
    for (const b of root.querySelectorAll('[data-edit]')) b.onclick = () => edit(Number(b.dataset.edit))
    for (const b of root.querySelectorAll('[data-erase]'))
      b.onclick = () => {
        const id = Number(b.dataset.erase)
        if (!confirm(L('Delete ' + name(id) + ' with all progress and saves? This cannot be undone.', 'ลบ ' + name(id) + ' พร้อมความคืบหน้าและเซฟทั้งหมดหรือไม่ ลบแล้วกู้คืนไม่ได้'))) return
        erase(id)
        edit(0)
      }
    for (const b of root.querySelectorAll('[data-load]'))
      b.onclick = () => {
        const v = slot(Number(b.dataset.load))
        if (read(journeyKey(v.journey)) && !confirm(L('Load this save? It replaces the current autosave of that journey.', 'โหลดเซฟนี้หรือไม่ ความคืบหน้าล่าสุดของการเดินทางนั้นจะถูกแทนที่'))) return
        if (!restore(Number(b.dataset.load))) alert(L('Unable to load this save.', 'โหลดเซฟไม่ได้'))
      }
    if (editing) {
      $('cancelPlayer').onclick = () => edit(0)
      $('playerForm').onsubmit = (e) => {
        e.preventDefault()
        const fresh = !known,
          id = editing
        if (!save(id, $('playerName').value, Number(e.target.face.value))) return alert(L('Could not save changes', 'บันทึกการเปลี่ยนแปลงไม่ได้'))
        if (fresh) use(id)
        edit(0)
      }
    }
  }
  return { scope, name, list, slots, slot, keep, restore, place, when, chip, render }
})()
