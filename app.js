const G = Game,
  V = View,
  A = AudioScene,
  $ = (id) => document.getElementById(id)
const query = new URLSearchParams(location.search)
const slot = query.get('play') === 'tower' ? 'tower' : Game.maps[Number(query.get('play')) - 1] ? Number(query.get('play')) : 1
const saveKey = journeyKey(slot)
function goHome() {
  location.href = 'index.html'
}
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(Profiles.scope(key)))
  } catch {
    return null
  }
}
function store(key, value) {
  try {
    localStorage.setItem(Profiles.scope(key), JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
// A fresh climb. The seed fixes every floor of the run.
function newClimb(party) {
  return G.climb({ floor: 1, seed: Math.floor(Math.random() * 4294967296) }, [], party)
}
const training = new URLSearchParams(location.search).has('practice')
// The hero page can send one hero straight to the practice field.
const labAsked = new URLSearchParams(location.search).get('hero')
const labHero = labAsked != null && G.heroes.includes(Number(labAsked)) ? Number(labAsked) : 0
let saved = training ? null : read(saveKey),
  muted = !!read('skyMute'),
  fast = !!read('skyFast'),
  historyStack = saved?.history || []
if (saved) for (const snapshot of [saved, ...historyStack]) G.migrateTerrain(snapshot.s)
const m = {
  auraLevel: Math.max(0, Math.min(15, parseInt(read('skyAuraLevel') ?? 15, 10) || 0)),
  maxWeapons: training && read('skyMaxWeapons') === true,
  draft: null,
  pending: null,
  s: training ? Practice.start(labHero) : saved?.s || G.deploy(slot === 'tower' ? newClimb() : G.start(slot - 1)),
  id: saved?.id ?? 0,
  action: 0,
  legal: [],
  busy: false,
  first: null,
}
const active = () => m.s.units[m.id],
  map = () => G.maps[m.s.level]
// The image is part of the style, so an icon shows anywhere, not only inside .icon boxes.
const icons = (a) => 'background-image:url(art/skills.webp);background-size:400% 300%;background-position:' + ((a % 4) * 100) / 3 + '% ' + Math.floor(a / 4) * 50 + '%'
// Cells of art/talents.webp: one passive per hero in G.heroes order, then Move and Nyx's four skills.
const talentCell = (i) =>
  'background:url(art/talents.webp) ' + ((i % 4) * 100) / 3 + '% ' + (Math.floor(i / 4) * 100) / 3 + '%/400% 400%'
const fireCell = (i) => 'background:url(art/ignis-icons.webp) ' + i * 25 + '% 0/500% 100%'
const moonCell = (i) => 'background:url(art/hayate-icons.webp) ' + i * 25 + '% 0/500% 100%'
const passiveIcon = (k) => (k === 14 ? fireCell(0) : k === 15 ? moonCell(0) : talentCell(G.heroes.indexOf(k)))
const passiveText = (k, i) => G.passives[k][i + Number(L('en', 'th') === 'th')]
function passiveInfo(k) {
  return (
    '<div class="skillCard"><i class="icon" style="' + passiveIcon(k) + '"></i><div><b>' + passiveText(k, 0) +
    '</b><div class="badges">' + badge('star', L('Passive · Always on', 'สกิลติดตัว · ทำงานเองตลอด')) +
    '</div></div></div>' + passiveText(k, 2)
  )
}
function skillIcon(k) {
  const fire = [38, 39, 52, 51].indexOf(k)
  if (fire >= 0) return fireCell(fire + 1)
  if (k >= 53) return moonCell(k - 52)
  const redrawn = [0, 14, 15, 16, 43].indexOf(k)
  if (redrawn >= 0) return talentCell(10 + redrawn)
  if (k === 18) return 'background:center/cover url(art/grace.webp)'
  if (k === 37) return 'background:center/cover url(art/wings.svg)'
  if (k < 14) return icons(k)
  if (k === 44) return 'background:#093931 url(art/eden.webp) center/contain no-repeat'
  if (k === 49) return 'background:#17362c url(art/attack13.webp) center/cover'
  const i = k >= 40 ? k - 17 : k - 14
  return (
    'background-image:url(art/arts.webp);background-size:800% 400%;background-position:' +
    ((i % 8) * 100) / 7 +
    '% ' +
    (Math.floor(i / 8) * 100) / 3 +
    '%'
  )
}
const skillSet = (u = active()) => [0, ...u.actions, 11, ...(u.k === 13 ? [] : u.k === 7 ? [36, 37] : [36])]
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const duration = (ms) => Math.round(ms * (fast ? 0.42 : 1))
let timer,
  hovered,
  modal = '',
  savedOK = true
function save() {
  if (training) return
  savedOK = store(saveKey, { s: m.s, id: m.id, history: historyStack })
  if (savedOK && slot !== 'tower') store('aetherfall.last', slot)
  if (!savedOK)
    toast(() => L('Storage unavailable. Progress is held in this tab.', 'บันทึกไม่ได้ ความคืบหน้าจะอยู่ในแท็บนี้เท่านั้น'))
}
let toastText, bannerText
function clearToast() {
  clearTimeout(timer)
  toastText = null
  $('toast').textContent = ''
  $('toast').style.opacity = 0
}
function toast(t) {
  if (m.s?.result) return
  toastText = t
  clearTimeout(timer)
  $('toast').textContent = t()
  $('toast').style.opacity = 1
  timer = setTimeout(() => {
    toastText = null
    $('toast').style.opacity = 0
  }, 2350)
}
async function banner(t, ms = 855) {
  bannerText = t
  $('banner').textContent = t()
  const a = $('banner').animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.22 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }],
    { duration: duration(ms) },
  )
  await a.finished
  if (bannerText === t) bannerText = null
}
function phaseText() {
  const scene = $('phaseScene')
  scene.querySelector('small').textContent = '◆  ' + L('TURN ', 'เทิร์น ') + m.s.turn + '  ◆'
  scene.querySelector('strong').textContent = m.enemy ? L('Enemy Phase', 'เทิร์นศัตรู') : L('Player Phase', 'เทิร์นของเรา')
}
async function phaseScene() {
  // Let the new ground and panels reach the screen first. Everything in one frame is a stall.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  const scene = $('phaseScene')
  scene.classList.toggle('hostile', !!m.enemy)
  phaseText()
  scene.querySelector('.phaseCast').innerHTML = G.alive(m.s, !!m.enemy).slice(0, 3)
    .map(u => '<img alt="" src="art/unit' + u.k + '.webp">').join('')
  scene.hidden = false
  scene.setAttribute('aria-hidden', 'false')
  A.play(m.enemy ? 'enemyPhase' : 'playerPhase')
  const ms = duration(1360)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduce) {
    const side = m.enemy ? 1 : -1
    for (const [selector, shift] of [['.phaseCast', side * 240], ['.phaseWords', -side * 120]]) {
      scene.querySelector(selector).animate([
        { transform: 'translateX(' + shift + 'px)' },
        { transform: 'translateX(0)', offset: 0.3 },
        { transform: 'translateX(' + (-shift * 0.08) + 'px)' },
      ], { duration: ms, easing: 'ease-out', fill: 'none' })
    }
  }
  await scene.animate([{opacity:0},{opacity:1,offset:0.15},{opacity:1,offset:0.78},{opacity:0}],
    {duration: ms}).finished
  scene.hidden = true
  scene.setAttribute('aria-hidden', 'true')
}
function tip(html, x, y, above = false) {
  const el = $('tooltip')
  el.innerHTML = html
  el.dataset.from = ''
  el.style.display = 'block'
  el.style.left = Math.max(14, Math.min(1586 - el.offsetWidth, x - el.offsetWidth / 2)) + 'px'
  el.style.top = Math.max(8, Math.min(893 - el.offsetHeight, y - (above ? el.offsetHeight : 0))) + 'px'
}
function clear() {
  $('tooltip').style.display = 'none'
  unpeek()
  if (m.pending != null) return
  $('tactics').hidden = true
  m.angles = null
  m.fallArrows = null
  m.helps = m.forecast = m.preview = m.route = m.threat = m.focus = null
  V.hover(null)
  hovered = null
  if (m.draft != null && m.action === 0) showMove()
  else if (m.plan && !m.busy && !m.plan.deploying && m.action > 0 && m.action === m.plan.units[m.id]?.actions[0])
    m.helps = G.helps(m.plan, m.plan.units[m.id])
}
function buttonTip(el, html, above = false) {
  const r = el.getBoundingClientRect()
  const [x, y] = V.point({ clientX: r.x + r.width / 2, clientY: above ? r.top - 13 : r.bottom + 13 })
  const hint = $('hint')
  const ceiling = above && hint.offsetHeight ? hint.offsetTop - 12 : y
  tip(html, x, Math.min(y, ceiling), above)
}
const glyphs = {
  clock: 'M12 2A10 10 0 1 0 12.01 2M12 6V12L17 15',
  hp: 'M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z',
  mp: 'M12 2Q1 14 7 20Q12 24 17 20Q23 14 12 2ZM9 15Q9 18 12 18',
  aim: 'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M12 1V7M12 17V23M1 12H7M17 12H23M11 12H13',
  hit: 'M4 20 9 15M4 12 12 20M8 14 17 3 22 2 21 7 10 16Z',
  move: 'M2 17 8 11 12 15 21 5M13 5H21V13',
  high: 'M2 19 11 4 21 19ZM7 11 11 13 14 10',
  counter: 'M8 3 2 9 8 15M3 9H14A7 6 0 0 1 14 21H11',
  star: 'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z',
  shield: 'M12 2 20 5V12Q20 19 12 22Q4 19 4 12V5Z',
  skull: 'M7 16A8 8 0 1 1 17 16V21H7ZM9 10V12M15 10V12M12 21V18',
  crack: 'M12 2 20 5V12Q20 19 12 22Q4 19 4 12V5ZM13 3 9 10 14 13 11 21',
  group: 'M7 12A4 4 0 1 1 7.1 12M1 21Q7 7 14 21M16 5Q23 8 16 12M16 15Q21 15 23 21',
}
function icon(id) {
  return (
    '<svg class="rune ' + id + '" aria-hidden="true" viewBox="0 0 24 24"><path d="' + glyphs[id] + '"/></svg>'
  )
}
function badge(id, label, value = '') {
  return '<span class="badge">' + icon(id) + label + ' <b>' + value + '</b></span>'
}
function unitInfo(u) {
  const bar = (id, n, max) =>
    '<div class="vital">' +
    icon(id) +
    '<span><i style="width:' +
    (100 * n) / max +
    '%"></i></span><b>' +
    n +
    ' / ' +
    max +
    '</b></div>'
  const details = u.enemy
    ? badge('hit', L('Power', 'พลัง'), G.power(m.s, u)) +
      badge('aim', L('Range', 'ระยะ'), G.reach(u, m.s)) +
      (u.k === 3 || G.raiders[u.job] || ['sniper','siphon'].includes(u.job) ? '' : badge('star', L('Seal', 'ตราเวท'))) +
      badge('hit', L('Break', 'เสียหลัก'), u.strain + '/' + u.limit)
    : badge('move', L('Move', 'เดิน'), u.moved ? '–' : u.steps + Number(m.s.perks.includes(0))) +
      badge('hit', L('Act', 'สกิล'), u.acted ? '–' : '✓') +
      badge('mp', L('Regen', 'ฟื้น'), '+' + u.regen) +
      (u.power ? badge('hit', L('Direct', 'โจมตีตรง'), '+' + u.power) : '')
  const effects = [
    Heroes.equipment(u, m.s.practice?.sword),
    !u.enemy && G.passives[u.k] && '✧ ' + passiveText(u.k, 0) + ' · ' + passiveText(u.k, 2),
    Story.trait(u.job),
    u.job === 'reaver' && L('At half HP or less · Power +14', 'เลือดไม่เกินครึ่ง · พลัง +14'),
    u.job === 'sniper' && L('Keeps distance · No seals', 'รักษาระยะ · ไม่วางตรา'),
    u.k === 5 && [null, L('I · Single seal', 'I · ตราเดี่ยว'), L('II · Second seal on distant hero', 'II · ตราที่สองใส่คนไกล'), L('III · Twin seals · Range 4', 'III · ตราคู่ · ระยะ 4')][G.phase(u)],
    !u.briar &&
      !u.enemy &&
      (m.plan || m.s).board[u.p].mist &&
      L('Steam · Ranged damage −50%', 'หมอกไอน้ำ · ดาเมจระยะไกล −50%'),
  ].filter(Boolean)
  return (
    '<div class="heroCard">' +
    (G.raiders[u.job] ? Story.portrait(u.k, u.job) : '<img alt="" src="art/unit' + u.k + '.webp">') +
    '<div><b>' +
    tr(u.name) +
    '</b> · ' +
    tr(u.role) +
    bar('hp', u.hp, u.max) +
    (u.maxMp ? bar('mp', u.mp, u.maxMp) : '') +
    (u.gauge != null && !training ? bar('star', u.gauge, 100) : '') +
    '</div></div><div class="badges">' +
    details +
    badge('group', L('Assist', 'ช่วยตี'), u.chainTurn === m.s.turn ? '0/1' : '1/1') +
    '</div>' +
    Status.html(Status.list(u, m.s, !u.briar && (m.plan || m.s).board[u.p].ground === 'brush'), m.s) +
    Heroes.statGrid(u, m.s) +
    (effects.length ? '<em>' + effects.join(' · ') + '</em>' : '') + intentInfo(u) + strikeInfo(u.p)
  )
}
// Unit details stay in the bottom corners so they never cover the board: heroes left, foes right.
// Each symbol carries its own explanation, opened by the mouse or a tap.
let peeked = null
let foe = null
let foeTimer = 0
function chips(u) {
  const a = G.attributes(u, m.s)
  const list = []
  const add = (face, value, tip, css = '') => list.push({ face, value, tip, css })
  const line = (id) => '<b>' + Heroes.statName(id) + ' ' + a[id] + (['aim', 'evade', 'crit', 'mult'].includes(id) ? '%' : '') + '</b>'
  const stat = (id, text) => add(Heroes.statIcon(id), a[id], line(id) + '<br>' + text)
  stat('atk', L('Makes physical skills hit harder', 'ยิ่งมาก ท่ากายภาพยิ่งแรง'))
  stat('matk', L('Makes magic and healing stronger', 'ยิ่งมาก ท่าเวทและท่าฟื้นเลือดยิ่งแรง'))
  add(Heroes.statIcon('def'), a.def, line('def') + '<br>' + line('armor') + '<br>' + L('Both reduce physical damage taken', 'ทั้งสองค่าลดดาเมจกายภาพที่ได้รับ'))
  stat('mdef', L('Reduces magic damage taken', 'ลดดาเมจเวทที่ได้รับ'))
  add(Heroes.statIcon('crit'), a.crit + '%', ['crit', 'mult', 'aim', 'evade'].map(line).join('<br>'))
  if (u.enemy) {
    add(icon('aim'), G.reach(u, m.s), '<b>' + L('Range ', 'ระยะโจมตี ') + G.reach(u, m.s) + '</b><br>' + L('Tiles this foe can strike from where it stands', 'จำนวนช่องที่ศัตรูตัวนี้โจมตีถึงจากจุดที่ยืน'))
    add(icon('counter'), u.strain + '/' + u.limit, '<b>' + L('Break ', 'เสียหลัก ') + u.strain + ' / ' + u.limit + '</b><br>' + L('Damage fills it. When full, the foe loses its action', 'โดนตีแล้วเกจเพิ่ม พอเต็มศัตรูจะงดออกท่า'))
  } else {
    const steps = u.steps + Number(m.s.perks.includes(0))
    add(icon('move'), u.moved ? '–' : steps, '<b>' + L('Move ', 'เดิน ') + steps + L(' tiles', ' ช่อง') + '</b>' + (u.moved ? '<br>' + L('Already moved this turn', 'เทิร์นนี้เดินไปแล้ว') : ''))
  }
  const spent = u.chainTurn === m.s.turn
  add(icon('group'), spent ? '–' : '✓', '<b>' + L('Assist', 'ช่วยตี') + '</b><br>' + (spent ? L('Already used this turn', 'เทิร์นนี้ใช้ไปแล้ว') : L('Ready to join an ally’s attack once this turn', 'พร้อมช่วยเพื่อนตีได้ 1 ครั้งในเทิร์นนี้')))
  const board = (m.plan || m.s).board[u.p]
  for (const e of Status.list(u, m.s, !u.briar && board.ground === 'brush')) {
    const [name, effect] = Status.info(e, m.s)
    add('<img alt="" src="' + Status.url(e) + '">', e.n || '', '<b>' + name + '</b><br>' + effect, e.good ? 'good' : 'bad')
  }
  const strike = strikeInfo(u.p)
  if (strike) add('<i class="sign">⚠</i>', '', strike, 'bad')
  if (board.thornsUntil || board.rune || board.h || board.mist || board.ground !== 'stone' || G.mark(m.plan || m.s, u.p))
    add(icon('high'), board.h || '', terrain(u.p))
  return list
}
function chipRow(list) {
  return '<div class="chips">' + list.map((c, i) =>
    '<span class="chip ' + c.css + '" role="img" data-chip="' + i + '" aria-label="' +
    c.tip.replace(/<br>|<\/div>/g, ' · ').replace(/<[^>]+>/g, '').replaceAll('"', '') + '">' + c.face + (c.value === '' ? '' : '<b>' + c.value + '</b>') + '</span>').join('') + '</div>'
}
function renderProfile(hero) {
  const box = $('profile')
  box.unit = hero.id
  box.chips = chips(hero)
  box.innerHTML =
    '<img id="bust" src="art/' +
    (hero.k >= 6 ? 'unit' : 'bust') +
    hero.k +
    '.webp" alt=""><div class="stats"><strong>' +
    tr(hero.name) +
    '</strong><small>' +
    tr(hero.role) +
    '</small><div class="stat"><b>' +
    L('HP', 'ชีวิต') +
    '</b><div class="track"><i style="width:' +
    (100 * hero.hp) / hero.max +
    '%"></i></div>' +
    hero.hp +
    ' / ' +
    hero.max +
    '</div><div class="stat"><b>' +
    L('MP', 'มานา') +
    '</b><div class="track">' +
    '<i style="flex:none;width:' +
    (100 * hero.mp) / (hero.maxMp || 1) +
    '%"></i></div>' +
    (training ? '∞' : hero.mp + ' / ' + hero.maxMp) +
    '</div>' +
    (hero.gauge != null && !training
      ? '<div class="stat charge"><b>✦</b><div class="track"><i style="width:' + hero.gauge +
        '%"></i></div>' + hero.gauge + ' / 100</div>'
      : '') + chipRow(box.chips) + '</div>'
}
function renderFoe() {
  const box = $('foe')
  const u = foe && (m.plan || m.s).units[foe.id]
  if (!u?.hp || m.busy || m.s.result) {
    foe = null
    box.hidden = true
    return
  }
  box.unit = u.id
  box.chips = chips(u)
  const bar = (css, n, max) => '<div class="foeBar ' + css + '"><span><i style="width:' + (100 * n) / max + '%"></i></span><b>' + n + ' / ' + max + '</b></div>'
  box.innerHTML =
    (G.raiders[u.job] ? Story.portrait(u.k, u.job) : '<img alt="" src="art/unit' + u.k + '.webp">') +
    '<div class="foeVitals"><strong>' + tr(u.name) + '</strong> <small>' + tr(u.role) + '</small>' +
    bar('hp', u.hp, u.max) + (u.maxMp ? bar('mp', u.mp, u.maxMp) : '') + '</div>' +
    chipRow(box.chips) + intentInfo(u)
  box.hidden = false
  // A foe standing in that corner is never covered: its panel moves up out of the way.
  box.classList.remove('high')
  const [x, y] = V.coord(u.p)
  const [left, top] = V.point({ clientX: box.getBoundingClientRect().left, clientY: box.getBoundingClientRect().top })
  box.classList.toggle('high', x > left - 60 && y > top - 20)
}
// Show a unit in its corner. A pinned foe stays until the board is tapped elsewhere.
function showUnit(u, pin = false) {
  if (u.enemy) {
    clearTimeout(foeTimer)
    foe = { id: u.id, pin: pin || (foe?.id === u.id && foe.pin) }
    renderFoe()
  } else {
    peeked = u.id
    document.querySelector('footer').classList.add('peek')
    renderProfile(u)
  }
}
function unpeek() {
  if (peeked != null) {
    peeked = null
    document.querySelector('footer').classList.remove('peek')
    renderProfile(profileHero())
  }
  // Leave time to bring the mouse from the board to the panel.
  clearTimeout(foeTimer)
  if (foe && !foe.pin) foeTimer = setTimeout(hideFoe, 1600)
}
function hideFoe() {
  clearTimeout(foeTimer)
  // The explanation of a panel that is going away goes with it.
  if (foe && $('tooltip').dataset.from === 'foe') $('tooltip').style.display = 'none'
  foe = null
  $('foe').hidden = true
}
const profileHero = () => {
  const u = (m.plan || m.s).units[m.id]
  return u.enemy ? (m.plan || m.s).units[m.lastHero ?? 0] : u
}
// One symbol explains itself. The portrait and bars open the full card.
function explainPanel(box, target) {
  const u = (m.plan || m.s).units[box.unit]
  if (!u) return
  const chip = target.closest('[data-chip]')
  const from = (chip || box).getBoundingClientRect()
  const frame = box.getBoundingClientRect()
  const below = box.classList.contains('high')
  const [x, y] = V.point({
    clientX: from.left + from.width / 2,
    clientY: below ? frame.bottom + 10 : frame.top - 10,
  })
  tip(chip ? box.chips[chip.dataset.chip].tip : unitInfo(u), x, y, !below)
  $('tooltip').dataset.from = box.id
  $('tooltip').dataset.key = chip ? chip.dataset.chip : 'card'
}
function panelInput(box) {
  const hide = () => ($('tooltip').style.display = 'none')
  box.onpointerover = (e) => {
    if (e.pointerType !== 'mouse') return
    if (box.id === 'foe') clearTimeout(foeTimer)
    explainPanel(box, e.target)
  }
  box.onpointerleave = (e) => {
    if (e.pointerType !== 'mouse') return
    hide()
    if (box.id === 'foe') unpeek()
  }
  // On a touch screen the same tap opens and closes the explanation.
  let open = ''
  box.onpointerdown = (e) => {
    const t = $('tooltip')
    open = e.pointerType !== 'mouse' && t.style.display === 'block' && t.dataset.from === box.id ? t.dataset.key : ''
  }
  box.onclick = (e) => {
    const key = e.target.closest('[data-chip]')?.dataset.chip ?? 'card'
    if (open === key) return hide()
    if (box.id === 'foe' && foe) {
      foe.pin = true
      clearTimeout(foeTimer)
    }
    explainPanel(box, e.target)
  }
}
function skillInfo(a) {
  const k = G.skills[a],
    u = active(),
    v = m.plan.units[m.id],
    bonus = G.bonus(m.plan, v, a)
  const stats =
    (!training && k.cooldown ? badge('clock', L('Rest', 'พัก'), k.cooldown + L(' turns', ' เทิร์น')) : '') +
    (!training && k.ultimate ? badge('star', L('Gauge', 'เกจ'), u.gauge + '/100') : '') +
    (!training && k.cost ? badge('mp', L('MP', 'มานา'), k.cost) : '') +
    (k.range ? badge('aim', L('Range', 'ระยะ'), G.range(m.plan, v, a)) : '') +
    (bonus ? badge('high', '', '+' + bonus) : '') +
    (!a ? badge('move', L('Move', 'เดิน'), u.steps + Number(m.s.perks.includes(0))) : '')
  const warning = G.cooldown(m.s, u, a)
    ? L('Ready on turn ', 'พร้อมเทิร์น ') + u.readyOn[a]
    : (a ? u.acted : u.moved)
      ? L('Already used', 'ใช้แล้ว')
      : k.ultimate && !training && u.gauge < 100
        ? L('Need 100 energy', 'ต้องสะสมเกจครบ 100')
      : k.cost > u.mp
        ? L('Not enough MP', 'มานาไม่พอ')
        : ''
  return (
    '<div class="skillCard"><i class="icon" style="' +
    skillIcon(a) +
    '"></i><div><b>' +
    tr(k.name) +
    '</b><div class="badges">' +
    stats +
    '</div></div></div>' +
    Locale.skillTip(a, v) +
    Locale.recipeHtml(a, v) +
    (warning ? '<div class="warning">' + warning + '</div>' : '')
  )
}
function inspect(u) {
  m.focus = u.id
  if (!u.enemy || training || u.stopped) return
  const set = new Set()
  for (const p of [u.p, ...Object.keys(G.paths(m.s, u)).map(Number)])
    for (const q of G.area(p, G.reach(u, m.s, p))) set.add(q)
  m.threat = [...set]
  const plan = m.intents?.find(v => v.id === u.id)
  if (plan?.gap != null) m.fallArrows = [{ from: plan.aim, gap: plan.gap }]
}
function availability(u, a) {
  if (training) return true
  if (!training && a === 36 && (u.potion || u.mp === u.maxMp)) return false
  if (G.skills[a].ultimate && u.gauge < 100) return false
  return a === 0 ? !u.moved : !G.cooldown(m.s, u, a) && !u.acted && u.mp >= G.skills[a].cost
}
function defaultMode(u) {
  if (!u.moved) return 0
  if (!u.acted) return u.actions[0]
  return -1
}
// Capture on the portrait so a release over the battlefield never also clicks the tile.
function enablePlacementDrag(button, id) {
  button.querySelector('img').draggable = false
  button.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary || !free()) return
    button.setPointerCapture(e.pointerId)
    let ghost
    button.onpointermove = (move) => {
      if (move.pointerId !== e.pointerId) return
      if (!ghost) {
        if (Math.hypot(move.clientX - e.clientX, move.clientY - e.clientY) < 7) return
        ghost = button.querySelector('img').cloneNode()
        ghost.className = 'placementGhost'
        document.body.append(ghost)
      }
      ghost.style.left = move.clientX + 'px'
      ghost.style.top = move.clientY + 'px'
      const tile = V.pick(move)
      V.hover(m.legal.includes(tile) ? tile : null)
    }
    const cancel = () => {
      ghost?.remove()
      V.hover(null)
      button.onpointermove = button.onpointerup = button.onlostpointercapture = null
      window.removeEventListener('keydown', cancel, true)
      window.removeEventListener('blur', cancel)
    }
    window.addEventListener('keydown', cancel, true)
    window.addEventListener('blur', cancel)
    button.onlostpointercapture = cancel
    button.onpointerup = (up) => {
      cancel()
      if (ghost && free() && m.s.deploying && button.isConnected) {
        const tile = V.pick(up)
        if (m.legal.includes(tile)) {
          m.id = id
          placeHero(tile)
        }
      }
    }
  }
}
function renderFormation() {
  const s = m.s
  m.legal = G.deploymentTiles(s.level)
  $('turn').textContent = L('Deployment', 'จัดตำแหน่ง')
  $('squad').replaceChildren()
  s.party.forEach((k, i) => {
    const b = document.createElement('button')
    const u = s.units[i],
      slot = m.legal.indexOf(u.p) + 1
    b.setAttribute('aria-pressed', m.id === i)
    b.setAttribute('aria-label', tr(u.name) + L(' · Slot ', ' · ช่อง ') + slot)
    b.innerHTML = '<img alt="" src="art/unit' + k + '.webp"><b>' + slot + '</b>' + tr(u.name)
    enablePlacementDrag(b, i)
    b.onclick = () => pickHero(i)
    $('squad').append(b)
  })
  $('resetPositions').textContent = L('Reset', 'คืนค่าเดิม')
  $('resetPositions').disabled = s.party.every((k, i) => s.units[i].p === m.legal[i])
  $('beginBattle').textContent = L('Start battle', 'เริ่มต่อสู้')
  $('hint').textContent = L(
    'Drag a hero or portrait to slots 1–6 · Drop on an ally to swap',
    'ลากตัวละครหรือรูปฮีโร่ไปช่อง 1–6 · วางทับเพื่อนเพื่อสลับที่',
  )
  $('hint').style.display = 'block'
}
function pickHero(i) {
  if (!free() || !m.s.deploying || i >= m.s.party.length) return
  m.id = i
  A.play('tap')
  refresh()
  save()
}
function setFormation(positions) {
  if (!free() || !m.s.deploying) return
  G.arrange(m.s, positions)
  A.play('tap')
  refresh()
  save()
}
function placeHero(p) {
  if (!m.legal.includes(p))
    return toast(() => L('Choose one of the six blue tiles', 'เลือกจุดเกิดสีฟ้า 1 ใน 6 ช่อง'))
  const positions = m.s.party.map((_, i) => m.s.units[i].p)
  const other = positions.indexOf(p)
  if (other >= 0) positions[other] = positions[m.id]
  positions[m.id] = p
  setFormation(positions)
}
// Dialogue holds the board still, then hands control back.
// A bare ?play opens straight onto the board, as the browser checks expect.
async function scene(lines) {
  if (training || !lines?.length || query.get('play') === '') return
  const held = m.busy
  m.busy = true
  clearToast()
  await Scenes.play(lines)
  m.busy = held
}
async function openingScene() {
  songHere()
  if (training || m.s.tower || !m.s.deploying || m.s.introSeen) return
  m.s.introSeen = true
  save()
  await scene(Scenes.intro[m.s.level])
  refresh()
}
// The first chapter teaches three signature moves by doing, in any order.
function lessons() {
  const box = $('lessons'), s = m.s
  const show = !training && !s.tower && s.level === 0 && !s.deploying && !s.result && !s.noLessons && !!s.feats
  box.hidden = !show
  if (!show) return
  const steps = [
    ['shock', L('Shock the river', 'ช็อตสายน้ำ'), L('Aim Lyra’s Arc Bolt at a foe in water, or break the storm crystal on the shore. Everyone in that water is hit.', 'ให้ไลรายิงสายฟ้าใส่ศัตรูในน้ำ หรือทุบผลึกสายฟ้าริมน้ำ ทุกตัวในน้ำนั้นจะโดนพร้อมกัน')],
    ['fall', L('Shove a foe into a chasm', 'ผลักศัตรูตกเหว'), L('Seren → Repulse. Stand opposite the chasm and look for the red FALL warning.', 'เซเรน → ผลัก ยืนให้ศัตรูอยู่ระหว่างเรากับเหว แล้วดูคำเตือน “ตกเหว” ก่อนยืนยัน')],
    ['assist', L('Fight together', 'ช่วยกันตี'), L('Use a first skill on a foe that an ally can also reach. The green line shows who helps.', 'ใช้สกิลแรกตีศัตรูที่เพื่อนก็ตีถึง เส้นสีเขียวบอกว่าใครจะช่วยตี')],
  ]
  if(s.turn===1 && !s.feats.shock) steps.unshift(['walk',L('Move toward the river','เดินเข้าหาแม่น้ำ'),L('Select a hero, then a blue tile. Confirm the move or aim a skill from the preview.','เลือกฮีโร่แล้วแตะช่องฟ้า ลองเล็งสกิลจากร่างเงา หรือยืนยันเพื่อเดิน')])
  if (!s.party.includes(0)) steps.splice(steps.findIndex(([id])=>id==='fall'),1)
  if (!s.party.includes(1)) steps.find(([id])=>id==='shock')[2]=L('Break the gold crystal when enemies share the water.','ทุบผลึกสีทองริมฝั่งเมื่อมีศัตรูอยู่ในน้ำ')
  const now = steps.find(([id]) => !s.feats[id])
  // Only the move being learned is spelled out, so the panel stays clear of the party’s starting corner.
  box.innerHTML = '<div><strong>' + (now ? L('Learn by fighting', 'ฝึกระหว่างสู้') : L('Lessons complete!', 'ฝึกครบแล้ว!')) + '</strong>' +
    '<span>' + steps.map((v) => (s.feats[v[0]] ? '✓' : v === now ? '●' : '○')).join(' ') + '</span>' +
    '<button>' + L('Hide', 'ซ่อน') + '</button></div>' +
    (now ? '<p>' + now[1] + '<br><small>' + now[2] + '</small></p>' : '')
  // Always below the mission and its stars, however many lines they take.
  const frame = $('stage').getBoundingClientRect(), under = $('mission').getBoundingClientRect().bottom - frame.top
  const top = Math.ceil((under * $('stage').offsetWidth) / frame.width) + 8
  if (top > 8) box.style.top = Math.max(150, top) + 'px'
  box.querySelector('button').onclick = () => {
    s.noLessons = true
    save()
    lessons()
  }
}
function objectiveText(s) {
  const map = G.maps[s.level]
  let text = tr(map.goal)
  if (map.objective === 'crystals') text += '  ·  ' + (2 - G.rifts(s)) + '/2'
  if (map.objective === 'survive') text += '  ·  ' + Math.min(s.turn, map.turns) + '/' + map.turns
  const next = s.deploying ? 0 : G.incoming(s).length
  if (next) text += '  ·  ' + L('Enemies arrive next turn', 'ศัตรูเสริมเทิร์นหน้า')
  else if (s.waves?.length) text += '  ·  ' + L('Wave: turn ','กำลังเสริม: เทิร์น ') + s.waves[0].turn
  return text
}
// The three stars of a stage, under its goal: what each asks for, and how it stands right now.
function goals(s) {
  if (training || s.tower) return ''
  const { kind, n } = G.maps[s.level].quest, safe = G.unbroken(s), met = G.questMet(s)
  const won = s.result === 'won'
  const count = kind === 'turns' ? '' : ' (' + Math.min(n, s.feats?.[kind] || 0) + '/' + n + ')'
  const row = (bit, lit, lost, text) => '<span class="' + (lit ? 'lit' : lost ? 'lost' : '') + '"><i>' + (lit ? '★' : lost ? '✕' : '☆') + '</i>' + text + starDone(s.level, bit) + '</span>'
  return row(1, won, false, L('Win the stage', 'ชนะด่าน')) +
    row(2, won && safe, !safe, L('No hero falls', 'ไม่มีฮีโร่ล้ม')) +
    row(4, kind === 'turns' ? won && met : met, kind === 'turns' && !met, questText(s.level) + count)
}
// Marks a star this player already earned on an earlier win, apart from how the current battle is going.
function starDone(level, bit) {
  return Heroes.starMask(level) & bit ? ' <em class="earned">✓ ' + L('Done', 'สำเร็จแล้ว') + '</em>' : ''
}
function questText(level) {
  const { kind, n } = G.maps[level].quest
  return {
    turns: L('Win by turn ' + n, 'ชนะภายในเทิร์น ' + n),
    fall: L('Knock enemies into a chasm × ' + n, 'ผลักศัตรูตกเหว × ' + n),
    shock: L('Shock enemies through water × ' + n, 'ช็อตศัตรูผ่านน้ำ × ' + n),
    chain: L('Pincer foes from opposite sides × ' + n, 'หนีบศัตรูจากสองฝั่ง × ' + n),
    slide: L('Bury enemies in avalanches × ' + n, 'ฝังศัตรูด้วยหิมะถล่ม × ' + n),
    storm: L('Let lightning strike enemies × ' + n, 'ให้ฟ้าผ่าศัตรู × ' + n),
  }[kind]
}
// What a marked rift means, shown when the tile is tapped. Which foe is coming stays a surprise.
function arrivalInfo(p) {
  const foe = G.reinforcements(m.s).find((u) => u.p === p)
  if (!foe) return ''
  return '<div class="arrival"><b>' + L('An enemy is coming', 'ศัตรูกำลังจะมา') + '</b>' +
    L('It steps out here at the start of next turn. If someone stands here, it appears on a tile nearby instead.',
      'ศัตรูจะโผล่ที่ช่องนี้ตอนเริ่มเทิร์นหน้า ถ้ามีคนยืนขวางอยู่ จะไปโผล่ช่องใกล้ ๆ แทน') +
    (foe.riftborn ? L(' A crystal is calling it. Break the crystal to stop it.', ' ผลึกเป็นตัวเรียก ทำลายผลึกก่อนก็จะไม่มา') : '') + '</div>'
}
// What the battlefield itself will do next, most urgent first.
function groundWarning(s) {
  const map = G.maps[s.level]
  const crack = s.cracks?.length ? L('Cracked ground collapses at the end of your turn. Move away.', 'พื้นที่ร้าวจะถล่มเมื่อจบเทิร์นนี้ รีบเดินออก') : ''
  const struck = (s.strikes || []).map((v) => G.at(s, v.p)).filter((u) => u && !u.enemy)
  const bolt = s.strikes?.[0]?.kind === 'bolt'
  const strike = !s.strikes?.length ? '' : (bolt
    ? L('⚡ Lightning strikes the marked tiles at the end of your turn. Water spreads it.', '⚡ ฟ้าจะผ่าช่องที่มีเครื่องหมายเมื่อจบเทิร์น ถ้าโดนน้ำจะลามทั้งผืน')
    : L('Rocks fall on the marked tiles at the end of your turn.', 'หินจะถล่มลงช่องที่มีเครื่องหมายเมื่อจบเทิร์นนี้')) +
    (struck.length ? L(' Move ', ' รีบย้าย ') + struck.map((u) => tr(u.name)).join(', ') : '')
  const gale = map.gale && !s.deploying
    ? G.gusty(s)
      ? L('Gale at turn end! Arrows show who will be blown two tiles. Guard, or stand behind a hill, object or ally.', 'ลมกระโชกเมื่อจบเทิร์นนี้! ลูกศรคือคนที่จะปลิว 2 ช่อง ตั้งรับ หรือหลบหลังเนิน สิ่งของ หรือเพื่อน')
      : G.gusty({ ...s, turn: s.turn + 1 }) ? L('The wind is picking up. A gale comes next turn.', 'ลมเริ่มแรงขึ้น เทิร์นหน้าจะมีลมกระโชก') : ''
    : ''
  const coming = G.reinforcements(s)
  const called = coming.some((u) => u.riftborn), wave = coming.some((u) => !u.riftborn)
  const gate = [
    wave && L('Enemies step out of the marked rifts next turn', 'เทิร์นหน้าศัตรูจะโผล่จากช่องที่มีตราหน้ากาก'),
    called && L('A crystal is calling an enemy · break it to stop', 'ผลึกกำลังเรียกศัตรู · ทำลายผลึกเพื่อหยุด'),
  ].filter(Boolean).join('  ·  ')
  const alerts = [crack, strike, gale, gate].filter(Boolean)
  if (alerts.length) return alerts.slice(0, 2).join('  ·  ')
  const dam = map.dam && G.cells.find((p) => G.obj(s, p)?.kind === 7)
  if (dam && (s.turn < 3 || G.obj(s, dam).hp === 1))
    return G.obj(s, dam).hp === 1
      ? L('One more hero attack bursts the dam. Outlined ground will flood.', 'ฮีโร่โจมตีเขื่อนอีกครั้งเดียว น้ำจะท่วมช่องที่มีเส้นขอบสีฟ้า')
      : L('A cracked dam stands at the top edge. Two hero attacks flood the field.', 'มีเขื่อนร้าวอยู่ขอบบนของด่าน ฮีโร่โจมตี 2 ครั้ง น้ำจะท่วมสนาม')
  if (map.flow && s.turn < 3) return L('The river flows. Anyone ending the turn in it drifts one tile along the arrows.', 'แม่น้ำไหลแรง ใครจบเทิร์นในน้ำจะถูกพัดไป 1 ช่องตามลูกศร')
  if (map.flood && s.turn % 2 === 1 && s.turn < map.flood * 2) return L('The water rises next turn and will not drain.', 'น้ำจะสูงขึ้นเทิร์นหน้า และจะไม่ลดลงอีก')
  if (map.tide && s.turn % 4 === 2) return L('The tide rises next turn. Ground beside water will flood.', 'น้ำจะขึ้นเทิร์นหน้า พื้นข้างลำน้ำจะจมน้ำ')
  if (map.tide && s.turn % 4 === 3) return L('High tide! Flooded ground carries lightning for two turns.', 'น้ำขึ้นแล้ว! พื้นที่จมน้ำนำสายฟ้าได้สองเทิร์น')
  return ''
}
// A full-width alert at the start of the turn before reinforcements land.
async function warnReinforcements() {
  const coming = G.reinforcements(m.s),
    n = coming.length
  if (!n || m.s.result) return
  // Crystals call foes again and again: the full alert plays once, later calls use the toast and the marker.
  const rift = coming.every((u) => u.riftborn)
  if (rift && m.s.riftSeen) return
  if (rift) m.s.riftSeen = true
  A.play('alarm')
  $('banner').classList.add('alarm')
  await banner(() => rift ? L('A crystal is calling an enemy', 'ผลึกกำลังเรียกศัตรูออกมา') : L(n + (n > 1 ? ' enemies arrive' : ' enemy arrives') + ' next turn', 'เทิร์นหน้า ศัตรูเสริมทัพ ' + n + ' ตัว'), 1500)
  $('banner').classList.remove('alarm')
}
function beginBattle() {
  if (!free() || !m.s.deploying) return
  delete m.s.deploying
  // Names this battle, so its reward is paid once even if a manual save replays the ending.
  m.s.run = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36)
  refresh()
  save()
  A.play('confirm')
  const talk = m.s.tower ? [] : Scenes.bond(m.s.party)
  scene(talk)
    .then(() => banner(() => tr(map().name)))
    .then(warnReinforcements)
    .then(() => !m.overview && toast(() => (G.incoming(m.s).length ? groundWarning(m.s) : Locale.route(m.s.level))))
}
// Keep the last hero ID for turn history and Tab, but detach all targeting.
const OVERVIEW = -2
function deselect() {
  hideFoe()
  discard()
  clearToast()
  m.action = OVERVIEW
  refresh()
}
// Rebuilding a panel that looks the same still costs a repaint of the whole interface, right when
// a blow lands or the turn changes. Keep every node that would come out equal; only its handlers move over.
const handlers = ['onclick', 'onblur', 'oncontextmenu', 'onpointerenter', 'onpointerleave', 'onpointerdown', 'onpointerup', 'onpointercancel']
function adopt(old, fresh) {
  for (const k of handlers) old[k] = fresh[k]
  fresh.live = old
  for (let i = 0; i < old.children.length; i++) adopt(old.children[i], fresh.children[i])
}
const live = (el) => el.live || el
function swap(box, nodes) {
  nodes.forEach((fresh, i) => {
    const old = box.children[i]
    if (!old) box.append(fresh)
    else if (old.isEqualNode(fresh)) adopt(old, fresh)
    else old.replaceWith(fresh)
  })
  while (box.children.length > nodes.length) box.lastElementChild.remove()
}
const say = (id, text) => $(id).textContent !== text && ($(id).textContent = text)
function fill(el, html) {
  if (el.source === html) return
  el.source = html
  el.innerHTML = html
}
function refresh() {
  m.overview = m.action === OVERVIEW
  document.querySelector('footer').classList.toggle('overview', m.overview)
  if (training) {
    Heroes.labSword(m.s, swordId)
    m.s.practice.sword = swordId
  }
  m.plan = m.s
  if (m.draft != null && m.action !== 0) {
    m.plan = structuredClone(m.s)
    G.move(m.plan, m.plan.units[m.id], m.draft)
  }
  let projection = m.plan
  if (!m.busy && m.draft != null && m.action === 0) {
    projection = structuredClone(m.s)
    G.move(projection, projection.units[m.id], m.draft)
  }
  m.intents = m.busy ? [] : G.intents(projection)
  clear()
  const s = m.plan,
    u = s.units[m.id],
    a = m.action
  m.legal = m.busy || s.result || a < 0 ? [] : G.targets(s, u, a, m.first)
  m.reach = m.busy || s.result ? [] : G.coverage(s, u, a, m.first)
  if (G.multi(a)) m.legal = m.legal.filter((p) => !m.first?.includes(p))
  // While walking, a tap on a foe uses the first skill from the drafted tile, so the arrows show that shot.
  const shooter = projection.units[m.id]
  m.aims = m.busy || s.result || s.deploying || m.overview || !shooter?.hp ? {}
    : a > 0 ? G.aims(s, u, a, m.first) : G.aims(projection, shooter, shooter.actions[0])
  $('party').disabled = m.busy
  $('chapter').textContent = s.tower
    ? L('Endless Tower · Floor ', 'หอคอยไร้ยอด · ชั้น ') + s.tower.floor + L(' · Best ', ' · สถิติ ') + Heroes.towerBest()
    : L('Chapter ', 'บท ') + (Math.floor(s.level / G.CHAPTER) + 1) + L(' · Stage ', ' · ด่าน ') +
    ((s.level % G.CHAPTER) + 1) + ' / ' + G.CHAPTER +
    (s.hard ? L('  •  Eclipse', '  •  คราส') : '')
  if (!training) {
    say('place', tr(map().name))
    say('objective', objectiveText(s))
  }
  $('objective').classList.toggle('tight', !!s.waves?.length || !!s.spawn?.length)
  fill($('goals'), goals(s))
  say('turn', L('Turn ', 'เทิร์น ') + s.turn)
  if (training) {
    $('chapter').textContent = L('Practice · ∞ MP', 'สนามทดลอง · ∞ มานา')
    $('place').textContent = tr(G.raiders[s.practice.foe]?.name || G.cast[s.practice.foe][0]) + '  × ' + s.practice.kills
    $('objective').textContent = L('Change hero / enemy  ·  T', 'เปลี่ยนฮีโร่ / ศัตรู  ·  T')
  }
  lessons()
  $('faces').classList.toggle('labFaces', training)
  const faces = []
  for (const t of s.units.filter((t) => t.hp)) {
    if (t === G.alive(s, true)[0]) faces.push(Object.assign(document.createElement('span'), { className: 'divide', textContent: '»' }))
    const b = document.createElement('button')
    b.className =
      'face' +
      (t.enemy ? ' enemy' : '') +
      (!m.overview && m.id === t.id ? ' active' : '') +
      (t.acted && t.moved ? ' spent' : '')
    b.style.setProperty('--hp', t.hp / t.max)
    b.innerHTML =
      '<i style="background-position:' + (t.k % 3) * 50 + '% ' + Math.floor(t.k / 3) * 100 + '%"></i>'
    if (G.raiders[t.job]) b.innerHTML = Story.portrait(t.k,t.job)
    else if (t.job) b.firstChild.classList.add(t.job)
    if (t.k >= 6)
      b.firstChild.style.cssText = 'background:#12253d url(art/unit' + t.k + '.webp) 55% 10%/140% auto'
    const threat = m.intents.find(v => v.danger && v.id === t.id)
    if (threat) b.insertAdjacentHTML('beforeend', '<strong class="intentAlert">!</strong>')
    const cover = !t.briar && s.board[t.p].ground === 'brush'
    if (cover)
      b.insertAdjacentHTML(
        'beforeend',
        '<svg class="cover-leaf" aria-hidden="true" viewBox="0 0 24 24"><path fill="#bcff8d" d="M5 18Q0 4 20 3Q21 21 7 19L16 8Z"/></svg>',
      )
    b.setAttribute(
      'aria-label',
      tr(t.name) + ' ' + t.hp + L(' HP', ' ชีวิต') + (threat ? L(' · Danger', ' · อันตราย') : '') + (cover ? L(' · Cover', ' · พรางตัว') : ''),
    )
    b.onclick = () => {
      if (s.deploying) return t.enemy ? showEnemy(t) : pickHero(t.id)
      if (!free()) return
      if (m.action > 0) {
        if (m.legal.includes(t.p)) return stage(t.p)
        // An offensive skill still allows changing heroes from the portrait strip.
        if (t.enemy || [5, 6, 18, 19, 31, 37, 44].includes(m.action)) return targetWarning(t.p)
      }
      if (t.enemy) showEnemy(t)
      else select(m.s.units[t.id])
    }
    b.onpointerenter = () => {
      if (!m.busy) {
        if (m.pending != null) return
        if (m.action > 0 && (t.enemy || m.legal.includes(t.p))) return display(t.p)
        inspect(t)
        showUnit(t)
      }
    }
    b.onpointerleave = clear
    faces.push(b)
  }
  swap($('faces'), faces)
  const hero = profileHero()
  renderProfile(hero)
  renderFoe()
  $('formation').hidden = !s.deploying
  document.querySelector('footer').classList.toggle('deploying', !!s.deploying)
  if (s.deploying) {
    $('bar').replaceChildren()
    return renderFormation()
  }
  const slots = []
  $('squad').replaceChildren()
  // Four groups read left to right: move, attacks, ultimate, support. Number keys keep their order.
  const group = (k) => (!k ? 'walk' : G.skills[k].ultimate ? 'finisher' : [11, 36, 37].includes(k) ? 'support' : 'attack')
  const captions = { attack: L('Skills', 'สกิล'), support: L('Support', 'เสริม') }
  let previous
  skillSet(hero).forEach((k, i) => {
    const wrap = document.createElement('div'),
      b = document.createElement('button')
    const part = group(k)
    wrap.className = part + (part !== previous ? ' first' : '')
    if (part !== previous && captions[part]) wrap.dataset.group = captions[part]
    previous = part
    b.className = 'skill' + (G.skills[k].ultimate ? ' ultimate' : '') + (a === k ? ' chosen' : '')
    const remaining = G.cooldown(m.s, hero, k)
    if (G.skills[k].ultimate && !training && hero.gauge === 100 && !remaining) b.classList.add('charged')
    if (remaining) b.classList.add('cooling')
    const redo = k === 0 && canReposition()
    b.disabled = m.busy || (!redo && !availability(m.s.units[hero.id], k))
    b.innerHTML =
      '<i class="icon" style="' +
      skillIcon(k) +
      '"><span class="key">' +
      (i + 1) +
      '</span>' +
      (remaining
        ? '<span class="cooldown">' + icon('clock') + L('T', 'เทิร์น ') + hero.readyOn[k] + '</span>'
        : '') +
      (!training && G.skills[k].ultimate && !remaining ? '<span class="cost energy">✦ ' + hero.gauge + '%</span>' : '') +
      (!training && G.skills[k].cost
        ? '<span class="cost">' + G.skills[k].cost + L(' MP</span>', ' มานา</span>')
        : '') +
      '</i><span class="label">' +
      (redo ? L('Reposition', 'เลือกจุดใหม่') : G.skills[k].ultimate ? L('Ultimate', 'ท่าไม้ตาย') : tr(G.skills[k].name)) +
      '</span>'
    const describe = () => {
      if (!m.busy && m.pending == null)
        buttonTip(
          live(wrap),
          redo ? L('Reposition from the original tile', 'เลือกจุดเดินใหม่จากตำแหน่งเดิม') : skillInfo(k),
          true,
        )
    }
    const held = inspectable(wrap, describe)
    b.onclick = (e) => {
      if (!held() || e.detail === 0) choose(k)
    }
    wrap.append(b)
    slots.push(wrap)
  })
  if (G.passives[hero.k]) slots.push(passiveSlot(hero.k))
  swap($('bar'), slots)
  say('phase', m.enemy ? L('Enemy Phase', 'เทิร์นศัตรู') : L('Player Phase', 'เทิร์นของเรา'))
  $('phase').style.color = m.enemy ? '#ff9887' : ''
  $('waitHero').hidden = !!(training || m.overview || s.deploying || m.enemy || s.result)
  $('waitHero').disabled = m.busy || hasPlan() || !u.hp || u.enemy || (u.acted && u.moved)
  say('waitHero', L('End unit', 'จบเทิร์นตัวนี้') + ' ↵')
  $('end').disabled = m.busy || hasPlan()
  $('undo').disabled = m.busy || (!hasPlan() && !historyStack.length)
  const hint = $('hint')
  hint.textContent =
    m.busy || s.result || m.overview
      ? ''
      : a === 37
        ? L('Sky Wings · Choose another ally within 4 tiles', 'ปีกสวรรค์ · เลือกเพื่อนคนอื่นในระยะ 4 ช่อง')
        : m.draft != null && a > 0
          ? L('Aim from the ghost · Press 1 to reposition', 'เล็งจากเงา · กด 1 เพื่อเปลี่ยนจุดเดิน')
          : a < 0
            ? L('Select another hero or end your turn', 'เลือกฮีโร่คนอื่นหรือจบเทิร์น')
            : a === 0
              ? m.draft == null
                ? L(
                    'Tap a blue tile to move · Tap elsewhere to deselect',
                    'แตะช่องสีฟ้าเพื่อเดิน · แตะที่ว่างเพื่อเลิกเลือก',
                  )
                : u.acted
                  ? L('Click to reposition · Space to move', 'คลิกเปลี่ยนจุด · Space ยืนยันเดิน')
                  : L(
                      'Choose a skill to preview from here · Space to move',
                      'เลือกสกิลเพื่อดูผลจากจุดนี้ · Space ยืนยันเดิน',
                    )
              : a === 6
                ? m.first == null
                  ? L('Choose a unit or the center of a seal', 'เลือกตัวละครหรือจุดกลางตราเวท')
                  : G.mark(s, m.first)
                    ? L('Choose a new center for the seal', 'เลือกจุดกลางตราเวทใหม่')
                    : L('Choose the second unit to exchange', 'เลือกตัวละครอีกตัวเพื่อสลับที่')
                : a === 11
                  ? L('Select ', 'เลือก ') + tr(u.name) + L(' to guard', ' เพื่อตั้งรับ')
                  : !m.legal.length
                    ? a === 2
                      ? L('Point at a foe · R to compare angles', 'ชี้ศัตรู · กด R เพื่อหามุมผลัก')
                      : L('No targets in range · Choose another action', 'ไม่มีเป้าหมายในระยะ · เลือกคำสั่งอื่น')
                    : tr(G.skills[a].name) +
                      '  ·  ' +
                      (a === 3
                        ? L('Choose a landing tile', 'เลือกช่องลงพื้น')
                        : a === 2
                          ? L('Choose a target in a straight line', 'เลือกเป้าหมายในแนวตรง')
                          : a === 25
                            ? L('Choose a tile or a foe · R to turn', 'เลือกช่องหรือศัตรู · กด R เพื่อหมุน')
                            : L('Choose a target', 'เลือกเป้าหมาย'))
  if (G.multi(a) && !m.busy && !s.result)
    hint.textContent =
      tr(G.skills[a].name) + L(' · Pick tile ', ' · เลือกช่อง ') + ((m.first?.length || 0) + 1) + ' / 3'
  hint.style.display = hint.textContent ? 'block' : 'none'
}
// A touch hold inspects even a disabled skill. The returned check lets a slot ignore only the click that follows.
function inspectable(wrap, describe) {
  let holdTimer,
    inspecting = false
  wrap.style.pointerEvents = 'auto'
  wrap.oncontextmenu = (e) => e.preventDefault()
  wrap.onpointerenter = (e) => {
    if (e.pointerType === 'mouse') describe()
  }
  wrap.onpointerdown = (e) => {
    if (!e.isPrimary) return
    inspecting = false
    if (e.pointerType === 'mouse') return
    holdTimer = setTimeout(() => {
      if (!live(wrap).isConnected) return
      inspecting = true
      describe()
    }, 380)
  }
  wrap.onpointerup = wrap.onpointercancel = (e) => {
    if (!e.isPrimary) return
    clearTimeout(holdTimer)
    if (inspecting) $('tooltip').style.display = 'none'
  }
  wrap.onpointerleave = (e) => {
    if (e.pointerType === 'mouse') clear()
  }
  return () => inspecting
}
// The hero's always-on trait closes the skill bar. It explains itself and never becomes the chosen action.
function passiveSlot(k) {
  const wrap = document.createElement('div'),
    b = document.createElement('button')
  wrap.className = 'trait first'
  b.className = 'skill'
  b.type = 'button'
  b.setAttribute('aria-label', L('Passive: ', 'พาสซีฟ: ') + passiveText(k, 0))
  b.innerHTML =
    '<i class="icon" style="' + passiveIcon(k) + '"><span class="cost">' + L('Passive', 'พาสซีฟ') +
    '</span></i><span class="label">' + passiveText(k, 0) + '</span>'
  const describe = () => {
    if (!m.busy && m.pending == null) buttonTip(live(wrap), passiveInfo(k), true)
  }
  const held = inspectable(wrap, describe)
  b.onclick = (e) => {
    if (!held() || e.detail === 0) describe()
  }
  b.onblur = clear
  wrap.append(b)
  return wrap
}
function free() {
  return !m.busy && !modal && !m.s.result
}
function hasPlan() {
  return m.pending != null || m.draft != null || m.first != null
}
function discard() {
  m.pending = m.draft = m.first = null
  m.routePlan = null
}
function canReposition() {
  const last = historyStack.at(-1)
  return !m.busy && active().moved && !active().acted && last?.id === m.id && !last.s.units[m.id].moved
}
function select(u) {
  if (!free() || !u.hp || u.enemy) return
  A.play('tap')
  discard()
  m.id = u.id
  m.action = defaultMode(u)
  m.first = null
  hideFoe()
  refresh()
}
function cycle() {
  const pool = G.alive(m.s, false)
  const ready = pool.filter((t) => !t.acted || !t.moved)
  const list = ready.length ? ready : pool
  select(list.find((t) => t.id > m.id) || list[0])
}
function choose(a) {
  if (!free()) return
  if (a === 0 && canReposition()) {
    discard()
    return undo()
  }
  if (G.cooldown(m.s, active(), a)) {
    const ready = active().readyOn[a]
    return toast(() => L('Ready on turn ', 'พร้อมเทิร์น ') + ready)
  }
  if (!availability(active(), a)) return
  m.pending = null
  A.play('tap')
  m.first = null
  m.action = a
  refresh()
  // A skill that can only target its user needs no tile tap: go straight to Confirm.
  if (selfOnly()) stage(m.legal[0], true)
}
const selfOnly = () =>
  m.action > 0 && G.skills[m.action].range === 0 && m.legal.length === 1 && m.legal[0] === m.plan.units[m.id].p
function intentInfo(t) {
  if (!t.enemy || m.busy || m.s.deploying) return ''
  if (training) return badge('star', L('Stationary · Respawns', 'เป้านิ่ง · เกิดใหม่'))
  const v = m.intents?.find(x => x.id === t.id)
  if (!v) return '<small>' + L('No action expected', 'คาดว่าจะไม่ได้ออกท่า') + '</small>'
  const parts = []
  if (v.recovering) parts.push(v.resource === 'mana' ? L('MP rune', 'รูนมานา') : L('HP rune', 'รูนชีวิต'))
  if (v.stopped) parts.push(L('Skip action', 'ข้ามการกระทำ'))
  else if (v.guarding) parts.push(L('Guards its post until you come close', 'เฝ้าจุดนี้ จะขยับเมื่อเราเข้าใกล้'))
  else if (v.prop != null) {
    parts.push(L('Strikes the ', 'จะตี') + tr(G.props[G.obj(m.s, v.prop).kind][0]))
    for (const victim of v.splash) parts.push('✹ ' + tr(m.s.units[victim.id].name) + ' −' + victim.damage)
  } else if (v.mend != null) parts.push(L('Heals ', 'รักษา ') + tr(m.s.units[v.mend].name))
  else if (v.target != null) {
    parts.push((v.ultimate ? L('Ultimate', 'ท่าไม้ตาย') : L('Attack', 'โจมตี')) +
      ' → ' + tr(m.s.units[v.target].name) + ' −' + v.damage)
    parts.push(L('Hit ', 'แม่น ') + v.accuracy + '% · ' + L('Crit ', 'คริ ') + v.crit + '% (−' + v.critDamage + ')')
    if (v.isolated) parts.push(L('Isolated +18','แยกเดี่ยว +18'))
    if (v.bind) parts.push(L('Bound for 1 turn','ตรึง 1 เทิร์น'))
    for (const victim of v.splash || []) parts.push('✹ ' + tr(m.s.units[victim.id].name) + ' −' + victim.damage)
    if (v.gain) parts.push('✦ +' + v.gain)
    if (v.chain) parts.push(L('Pincer ', 'หนีบ ') + tr(m.s.units[v.chain.id].name) + ' −' + v.chain.damage)
    if (v.bash) parts.push(v.bash.damage ? L('Slams it into the wall −', 'พุ่งชนอัดกำแพง −') + v.bash.damage : L('Drives it back', 'พุ่งชนจนถอย'))
    if (v.gap != null) parts.push(L('Lethal shove', 'ผลักตกเหว'))
    else if (v.lethal) parts.push(L('Lethal', 'ถึงตาย'))
    if (v.seals.length) parts.push(L('Delayed seals ', 'ตราระเบิดภายหลัง ') + v.seals.map(x => x.n).join(' / '))
  } else if (!parts.length) parts.push(v.path.length ? L('Advance', 'เคลื่อนที่') : L('Wait', 'รอ'))
  return '<div class="intentInfo' + (v.danger ? ' danger' : '') + '">' +
    L('If you end now', 'ถ้าจบเทิร์นตอนนี้') + ' · ' + parts.join(' · ') + '</div>'
}
function showEnemy(t) {
  if (!free()) return
  clear()
  inspect(t)
  hovered = t.p
  showUnit(t, true)
}
// Rockfall or lightning announced for this tile. Lightning also covers the whole pool it lands in.
function strikeInfo(p) {
  const s = m.s
  const k = s.strikes?.find(
    (v) => v.p === p || (v.kind === 'bolt' && s.board[v.p].ground === 'water' && G.flood(s, v.p, 'water').includes(p)),
  )
  if (!k) return ''
  const bolt = k.kind === 'bolt'
  return (
    '<div class="warning">⚠ ' +
    (bolt ? L('Lightning', 'ฟ้าผ่า') : L('Rockfall', 'หินถล่ม')) +
    L(' at the end of your turn · ' + k.n + ' damage', 'เมื่อจบเทิร์นเรา · ดาเมจ ' + k.n) +
    '</div><small>' +
    L('Hits whoever stands here, hero or enemy. Step away, or push an enemy in.', 'โดนทุกคนที่ยืนช่องนี้ ทั้งเราและศัตรู เดินหลบออก หรือผลักศัตรูเข้ามาก็ได้') +
    '</small>'
  )
}
// A tap on open ground explains the tile when there is anything worth knowing.
function explain(p) {
  if (p == null) return
  const html = terrain(p)
  if (html.replace(/<[^>]+>/g, '') === L('Stone', 'พื้นหิน')) return
  V.hover(p)
  hovered = p
  const [x, y] = V.coord(p)
  tip(html, x + (x < 800 ? 300 : -300), Math.max(170, Math.min(y - 60, 560)))
}
function terrain(p) {
  const s = m.s,
    t = s.board[p],
    o = t.obj,
    seal = G.mark(s, p)
  const boundByThorns = G.at(s, p)?.briar
  return (
    (t.rune === 'mana'
      ? L(
          '<b>◆ Mana rune</b> · Either side gains up to 20 MP at turn start.<br>',
          '<b>◆ รูนมานา</b> · ทั้งสองฝ่ายฟื้นมานาสูงสุด 20 เมื่อเริ่มเทิร์น<br>',
        )
      : t.rune
        ? '<b>✚ ' + tr(G.props[1][0]) + '</b> · ' + tr(G.props[1][2]) + '<br>'
        : '') +
    (o
      ? '<b>' +
        tr(G.props[o.kind][0]) +
        ' · ' +
        o.hp +
        (o.kind === 7 ? L(' more hits</b><br>', ' ครั้งจะพัง</b><br>') : L(' HP</b><br>', ' ชีวิต</b><br>')) +
        (o.kind === 4 && G.maps[s.level].objective === 'crystals'
          ? L('Break both rift crystals to win. Each calls an enemy every 2 turns until it breaks.', 'ทำลายคริสตัลทั้ง 2 ก้อนเพื่อชนะด่าน แต่ละก้อนเรียกศัตรูทุก 2 เทิร์นจนกว่าจะแตก')
          : tr(G.props[o.kind][2]) + (o.kind === 7 ? Tactics.flooding(s, p) : ''))
      : '<em>' +
        {
          water: L('Water · Conducts Arc Bolt', 'น้ำ · นำไฟฟ้าจากสายฟ้า'),
          brush: boundByThorns
            ? L('Brush', 'พุ่มไม้')
            : L('Camouflage · Ranged damage −50%', 'พรางตัว · ดาเมจระยะไกล −50%'),
          stone: t.h ? '' : L('Stone', 'พื้นหิน'),
          ice: L('Ice · Slide up to 4 tiles', 'น้ำแข็ง · ผลักไกล 4 ช่อง'),
          snow: L('Snow · Costs 1 more step · Fire melts it', 'หิมะ · เดินเปลืองเพิ่ม 1 · ไฟละลายเป็นน้ำ'),
          gap: L('Ravine · Impassable', 'เหวลึก · เดินข้ามไม่ได้'),
          rock: L('Mountain · Nobody can enter. Shove a foe into it for heavy damage', 'ภูเขา · ไม่มีใครเดินเข้าได้ ผลักศัตรูไปกระแทกจะเจ็บหนัก'),
          bridge: L('Stone bridge', 'สะพานหิน'),
        }[t.ground] +
        (t.h ? (t.ground === 'stone' ? '' : '<br>') + icon('high') + Locale.elevation(t.h) : '') +
        '</em>') +
    (t.thornsUntil ? L('<br>Thorns · Flammable', '<br>กิ่งหนาม · ติดไฟได้') : '') +
    (t.mist
      ? L('<br>Steam · Foes −25% hit chance · Heroes take half ranged damage', '<br>หมอกไอน้ำ · ศัตรูแม่น −25% · ฮีโร่โดนระยะไกลครึ่งเดียว')
      : '') +
    (G.maps[s.level].flow && t.ground === 'water' ? L('<br>Current · Drift 1 tile at turn end', '<br>กระแสน้ำ · จบเทิร์นถูกพัดไป 1 ช่อง') : '') +
    strikeInfo(p) +
    (s.cracks?.includes(p) ? L('<br>⚠ Collapses at turn end · 45 damage', '<br>⚠ ถล่มเมื่อจบเทิร์น · ดาเมจ 45') : '') +
    G.fallen(s)
      .filter((v) => v.p === p)
      .map((v) => '<br>✚ ' + tr(v.unit.name) + L(' fell here', ' ล้มที่นี่') +
        (v.free ? '' : L(' · clear this tile to revive', ' · ช่องต้องว่างก่อนจึงชุบได้')))
      .join('') +
    arrivalInfo(p) +
    (seal
      ? L('<br>Seal · ', '<br>ตราเวท · ') +
        s.marks
          .filter((k) => k.p === p)
          .map((k) => k.n)
          .join(' + ') +
        L(' at turn end · Time Fold can move it', ' เมื่อจบเทิร์น · ใช้พับมิติย้ายได้')
      : '')
  )
}
function forecast(fx) {
  m.forecast = {}
  for (const f of fx)
    if (f.num && /^[+−]/.test(f.num))
      m.forecast[f.p] = (m.forecast[f.p] || 0) + Number(f.num.replace('−', '-'))
}
function fitPanel() {
  const box = $('tactics')
  $('reading').classList.toggle('compact', false)
  if (box.offsetHeight > 500) $('reading').classList.add('compact')
  // A long forecast is shrunk to fit. Grow its buttons by the same amount so they stay easy to press.
  const decision = $('decision')
  decision.style.removeProperty('--fit')
  const shrink = Math.min(1, 571 / box.offsetHeight)
  if (shrink < 1) decision.style.setProperty('--fit', Math.min(1.25, 1 / shrink))
  box.style.transform = 'scale(' + Math.min(1, 571 / box.offsetHeight) + ')'
}
function panel(p, html, confirm = '') {
  const box = $('tactics')
  box.classList.toggle('right', V.coord(p)[0] < 800)
  box.hidden = false
  $('reading').innerHTML = html
  for (const el of $('reading').querySelectorAll('details')) el.ontoggle = fitPanel
  $('compare').hidden = true
  $('decision').hidden = !confirm
  $('confirm').textContent = confirm
  fitPanel()
}
function showMove() {
  m.helps = G.helps(m.s, active(), m.draft)
  const risk = G.fallRisk(m.s, active(), m.draft)
  m.fallArrows = risk ? [{ from: m.draft, gap: risk.gap }] : null
  const incoming = m.intents.flatMap(v => {
    const splash = v.splash?.find(x=>x.id===m.id)
    if (splash) return [tr(m.s.units[v.id].name) + ' ✹ −' + splash.damage]
    if (v.target !== m.id) return []
    return [
    tr(m.s.units[v.id].name) + ' −' + (v.damage + (v.chain?.damage || 0)) +
    (v.bind ? L(' · Bind',' · ตรึง') : '') +
    (v.isolated ? L(' · Isolated',' · แยกเดี่ยว') : '') +
    (v.lethal ? L(' · Lethal', ' · ถึงตาย') : '')]
  }).join(' · ')
  const warning = incoming ? '<div class="warning">' + L('Incoming if you end here · ', 'ถ้าจบเทิร์นที่นี่ · ') + incoming + '</div>' : ''
  panel(m.draft, Tactics.move(m.s, active(), m.draft, m.routePlan) + warning + strikeInfo(m.draft) + arrivalInfo(m.draft), L('Move ␣', 'ยืนยันเดิน ␣'))
}
function preview(e) {
  if (!free() || m.pending != null) return
  if (m.overview) {
    clear()
    return
  }
  if (m.s.deploying) {
    const p = V.pick(e)
    clear()
    V.hover(p)
    if (p != null) {
      const u = G.at(m.s, p)
      const [x, y] = V.coord(p)
      const slot = m.legal.indexOf(p) + 1
      const action = slot
        ? '<b>' +
          L('Slot ', 'ช่อง ') +
          slot +
          ' · ' +
          (u === active()
            ? L('Current position', 'ตำแหน่งปัจจุบัน')
            : u
              ? L('Swap with ', 'สลับที่กับ ') + tr(u.name)
              : L('Place ', 'วาง ') + tr(active().name)) +
          '</b><br>'
        : ''
      if (u) showUnit(u)
      if (action || !u) tip(action + terrain(p), x + 230, y - 100)
    }
    return
  }
  display(V.pick(e))
}
// Cycle alternative legal starting tiles in a stable order. Never commit a move here.
function angles(p) {
  const u = active(),
    a = m.action
  if (u.moved || u.acted || ![1, 2, 4, 8].includes(a) || !G.at(m.s, p)?.enemy) return []
  const routes = G.paths(m.s, u)
  const options = [u.p, ...Object.keys(routes).map(Number)].filter(
    (q) =>
      G.dist(q, p) <= G.range(m.s, { ...u, p: q }, a) && !(G.bolts.includes(a) && G.screen(m.s, q, p) != null) && (a !== 2 || G.X(q) === G.X(p) || G.Y(q) === G.Y(p)),
  )
  // Compare different approach directions before cycling through similar tiles.
  const cost = (q) => routes[q]?.cost ?? 0
  const groups = new Map()
  for (const q of options.sort((l, r) => cost(l) - cost(r))) {
    const sector = Math.round((Math.atan2(G.Y(q) - G.Y(p), G.X(q) - G.X(p)) * 4) / Math.PI)
    if (!groups.has(sector)) groups.set(sector, [])
    groups.get(sector).push(q)
  }
  const ordered = []
  while (ordered.length < options.length)
    for (const group of groups.values()) if (group.length) ordered.push(group.shift())
  return ordered
}
// Swing the ice wall round to the other axis, on the tile already picked or under the pointer.
function turnWall() {
  if (!free()) return
  const p = m.pending ?? hovered
  A.play('tap')
  m.turned = !m.turned
  hovered = null
  if (m.pending != null) return stage(p, true)
  if (p != null) display(p)
}
function compare() {
  if (m.action === 25) return turnWall()
  if (!free() || !m.angles?.length) return
  const p = hovered,
    choices = m.angles
  const q = choices[(choices.indexOf(m.plan.units[m.id].p) + 1) % choices.length]
  m.pending = null
  m.draft = q === active().p ? null : q
  m.routePlan = m.draft == null ? null : G.paths(m.s, active())[q]
  refresh()
  stage(p)
}
function display(p) {
  if (hovered === p) return
  clear()
  hovered = p
  V.hover(p)
  if (p == null) return
  const s = m.plan,
    a = m.action,
    u = G.at(s, p),
    t = s.board[p],
    legal = m.legal.includes(p)
  m.angles = angles(p)
  let info = ''
  if (legal && a === 0) {
    m.route = G.paths(s, active())[p].path
    m.helps = G.helps(s, active(), p)
    if (t.thornsUntil || t.rune || t.h || t.ground !== 'stone' || G.mark(s, p) || G.incoming(s).includes(p)) info = terrain(p)
    const danger = G.fallRisk(s, active(), p)
    if (danger) {
      m.fallArrows = [{ from: p, gap: danger.gap }]
      info +=
        '<div class="warning">' +
        tr(danger.enemy) +
        L(' can shove you off this edge', ' อาจผลักตกเหว') +
        '</div>'
    }
  } else if (legal) {
    m.preview = G.affected(s, a, p, s.units[m.id].p, m.turned)
    if (G.multi(a)) {
      m.preview = [...(m.first || []), p]
      if (a === 47) m.preview = [...new Set(m.preview.flatMap((q) => G.area(q)))]
      if ((m.first?.length || 0) < 2)
        return panel(p, Tactics.title(s, a, p) + '<small>' + Locale.skillTip(a, m.plan.units[m.id]) + '</small>')
    }
    if (a === 6 && m.first !== null && G.mark(s, m.first)) m.preview = G.area(p)
    if (a !== 6 || m.first !== null) {
      const r = G.predict(s, s.units[m.id], a, p, a === 25 ? m.turned : m.first)
      m.helps = r.chain?.id != null ? [r.chain] : null
      for (const e of r.fx) {
        if (e.element === 'combust') m.preview = [...new Set([...m.preview, ...G.area(e.p)])]
      }
      m.fallArrows = r.fx.filter((e) => e.fall).map((e) => ({ from: e.from, gap: e.p }))
      forecast(r.fx.map((e) => (e.id == null ? e : { ...e, p: s.units[e.id].p })))
      const choices = m.angles
      const extra =
        choices.length > 1
          ? L('<div class="angle-tip">Angle ', '<div class="angle-tip">มุม ') +
            (choices.indexOf(s.units[m.id].p) + 1) +
            ' / ' +
            choices.length +
            '</div>'
          : ''
      return panel(p, Tactics.action(s, s.units[m.id], a, p, m.first, r) + extra)
    } else
      return panel(
        p,
        Tactics.title(s, a, p) +
          '<small>' +
          (G.mark(s, p)
            ? L('Choose this seal, then pick a new center', 'คลิกเลือกตรา แล้วเลือกจุดระเบิดใหม่')
            : L('Select this unit, then another to swap with', 'คลิกเลือกตัวแรก แล้วเลือกตัวที่จะสลับด้วย')) +
          L(' · 100% success · No counter</small>', ' · สำเร็จ 100% · ไม่สวนกลับ</small>'),
      )
  } else if (u?.enemy && a > 0) {
    const d = G.dist(s.units[m.id].p, p)
    const why =
      a === 16 && d <= G.range(s, s.units[m.id], a)
        ? L('Aim beside the enemy on an empty tile', 'เลือกช่องว่างข้างศัตรู')
        : a === 55
        ? L('Choose an empty tile behind the enemy, in a straight line', 'เลือกช่องว่างด้านหลังศัตรู ในแนวตรง')
        : a === 56
        ? L('Choose a tile in a straight line from Hayate', 'เลือกช่องในแนวตรงจากฮายาเตะ')
        : a === 3
          ? L('Preview a leap on an empty adjacent tile', 'เลือกช่องว่างข้างศัตรูเพื่อดูผลกระโดด')
          : a === 11
            ? L('Select yourself to guard', 'เลือกตัวเองเพื่อตั้งรับ')
            : a === 2 && d <= 2
              ? L('Target must be in a straight line', 'ต้องอยู่ในแนวตรง')
              : a === 6 && m.first != null
                ? L('Choose another target within 6 tiles', 'เลือกเป้าหมายอื่นภายใน 6 ช่อง')
                : d <= G.range(s, s.units[m.id], a) && G.bolts.includes(a) && G.screen(s, s.units[m.id].p, p) != null
                ? L('An ice wall blocks the shot', 'กำแพงน้ำแข็งบังอยู่ ยิงไม่ผ่าน')
                : L('Out of range · Distance ', 'อยู่นอกระยะ · ห่าง ') +
                  d +
                  L(' / Reach ', ' / ยิงถึง ') +
                  G.range(s, s.units[m.id], a)
    if (m.angles.length) {
      const q = m.angles[0],
        trial = structuredClone(m.s),
        hero = trial.units[m.id]
      if (hero.p !== q) G.move(trial, hero, q)
      const r = G.predict(trial, hero, a, p)
      return panel(
        p,
        '<div class="warning">' +
          why +
          L('</div><div class="angle-tip">After moving', '</div><div class="angle-tip">หลังเดินเข้าระยะ') +
          L(' · Click or press R to try</div>', ' · คลิกหรือกด R เพื่อลอง</div>') +
          Tactics.action(trial, hero, a, p, m.first, r),
      )
    }
    return panel(
      p,
      Tactics.title(s, a, p) +
        '<div class="warning">' +
        why +
        L(
          '</div><small>Invalid tile for this skill · No effect</small>',
          '</div><small>ใช้สกิลที่ช่องนี้ไม่ได้ · ไม่มีผล</small>',
        ),
    )
  } else if (u) {
    if (u.enemy) inspect(u)
    showUnit(u)
  } else if (t.obj || G.mark(s, p) || t.thornsUntil || t.rune || t.h || t.ground !== 'stone')
    info = terrain(p)
  if (info) {
    const [x, y] = V.coord(p)
    tip(info, x + (x < 800 ? 228 : -228), Math.min(y - 90, 548))
  }
}
function remember() {
  if (training && historyStack.length >= 20) historyStack.shift()
  historyStack.push({ s: structuredClone(m.s), id: m.id })
}
function undo() {
  if (free() && hasPlan()) {
    discard()
    m.action = defaultMode(active())
    return refresh()
  }
  if (!free() || !historyStack.length) return
  A.play('tap')
  Object.assign(m, historyStack.pop())
  m.first = null
  m.action = defaultMode(active())
  V.reset()
  refresh()
  save()
}
async function travel(u, path) {
  await V.play(Motion.move(u, path, fast))
}
const kinds = ['', 'gold', 'gold', 'gold', 'arc', 'heal', 'arc', 'heal', 'fire', 'leaf', 'fire', 'guard']
async function playChain(s, chain) {
  const helper = s.units[chain.id],
    target = s.units[chain.target]
  const a = chain.action
  const kind = G.skills[a]?.kind || kinds[a] || (a === 12 ? 'arc' : 'fire')
  toast(() => '✦ ' + (chain.pincer ? L('Pincer', 'หนีบ') : L('Assist', 'ช่วยตี')) + ' · ' + tr(helper.name))
  await V.play(Motion.attack(helper, a, target.p, kind, fast), () => G.assist(s, chain))
}
function stage(p, silent = false) {
  if (!free() || !m.legal.includes(p)) return
  if (training && m.s.practice.elements && !m.s.log.length) clearToast()
  if (!silent) A.play('tap')
  m.pending = null
  if (!m.action) {
    m.draft = p
    m.routePlan = G.paths(m.s, active())[p]
    refresh()
    return
  }
  if (G.multi(m.action) && (m.first?.length || 0) < 2) {
    m.first = [...(m.first || []), p]
    return refresh()
  }
  if (m.action === 6 && m.first === null) {
    m.first = p
    refresh()
    return
  }
  hovered = null
  display(p)
  m.pending = p
  $('compare').hidden = m.action !== 25 && m.angles.length < 2
  $('compare').textContent = m.action === 25 ? L('Turn R', 'หมุน R') : L('Compare R', 'เปลี่ยนมุม R')
  $('decision').hidden = false
  $('confirm').textContent =
    (m.draft != null ? L('Move + ', 'เดิน + ') : L('Confirm ', 'ยืนยัน ')) + tr(G.skills[m.action].name) + ' ␣'
  $('hint').textContent = L('Space · Confirm    /    Esc · Cancel', 'Space ยืนยัน   /   Esc ยกเลิก')
  $('hint').style.display = 'block'
  $('waitHero').disabled = true
  $('end').disabled = true
  $('undo').disabled = false
  fitPanel()
}
function confirmPlan() {
  if (!free()) return
  const p = m.action === 0 ? m.draft : m.pending
  if (p == null || !m.legal.includes(p)) return
  A.play('confirm')
  return perform(p)
}
async function perform(p) {
  if (!free() || !m.legal.includes(p)) return
  const s = m.s,
    u = active(),
    a = m.action,
    first = m.action === 25 ? m.turned : m.first,
    from = u.p
  const dest = m.draft
  remember()
  discard()
  m.busy = true
  refresh()
  if (dest != null) {
    const path = G.move(s, u, dest)
    await travel(u, [from, ...path])
  }
  if (a) {
    const report = {}
    await V.play(Motion.attack(u, a, p, G.skills[a].kind || kinds[a], fast, first), () =>
      G.act(s, u, a, p, first, { report, defer: true, animateChain: true }),
    )
    if (report.chain?.id != null) {
      await playChain(s, report.chain)
      report.reply = G.reaction(s, u, s.units[report.chain.target], report.info)
    }
    if (report.reply?.id != null) {
      const foe = s.units[report.reply.id],
        spell = foe.k === 4
      toast(() => tr(foe.name) + L(' · Counter', ' · สวนกลับ'))
      A.play('enemy')
      await V.play(Motion.attack(foe, spell ? 12 : 13, u.p, spell ? 'arc' : 'fire', fast), () =>
        G.respond(s, report.reply),
      )
    }
  }
  if (training) {
    V.fx(Practice.restore(s))
    m.busy = false
    m.action = 0
    refresh()
    return
  }
  m.busy = false
  if (s.result) {
    refresh()
    save()
    return finish()
  }
  return advanceHero(u)
}
function waitHero() {
  if (!free() || training || m.s.deploying || m.overview || hasPlan()) return
  const u = active()
  if (!u?.hp || u.enemy || (u.acted && u.moved)) return
  remember()
  u.acted = u.moved = true
  A.play('confirm')
  $('waitHero').blur()
  return advanceHero(u)
}
function advanceHero(u) {
  const s = m.s
  // Recompute after counters, summons and terrain changes. A trapped hero
  // with no action left cannot spend their remaining move.
  const pool = G.alive(s, false).filter((t) => !t.acted || (!t.moved && G.targets(s, t, 0).length))
  if (!pool.length) return enemyTurn()
  if (!pool.includes(u)) {
    const candidates = pool.filter((t) => !t.acted)
    m.id = (candidates.find((t) => t.id > u.id) || candidates[0] || pool.find((t) => !t.moved) || pool[0]).id
  }
  m.action = defaultMode(active())
  refresh()
  save()
}
function targetWarning(p) {
  const u = m.plan.units[m.id]
  const origin = m.action === 6 && m.first != null ? m.first : u.p
  const reach = origin !== u.p ? 6 : G.range(m.plan, u, m.action)
  if (G.dist(origin, p) > reach) return toast(() => L('Outside this skill’s range', 'นอกระยะสกิล'))
  if (G.bolts.includes(m.action) && G.screen(m.plan, u.p, p) != null)
    return toast(() => L('An ice wall is in the way', 'กำแพงน้ำแข็งบังอยู่ ยิงไม่ผ่าน'))
  if (m.action === 37) return toast(() => L('Choose a different ally', 'เลือกเพื่อนร่วมทีมคนอื่น'))
  if (m.action === 16)
    return toast(() => L('Choose an empty tile up to one level higher', 'เลือกช่องว่างที่สูงขึ้นไม่เกิน 1 ระดับ'))
  toast(() => L('Invalid target for this skill', 'ใช้สกิลนี้กับเป้าหมายนี้ไม่ได้'))
}
function clicked(e) {
  if (!free()) return
  hideFoe()
  const p = V.pick(e),
    u = G.at(m.plan, p)
  if (m.s.deploying) return u?.enemy ? showEnemy(u) : placeHero(p)
  if (m.legal.includes(p)) return stage(p)
  if (m.action === 37 && u) return targetWarning(p)
  if (!u && !G.obj(m.plan, p)) {
    deselect()
    return explain(p)
  }
  if (m.overview) return u ? (u.enemy ? showEnemy(u) : select(u)) : (clear(), explain(p))
  // A direct enemy tap previews the basic attack, including a drafted move.
  if (u?.enemy && m.action <= 0 && !active().acted) {
    const basic = active().actions[0]
    const plan = structuredClone(m.s)
    const hero = plan.units[m.id]
    if (m.draft != null) G.move(plan, hero, m.draft)
    if (G.targets(plan, hero, basic).includes(p)) {
      choose(basic)
      return stage(p)
    }
  }
  if (angles(p).length) {
    m.pending = null
    hovered = null
    display(p)
    return compare()
  }
  if (u) {
    if (!u.enemy) return select(m.s.units[u.id])
    if (m.action > 0) return targetWarning(p)
    showEnemy(u)
  } else if (p != null) {
    if (m.action === 16) return targetWarning(p)
    if (m.action === 0) toast(() => L('Choose a blue tile within reach', 'เลือกช่องสีฟ้าในระยะเดิน'))
    else if (m.action < 0) deselect()
    else
      toast(() =>
        L('Choose a highlighted target or press Esc to cancel', 'เลือกเป้าหมายที่เรืองแสง หรือกด Esc เพื่อยกเลิก'),
      )
  }
}
// A boss that enters a new phase changes the battlefield. Say what changed before play resumes.
async function arenaShift({ shift, stage }) {
  const text = {
    azhar: [
      ['Azhar ignites the ground under every hero', 'อาซาร์จุดไฟใต้เท้าฮีโร่ทุกคน'],
      ['The throne is breaking apart around Azhar', 'พื้นรอบบัลลังก์ของอาซาร์กำลังแตก'],
    ],
    eater: [
      ['Veyron drinks every life rune dry', 'เวย์รอนกลืนรูนชีวิตจนหมดสนาม'],
      ['Veyron’s hunger drags every hero closer', 'ความหิวของเวย์รอนดูดฮีโร่ทุกคนเข้าหาเขา'],
    ],
    rime: [
      ['Hrimgar freezes all water. The gale comes more often', 'ฮริมการ์แช่แข็งน้ำทั้งสนาม ลมกระโชกถี่ขึ้น'],
      ['Hrimgar brings down every cornice at once', 'ฮริมการ์ถล่มชะง่อนหิมะทุกก้อนพร้อมกัน'],
    ],
    gale: [
      ['Vorath calls lightning every turn', 'วอราธเรียกฟ้าผ่าทุกเทิร์น'],
      ['Vorath floods the low ground', 'วอราธทำให้พื้นต่ำจมน้ำ'],
    ],
  }[shift]?.[stage - 2]
  if (!text) return
  V.dirty()
  A.play('alarm')
  $('banner').classList.add('alarm')
  await banner(() => L(...text), 1700)
  $('banner').classList.remove('alarm')
}
async function enemyTurn() {
  closeDialog()
  if (!free()) return
  const s = m.s
  historyStack = []
  m.busy = m.enemy = true
  m.lastHero = m.id
  m.action = -1
  m.first = null
  refresh()
  // Expiring immobilization also needs resolution on otherwise quiet turns.
  const events = G.resolve(s)
  if (events.length) {
    V.fx(events)
    V.dirty()
    await wait(duration(830))
  }
  if (!s.result) await phaseScene()
  for (const u of G.alive(s, true)) {
    if (s.result) break
    m.id = u.id
    refresh()
    const plan = G.plan(s, u),
      from = u.p
    if (plan.path.length) {
      await travel(u, [from, ...plan.path])
      u.p = plan.p
    }
    if (plan.target != null) {
      const report = {}
      const t = s.units[plan.target],
        spell = u.k === 4
      await V.play(
        Motion.attack(u, G.eclipseReady(s, u) ? 50 : spell ? 12 : 13, t.p, u.job === 'winter' ? 'guard' : spell && u.job !== 'bomber' ? 'arc' : 'fire', fast),
        () => G.attack(s, u, plan.target, report, plan),
      )
      if (report.chain) await playChain(s, report.chain)
    } else if (plan.prop != null || plan.mend != null) {
      // Striking an object on the field, or healing a friend, is an action like any other.
      const p = plan.prop ?? s.units[plan.mend].p,
        spell = u.k === 4
      await V.play(
        Motion.attack(u, spell ? 12 : 13, p, plan.mend != null ? 'heal' : spell && u.job !== 'bomber' ? 'arc' : 'fire', fast),
        () => G.attack(s, u, null, null, plan),
      )
      if (plan.prop != null) await wait(duration(620))
    } else {
      G.attack(s, u, null)
      await wait(duration(100))
    }
  }
  m.enemy = false
  m.id = G.alive(s, false)[0]?.id ?? 0
  if (!s.result) {
    const gains = G.next(s)
    V.dirty()
    if (!gains.length) A.play('heal')
    refresh()
    await phaseScene()
    V.fx(gains)
    for (const e of gains) if (e.shift) await arenaShift(e)
    await warnReinforcements()
  }
  m.busy = false
  m.action = 0
  refresh()
  save()
  if (s.result) finish()
  else if (groundWarning(s)) toast(() => groundWarning(m.s))
  else if (s.marks.length)
    toast(() =>
      L(
        'Seals burst at turn end. Move away or redirect with Time Fold.',
        'ตราเวทระเบิดเมื่อจบเทิร์น เดินออกหรือใช้พับมิติย้ายตรา',
      ),
    )
}
function end() {
  if (!free()) return
  if (hasPlan())
    return toast(() =>
      L(
        'Confirm your plan or press Esc to cancel before ending the turn',
        'ยืนยันแผนหรือกด Esc เพื่อยกเลิกก่อนจบเทิร์น',
      ),
    )
  if (training) {
    A.play('confirm')
    remember()
    const s = m.s
    V.fx(G.resolve(s))
    V.fx(Practice.restore(s))
    V.fx(G.next(s))
    if (!active().hp) m.id = 0
    m.action = 0
    V.dirty()
    return refresh()
  }
  const count = G.alive(m.s, false).filter((t) => !t.acted).length
  const risk =
    m.s.marks.length &&
    !m.s.perks.includes(1) &&
    G.alive(m.s, false).some((t) => m.s.marks.some((k) => G.dist(t.p, k.p) <= 1))
  const cracked = G.alive(m.s, false).filter((v) => m.s.cracks?.includes(v.p)).map((v) => tr(v.name))
  const cliff = G.alive(m.s, false)
    .filter((v) => G.fallRisk(m.s, v, v.p))
    .map((v) => tr(v.name))
  // Play the turn end on a copy, so wind, current, rocks and lightning can warn about a hero they would down.
  const after = structuredClone(m.s)
  G.resolve(after)
  const doomed = G.alive(m.s, false).filter((v) => !(after.units[v.id].hp > 0)).map((v) => tr(v.name))
  if (count || risk || cliff.length || cracked.length || doomed.length)
    dialog(
      'end',
      L('Pass to the enemy?', 'จบเทิร์นแล้วให้ศัตรูเดินหรือไม่'),
      (count
        ? L(
            count + ' hero' + (count > 1 ? 'es have' : ' has') + ' an unused action. ',
            'ยังมีฮีโร่ที่ไม่ได้ออกคำสั่ง ' + count + ' คน ',
          )
        : '') +
        (cliff.length
          ? L('At risk of a lethal shove · ', 'เสี่ยงถูกผลักตกเหว · ') + cliff.join(', ') + ' '
          : '') +
        (doomed.length ? L('The battlefield will take down · ', 'สนามจะทำให้ล้มเมื่อจบเทิร์น · ') + doomed.join(', ') + ' ' : '') +
        (cracked.length ? L('On collapsing ground · ', 'ยืนบนพื้นที่กำลังถล่ม · ') + cracked.join(', ') + ' ' : '') +
        (risk ? L('A hero is inside a seal that will erupt.', 'มีฮีโร่อยู่ในระยะระเบิดของตราเวท') : ''),
      [
        [L('Keep playing', 'เล่นต่อ'), closeDialog],
        [L('End turn', 'จบเทิร์น'), enemyTurn],
      ],
      true,
    )
  else {
    A.play('confirm')
    enemyTurn()
  }
}
function closeDialog() {
  if (m.s.result && modal === 'result') return
  modal = ''
  $('overlay').hidden = true
  for (const el of document.querySelectorAll('header,footer')) el.inert = false
  clear()
}
function dialog(type, title, copy, choices, row = false, locked = false) {
  clear()
  modal = type
  $('overlay').hidden = false
  for (const el of document.querySelectorAll('header,footer')) el.inert = true
  const d = $('dialog')
  d.innerHTML =
    (locked ? '' : '<button class="close" aria-label="' + L('Close', 'ปิด') + '">×</button>') +
    '<div class="trim">' +
    tr('Aetherfall') +
    '</div><h1>' +
    title +
    '</h1>' +
    (copy.startsWith('<') ? copy : '<p>' + copy + '</p>') +
    '<div id="choices" class="' +
    (row ? 'row' : '') +
    '"></div>'
  if (!locked) d.querySelector('.close').onclick = closeDialog
  for (const [txt, fn, css = ''] of choices) {
    const b = document.createElement('button')
    b.className = 'choice ' + css
    b.innerHTML = txt
    b.onclick = () => {
      A.play(css === 'primary' || fn === enemyTurn ? 'confirm' : 'tap')
      fn()
    }
    $('choices').append(b)
  }
  d.scrollTop = 0
}
// Battles start at once when their art is in memory, otherwise behind a progress bar.
function withArt(keys, start) {
  if (V.ready(keys)) return start()
  const cover = $('loading') || document.createElement('div')
  cover.id = 'loading'
  cover.innerHTML = '<div class="trim"></div><progress max="1" value="0"></progress>'
  cover.firstChild.textContent = tr('Aetherfall')
  $('stage').append(cover)
  m.busy = true
  return V.load(keys, loadProgress).then(() => {
    m.busy = false
    cover.remove()
    return start()
  }).catch((err) => {
    m.busy = false
    cover.remove()
    toast(() => L('Could not load art. Check your connection and try again.', 'โหลดภาพไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'))
    console.error(err)
  })
}
function loadProgress(n) {
  const bar = document.querySelector('#loading progress')
  if (bar) bar.value = n
}
function newBattle(level, perks, hard, party = m.s.party) {
  // On the first floor the party may still change. Later floors go on with the heroes who climbed here.
  if (m.s.tower) return enterFloor({ ...m.s.tower }, perks, party)
  // Blessings belong to the tower. A campaign save from before 1.18 drops its own at the next battle.
  return withArt(V.needs(level, party), () => openBattle(level, [], hard, party))
}
function enterFloor(tower, perks, party = m.s.party) {
  const next = G.climb(tower, perks, party)
  const foes = [...next.units.filter((u) => u.enemy), ...next.waves.flatMap((w) => w.foes.map(([k, , job]) => ({ k, job })))]
  return withArt(V.needs(next.level, party, foes), () => openBattle(next.level, perks, false, party, next))
}
function fitHeroes(s) {
  Heroes.apply(s)
  G.carry(s)
}
function openBattle(level, perks, hard, party, ready) {
  discard()
  const previous = m.s
  m.s = G.deploy(ready || G.start(level, perks, hard, party))
  fitHeroes(m.s)
  equipSeren()
  if (previous.deploying && previous.level === level && previous.party !== party) {
    const retained = party.map((k) => previous.units[previous.party.indexOf(k)]?.p)
    const unused = G.deploymentTiles(level).filter((p) => !retained.includes(p))
    G.arrange(
      m.s,
      retained.map((p) => p ?? unused.shift()),
    )
  }
  m.id = 0
  m.action = 0
  m.first = null
  m.enemy = false
  historyStack = []
  closeDialog()
  V.reset()
  V.warm(m.s)
  refresh()
  save()
  return openingScene()
}
function restartClimb() {
  const seed = Math.floor(Math.random() * 4294967296)
  return enterFloor({ floor: 1, seed }, [])
}
function retry() {
  newBattle(m.s.level, m.s.perks, m.s.hard)
}
let resetArgs
function confirmReset(label, fn) {
  resetArgs = [label, fn]
  dialog(
    'reset',
    L(label, { 'Restart battle': 'เริ่มด่านนี้ใหม่', 'Start a new climb': 'เริ่มปีนใหม่' }[label] || 'เริ่มแคมเปญใหม่') + '?',
    L('This replaces your current battle and its undo history.', 'สนามปัจจุบันและประวัติการย้อนคำสั่งจะถูกแทนที่'),
    [
      [L('Cancel', 'ยกเลิก'), closeDialog],
      [L('Confirm', 'ยืนยัน'), fn, 'primary'],
    ],
    true,
  )
}
function guide() {
  if (m.busy) return
  const sections = [
    [
      L('Deployment', 'จุดเกิด'),
      L(
        'Drag a hero on the field, or pick a portrait or press Tab. Click a numbered tile or press 1–6 to move or swap. Reset restores the default positions. Start battle locks the formation.',
        'ลากตัวละครบนสนาม หรือเลือกรูปฮีโร่หรือกด Tab แล้วคลิกช่องหรือกด 1–6 เพื่อวางหรือสลับที่ กดคืนค่าเดิมเพื่อจัดตามตำแหน่งแรก กดเริ่มต่อสู้เพื่อล็อกตำแหน่ง',
      ),
    ],
    [
      L('Foes in range', 'ศัตรูที่โจมตีถึง'),
      L(
        'A red arrow marks every foe the chosen skill can hit, with your chance to hit. While you choose where to walk, it shows your first skill from the tile you picked.',
        'ลูกศรแดงชี้ศัตรูทุกตัวที่สกิลที่เลือกโจมตีถึง พร้อมโอกาสโดน ตอนเลือกช่องเดิน ลูกศรจะคิดจากสกิลแรกและช่องที่เลือกไว้',
      ),
    ],
    [
      L('Skill formulas', 'สูตรของสกิล'),
      L(
        'A skill deals a fixed amount plus your Attack or Magic attack times its multiplier. Then the target’s defense is taken off. Raise Strength for Attack and Intellect for Magic attack. Hold a skill to see its formula.',
        'สกิลแรงเท่ากับค่าคงที่บวกโจมตีกายภาพหรือโจมตีเวทคูณตัวคูณของท่านั้น แล้วหักป้องกันของเป้าหมาย อัปพลังเพื่อเพิ่มโจมตีกายภาพ อัปปัญญาเพื่อเพิ่มโจมตีเวท กดค้างที่สกิลเพื่อดูสูตร',
      ),
    ],
    [
      L('Camouflage', 'พรางตัว'),
      L(
        'Stand in brush to halve direct damage from more than one tile away. You can still be targeted. Fire burns brush away.',
        'ยืนในพุ่มไม้ ลดดาเมจโจมตีตรงจากระยะเกิน 1 ช่องลงครึ่งหนึ่ง ศัตรูยังเล็งได้ ไฟเผาพุ่มไม้ได้',
      ),
    ],
    [
      L('Sky Wings', 'ปีกสวรรค์'),
      L(
        'Aurelia grants an ally flight for 25 MP. Two turns including this one, starting next turn if the ally already moved. Fly over gaps, enemies and obstacles. Land on a free tile.',
        'ออเรเลียใช้มานา 25 ติดปีกให้เพื่อน 2 เทิร์น นับเทิร์นนี้ด้วย หากเดินไปแล้วจะเริ่มนับเทิร์นหน้า บินข้ามเหว ศัตรู และสิ่งกีดขวางได้ ต้องลงช่องว่างที่ยืนได้',
      ),
    ],
    [
      L('Reinforcements & terrain', 'กำลังเสริมและสนามที่เปลี่ยนไป'),
      L('Rifts with a mask crest mark where enemies arrive next turn. They come early if the field is clear. In crystal chapters each crystal calls a weakened enemy every 2 turns from turn 3 while the field has room; break it to stop them. A party of 4 or 5 meets 1 or 2 more enemies. Cracked ground collapses at turn end for 45.', 'ช่องที่มีตราหน้ากากคือจุดที่ศัตรูจะมาเทิร์นหน้า ถ้าศัตรูหมดสนามจะมาเร็วขึ้น ทีม 4 หรือ 5 คนเจอศัตรูเพิ่ม 1 หรือ 2 ตัว พื้นร้าวจะถล่มเมื่อจบเทิร์น ทำดาเมจ 45 ด่านที่ต้องทำลายผลึก ผลึกแต่ละก้อนจะเรียกศัตรูที่อ่อนกว่าปกติทุก 2 เทิร์นตั้งแต่เทิร์น 3 ถ้าศัตรูในสนามยังไม่เต็ม ทำลายผลึกเพื่อหยุด'),
    ],
    [
      L('Snow, storm and falling rocks', 'หิมะ พายุ และหินถล่ม'),
      L('Snow costs an extra step and melts into water under fire. Hit a snow cornice to send an avalanche along its lane: 45 damage and a one-tile push for everyone in it. A gale blows exposed units two tiles every third turn; Guard or shelter behind a hill, object or ally. Lightning strikes the marked tiles at turn end and spreads through water. A current carries anyone who ends the turn in the river one tile. A cracked dam bursts after two hero attacks and floods low ground for good; enemy attacks never harm it.', 'เดินบนหิมะเปลืองเพิ่ม 1 ช่อง ไฟละลายหิมะเป็นน้ำ โจมตีชะง่อนหิมะเพื่อให้ถล่มไปตามแนว ทุกคนในแนวเสีย 45 และถูกดัน 1 ช่อง ลมกระโชกพัดคนที่ไม่มีที่กำบังไป 2 ช่องทุก 3 เทิร์น ตั้งรับหรือหลบหลังเนิน สิ่งของ หรือเพื่อนได้ ฟ้าผ่าลงช่องที่มีเครื่องหมายเมื่อจบเทิร์นและลามไปตามน้ำ กระแสน้ำพัดคนที่จบเทิร์นในแม่น้ำไป 1 ช่อง เขื่อนร้าวจะพังเมื่อฮีโร่โจมตีครบ 2 ครั้ง แล้วน้ำท่วมที่ต่ำอย่างถาวร ศัตรูโจมตีเขื่อนไม่นับ'),
    ],
    [L('Objective', 'เป้าหมาย'), tr(map().goal) + ' · ' + Locale.route(m.s.level)],
    [
      L('Party', 'จัดทีม'),
      L(
        'T opens the party screen. Pick 3–5 heroes in deployment order. Deploying restarts the battle. Each hero can move and act once per turn, in either order.',
        'กด T เลือกฮีโร่ 3–5 คนตามลำดับลงสนาม ยืนยันแล้วเริ่มด่านนี้ใหม่ ฮีโร่แต่ละคนเดินและใช้สกิลได้อย่างละครั้งต่อเทิร์น จะทำอะไรก่อนก็ได้',
      ),
    ],
    [
      L('Ultimate gauge ✦', 'เกจท่าไม้ตาย ✦'),
      L('At 100, cast without MP. Gain 20 for a successful action and 5 each new turn. Kills, Break, assists and reactions grant bonuses. Enemy hits grant 5 plus half the percentage of HP lost, rounded up. Maximum 30 from damage each round.',
        'ครบ 100 ใช้ท่าไม้ตายได้โดยไม่เสียมานา ออกท่าสำเร็จ +20 ขึ้นรอบใหม่ +5 มีโบนัสจากการสังหาร ทำให้เสียหลัก ช่วยตีและปฏิกิริยาธาตุ เมื่อถูกโจมตีได้ 5 บวกครึ่งหนึ่งของเปอร์เซ็นต์ชีวิตที่เสีย ปัดขึ้น รวมจากการรับดาเมจไม่เกิน 30 ต่อรอบ'),
    ],
    [
      L('Mana', 'มานา'),
      L(
        'Start at 60% MP and regenerate by class. Press 5 for your ultimate. Guard (6) halves incoming damage and restores 15% MP. Potion (7) grants 30% MP once per battle. Target yourself for either.',
        'เริ่มด้วยมานา 60% ฟื้นทุกเทิร์นตามอาชีพ กด 5 ใช้ท่าไม้ตาย กด 6 ตั้งรับเพื่อลดดาเมจครึ่งหนึ่งและฟื้นมานา 15% กด 7 ใช้ยาฟื้นมานา 30% ได้คนละครั้งต่อด่าน เลือกตัวเองเมื่อตั้งรับหรือใช้ยา',
      ),
    ],
    [
      L('Plan', 'วางแผน'),
      L(
        'Click a blue tile to place a ghost. Preview a skill from there. Hover a direct target and press R to compare angles. Click to lock, Space to confirm, Esc to step back. After a move alone, press 1 to reposition before another command.',
        'คลิกช่องฟ้าเพื่อวางเงาแล้วลองเล็งสกิลจากจุดนั้น ชี้เป้าหมายโจมตีตรงแล้วกด R เพื่อเทียบมุม คลิกล็อกเป้า กด Space ยืนยัน หรือ Esc ย้อนทีละขั้น หากยืนยันเดินอย่างเดียว กด 1 เพื่อเลือกจุดใหม่ก่อนสั่งอย่างอื่น',
      ),
    ],
    [
      L('Enemy plans', 'อ่านแผนศัตรู'),
      L('Tap an enemy to see its route and target if you end now. ! warns of an ultimate, a lethal hit, a shove into a chasm, or damage of 35+ or at least half the remaining HP including pincers. Plans change as you act.', 'แตะศัตรูเพื่อดูเส้นทางและเป้าหมายหากจบเทิร์นตอนนี้ ! เตือนท่าไม้ตาย การโจมตีถึงตาย การผลักตกเหว หรือดาเมจรวมประสานตั้งแต่ 35 หรือครึ่งหนึ่งของชีวิตที่เหลือ แผนเปลี่ยนตามการกระทำของเรา'),
    ],
    [
      L('Break', 'เสียหลัก'),
      L('Damage fills the gold bar across rounds. A full bar cancels counters and the next action. Further hits deal +25% until that action is skipped. Criticals fill it faster. A recovered enemy holds firm for one turn. Bosses change phase at ⅔ and ⅓ HP.', 'ดาเมจสะสมในเกจทองข้ามรอบ เมื่อเต็มจะงดสวนและข้ามการกระทำครั้งถัดไป ระหว่างนี้รับดาเมจเพิ่ม 25% คริติคอลทำให้เกจขึ้นเร็วขึ้น ส่วนศัตรูที่เพิ่งหายจะไม่เสียหลักซ้ำหนึ่งเทิร์น บอสเปลี่ยนเฟสเมื่อเลือดเหลือ ⅔ และ ⅓'),
    ],
    [
      L('Combat stats', 'ค่าสู้รบ'),
      L('Physical hits subtract Defense and Armor. Magic subtracts Magic Defense. Hit chance uses Accuracy minus Evasion. Crit rolls separately on each hit after confirmation. Forecasts assume normal hits. Assists, pincers and counters always hit. Terrain damage cannot crit.',
        'กายภาพหักป้องกันกายภาพและเกราะ เวทหักป้องกันเวท โอกาสโดนใช้ความแม่นยำลบหลบหลีก สุ่มคริแยกทุกครั้งที่โจมตีโดนหลังยืนยัน พรีวิวคำนวณจากการโจมตีปกติ การประสานและสวนกลับโดนแน่นอน ดาเมจพื้นไม่ติดคริ'),
    ],
    [
      L('Facing', 'ทิศทาง'),
      L(
        'Red arrows show facing. Direct hits gain +5 from the flank or +12 from behind. A surviving foe in range can counter once per round at half power. Rear hits, binding and indirect attacks prevent counters.',
        'ลูกศรแดงชี้หน้าศัตรู โจมตีตรงจากข้าง +5 จากหลัง +12 ศัตรูที่รอดและอยู่ในระยะสวนครึ่งพลังได้ครั้งเดียวต่อรอบ ตีหลัง ตรึง หรือโจมตีทางอ้อมเพื่อหลบการสวน',
      ),
    ],
    [
      L('Terrain', 'ภูมิประเทศ'),
      L(
        'At turn start, either side can recover 18 HP on green runes or 20 MP on blue runes. Water costs 1 extra step. Hills and summits cost 1 extra step per level climbed. Downhill Firebow gains 10 accuracy per firing level. Strike downhill for +10. Ranged shots gain 1 range per level. Brush halves ranged damage. Firebow loses 15 accuracy at maximum range and 20 in cover. Rear shots add 10 accuracy. Bound targets cannot evade.',
        'เมื่อเริ่มเทิร์น รูนเขียวฟื้นชีวิต 18 รูนฟ้าฟื้นมานา 20 ใช้ได้ทั้งสองฝ่าย ลุยน้ำเสียค่าเดินเพิ่ม 1 ขึ้นเนินหรือยอดเขาเสียเพิ่มระดับละ 1 ธนูไฟยิงลงต่ำแม่นขึ้นตามระดับที่ยืน ระดับละ 10 จุด โจมตีจากที่สูง +10 ยิงไกลขึ้นระดับละ 1 ช่อง พุ่มไม้ลดดาเมจระยะไกลครึ่งหนึ่ง ธนูไฟที่ระยะสุดลดความแม่น 15 จุด พุ่มไม้ลด 20 จุด ยิงด้านหลังเพิ่ม 10 จุด ยิงศัตรูที่ถูกตรึงโดนเสมอ',
      ),
    ],
    [
      L('Cliff combat', 'ต่อสู้ริมเหว'),
      L(
        'Repulse, tidal waves and Seren’s ultimate can knock enemies into a chasm for an instant defeat. Bosses cling to the edge, take 70 and Break. Melee guards and bosses can shove adjacent heroes over an edge. Guard or Wings prevent falls.',
        'ผลัก คลื่นน้ำ และท่าไม้ตายของเซเรนทำให้ศัตรูตกเหวได้ ตกแล้วล้มทันที ยกเว้นบอสที่เกาะขอบไว้ได้ จะเสีย 70 และเสียหลัก ทหารระยะประชิดและบอสผลักฮีโร่ที่ยืนติดกันตกเหวได้ ตั้งรับหรือติดปีกเพื่อกันตก',
      ),
    ],
    [
      L('Assist and Pincer', 'ช่วยตีและหนีบ'),
      L(
        'Hit a foe with your first skill. If an ally’s first skill also reaches it, that ally assists at a third of its base power, from any side, without flank or rear bonus. If the ally stands straight across the foe with nothing between (melee 1 tile, ranged 1–3), it becomes a Pincer: half power, and some heroes add poison, bind, guard or MP. One helper per attack, once per helper each turn, even after acting. No MP. The help lands before any counter. Enemies can only pincer.',
        'ใช้สกิลแรกตีศัตรู ถ้าสกิลแรกของเพื่อนตีถึงเป้านั้นด้วย เพื่อนจะช่วยตี 1 ใน 3 ของพลังพื้นฐาน ยืนทิศไหนก็ได้ แต่ไม่ได้โบนัสตีข้างหรือตีหลัง ถ้าเพื่อนอยู่ฝั่งตรงข้ามเป้าพอดีและไม่มีอะไรคั่น (ประชิด 1 ช่อง ระยะไกล 1–3 ช่อง) จะกลายเป็นหนีบ ตีครึ่งหนึ่งของพลังพื้นฐาน และบางตัวแถมพิษ ตรึง ตั้งรับ หรือมานา ช่วยครั้งละ 1 คน คนละครั้งต่อเทิร์น แม้ใช้แอ็กชันแล้ว ไม่เสียมานา เพื่อนตีก่อนศัตรูสวนกลับ ส่วนศัตรูทำได้แค่หนีบ',
      ),
    ],
    [
      L('Elemental reactions', 'ปฏิกิริยาธาตุ'),
      L(
        'Fire consumes poison for 30 damage plus 15 to adjacent enemies. Water never spreads poison. Ice Lance binds a target in water. Slash, Cleave, Blood Pact, Maul and Heaven’s Judgment break an ice shell for 30 extra without ending control. Firebow or Starfall melts ice or turns water to mist. Flood flames to make mist. Steam blinds the foe inside: 25% lower hit chance until the turn ends. A hero standing in steam takes half ranged damage.',
        'ไฟจุดพิษ 30 ศัตรูติดกันโดน 15 พิษไม่ลามในน้ำ หอกน้ำแข็งตรึงศัตรูในน้ำ ฟันดาบ ผ่าศึก สัญญาเลือด ทุบ และพิพากษาสวรรค์ ทุบเกราะน้ำแข็งเพิ่ม 30 โดยยังตรึงอยู่ ธนูไฟหรือดาวตกละลายน้ำแข็ง ยิงลงน้ำหรือใช้น้ำดับไฟสร้างหมอก ศัตรูที่โดนหมอกแม่นน้อยลง 25% จนจบเทิร์น ฮีโร่ที่ยืนในหมอกโดนระยะไกลครึ่งเดียว',
      ),
    ],
    [
      L('Combos', 'คอมโบ'),
      L(
        'Flood with High Tide, then electrify connected water with Arc Bolt. Briar denies cover. Firebow ignites the thorns through next turn. Fire can hurt friends.',
        'ใช้น้ำขึ้นเชื่อมแอ่งน้ำแล้วใช้สายฟ้าช็อต หนามพันธนาการปิดการพรางตัว ใช้ธนูไฟเผาหนามได้ถึงเทิร์นถัดไป ระวังไฟลามถึงเพื่อน',
      ),
    ],
    [
      L('Seals', 'ตราเวท'),
      L(
        'Red seals burst before enemies move. Use Time Fold to move a seal or swap two units. In Eclipse each hero leaves a seal at their starting position. Orange fire deals 22 and green sanctuaries heal 24 at turn end.',
        'ตราแดงระเบิดก่อนศัตรูเดิน ใช้พับมิติย้ายตราหรือสลับที่ตัวละครสองตัว ระดับคราสจะมีตราที่จุดเริ่มต้นของฮีโร่ทุกเทิร์น เมื่อจบเทิร์นไฟสีส้มเผา 22 เขตสีเขียวฟื้นชีวิต 24',
      ),
    ],
    [
      L('Controls', 'ปุ่มลัด'),
      L(
        '1–9 commands · Tab next hero · Z undo · E end early · Auto-end when all moves and actions are spent · H guide · L language · Right-click cancel · Shift target floor. Click the battle title to read the log.',
        '1–9 เลือกคำสั่ง · Tab สลับฮีโร่ · Z ย้อนคำสั่ง · E จบก่อน · จบอัตโนมัติเมื่อทุกคนเดินและออกคำสั่งหมด · H คู่มือ · L เปลี่ยนภาษา · คลิกขวายกเลิก · กด Shift ค้างเพื่อเลือกพื้น คลิกชื่อสนามเพื่ออ่านบันทึก',
      ),
    ],
    [
      L('Nyx · Edited sounds', 'นิกซ์ · เครดิตเสียงตัดต่อ'),
      'Sword Slash Attack © 2013 Iwan Gabovitch · Blood and gore FX performance 1 © 2012 Slave2theLight · <a style="color:inherit" href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a> · Slicing through flesh — NeoSpica (CC0)',
    ],
  ]
  dialog(
    'guide',
    L('Field Guide', 'คู่มือการต่อสู้'),
    '<div class="copy">' +
      sections.map(([title, body]) => '<p><b>' + title + '</b> · ' + body + '</p>').join('') +
      '</div>',
    [[L('Back to battle', 'กลับสู่สนาม'), closeDialog, 'primary']],
    true,
  )
}
function journal() {
  if (m.busy) return
  dialog(
    'journal',
    tr(map().name),
    '<p>' +
      tr(map().story) +
      '</p><div class="cap">' +
      tr(map().goal) +
      '</div>' +
      (m.s.perks.length ? '<p>' + m.s.perks.map((i) => tr(G.perks[i][0])).join(' • ') + '</p>' : '') +
      '<div class="journal">' +
      (m.s.log.slice(1).map(Locale.event).join('<br>') || L('The battle begins.', 'เริ่มการต่อสู้')) +
      '</div>',
    [[L('Resume', 'เล่นต่อ'), closeDialog]],
  )
  const j = document.querySelector('.journal')
  j.scrollTop = j.scrollHeight
}
let lineupDraft, lineupFocus
function roster(reopen = false) {
  if (training) return labPicker()
  if (!free()) return
  if (m.s.tower && (m.s.tower.floor > 1 || !m.s.deploying))
    return toast(() => L('The party is fixed for this climb. Start a new climb to change it.', 'ทีมถูกล็อกตลอดการปีนรอบนี้ เริ่มปีนใหม่เพื่อเปลี่ยนทีม'))
  const party = reopen === true ? lineupDraft : [...m.s.party]
  lineupDraft = party
  const cards = G.heroes.map((k, i) => {
    const [name, role, hp, steps, actions] = G.cast[k],
      ultimate = G.skills[actions[3]]
    return (
      '<button class="champ" data-k="' +
      k +
      '"><img alt="" src="art/unit' +
      k +
      '.webp"><strong>' +
      tr(name) +
      '</strong><span>' +
      tr(role) +
      '</span><small>' +
      hp +
      L(' HP · ', ' ชีวิต · ') +
      G.mana[i][0] +
      L(' MP</small><b>✦ ', ' มานา</small><b>✦ ') +
      tr(ultimate.name) +
      ' · ' +
      '✦ 100' +
      '</b></button>'
    )
  })
  dialog(
    'roster',
    L('Choose your party', 'จัดทีมลงสนาม'),
    '<div id="lineup">' + cards.join('') + '</div><div id="talents"></div><div id="partyNote"></div>',
    [
      [L('Back', 'กลับ'), closeDialog],
      [
        m.s.deploying ? L('Place heroes', 'วางตำแหน่ง') : L('Restart & place heroes', 'เริ่มใหม่และวางตำแหน่ง'),
        () => newBattle(m.s.level, m.s.perks, m.s.hard, party),
        'primary',
      ],
    ],
    true,
  )
  function paint(k) {
    lineupFocus = k
    for (const node of document.querySelectorAll('.champ')) {
      const n = party.indexOf(+node.dataset.k)
      node.setAttribute('aria-pressed', n >= 0)
      node.dataset.rank = n < 0 ? '' : n + 1
    }
    $('talents').style.gridTemplateColumns = 'repeat(' + (k === 7 ? 5 : 4) + ',1fr)'
    $('talents').innerHTML = [...G.cast[k][4], ...(k === 7 ? [37] : [])]
      .map(
        (a) =>
          '<div><b>' +
          tr(G.skills[a].name) +
          ' · ' +
          (G.skills[a].ultimate ? '✦ 100</b>' : G.skills[a].cost + L(' MP</b>', ' มานา</b>')) +
          Locale.skillTip(a, Heroes.caster(k)) +
          '</div>',
      )
      .join('')
    $('partyNote').textContent =
      L('Select 3–5 heroes in deployment order · ', 'เลือก 3–5 คนตามลำดับลงสนาม · ') +
      party.length +
      L(' / 5 · Recover ', ' / 5 · ฟื้น ') +
      G.mana[G.heroes.indexOf(k)][1] +
      (m.s.deploying
        ? L(' MP per turn · 6 starting tiles', ' มานาต่อรอบ · เลือกได้ 6 จุดเกิด')
        : L(' MP per turn · Deploying restarts this battle', ' มานาต่อรอบ · ยืนยันแล้วเริ่มด่านนี้ใหม่'))
    $('choices').lastChild.disabled = party.length < 3
  }
  for (const node of document.querySelectorAll('.champ')) {
    const k = +node.dataset.k
    node.onpointerenter = () => paint(k)
    node.onfocus = () => paint(k)
    node.onclick = () => {
      const i = party.indexOf(k)
      if (i >= 0) party.splice(i, 1)
      else if (party.length < 5) party.push(k)
      else {
        $('partyNote').textContent = L(
          'Party full · Click a selected hero to remove them first',
          'ทีมเต็มแล้ว · คลิกคนที่เลือกไว้เพื่อนำออกก่อน',
        )
        return
      }
      A.play('tap')
      paint(k)
    }
  }
  paint(reopen === true ? lineupFocus : party[0])
}
let labDraft
function enterLab() {
  location.href = 'index.html?practice'
}
function resetLab({ hero, foe }, chain = false) {
  const next = Practice.start(hero, foe, chain)
  return withArt(V.needsOf(next), () => openLab(next, chain))
}
function openLab(next, chain) {
  discard()
  m.s = next
  songHere()
  Heroes.apply(m.s)
  equipSeren()
  m.id = m.action = 0
  historyStack = []
  closeDialog()
  clearToast()
  V.reset()
  V.warm(m.s)
  refresh()
  if (m.s.practice.elements) {
    choose(14)
    toast(() => L('Nyx: Twin Fang → Kael: Firebow on the same enemy', 'ใช้เขี้ยวคู่ของนิกซ์ แล้วให้เคลยิงธนูไฟใส่ตัวเดิม'))
  } else if (chain) {
    choose(active().actions[0])
    toast(() => L('Tap the middle enemy to preview a pincer', 'แตะศัตรูตัวกลางเพื่อดูการหนีบ'))
  }
}
function labPicker(draft) {
  if (m.busy) return
  labDraft = { hero: m.s.practice.hero, foe: m.s.practice.foe }
  if (draft?.hero != null) labDraft = { ...draft }
  const grid = (type, ids) =>
    '<div class="labGrid ' +
    type +
    '">' +
    ids
      .map(
        (k) =>
          '<button data-' +
          type +
          '="' +
          k +
          '" aria-pressed="' +
          (labDraft[type] === k) +
          '">' + Story.portrait(k, G.raiders[k] ? k : null) +
          '<b>' + tr(G.raiders[k]?.name || G.cast[k][0]) +
          '</b></button>',
      )
      .join('') +
    '</div>'
  dialog(
    'lab',
    L('Practice arena', 'สนามทดลอง'),
    '<div id="lab">' +
      L('Hero · Unlimited MP · No cooldowns', 'ฮีโร่ · มานาไม่จำกัด · ไม่มีคูลดาวน์') +
      grid('hero', G.heroes) +
      L('Enemy · Respawns on defeat', 'ศัตรู · เกิดใหม่เมื่อล้ม') +
      grid('foe', Practice.enemies) +
      '<small>' +
      L(
        'Start fresh with two allies and three targets. Campaign saves stay untouched.',
        'เริ่มสนามใหม่พร้อมเพื่อน 2 คนและเป้า 3 ตัว · ไม่กระทบเซฟหลัก',
      ) +
      '</small></div>',
    [
      [L('Start practice', 'เริ่มทดลอง'), () => resetLab(labDraft), 'primary'],
      [L('✦ Try a Pincer', '✦ ลองหนีบศัตรู'), () => resetLab(labDraft, true)],
      [L('✦ Elements · 5 heroes', '✦ ลองธาตุ · 5 คน'), () => resetLab(labDraft, 'elements')],
      [L('Home', 'หน้าหลัก'), goHome],
    ],
    true,
  )
  for (const type of ['hero', 'foe']) {
    const buttons = document.querySelectorAll('#lab [data-' + type + ']')
    for (const b of buttons)
      b.onclick = () => {
        A.play('tap')
        labDraft[type] = G.raiders[b.dataset[type]] ? b.dataset[type] : Number(b.dataset[type])
        for (const other of buttons) other.setAttribute('aria-pressed', other === b)
      }
  }
}

function menu() {
  if (m.busy) return
  if (training)
    return dialog(
      'menu',
      L('Practice', 'สนามทดลอง'),
      L('Campaign progress is safe.', 'สนามนี้แยกจากเซฟแคมเปญ'),
      [
        [L('Change hero / enemy', 'เปลี่ยนฮีโร่ / ศัตรู'), labPicker, 'primary'],
        [L('Reset arena', 'รีเซ็ตสนาม'), () => resetLab(m.s.practice)],
        [L('Back to this hero', 'กลับหน้าฮีโร่ตัวนี้'), () => (location.href = 'index.html' + (query.get('from') ? '?from=' + query.get('from') : '') + '#hero-' + m.s.practice.hero)],
        [
          L('Speed · ', 'ความเร็ว · ') + (fast ? '2×' : '1×'),
          () => {
            fast = !fast
            menu()
          },
        ],
        [L('Home', 'หน้าหลัก'), goHome],
      ],
    )
  const nextMode = m.s.hard ? L('Normal', 'ปกติ') : L('Eclipse', 'คราส')
  dialog(
    'menu',
    L('The Stolen Sky', 'ท้องฟ้าที่ถูกขโมย'),
    savedOK
      ? (m.s.tower ? Profiles.place(m.s) + ' · ' : L('Chapter ', 'บท ') + (Math.floor(m.s.level / G.CHAPTER) + 1) + L(' · Stage ', ' · ด่าน ') +
          ((m.s.level % G.CHAPTER) + 1) + ' · ') +
          (m.s.hard ? L('Eclipse', 'คราส') : L('Normal', 'ปกติ')) +
          L(' · Autosaved locally', ' · บันทึกอัตโนมัติในเครื่อง')
      : L('Local storage unavailable', 'ไม่สามารถบันทึกในเครื่องได้'),
    [
      [L('Resume', 'เล่นต่อ'), closeDialog, 'primary'],
      [L('Save game', 'เซฟเกม'), saves],
      ...(Offline.canFill
        ? [[Offline.filled() ? L('Leave full screen', 'ออกจากเต็มจอ') : L('Full screen', 'เล่นเต็มจอ'), () => (Offline.toggleFull(), closeDialog())]]
        : []),
      [L('Practice · ∞ MP', 'สนามทดลอง · ∞ มานา'), enterLab],
      [L('Field guide', 'คู่มือการต่อสู้'), guide],
      [L('Battle chronicle', 'บันทึกการต่อสู้'), journal],
      [
        L('Animation speed · ', 'ความเร็วภาพเคลื่อนไหว · ') + (fast ? L('Fast', 'เร็ว') : L('Normal', 'ปกติ')),
        () => {
          fast = !fast
          store('skyFast', fast)
          menu()
        },
      ],
      [
        L('Story scenes · ', 'บทพูดเนื้อเรื่อง · ') + (read('skyScenes') === false ? L('Off', 'ปิด') : L('On', 'เปิด')),
        () => {
          store('skyScenes', read('skyScenes') === false)
          menu()
        },
      ],
      [L('Home', 'หน้าหลัก'), goHome],
      ...(m.s.tower ? [[L('Start a new climb', 'เริ่มปีนใหม่'), () => confirmReset('Start a new climb', restartClimb)]] : [
      [L('Restart battle', 'เริ่มด่านนี้ใหม่'), () => confirmReset('Restart battle', retry)],
      [
        L('New campaign · ', 'เริ่มแคมเปญใหม่ · ') +
          nextMode +
          '<span>' +
          (m.s.hard
            ? L('Standard enemy strength', 'ศัตรูมีพลังตามปกติ')
            : L(
                'Stronger foes. Your starting tiles erupt each turn.',
                'ศัตรูแข็งแกร่งขึ้น ช่องเริ่มต้นจะระเบิดทุกเทิร์น',
              )) +
          '</span>',
        () => confirmReset('Start a new campaign', () => newBattle(0, [], !m.s.hard)),
      ],
      [
        L('New campaign · ', 'เริ่มแคมเปญใหม่ · ') + (m.s.hard ? L('Eclipse', 'คราส') : L('Normal', 'ปกติ')),
        () => confirmReset('Start a new campaign', () => newBattle(0, [], m.s.hard)),
      ],
      ]),
    ],
  )
}
function starList(level, mask) {
  return '<ul class="starList">' + [
    L('Victory', 'ชนะด่าน'),
    L('No hero falls', 'ไม่มีฮีโร่ล้ม'),
    questText(level),
  ].map((text, i) => '<li class="' + (mask & (1 << i) ? 'won' : '') + '">' + '<i>' + (mask & (1 << i) ? '★' : '☆') + '</i><span>' + text + '</span></li>').join('') + '</ul>'
}
// A heading between two gold lines, the same on every part of the result screen.
const heading = (text) => '<div class="heading"><span>' + text + '</span></div>'
// What each hero did in this battle. The best number in every column is lit.
function battleReport(s) {
  const report = G.report(s)
  if (!report) return ''
  const columns = [
    ['dealt', L('Damage', 'ดาเมจ'), 'hit'],
    ['healed', L('Healing', 'ฮีล'), 'hp'],
    ['taken', L('Taken', 'รับดาเมจ'), 'shield'],
    ['kills', L('Defeats', 'ล้มศัตรู'), 'skull'],
    ['best', L('Best hit', 'แรงสุด'), 'star'],
    ['crits', L('Criticals', 'คริติคอล'), 'aim'],
    ['breaks', L('Breaks', 'ทำเสียหลัก'), 'crack'],
  ]
  const top = Object.fromEntries(columns.map(([key]) => [key, Math.max(...report.rows.map((row) => row[key]))]))
  const cell = (row, [key]) => {
    const n = row[key]
    return '<td class="' + key + (n && n === top[key] ? ' top' : n ? '' : ' none') + '"><b>' + (n || '–') + '</b>' +
      '<i style="--fill:' + (top[key] ? Math.round((n / top[key]) * 100) : 0) + '%"></i></td>'
  }
  return heading(L('Battle report', 'สรุปการต่อสู้')) + '<table class="report"><thead><tr><th></th>' +
    columns.map(([key, name, sign]) => '<th class="' + key + '">' + icon(sign) + name + '</th>').join('') + '</tr></thead><tbody>' +
    report.rows.map((row) =>
      '<tr class="' + (row.fallen ? 'fallen' : '') + (row.id === report.mvp ? ' mvp' : '') + '"><th><div class="who">' + Story.portrait(row.k, null) +
      '<span>' + tr(G.cast[row.k][0]) +
      (row.id === report.mvp ? '<em>★ MVP</em>' : row.fallen ? '<em>' + L('Fallen', 'ล้มลง') + '</em>' : '') + '</span></div></th>' +
      columns.map((column) => cell(row, column)).join('') + '</tr>').join('') +
    '</tbody></table>' +
    (report.wild ? '<div class="wild">' + L('Fire, traps and seals dealt another ', 'ไฟ กับดัก และตราเวทในสนามทำดาเมจใส่ศัตรูอีก ') + report.wild + L(' damage', '') + '</div>' : '')
}
// Rewards stored before 1.19 hold one piece or none.
const found = (reward) => [reward?.gear || []].flat()
const newGear = (reward) => found(reward).find((v) => !v.repeat)
function rewardBox(reward) {
  const { team, who, bench, stones, coins } = reward
  const line = found(reward).filter((v) => !v.repeat).map(({ k, slot, i }) =>
    '<span class="prize found"><span class="pic">' + Heroes.itemArt(k, slot, i) + '<img src="art/unit' + k + '.webp" alt=""></span><span><small>' + L('New gear for ', 'ของใหม่ของ') + tr(G.cast[k][0]) + '</small><b>' +
      Heroes.itemName(k, slot, i) + '</b><small>' + Heroes.itemText(k, slot, i) + '</small></span></span>')
  if (team && (bench || who?.length))
    line.push('<span class="prize"><span class="pic"><img src="art/point.webp" alt=""></span><span><b>+' + team + L(' points', ' แต้ม') + '</b><small>' + (bench
      ? L('for heroes who fought · +' + bench + ' for the rest', 'ให้ตัวที่ลงสนาม · ตัวอื่น +' + bench)
      : L('for ', 'ให้ ') + who.map((k) => tr(G.cast[k][0])).join(', ')) + '</small></span></span>')
  if (reward.mastery) {
    const {amount,up,daily,weekly}=reward.mastery
    const maxed=reward.mastery.maxed
    const names=up.filter(k=>G.heroes.includes(k)).map(k=>tr(G.cast[k][0])).join(', ')
    line.push('<span class="prize"><span><b>✦ ' + L('Mastery ','ฝึกฝน ') + (maxed ? L('MAX','เต็มแล้ว') : '+' + Number(amount) + ' XP') + '</b><small>' +
      [daily && L('Daily bonus','โบนัสวันนี้'),weekly && L('Weekly bonus','โบนัสสัปดาห์นี้'),names && 'Lv. ↑ '+names].filter(Boolean).join(' · ') + '</small></span></span>')
  }
  if (coins) line.push('<span class="prize"><span class="pic">' + Heroes.coin() + '</span><span><b>+' + coins + '</b><small>' + L('Coins', 'เหรียญ') + '</small></span></span>')
  // The same stone is shown once, with how many fell.
  const pile = new Map()
  for (const v of Array.isArray(stones) ? stones : []) pile.set(v.kind + v.grade, { ...v, n: (pile.get(v.kind + v.grade)?.n || 0) + 1 })
  for (const v of [...pile.values()].sort((a, b) => b.grade - a.grade || (a.kind < b.kind ? 1 : -1)))
    line.push('<span class="prize"><span class="pic">' + Heroes.gem(v.kind, v.grade) + '</span><span><b>+' + v.n + '</b><small>' + Heroes.gemName(v.kind, v.grade) + '</small></span></span>')
  const repeats = []
  for (const gear of found(reward).filter((v) => v.repeat))
    repeats.push('<small class="repeat">' + L('A second ', 'ได้ ') + Heroes.itemName(gear.k, gear.slot, gear.i) + L(' was broken into 2 of these stones', ' ซ้ำ จึงแยกเป็นหิน 2 ก้อนรวมไว้ให้แล้ว') + '</small>')
  // New gear on one row, points and stones on the next. Each row fills the full width.
  const gear = found(reward).filter((v) => !v.repeat).length
  const row = (tiles) => (tiles.length ? '<div class="tiles' + (tiles.length > 4 ? ' crowd' : '') + '">' + tiles.join('') + '</div>' : '')
  return heading(L('Rewards', 'รางวัล')) + '<div class="prizes' + (line.length > 5 ? ' many' : '') + '">' +
    (line.length ? row(line.slice(0, gear)) + row(line.slice(gear)) + repeats.join('') : '<small class="repeat">' + L('This battle has already paid its rewards', 'รับรางวัลของการต่อสู้นี้ไปแล้ว') + '</small>') + '</div>'
}
// Three manual save slots per player, next to the autosave.
function saves() {
  if (m.busy || training) return
  dialog(
    'saves',
    L('Save game', 'เซฟเกม'),
    L('Choose a slot. The game also autosaves after every action.', 'เลือกช่องที่จะบันทึก เกมยังบันทึกอัตโนมัติทุกคำสั่งด้วย'),
    [
      ...Profiles.slots().map((v, i) => [
        L('Slot ', 'ช่อง ') + (i + 1) + '<span>' + (v ? Profiles.place(v.s) + ' · ' + Profiles.when(v.at) : L('Empty', 'ว่าง')) + '</span>',
        () => (v ? replaceSave(i + 1) : writeSave(i + 1)),
      ]),
      [L('Load a save', 'โหลดเซฟ'), () => (location.href = 'index.html#players')],
      [L('Resume', 'เล่นต่อ'), closeDialog],
    ],
  )
}
function replaceSave(n) {
  dialog('saves', L('Replace slot ', 'บันทึกทับช่อง ') + n + '?', Profiles.place(Profiles.slot(n).s), [
    [L('Cancel', 'ยกเลิก'), saves],
    [L('Replace', 'บันทึกทับ'), () => writeSave(n), 'primary'],
  ], true)
}
function writeSave(n) {
  const ok = Profiles.keep(n, slot, m.s, m.id)
  closeDialog()
  toast(() => (ok ? L('Saved to slot ', 'เซฟลงช่อง ') + n + L('', ' แล้ว') : L('Could not save. Storage is full or unavailable.', 'เซฟไม่ได้ พื้นที่เก็บข้อมูลเต็มหรือใช้งานไม่ได้')))
}
// One floor done, or the climb is over.
function towerResult(silent) {
  const s = m.s, won = s.result === 'won', { floor, seed } = s.tower
  if (won && !s.reward) {
    s.record = floor > Heroes.towerBest()
    s.reward = Heroes.towerReward(s)
    save()
  }
  if (!silent) A.play(s.result)
  const up = (perks) => enterFloor({ floor: floor + 1, seed, health: G.rested(s) }, perks)
  const next = (floor + 1) % G.BOSS_EVERY === 0
  const choices = won
    ? G.offers(s).map((k) => {
        const [name, desc, i] = G.perks[k]
        return ['<i class="icon" style="' + icons(i) + '"></i><div>' + tr(name) + '<span>' + tr(desc) + '</span></div>', () => up([...s.perks, k]), 'perk']
      })
    : [[L('Climb again', 'ปีนใหม่'), restartClimb, 'primary']]
  if (won && !choices.length) choices.push([L('Next floor', 'ขึ้นชั้นถัดไป'), () => up([...s.perks]), 'primary'])
  const ready=s.reward?.mastery?.ready?.find(k=>Mastery.state(Heroes.bag(),k).free)
  if(won && ready!=null) choices.push([L('Choose a talent','เลือกสกิลฝึกฝน'),()=>location.href='index.html?from=tower&tab=mastery#hero-'+ready])
  choices.push([L('Home', 'หน้าหลัก'), goHome])
  dialog(
    'result',
    won ? L('Floor ' + floor + ' cleared', 'ผ่านชั้น ' + floor) : L('The climb ends on floor ' + floor, 'หยุดที่ชั้น ' + floor),
    tr(map().name) + ' · ' + s.turn + L(' turns · Best floor ', ' เทิร์น · สถิติชั้น ') + Heroes.towerBest() +
      (won && s.record ? L(' · New record!', ' · สถิติใหม่!') : '') +
      battleReport(s) +
      (won && (s.reward?.stones?.length || s.reward?.coins) ? rewardBox(s.reward) : '') +
      '<br><br>' +
      (won
        ? L('Everyone recovers a third of their health before the next floor, and fallen heroes return with a third.', 'ก่อนขึ้นชั้นถัดไป ทุกคนฟื้นชีวิตหนึ่งในสาม คนที่ล้มจะกลับมาด้วยชีวิตหนึ่งในสาม') +
          (next ? L('<br><b>A boss is waiting on the next floor.</b>', '<br><b>ชั้นถัดไปมีบอสรออยู่</b>') : '') +
          (won && G.offers(s).length ? L('<br><br><b>Choose a blessing for the rest of the climb.</b>', '<br><br><b>เลือกพรหนึ่งอย่างไว้ใช้ตลอดการปีน</b>') : '')
        : L('Every climb is different. Blessings that push foes or strengthen assists scale best.', 'แต่ละรอบไม่เหมือนกัน ลองเลือกพรที่ช่วยผลักหรือเพิ่มแรงช่วยตี จะยิ่งคุ้มในชั้นสูง')),
    choices,
    false,
    true,
  )
}
// Every chapter, tower floor and practice field names its own song.
function songHere() {
  const s = m.s
  Soundtrack.scene(s.practice ? 'practice' : !s.tower ? 'chapter' + (Math.floor(s.level / G.CHAPTER) + 1) : s.tower.floor % G.BOSS_EVERY === 0 ? 'boss' : 'tower')
}
async function finish(silent = false) {
  clearToast()
  if (!silent) Soundtrack.scene(m.s.result)
  if (m.s.result === 'lost' && !training && !silent && !m.s.fallSeen) {
    m.s.fallSeen = true
    save()
    m.busy = true
    clear()
    await wait(duration(600))
    await Scenes.defeat(m.s)
    m.busy = false
  }
  if (!training && !m.s.tower && m.s.result === 'won' && !m.s.outroSeen) {
    m.s.outroSeen = true
    save()
    await wait(duration(700))
    await scene(Scenes.outro[m.s.level])
  }
  discard()
  clear()
  $('hint').style.display = 'none'
  m.legal = []
  m.reach = []
  const s = m.s,
    won = s.result === 'won',
    final = won && s.level === G.maps.length - 1
  if (s.tower) return towerResult(silent)
  const earned = G.stars(s)
  // Paid once per battle, even if the result screen is opened again.
  if (won && !training && !s.reward) {
    s.reward = Heroes.reward(s, earned)
    save()
  }
  const reward = won && s.reward
  if (!silent) A.play(s.result)
  const summary =
    tr(map().name) +
    ' · ' +
    s.turn +
    L(' turns · ', ' เทิร์น · ') +
    G.alive(s, false).length +
    L(' heroes standing', ' คนรอดชีวิต')
  const choices = !won
    ? [
        [L('Retry battle', 'ลองอีกครั้ง'), retry, 'primary'],
        [L('Restart campaign', 'เริ่มแคมเปญใหม่'), () => newBattle(0, [], s.hard)],
      ]
    : final
      ? [
          [
            s.hard ? L('Play again', 'เล่นอีกครั้ง') : L('Begin Eclipse difficulty', 'เริ่มระดับคราส'),
            () => newBattle(0, [], true),
            'primary',
          ],
          [L('Replay the campaign', 'เล่นแคมเปญอีกครั้ง'), () => newBattle(0, [], false)],
        ]
      : [[L('Next stage', 'ไปด่านถัดไป'), () => newBattle(s.level + 1, [], s.hard), 'primary']]
  if (reward && (reward.team || reward.stones?.length)) {
    const ready=reward.mastery?.ready?.find(k=>Mastery.state(Heroes.bag(),k).free)
    const unspent = ready!=null || Heroes.spare(s.party)
    // One gold button at a time: with points left to spend, the next stage waits its turn.
    if (unspent) choices[0].length = 2
    choices.unshift([
      (ready!=null ? L('Choose a talent','เลือกสกิลฝึกฝน') : L('Upgrade heroes', 'อัปสเตตัสฮีโร่')) + '<span>' + L('Come back here to continue', 'เสร็จแล้วกลับมาเล่นต่อที่หน้านี้ได้') + '</span>',
      () => (location.href = 'index.html?from=' + slot + (ready!=null ? '&tab=mastery#hero-'+ready : newGear(reward) ? '#hero-' + newGear(reward).k : '&tab=growth#hero-' + s.party[0])),
      // Skipping upgrades is what makes the first boss a wall, so the button stands out until they are spent.
      ...(unspent ? ['primary'] : []),
    ])
  }
  choices.push([L('Story Map','แผนที่เนื้อเรื่อง'), () => location.href='index.html#campaign'])
  choices.push([L('Home', 'หน้าหลัก'), goHome])
  dialog(
    'result',
    won && s.level % G.CHAPTER === G.CHAPTER - 1
      ? [L('The sky is free', 'ท้องฟ้าเป็นอิสระแล้ว'), L('Winter ends', 'ฤดูหนาวสิ้นสุดลง'), L('The seasons return', 'ฤดูกาลกลับคืนมา')][Math.floor(s.level / G.CHAPTER)]
      : won
        ? L('Victory', 'ชัยชนะ')
        : L('The sky falls', 'ฟ้าถล่ม'),
    summary +
      (won ? starList(s.level, earned) : '') +
      battleReport(s) +
      (reward ? rewardBox(reward) : '') +
      '<div class="tale">' +
      (won && s.level === 11
        ? L('<br><br>The throne of ice drips once, then again. By morning there is mud on the road, and everyone is delighted about it.', '<br><br>บัลลังก์น้ำแข็งหยดลงหนึ่งครั้ง แล้วก็อีกครั้ง พอเช้ามาถนนก็เต็มไปด้วยโคลน และทุกคนดีใจกับโคลนนั้น')
        : '') +
      (final
        ? L('<br><br>The clouds break over the flooded fields. Somewhere a farmer plants the first seed of a real spring.', '<br><br>เมฆเปิดเหนือทุ่งที่เคยจมน้ำ ที่ไหนสักแห่ง ชาวนาคนหนึ่งหย่อนเมล็ดแรกของฤดูใบไม้ผลิที่แท้จริง')
        : '') +
      (won && s.level === 5
        ? L(
            '<br><br>For the first time in a hundred years, rain falls down. Seren lays the crown in the river. No one follows it.',
            '<br><br>เป็นครั้งแรกในรอบร้อยปีที่สายฝนตกลงสู่พื้น เซเรนวางมงกุฎลงในแม่น้ำ ไม่มีใครตามมันไป',
          )
        : '') +
      (final
        ? ''
        : won
          ? '<br><br>' +
            tr(G.maps[s.level + 1].story)
          : L(
              '<br><br>Try redirecting a seal, taking high ground or holding a life rune.',
              '<br><br>ลองย้ายตราเวท ยึดที่สูง หรือยึดรูนชีวิต',
            )) +
      '</div>',
    choices,
    false,
    true,
  )
}
function audioButton(redraw = false) {
  Soundtrack.labels()
  if (!redraw) A.toggle(!muted)
  $('sound').dataset.tip = L('Sound levels', 'ปรับระดับเสียง') + (muted ? L(' · Muted', ' · ปิดเสียงอยู่') : '')
  $('sound').setAttribute('aria-label', $('sound').dataset.tip)
  $('sound').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M2 9H6L12 4V20L6 15H2Z"/><path d="' +
    (muted ? 'M16 9L22 15M22 9L16 15' : 'M16 8Q20 12 16 16M19 5Q25 12 19 19') +
    '"/></svg>'
}
// Effects and music, side by side. It is not a dialog, so it also opens during the foes' turn.
function soundPanel(open = !$('mixer')) {
  $('mixer')?.remove()
  $('sound').setAttribute('aria-expanded', open)
  if (!open) return
  const panel = document.createElement('div')
  panel.id = 'mixer'
  panel.setAttribute('role', 'group')
  panel.setAttribute('aria-label', L('Sound levels', 'ปรับระดับเสียง'))
  const mute = document.createElement('button')
  const paint = () => {
    panel.classList.toggle('off', muted)
    mute.textContent = muted ? L('Enable sound', 'เปิดเสียง') : L('Mute all', 'ปิดเสียงทั้งหมด')
  }
  const silence = (v) => {
    muted = v
    store('skyMute', muted)
    audioButton()
    if (!muted) A.unlock()
    paint()
  }
  for (const [id, name, source, set] of [
    ['mixEffects', L('Effects', 'เสียงเอฟเฟกต์'), A, (v) => (A.volume(v), store('skyEffects', v))],
    ['mixMusic', L('Music', 'เสียงเพลง'), Soundtrack, (v) => Soundtrack.volume(v)],
  ]) {
    const row = document.createElement('label'), slider = document.createElement('input'), value = document.createElement('output')
    row.textContent = name
    slider.id = id
    slider.type = 'range'
    slider.min = 0
    slider.max = 100
    slider.value = Math.round(source.volume() * 100)
    const show = () => {
      value.textContent = slider.value + '%'
      slider.style.setProperty('--at', slider.value + '%')
    }
    slider.oninput = () => {
      if (muted) silence(false)
      set(Number(slider.value) / 100)
      show()
    }
    // Let go to hear how loud the effects now are.
    if (source === A) slider.onchange = () => A.play('confirm')
    show()
    row.append(value, slider)
    panel.append(row)
  }
  mute.onclick = () => silence(!muted)
  panel.append(mute)
  // The arrow keys belong to the sliders here, not to the field.
  panel.onkeydown = (e) => {
    if (e.key === 'Escape') {
      soundPanel(false)
      $('sound').focus()
    }
    e.stopPropagation()
  }
  paint()
  document.body.append(panel)
  const at = $('sound').getBoundingClientRect()
  panel.style.top = at.bottom + 10 + 'px'
  panel.style.left = Math.max(8, Math.min(innerWidth - panel.offsetWidth - 8, at.left + at.width / 2 - panel.offsetWidth / 2)) + 'px'
}
function cancel() {
  if ($('mixer')) return soundPanel(false)
  if (modal) return closeDialog()
  if (!free()) return
  hideFoe()
  // Self-only skills have no tile to go back to, so one press leaves the skill.
  const instant = m.pending != null && selfOnly()
  if (instant) m.pending = null
  if (m.pending != null) {
    m.pending = null
    refresh()
  } else if (m.first != null) {
    m.first = Array.isArray(m.first) && m.first.length > 1 ? m.first.slice(0, -1) : null
    refresh()
  } else if (m.draft != null && m.action !== 0) choose(0)
  else if (m.draft != null) select(active())
  else if (!m.s.deploying && m.action >= 0) {
    m.action = -1
    refresh()
  } else menu()
}
const swords = [
  [
    'Royal Greatsword',
    'ราชันสุริยัน',
    'Guard on hit · halve incoming damage this turn',
    'โจมตีโดนแล้วลดความเสียหายที่ได้รับ 50% ในเทิร์นนี้',
  ],
  [
    'Infernal Fang',
    'เขี้ยวเพลิง',
    'Ignite the target tile · 22 damage for 2 turns',
    'เผาช่องศัตรู 2 เทิร์น · 22 ดาเมจต่อเทิร์น',
  ],
  ['Glacial Edge', 'คมเหมันต์', 'Freeze on hit until the next turn', 'แช่แข็งศัตรูที่โดนจนถึงเทิร์นถัดไป'],
  [
    'Stormbreaker',
    'ผ่าพายุ',
    'Hit a foe in water · 24 damage to all foes in connected water',
    'ฟันศัตรูในน้ำ · ช็อตทุกตัวในน้ำที่เชื่อมกัน 24 ดาเมจ',
  ],
  [
    'Void Reaver',
    'กลืนมิติ',
    'Heal 18 per foe · leave a 24 damage rift that erupts on advance',
    'ฟื้น 18 ต่อศัตรู · ทิ้งรอยแยกระเบิด 24 ดาเมจเมื่อเลื่อนเทิร์น',
  ],
]
fitHeroes(m.s)
let swordId = training
  ? (read('skySerenSword') ?? m.s.units.find((u) => u.k === 0)?.blade)
  : m.s.units.find((u) => u.k === 0)?.blade
if (!Number.isInteger(swordId) || !swords[swordId]) swordId = 0
function equipSeren() {
  const seren = m.s.units.find((u) => u.k === 0)
  SerenSword.equip(training ? swordId : (seren?.blade ?? 0), seren?.gear?.wear?.body ?? seren?.gear?.outfit ?? 0)
}
equipSeren()
function swordButton() {
  const b = $('sword')
  b.hidden = !training
  const [en, th] = swords[swordId]
  b.textContent = L('⚔ Swords', '⚔ เปลี่ยนดาบ') + ' · ' + L(en, th)
  b.style.color = SerenSword.color
}
function armory() {
  if (!training || m.busy) return
  dialog(
    'armory',
    L('Seren’s Armory', 'คลังดาบของเซเรน'),
    '<p>' +
      L(
        'Select a blade to equip it immediately. Effects trigger on successful hits.',
        'เลือกดาบเพื่อสวมใส่ทันที · ความสามารถทำงานเมื่อเซเรนโจมตีโดนศัตรู',
      ) +
      '</p><div id="blades"></div>',
    [],
  )
  swords.forEach(([en, th, tip, desc], i) => {
    const b = document.createElement('button')
    b.style.setProperty('--shine', SerenSword.colors[i])
    b.setAttribute('aria-pressed', i === swordId)
    b.innerHTML =
      '<canvas width="260" height="350"></canvas><b>' +
      L(en, th) +
      '</b><span>' +
      L(tip, desc) +
      '</span><strong>' +
      (i === swordId ? L('✓ Equipped', '✓ สวมใส่อยู่') : L('Equip', 'สวมใส่')) +
      '</strong>'
    $('blades').append(b)
    SerenSword.preview(b.firstElementChild, i)
    b.onclick = () => {
      A.play('tap')
      swordId = i
      equipSeren()
      store('skySerenSword', i)
      swordButton()
      const p = m.pending
      closeDialog()
      m.pending = null
      refresh()
      if (p != null) stage(p, true)
    }
  })
}
function weaponButton() {
  swordButton()
  const b = $('maxWeapons')
  b.hidden = !training
  b.setAttribute('aria-pressed', m.maxWeapons)
  b.textContent = m.maxWeapons ? L('✦ Preview', '✦ ทดลอง') : L('✦ Equipped', '✦ ตามจริง')
  const select = $('auraLevel')
  select.hidden = !training
  select.setAttribute('aria-label', L('Preview aura only', 'ทดลองแสงอาวุธ ไม่เพิ่มดาเมจ'))
  if (!select.options.length)
    for (let i = 0; i <= 15; i++) select.add(new Option('+' + i, i))
  select.value = m.auraLevel
  select.style.color = WeaponLight.tint(m.auraLevel) || '#e2ecff'
  b.title = L('Preview weapon glow only', 'ดูแสงอาวุธเท่านั้น ไม่เพิ่มดาเมจ')
}
function chromeText() {
  $('turnPhone').textContent = L('↻ Rotate your phone for a larger board', '↻ หมุนจอแนวนอนเพื่อเห็นสนามใหญ่ขึ้น')
  weaponButton()
  document.documentElement.lang = Locale.code
  document.title = L('Aetherfall • The Stolen Sky', 'เอเธอร์ฟอลล์ • ท้องฟ้าที่ถูกขโมย')
  $('language').textContent = L('ไทย', 'EN')
  $('language').setAttribute('aria-label', L('Switch to Thai · L', 'เปลี่ยนเป็นภาษาอังกฤษ · L'))
  $('saveGame').hidden = training
  $('saveGame').textContent = L('Save', 'เซฟ')
  $('practice').textContent = L('Practice', 'ทดลอง')
  $('party').textContent = training ? L('Swap', 'เปลี่ยนตัว') : L('Party', 'จัดทีม')
  $('end').querySelector('span').textContent = training ? L('Advance', 'เลื่อนเทิร์น') : L('End Team', 'จบทั้งทีม')
  $('reconsider').textContent = L('Cancel', 'ยกเลิก')
  $('compare').textContent = L('Compare R', 'เปลี่ยนมุม R')
  for (const [id, label] of Object.entries({
    field: L('Isometric tactical battlefield', 'สนามรบมุมมองเฉียง'),
    mission: L('Objective and chronicle', 'เป้าหมายและบันทึกการต่อสู้'),
    party: training
      ? L('Change hero / enemy · T', 'เปลี่ยนฮีโร่ / ศัตรู · T')
      : L('Choose 3–5 heroes · T', 'จัดทีม 3–5 คน · T'),
    guide: L('Field guide · H', 'คู่มือการต่อสู้ · H'),
    menu: L('Battle menu · Esc', 'เมนูการต่อสู้ · Esc'),
    undo: L('Undo last action · Z', 'ย้อนคำสั่งล่าสุด · Z'),
  })) {
    $(id).setAttribute('aria-label', label)
    if ($(id).hasAttribute('data-tip')) $(id).dataset.tip = label
  }
}
function changeLanguage() {
  const wasHovering = document.querySelector(
    '#bar>div:hover, #faces button:hover, [data-tip]:hover, #end:hover',
  )
  const parent = wasHovering?.parentElement
  const index = parent ? [...parent.children].indexOf(wasHovering) : -1
  const expanded = $('reading').querySelector('details')?.open
  const current = modal,
    p = m.pending,
    over = hovered,
    scroll = $('dialog').scrollTop
  Locale.toggle()
  chromeText()
  audioButton(true)
  $('language').blur()
  $('toast').textContent = toastText?.() || ''
  $('banner').textContent = bannerText?.() || ''
  if (!$('phaseScene').hidden) phaseText()
  for (const id of ['tooltip', 'reading', 'confirm', 'dialog']) $(id).textContent = ''
  modal = ''
  m.pending = null
  refresh()
  if (p != null) {
    stage(p, true)
    const detail = $('reading').querySelector('details')
    if (expanded && detail) detail.open = true
  } else if (over != null && free() && !current) display(over)
  else if (!current && free() && parent) parent.children[index]?.onpointerenter?.()
  if (current) {
    const render = {
      menu,
      saves,
      armory,
      lab: () => labPicker(labDraft),
      guide,
      journal,
      end,
      reset: () => confirmReset(...resetArgs),
      result: () => finish(true),
      roster: () => roster(true),
    }
    render[current]()
    $('dialog').scrollTop = scroll
  }
}
async function init() {
  chromeText()
  document.querySelector('#loading div').textContent = tr('Aetherfall')
  A.volume(read('skyEffects') ?? 0.5)
  if (muted) A.toggle(false)
  m.canPlace = free
  m.dropHero = (id, p) => {
    if (!free() || !m.s.deploying || !m.legal.includes(p)) return
    m.id = id
    placeHero(p)
  }
  if (!training && !query.has('play')) return homeScreen()
  await Promise.all([SerenSword.ready, V.init(m, loadProgress)])
  if (!training && !saved) save()
  m.action = defaultMode(active())
  audioButton()
  refresh()
  $('loading').remove()
  openingScene()
  $('language').hidden = false
  // Someone who asked for one hero is already where they want to be.
  if (training) labAsked == null ? labPicker() : resetLab({ hero: labHero, foe: m.s.practice.foe })
  else if (m.s.result) finish()
  else if (m.s.deploying)
    toast(() => L('T · Choose 3–5 heroes  /  6 starting tiles', 'กด T จัดทีม 3–5 คน · วางได้ 6 จุด'))
  else
    toast(() =>
      m.s.level >= G.CHAPTER || G.cells.some((p) => m.s.board[p].ground === 'gap')
        ? groundWarning(m.s) || Locale.route(m.s.level)
        : L(
            'Legacy save · Restart this battle from the menu to load the new map',
            'เซฟเดิม · เลือกเริ่มด่านนี้ใหม่ ในเมนูเพื่อใช้แผนที่ใหม่',
          ),
    )
  panelInput($('profile'))
  panelInput($('foe'))
  $('field').onpointermove = preview
  $('field').onclick = clicked
  $('field').onpointerleave = clear
  $('field').oncontextmenu = (e) => {
    e.preventDefault()
    if (free()) hasPlan() ? cancel() : select(active())
  }
  $('language').onclick = changeLanguage
  $('practice').onclick = enterLab
  $('party').onclick = roster
  $('menu').onclick = menu
  $('saveGame').onclick = saves
  $('mission').onclick = training ? labPicker : journal
  $('guide').onclick = guide
  $('compare').onclick = compare
  $('confirm').onclick = confirmPlan
  $('reconsider').onclick = cancel
  $('beginBattle').onclick = beginBattle
  $('resetPositions').onclick = () => setFormation(m.legal.slice(0, m.s.party.length))
  $('waitHero').onclick = waitHero
  $('end').onclick = end
  $('undo').onclick = undo
  $('end').onpointerenter = () => {
    if (!free() || hasPlan()) return
    if (training) {
      forecast(G.resolve(structuredClone(m.s)))
      return buttonTip($('end'), L('Resolve seals, poison and fire · E', 'เล่นผลตรา พิษ และไฟ · E'), true)
    }
    if (
      m.s.marks.length ||
      m.s.cracks?.length ||
      m.s.strikes?.length ||
      m.s.units.some((u) => u.hp && u.poison) ||
      G.cells.some((p) => m.s.board[p].flame || m.s.board[p].eden)
    ) {
      forecast(G.resolve(structuredClone(m.s)))
      buttonTip($('end'), L('Resolve all seals before enemies move.', 'ตราเวททั้งหมดจะระเบิดก่อนศัตรูเดิน'), true)
    } else buttonTip($('end'), L('End your phase · E', 'จบเทิร์นของเรา · E'), true)
  }
  $('end').onpointerleave = clear
  $('sword').onclick = () => {
    if (free()) armory()
  }
  $('auraLevel').onchange = e => {
    m.auraLevel = Number(e.target.value)
    m.maxWeapons = true
    store('skyMaxWeapons', true)
    store('skyAuraLevel', m.auraLevel)
    weaponButton()
    e.target.blur()
  }
  $('maxWeapons').onclick = () => {
    if (!training) return
    m.maxWeapons = !m.maxWeapons
    store('skyMaxWeapons', m.maxWeapons)
    weaponButton()
    A.play('tap')
  }
  $('sound').onclick = () => {
    soundPanel()
    clear()
  }
  window.addEventListener('pointerdown', (e) => {
    if ($('mixer') && !e.target.closest?.('#mixer,#sound')) soundPanel(false)
  }, { capture: true })
  window.addEventListener('resize', () => soundPanel(false))
  for (const b of document.querySelectorAll('[data-tip]')) {
    b.onpointerenter = () => buttonTip(b, b.dataset.tip, b.id === 'undo')
    b.onpointerleave = clear
  }
  window.addEventListener('pointerdown', () => A.unlock(), { capture: true })
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const space = e.code === 'Space' || e.key === ' '
    if (space && e.repeat) {
      e.preventDefault()
      return
    }
    if (e.key === 'Enter' && !modal && !training && !m.s.deploying &&
        !e.target.closest('button:not(#waitHero),summary,input,select,textarea')) {
      e.preventDefault()
      if (!e.repeat) waitHero()
      return
    }
    if (e.repeat) return
    A.unlock()
    if (e.code === 'KeyL' || e.key.toLowerCase() === 'l') {
      e.preventDefault()
      return changeLanguage()
    }
    if (e.key === 'Escape') return cancel()
    if (space) {
      if (m.busy) {
        e.preventDefault()
        return
      }
      if (modal) {
        const choice = $('choices').lastElementChild
        if (['end', 'reset', 'roster'].includes(modal) && !e.target.closest('#choices, .close')) {
          e.preventDefault()
          choice?.click()
        }
        return
      }
      if (free() && (m.s.deploying || hasPlan())) {
        e.preventDefault()
        return m.s.deploying ? beginBattle() : confirmPlan()
      }
    }
    if (!free()) return
    if (m.s.deploying) {
      if (e.code === 'KeyT') return roster()
      if (e.code === 'KeyH') return guide()
      if (e.key === 'Tab') {
        e.preventDefault()
        return pickHero((m.id + 1) % m.s.party.length)
      }
      if (/^Digit[1-6]$/.test(e.code)) return placeHero(m.legal[Number(e.code.at(-1)) - 1])
      return
    }
    if (m.pending != null && (e.code === 'KeyD' || (e.key === 'Enter' && e.target.tagName === 'SUMMARY'))) {
      const el = $('reading').querySelector('details')
      if (el) {
        e.preventDefault()
        el.open = !el.open
        return
      }
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      cycle()
    }
    if (e.code === 'KeyT' || e.key.toLowerCase() === 't') return roster()
    if (!m.overview && /^Digit[1-9]$/.test(e.code) && skillSet()[Number(e.code.at(-1)) - 1] != null)
      choose(skillSet()[Number(e.code.at(-1)) - 1])
    if (e.code === 'KeyR' || e.key.toLowerCase() === 'r') compare()
    if (!e.repeat && (e.code === 'KeyZ' || e.key.toLowerCase() === 'z')) undo()
    if (e.code === 'KeyH' || e.key.toLowerCase() === 'h') guide()
    if (e.code === 'KeyE' || e.key.toLowerCase() === 'e') end()
  })
}
init().catch((err) => {
  console.error(err)
  $('loading').textContent = L('Could not load game assets. ', 'โหลดไฟล์เกมไม่สำเร็จ ') + err
})
