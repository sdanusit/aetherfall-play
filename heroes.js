// Persistent builds are copied into the deployment snapshot, never read mid-attack.
const Heroes = (() => {
  const key = 'aetherfall.heroes.1'
  const types = [
    ['Greatsword', 'ดาบใหญ่'],
    ['Tide staff', 'คทาวารี'],
    ['Longbow', 'ธนูยาว'],
    ['Twin blades', 'มีดคู่'],
    ['Sun scepter', 'คทาสุริยัน'],
    ['Greataxe', 'ขวานศึก'],
    ['Frost staff', 'คทาเหมันต์'],
    ['Warhammer', 'ค้อนศึก'],
    ['Hourglass', 'นาฬิกาทราย'],
    ['Spirit orb', 'ลูกแก้ววิญญาณ'],
    ['Gauntlets', 'ปลอกแขน'],
    ['Katana', 'ดาบคาตานะ'],
  ]
  const stats = [
    ['max', 'HP', 'พลังชีวิต'],
    ['maxMp', 'MP', 'มานา'],
    ['power', 'Direct damage', 'โจมตีตรง'],
    ['armor', 'Armor', 'เกราะ'],
    ['regen', 'MP per turn', 'มานาต่อเทิร์น'],
    ['atk','Attack','โจมตีกายภาพ'],
    ['matk','Magic attack','โจมตีเวท'],
    ['def','Defense','ป้องกันกายภาพ'],
    ['mdef','Magic defense','ป้องกันเวท'],
    ['aim','Accuracy','แม่นยำ'],
    ['evade','Evasion','หลบหลีก'],
    ['crit','Crit chance','โอกาสคริ'],
    ['mult','Crit damage','แรงคริ'],
  ]
  // Six attributes, each feeding several of the stats above. One point adds everything listed.
  const cap = 10
  const attrs = [
    ['Strength', 'พลัง', 5, { atk: 2, max: 4 }],
    ['Intellect', 'ปัญญา', 6, { matk: 2, maxMp: 5 }],
    ['Vitality', 'อึด', 0, { max: 8, def: 1 }],
    ['Spirit', 'จิต', 4, { mdef: 1, regen: 1 }],
    ['Agility', 'ว่องไว', 10, { evade: 2, aim: 1 }],
    ['Finesse', 'ชำนาญ', 11, { aim: 2, crit: 1, mult: 3 }],
  ]
  // Armor comes as four pieces of one set, and the pieces of different sets mix freely.
  // [English, Thai, stats] by slot, then by set: starting clothes, Sunplate, Moonweave, Wildwood.
  const armor = {
    body: [
      ['Traveler’s shirt', 'เสื้อเดินทาง', {}],
      ['Sunplate cuirass', 'เสื้อเกราะสุริยัน', { armor: 2, maxMp: -5 }],
      ['Moonweave robe', 'เสื้อคลุมจันทรา', { maxMp: 10, regen: 1, max: -5 }],
      ['Wildwood mail', 'เสื้อเกราะพฤกษา', { max: 8, armor: 1 }],
    ],
    legs: [
      ['Traveler’s trousers', 'กางเกงเดินทาง', {}],
      ['Sunplate greaves', 'กางเกงเกราะสุริยัน', { armor: 1 }],
      ['Moonweave trousers', 'กางเกงจันทรา', { maxMp: 8, regen: 1 }],
      ['Wildwood trousers', 'กางเกงพฤกษา', { max: 6 }],
    ],
    hands: [
      ['Traveler’s gloves', 'ถุงมือเดินทาง', {}],
      ['Sunplate gauntlets', 'ถุงมือสุริยัน', { armor: 1, maxMp: -5 }],
      ['Moonweave gloves', 'ถุงมือจันทรา', { regen: 1, aim: 3 }],
      ['Wildwood gloves', 'ถุงมือพฤกษา', { max: 3, crit: 2 }],
    ],
    feet: [
      ['Traveler’s boots', 'รองเท้าเดินทาง', {}],
      ['Sunplate boots', 'รองเท้าสุริยัน', { max: 6 }],
      ['Moonweave boots', 'รองเท้าจันทรา', { maxMp: 7, max: -5, evade: 2 }],
      ['Wildwood boots', 'รองเท้าพฤกษา', { max: 3, evade: 2 }],
    ],
    neck: [
      ['No necklace', 'ไม่ใส่สร้อยคอ', {}],
      ['Leaf pendant', 'จี้ใบไม้', { max: 8 }],
      ['Moontear necklace', 'สร้อยน้ำตาจันทร์', { maxMp: 10, regen: 1 }],
      ['Sun amulet', 'สร้อยสุริยัน', { atk: 3, matk: 3 }],
    ],
    ring: [
      ['No ring', 'ไม่ใส่แหวน', {}],
      ['Falcon ring', 'แหวนเหยี่ยว', { aim: 5 }],
      ['Mist ring', 'แหวนหมอก', { evade: 4 }],
      ['Blood ruby ring', 'แหวนทับทิมเลือด', { crit: 4, mult: 10 }],
    ],
  }
  const { slots, pieces } = Loot
  const forged = ['weapon', ...pieces]
  const slotNames = {
    weapon: ['Weapon', 'อาวุธ'], body: ['Shirt', 'เสื้อ'], legs: ['Trousers', 'กางเกง'], hands: ['Gloves', 'ถุงมือ'],
    feet: ['Shoes', 'รองเท้า'], neck: ['Necklace', 'สร้อยคอ'], ring: ['Ring', 'แหวน'],
  }
  const goods = (k, slot) => (slot === 'weapon' ? weapons(k) : armor[slot])
  const slotName = (slot) => L(...slotNames[slot])
  function weapons(k) {
    const type = types[G.heroes.indexOf(k)]
    const starter = [...type, {}, 'Standard', 'พื้นฐาน']
    if (k === 0) return [starter, ...swords.map(([en, th, a, b], index) => [en, th, { blade: index }, a, b])]
    return [
      starter,
      [
        type[0] + ' · Ember',
        type[1] + 'เพลิง',
        { power: 6, maxMp: -10 },
        'Direct damage +6 · MP −10',
        'โจมตีตรง +6 · มานา −10',
      ],
      [
        type[0] + ' · Tide',
        type[1] + 'คลื่น',
        { regen: 5, maxMp: 15 },
        'Regen +5 · MP +15',
        'ฟื้นมานา +5 · มานา +15',
      ],
      [
        type[0] + ' · Dawn',
        type[1] + 'อรุณ',
        { power: 3, max: 10 },
        'Direct damage +3 · HP +10',
        'โจมตีตรง +3 · ชีวิต +10',
      ],
    ]
  }
  const data = () => read(key) || {}
  const clears = () => G.maps.filter((_, i) => read(key + '.clear.' + i) === true).length
  // A cleared stage gives every hero one point, and a second to each hero who has won it in person.
  // Stages cleared before 1.15 count as won by everyone.
  const wonKey = (level) => key + '.won.' + level
  const wonBy = (level) => {
    const list = read(wonKey(level))
    return Array.isArray(list) ? list : G.heroes
  }
  const budget = (k) => 4 + clears() + G.maps.filter((_, i) => read(key + '.clear.' + i) === true && wonBy(i).includes(k)).length
  const starKey = 'aetherfall.stars.'
  const starMask = (level) => read(starKey + level) & 7
  const starCount = (mask) => [1, 2, 4].filter((n) => mask & n).length
  const starTotal = () => G.maps.reduce((sum, _, i) => sum + starCount(starMask(i)), 0)
  // Keep the best of every run, so each star needs earning only once. Returns how many are new.
  function addStars(level, mask) {
    const had = starMask(level), best = had | mask
    if (best !== had) store(starKey + level, best)
    return starCount(best) - starCount(had)
  }
  const towerKey = 'aetherfall.tower.best'
  // Before 1.14 every player shared one record. It stays with player 1; the others start from the floors
  // their own unfinished climb proves.
  function towerBest() {
    const best = read(towerKey)
    if (best != null) return Math.max(0, Math.floor(Number(best) || 0))
    const floor = read(journeyKey('tower'))?.s?.tower?.floor
    if (!(floor > 1)) return 0
    store(towerKey, floor - 1)
    return floor - 1
  }
  // The bag holds what was found: stones by kind and grade, gear by hero, and how unlucky each stage has been.
  const bagKey = key + '.bag'
  const four = (v) => Array.isArray(v) && v.length === 4 && v.every((n) => Number.isInteger(n) && n >= 0)
  // Before 1.19 armor was one whole outfit. Owning it now means owning its four pieces.
  function inPieces(own) {
    for (const mine of Object.values(own)) {
      for (const slot of pieces) mine[slot] ||= [...(mine.outfit || [])]
      delete mine.outfit
    }
    return own
  }
  function bag() {
    const b = read(bagKey)
    // Coins came in 1.22; an older bag starts with none.
    if (b && four(b.weapon) && four(b.outfit)) return { ...b, coins: Number.isSafeInteger(b.coins) && b.coins > 0 ? b.coins : 0, own: inPieces(b.own || {}), runs: b.runs || [] }
    return unpack()
  }
  // Saves from before 1.15 had one kind of stone, counted from achievements. What was left becomes star shards,
  // whatever is worn or forged stays owned, and attribute points come back because ranks now cost more.
  function unpack() {
    const old = data(), veteran = clears() > 0 || Object.keys(old).length > 0
    const worth = (n) => n + Math.max(0, n - 5) + Math.max(0, n - 10)
    const b = { weapon: [2, 0, 0, 0], outfit: [2, 0, 0, 0], own: {}, runs: [], coins: 0 }
    if (veteran) {
      const again = G.maps.reduce((n, _, i) => n + Math.max(0, Math.min(3, Number(read(key + '.again.' + i)) || 0)), 0)
      const earned = 6 + Math.min(30, towerBest()) + 3 * clears() + starTotal() + again + (Number(read(key + '.pool')) || 0)
      let used = 0
      for (const k of G.heroes) {
        const v = old[k]
        if (!v || typeof v !== 'object') continue
        const forge = Array.isArray(v.forge) ? v.forge : []
        used += forge.reduce((n, level) => n + worth(level), 0)
        b.own[k] = {
          weapon: weapons(k).map((_, i) => i).filter((i) => i && (v.weapon === i || forge[i] > 0)),
          outfit: [1, 2, 3].filter((i) => v.outfit === i),
        }
        if (Array.isArray(v.ranks) && v.ranks.some((n) => n > 0)) Object.assign(v, { ranks: attrs.map(() => 0), returned: true })
      }
      const left = Math.max(0, earned - used)
      b.weapon = [Math.ceil(left / 2), 0, 0, 0]
      b.outfit = [Math.floor(left / 2), 0, 0, 0]
      store(key, old)
    }
    inPieces(b.own)
    store(bagKey, b)
    return b
  }
  const owns = (k, slot, i, b = bag()) => i === 0 || !!b.own[k]?.[slot]?.includes(i)
  const keep = (b, k, slot, i) => ((b.own[k] ||= {})[slot] ||= []).push(i)
  const carry = (b, stones) => stones.forEach((v) => b[v.kind][v.grade]++)
  // Pay out a victory: points, stones, and sometimes a piece of gear. A battle pays once, even if it is
  // loaded from a manual save and won again.
  function reward(s, mask) {
    const b = bag(), { level, party, hard } = s
    if (s.run && b.runs.includes(s.run)) return { team: 0, bench: 0, stones: [], gear: [], coins: 0 }
    const first = read(key + '.clear.' + level) !== true
    const veterans = first ? [] : wonBy(level)
    const fresh = party.filter((k) => !veterans.includes(k))
    const stars = addStars(level, mask), coins = Loot.coins({ level, hard: !!hard, first, stars })
    const loot = Loot.roll({
      level, hard: !!hard, first, party, stars,
      owned: ([k, slot, i]) => owns(k, slot, i, b),
    })
    const mastery = Mastery.award(b, party, first)
    carry(b, loot.stones)
    b.coins += coins
    for (const v of loot.gear) if (!v.repeat) keep(b, v.k, v.slot, v.i)
    if (s.run) b.runs = [...b.runs, s.run].slice(-40)
    store(bagKey, b)
    store(wonKey(level), [...new Set([...veterans, ...party])])
    if (first) store(key + '.clear.' + level, true)
    return { mastery, team: first ? 2 : 1, who: first ? null : fresh, bench: first ? 1 : 0, stones: loot.stones, gear: loot.gear, coins }
  }
  function towerReward(s) {
    const { floor } = s.tower, b = bag()
    if (s.run && b.runs.includes(s.run)) return { stones: [], coins: 0 }
    const record = floor > towerBest()
    const stones = Loot.tower(floor, record), coins = Loot.towerCoins(floor, record)
    if (record) store(towerKey, floor)
    const mastery = Mastery.award(b, s.party, record)
    carry(b, stones)
    b.coins += coins
    if (s.run) b.runs = [...b.runs, s.run].slice(-40)
    store(bagKey, b)
    return { mastery, stones, coins }
  }
  // The shop. Every purchase reads the bag afresh, so a second tap or another tab cannot spend the same coins.
  const cleared = () => G.maps.map((_, i) => i).filter((i) => read(key + '.clear.' + i) === true)
  const boxed = (ch, k, b = bag()) => Loot.boxItems(ch, k, cleared(), (v) => owns(...v, b))
  function buyStone(kind, grade) {
    const b = bag()
    if (!Loot.onSale(grade, cleared()) || b.coins < Loot.stonePrice[grade]) return false
    b.coins -= Loot.stonePrice[grade]
    b[kind][grade]++
    return store(bagKey, b)
  }
  // A pretend purchase: the pack's coins go straight into the bag.
  function topUp(n) {
    const pack = Loot.packs[n], b = bag()
    if (!pack) return false
    b.coins += pack.coins
    return store(bagKey, b)
  }
  // Returns the piece that was inside.
  function buyBox(ch, k) {
    const b = bag(), list = boxed(ch, k, b)
    if (!list.length || b.coins < Loot.boxPrice[ch]) return null
    const [, slot, i] = Loot.openBox(list)
    b.coins -= Loot.boxPrice[ch]
    keep(b, k, slot, i)
    return store(bagKey, b) ? { k, slot, i } : null
  }
  // Can any of these heroes be improved right now?
  const spare = (list = G.heroes) => {
    if (!clears()) return false
    const stock = bag()
    const affordable = (slot, level) => level < Loot.MAX && stock[slot][Loot.gradeOf(level)] >= Loot.cost(level)
    return list.some((k) => {
      const b = get(k), free = budget(k) - total(b)
      return b.ranks.some((n) => n < cap && Loot.rankCost(n) <= free) ||
        forged.some((slot) => affordable(Loot.stoneOf(slot), levelOf(b, slot)))
    })
  }
  // Which item sits in a slot, and how far it is enhanced.
  const worn = (b, slot) => (slot === 'weapon' ? b.weapon : b.wear[slot])
  const levels = (b, slot) => (slot === 'weapon' ? b.forge : b.plate[slot])
  const levelOf = (b, slot) => levels(b, slot)?.[worn(b, slot)] || 0
  const bare = () => ({ wear: Object.fromEntries(slots.slice(1).map((id) => [id, 0])), plate: Object.fromEntries(pieces.map((id) => [id, [0, 0, 0, 0]])) })
  // An outfit worn before 1.19 becomes its four pieces. The shirt keeps its level and the rest get half of it.
  function split(b) {
    const { wear, plate } = bare(), old = four(b.plate) ? b.plate : [0, 0, 0, 0]
    for (const slot of pieces) {
      wear[slot] = [1, 2, 3].includes(b.outfit) ? b.outfit : 0
      plate[slot] = old.map((n) => Math.min(Loot.MAX, slot === 'body' ? n : Math.ceil(n / 2)))
    }
    delete b.outfit
    return Object.assign(b, { wear, plate })
  }
  const total = (b) => b.ranks.reduce((a, n) => a + Loot.rankTotal(n), 0)
  function get(k) {
    const stock = bag(), b = data()[k]
    // Older saves spent points on 5 or 13 separate stats. All of them come back to spend again.
    if (Array.isArray(b?.ranks) && [5, 13].includes(b.ranks.length)) {
      b.returned = b.ranks.some((n) => n > 0)
      b.ranks = attrs.map(() => 0)
    }
    const empty = weapons(k).map(() => 0)
    if (b && typeof b === 'object' && (!Array.isArray(b.forge) || b.forge.length !== empty.length ||
        !b.forge.every(n => Number.isInteger(n) && n >= 0 && n <= 15))) b.forge = empty
    if (b && typeof b === 'object') {
      if (!b.wear || typeof b.wear !== 'object') split(b)
      const clean = bare()
      for (const slot of slots.slice(1)) if (armor[slot][b.wear[slot]] && owns(k, slot, b.wear[slot], stock)) clean.wear[slot] = b.wear[slot]
      for (const slot of pieces) if (four(b.plate?.[slot]) && b.plate[slot].every((n) => n <= Loot.MAX)) clean.plate[slot] = b.plate[slot]
      Object.assign(b, clean)
    }
    if (
      b &&
      weapons(k)[b.weapon] &&
      Array.isArray(b.ranks) &&
      b.ranks.length === attrs.length &&
      b.ranks.every((n) => Number.isInteger(n) && n >= 0 && n <= cap) &&
      total(b) <= budget(k)
    ) {
      if (!owns(k, 'weapon', b.weapon, stock)) b.weapon = 0
      return b
    }
    return { weapon: 0, forge: empty, ...bare(), ranks: attrs.map(() => 0) }
  }
  function values(k, b) {
    const [maxMp, regen] = G.mana[G.heroes.indexOf(k)]
    const v = { max: G.cast[k][2], maxMp, regen, power: 0, armor: 0 }
    for (const slot of slots)
      for (const [id, n] of Object.entries(goods(k, slot)[worn(b, slot)][2])) v[id] = (v[id] || 0) + n
    attrs.forEach(([, , , gives], i) => {
      for (const [id, n] of Object.entries(gives)) if (b.ranks[i]) v[id] = (v[id] || 0) + n * b.ranks[i]
    })
    for (const [id,n] of Object.entries(Mastery.bonuses(bag(),k))) v[id]=(v[id]||0)+n
    v.enhance = b.forge[b.weapon]
    v.power += v.enhance
    // Each level of a piece adds health, and every fifth one armor.
    for (const slot of pieces) {
      v.max += levelOf(b, slot)
      v.armor += Math.floor(levelOf(b, slot) / 5)
    }
    return v
  }
  function apply(s) {
    if (!s.deploying && !s.practice) return
    for (const u of s.units) {
      if (!G.heroes.includes(u.k)) continue
      const b = get(u.k),
        v = values(u.k, b)
      const injured = u.hp < u.max
      u.hasCapstone = Mastery.state(bag(),u.k).ranks.includes(3)
      for (const id of [...Mastery.keys,'signatureRefund']) delete u[id]
      delete u.blade
      Object.assign(u, v, {
        hp: injured ? Math.ceil(v.max / 2) : v.max,
        mp: s.practice ? v.maxMp : Math.ceil(v.maxMp * 0.6),
        gear: b,
      })
    }
    if (s.practice) s.practice.spawns = structuredClone(s.units).map((u) => ({ ...u, hp: u.max }))
    G.rememberTurn(s)
  }
  function labSword(s, id) {
    const u = s.units.find(v => v.k === 0)
    if (!u?.gear || !s.practice) return
    const slot = id === 0 && u.gear.weapon === 0 ? 0 : id + 1
    const level = u.gear.forge[slot]
    for (const hero of [u, s.practice.spawns[u.id]]) {
      hero.power += level - hero.enhance
      hero.enhance = level
    }
  }
  // Cells of art/stones.webp: four grades across, weapon stones above armor stones.
  const gem = (kind, grade) => `<i class="gem" role="img" aria-label="${gemName(kind, grade)}" style="--x:${(grade * 100) / 3}%;--y:${kind === 'weapon' ? 0 : 100}%"></i>`
  const gemName = (kind, grade) => L(...Loot.grades[grade]) + (kind === 'weapon' ? L(' · weapon', ' · อาวุธ') : L(' · armor', ' · เกราะ'))
  // Rewards kept from before 1.19 may still name a whole outfit; it is shown as its shirt.
  const good = (k, slot, i) => goods(k, slot === 'outfit' ? 'body' : slot)[i]
  const itemName = (k, slot, i) => L(...good(k, slot, i))
  const statName = (id) => { const row = stats.find((x) => x[0] === id); return L(row[1], row[2]) }
  const percent = (id) => (['aim', 'evade', 'crit', 'mult'].includes(id) ? '%' : '')
  // Weapons carry their own words; the rest is spelled out from its numbers.
  const itemText = (k, slot, i) => {
    const [, , gives, en, th] = good(k, slot, i)
    if (en) return L(en, th)
    const list = gives.atk && gives.atk === gives.matk ? { 'atk+matk': gives.atk } : gives
    return Object.entries(list).map(([id, n]) => (id === 'atk+matk' ? L('Both attacks', 'โจมตีทั้งสองแบบ') : statName(id)) + (n > 0 ? ' +' : ' −') + Math.abs(n) + percent(id)).join(' · ') || L('Standard', 'พื้นฐาน')
  }
  // Cells of art/gear-arms.webp: ten heroes across, four versions down, then Seren's swords and Hayate's on the last row.
  // Cells of art/gear-wear.webp: shirt, trousers, gloves, shoes, necklace, ring across, and the sets down.
  const itemArt = (k, slot, i) => {
    if (slot === 'outfit') slot = 'body'
    const arms = slot === 'weapon'
    const x = arms ? (k === 0 ? i : k === 15 ? 6 + i : G.heroes.indexOf(k) - 1) : slots.indexOf(slot) - 1
    const y = arms && (k === 0 || k === 15) ? 4 : i
    return `<i class="item ${arms ? 'arms' : 'wear'}" style="--x:${(x * 100) / (arms ? 9 : 5)}%;--y:${(y * 100) / (arms ? 4 : 3)}%"></i>`
  }
  // What a stage can drop, for its page on the map. Only the kinds of piece are told; what is still
  // to be found stays a surprise, and what was found here is shown as itself.
  function drops(level) {
    const b = bag(), mix = Loot.mix(level), pct = (n) => Math.round(n * 100) + '%'
    const first = read(key + '.clear.' + level) !== true
    const list = Loot.items(level), found = list.filter((v) => owns(...v, b))
    const kinds = slots.filter((slot) => list.some((v) => v[1] === slot))
    const n = Loot.gearCount(level, first)
    return `<section class="drops"><h3>${L('Drops here', 'ของที่ดรอป')}<small>${L('Every win gives ', 'ชนะทุกครั้งได้ ')}<b>${n}</b>${L(n === 1 ? ' piece of gear' : ' pieces of gear', ' ชิ้น')}${first ? L(' (first win)', ' (ครั้งแรก)') : ''}</small></h3>
      <div class="dropKinds">${kinds.map((slot) => `<span>${outline(slot)}${slotName(slot)}</span>`).join('')}</div>
      ${found.length ? `<div class="dropFound">${found.map(([k, slot, i]) => `<span title="${tr(G.cast[k][0])} · ${itemName(k, slot, i)}">${itemArt(k, slot, i)}<img src="art/unit${k}.webp" alt="${tr(G.cast[k][0])}"></span>`).join('')}</div>` : ''}
      <div class="dropStones">${mix.map((n, grade) => n ? `<span>${gem(Loot.lean(level) < 0.5 ? 'outfit' : 'weapon', grade)}${L(...Loot.grades[grade])} <b>${pct(n)}</b></span>` : '').join('')}<small>${L('for weapons ', 'หินอาวุธ ') + pct(Loot.lean(level)) + L(' · for armor ', ' · หินเกราะ ') + pct(1 - Loot.lean(level))}${Loot.isBoss(level) ? L(' · Eclipse mode: 1 Eclipse crystal for certain', ' · โหมดคราส: ได้ผลึกคราสแน่นอน 1 ก้อน') : ''}</small></div></section>`
  }
  const initialTab = new URLSearchParams(location.search).get('tab')
  let planner=null
  let frame, tab = ['growth','mastery'].includes(initialTab) ? initialTab : 'kit'
  // Cells of art/stat-icons.webp: the 13 stats in order, then sword, coat and laurel.
  const cell = (i) => `--x:${((i % 4) * 100) / 3}%;--y:${(Math.floor(i / 4) * 100) / 3}%`
  const icon = (i) => `<i class="ico" style="${cell(i)}"></i>`
  // A kind of piece without telling which: the starting clothes, or the dark outline of a jewel.
  const outline = (id) => (id === 'weapon' ? icon(13) : Loot.jewels.includes(id) ? '<span class="ghost">' + itemArt(0, id, 1) + '</span>' : itemArt(0, id, 0))
  let slot = 'weapon'
  const auras = { 0: '#ffd36b', 1: '#a98bff', 2: '#ff7a62', 6: '#c07bff', 7: '#ffe39a', 8: '#ff6450', 9: '#7fd8ff', 10: '#ffab5c', 11: '#8ea8ff', 12: '#7fe08c', 14: '#ff8a3a', 15: '#a9c8ff' }
  function statGrid(u,s) {
    const a = G.attributes(u,s)
    return '<div class="combatStats">' + [5,6,7,8,3,9,10,11,12].map(i => {
      const [id,en,th] = stats[i]
      return '<span style="' + cell(i) + '">' + L(en,th) + ' <b>' + a[id] + (i >= 9 ? '%' : '') + '</b></span>'
    }).join('') + '</div>'
  }
  // Everything this hero can do, readable before any point is spent.
  function skillBook(k, u) {
    const card = (style, name, tags, text, css) =>
      `<article class="${css}"><i class="art" style="${style}"></i><div><h4>${name}</h4><p class="tags">${tags.filter(Boolean).map((t) => '<span>' + t + '</span>').join('')}</p><p>${text}</p></div></article>`
    const cards = G.cast[k][4].map((id) => {
      const a = G.skills[id]
      return card(skillIcon(id), tr(a.name), [
        a.ultimate ? '✦ ' + L('Ultimate · needs a full gauge', 'ท่าไม้ตาย · ใช้เมื่อเกจเต็ม') : a.cost ? a.cost + L(' MP', ' มานา') : L('Free', 'ไม่เสียมานา'),
        u.signatureRefund && id===G.cast[k][4][1] ? L('Refund 5 MP','คืน 5 มานา') : '',
        a.range ? L('Range ', 'ระยะ ') + a.range : '',
        a.cooldown && !a.ultimate ? L('Cooldown ', 'คูลดาวน์ ') + a.cooldown + L(a.cooldown === 1 ? ' turn' : ' turns', ' เทิร์น') : '',
      ], Locale.skillTip(id, u) + '</p>' + Locale.recipeHtml(id, u) + '<p>', a.ultimate ? 'tome ult' : 'tome')
    })
    cards.push(card(passiveIcon(k), passiveText(k, 0), [L('Passive · always on', 'พาสซีฟ · ทำงานเอง')], passiveText(k, 2), 'tome passive'))
    return `<div class="skillBook" ${tab === 'skills' ? '' : 'hidden'}><h3>${L('Skills', 'สกิล')}</h3><p class="recipeNote">${L('Numbers grow with Attack and Magic attack. The target’s defense is taken off afterwards.', 'ตัวเลขเพิ่มตามโจมตีกายภาพและโจมตีเวทของฮีโร่ แล้วจึงหักป้องกันของเป้าหมาย')}</p><div class="skillCards">${cards.join('')}</div></div>`
  }
  function render(root, k, refresh) {
    const from = query.get('from') === 'tower' || G.maps[Number(query.get('from')) - 1] ? query.get('from') : ''
    cancelAnimationFrame(frame)
    if (tab!=='mastery') planner=null
    if (planner && !planner.bag.mastery[k]) Object.assign(planner.bag.mastery,Mastery.trial(bag(),k).mastery)
    const b = get(k),
      v = values(k, b),
      stock = bag(),
      free = budget(k) - total(b),
      level = v.enhance
    const aura = level < 5 ? L('No aura','ไม่มีแสง') : [
      L('Pale light','ขาวฟ้า'), L('Blue','น้ำเงิน'), L('Violet','ม่วง'), L('Rose','ชมพู'),
      L('Crimson','แดงเข้ม'), L('Gold','ทอง'), L('Jade','หยก'),
      L('Emerald','มรกต'), L('Opal','โอปอล'),
      L('Radiant opal','โอปอลเรืองรอง'), L('Starlit opal','โอปอลแสงดาว')
    ][level-5]
    const combat = G.attributes({k,...v})
    // The attack attribute this hero's skills actually use; a few use both.
    const suits = (i) => (i === 0 ? !combat.spell : i === 1 && (combat.spell || [0, 2, 10].includes(k)))
    const plus = (id, i) => (levels(b, id)?.[i] ? '<b class="plus">+' + levels(b, id)[i] + '</b>' : '')
    // The forge for the piece worn in the chosen slot. Jewelry has none.
    const forgeBox = (id) => {
      if (!forged.includes(id)) return `<p class="noForge">${L('Jewelry cannot be enhanced', 'เครื่องประดับตีบวกไม่ได้')}</p>`
      const n = levelOf(b, id), grade = Loot.gradeOf(n), cost = Loot.cost(n), top = n === Loot.MAX, kind = Loot.stoneOf(id)
      const back = Loot.refund(n).reduce((a, x) => a + x, 0)
      const effect = id === 'weapon'
        ? L('Direct damage +1 per level', 'โจมตีตรง +1 ต่อขั้น')
        : L('HP +1 per level · Armor +1 every 5 levels', 'ชีวิต +1 ต่อขั้น · เกราะ +1 ทุก 5 ขั้น')
      return `<div class="forge" style="--aura:${WeaponLight.tint(n) || '#a2afc3'}">
 <div><strong>+${n}${id === 'weapon' ? ' · ' + aura : ''}</strong><span class="purse">${top ? L('MAX', 'สูงสุด') : gem(kind, grade) + `<span class="${stock[kind][grade] < cost ? 'short' : ''}">${stock[kind][grade]} / ${cost}</span>`}</span></div>
 <div class="forgeTrack">${Array.from({ length: Loot.MAX }, (_, i) => `<i class="${i < n ? 'lit' : ''}${Loot.tops.includes(i) ? ' step' : ''}" style="--lit:${WeaponLight.tint(i + 1) || '#b8c6da'}"></i>`).join('')}</div>
 <small>${effect} · ${L('Always succeeds', 'สำเร็จเสมอ')}</small>
 <div><button data-unforge="${id}" ${n ? '' : 'disabled'}>${L('Take apart', 'แยกคืนครึ่งหนึ่ง')}${back ? ' ' + back : ''}</button>
 <button data-forge="${id}" class="hot" ${top || stock[kind][grade] < cost ? 'disabled' : ''}>${top ? L('MAX', 'สูงสุด') : L('Enhance', 'ตีบวก') + ' +' + (n + 1)}</button></div></div>`
    }
    const satchel = `<div class="satchel"><h4>${L('Stones · shared by the whole party', 'กระเป๋าหิน · ใช้ร่วมกันทั้งทีม')}<small>${L('Tap three of a grade to fuse them into one of the next', 'แตะหินที่มีครบ 3 ก้อน เพื่อรวมเป็นเกรดถัดไป 1 ก้อน')}</small><button id="toShop">${Heroes.coin()}<b>${stock.coins.toLocaleString()}</b> ${L('Shop', 'ร้านค้า')} ›</button></h4>
 <div>${['weapon', 'outfit'].flatMap((kind) => Loot.grades.map((_, g) => {
   const n = stock[kind][g], fuse = g < 3 && n >= Loot.FUSE
   return `<button data-fuse="${kind}-${g}" class="${n ? '' : 'none'}" ${fuse ? '' : 'disabled'}>${gem(kind, g)}<b>${n}</b><small>${L(...Loot.grades[g])}</small>${fuse ? '<em>3 → 1</em>' : ''}</button>`
 })).join('')}</div></div>`
    // The seven places on the body, each showing what is worn there.
    const place = (id) => {
      const i = worn(b, id), empty = !i && Loot.jewels.includes(id)
      return `<button data-slot="${id}" class="${empty ? 'empty' : ''}" aria-pressed="${slot === id}" aria-label="${slotName(id)}: ${itemName(k, id, i)}">${empty ? outline(id) : itemArt(k, id, i)}${plus(id, i)}<small>${slotName(id)}</small></button>`
    }
    // Everything owned for the chosen slot. What has not been found is never mentioned.
    const mine = goods(k, slot).map((_, i) => i).filter((i) => owns(k, slot, i, stock))
    const satchelOf = `<div class="owned${mine.length > 4 ? ' many' : ''}" role="group" aria-label="${slotName(slot)}"><h4>${slotName(slot)}<small>${mine.length > 1 ? L('Tap a piece to wear it', 'แตะชิ้นที่อยากใส่') : L('Win battles to find more', 'ชนะด่านเพื่อหาเพิ่ม')}</small></h4>
 <div>${mine.map((i) => `<button data-gear="${slot}" data-value="${i}" aria-pressed="${worn(b, slot) === i}">${!i && Loot.jewels.includes(slot) ? '<i class="item none">–</i>' : itemArt(k, slot, i)}<span><b>${itemName(k, slot, i)}</b>${plus(slot, i)}<small>${itemText(k, slot, i)}</small></span></button>`).join('')}</div>${mine.length > 4 ? `<small>${itemText(k, slot, worn(b, slot))}</small>` : ''}</div>`
    root.insertAdjacentHTML(
      'beforeend',
      `<section class="hall" style="--hero:${auras[k]};--soft:${auras[k]}55">
 <button id="homeBack">‹ ${from ? L('Back to battle', 'กลับไปด่าน') : L('Home', 'หน้าหลัก')}</button>
 <h1>${L('Heroes', 'ฮีโร่')}</h1>
 <div class="roster">${G.heroes.map((id) => `<button data-hero="${id}" style="--hero:${auras[id]};--soft:${auras[id]}66" aria-pressed="${k === id}"><img src="art/unit${id}.webp" alt=""><span>${tr(G.cast[id][0])}</span>${Mastery.state(stock,id).free ? '<i class="msDot" aria-label="' + L('Mastery available', 'มีแต้มฝึกฝน') + '">✦</i>' : ''}</button>`).join('')}</div>
 <div class="build">
 <div class="heroArt"><div class="plate"><h2>${tr(G.cast[k][0])}</h2><span>${tr(G.cast[k][1])}</span></div><div class="dais"><canvas width="540" height="480"></canvas></div>${statGrid({k,...v})}</div>
 <div class="panel"><div class="hallTabs">${[['kit', L('Equipment', 'อุปกรณ์')], ['growth', L('Attributes', 'ค่าสถานะ')], ['skills', L('Skills', 'สกิล')], ['mastery', L('Mastery', 'ฝึกฝน') + (Mastery.state(stock,k).free ? ' ✦' : '')]].map(([id, label]) => `<button data-tab="${id}" aria-pressed="${tab === id}">${label}</button>`).join('')}<button data-try>${L('Practice', 'ทดลอง')} ›</button></div>
 ${masteryPanel(planner?.bag || stock,k,tab==='mastery',!!planner)}
 <div class="kit" ${tab === 'kit' ? '' : 'hidden'}>
 <div class="places">${slots.map(place).join('')}</div>
 <div class="bench">${satchelOf}${forgeBox(slot)}</div>
 ${satchel}</div>
 <div class="growth" ${tab === 'growth' ? '' : 'hidden'}><h3>${L('Attributes', 'ค่าสถานะ')} <b class="purse"><img src="art/point.webp" alt="${L('Status points','แต้มสเตตัส')}">${free} / ${budget(k)}</b></h3>
 <p class="hallNote">${L('First clear of a stage: 1 point for everyone, and 1 more for each hero who fought. Win a cleared stage with a new hero to earn that hero’s point too.', 'ผ่านด่านครั้งแรก ทุกคนได้ 1 แต้ม คนที่ลงสนามได้เพิ่มอีก 1 · พาตัวอื่นกลับไปชนะด่านเดิม ตัวนั้นก็ได้แต้มของด่านนั้นด้วย')}</p>
 ${b.returned ? `<p class="returned">${L('Higher ranks now cost more, so every point you had spent is back. Spend them again as you like.', 'ขั้นสูงใช้แต้มมากขึ้นแล้ว แต้มที่เคยอัปจึงคืนให้ครบ เลือกอัปใหม่ได้เลย')}</p>` : ''}
 <div class="vitals">${[0, 1, 4].map((i) => `<span>${icon(i)}${L(stats[i][1], stats[i][2])} <b>${v[stats[i][0]]}</b></span>`).join('')}</div>
 ${attrs.map(([en, th, art, gives], i) => `<div class="rank">${icon(art)}<span>${L(en, th)}${suits(i) ? ` <em>${L('Suits this hero', 'เหมาะกับตัวนี้')}</em>` : ''}<small>${Object.entries(gives).map(([id, n]) => statName(id) + ' +' + n + percent(id)).join(' · ')}</small></span><button data-minus="${i}" aria-label="− ${L(en, th)}" ${!b.ranks[i] ? 'disabled' : ''}>−</button><b class="pips" role="img" aria-label="${b.ranks[i]} / ${cap}"><strong>${b.ranks[i]}</strong>${Array.from({ length: cap }, (_, n) => `<i class="${n < b.ranks[i] ? 'lit' : ''}"></i>`).join('')}</b><button data-plus="${i}" aria-label="+ ${L(en, th)}" ${b.ranks[i] >= cap || Loot.rankCost(b.ranks[i]) > free ? 'disabled' : ''}>+<small>${b.ranks[i] < cap ? Loot.rankCost(b.ranks[i]) : ''}</small></button></div>`).join('')}
 <button id="refund" ${total(b) ? '' : 'disabled'}>${L('Refund points', 'คืนแต้มทั้งหมด')}</button>
 </div>${skillBook(k, { k, ...v })}</div></div>

 </section>`,
    )
    for (const el of root.querySelectorAll('[data-try]'))
      el.onclick = () => (location.href = 'index.html?practice&hero=' + k + (from ? '&from=' + from : ''))
    for (const el of root.querySelectorAll('[data-tab]'))
      el.onclick = () => {
        tab = el.dataset.tab
        refresh()
      }
    $('msPlan').onclick=()=>{
      planner=planner ? null : {bag:Mastery.trial(bag(),k)}
      const page=root.scrollTop
      refresh()
      root.scrollTop=page
      $('msPlan').focus({preventScroll:true})
    }
    for (const el of root.querySelectorAll('[data-node],#msReset')) el.onclick = () => {
      const fresh=planner?.bag || bag(), [i,n]=(el.dataset.node || '').split('-').map(Number)
      if(!Mastery.assign(fresh,k,el.id==='msReset' ? -1 : i,n)) return
      if(!planner && !store(bagKey,fresh)) return alert(L('Could not save changes','บันทึกการเปลี่ยนแปลงไม่ได้'))
      const scroll=root.querySelector('.master').scrollTop, page=root.scrollTop
      refresh()
      if(el.dataset.node) root.querySelector('[data-node="'+el.dataset.node+'"]').classList.add('msNew')
      root.querySelector('.master').scrollTop=scroll
      root.scrollTop=page
      const target=root.querySelector('.master .available') || root.querySelector('[data-tab="mastery"]')
      target.focus({preventScroll:true})
    }
    const strip=root.querySelector('.roster')
    const chosen=strip.querySelector('[aria-pressed="true"]')
    if(strip.scrollWidth>strip.clientWidth) strip.scrollLeft=chosen.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-chosen.offsetWidth)/2
    $('toShop').onclick = () => Shop.open(k)
    $('homeBack').onclick = () => (planner=null, from ? (location.href = 'index.html?play=' + from) : (location.hash = 'home'))
    for (const el of root.querySelectorAll('[data-hero]'))
      el.onclick = () => (location.hash = 'hero-' + el.dataset.hero)
    function commit() {
      delete b.returned
      const ok = store(key, { ...data(), [k]: b })
      if (!ok) alert(L('Could not save changes', 'บันทึกการเปลี่ยนแปลงไม่ได้'))
      refresh()
    }
    for (const btn of root.querySelectorAll('[data-slot]'))
      btn.onclick = () => {
        slot = btn.dataset.slot
        refresh()
      }
    for (const btn of root.querySelectorAll('[data-gear]'))
      btn.onclick = () => {
        const i = Number(btn.dataset.value)
        if (slot === 'weapon') b.weapon = i
        else b.wear[slot] = i
        commit()
      }
    for (const btn of root.querySelectorAll('.rank button'))
      btn.onclick = () => {
        const i = Number(btn.dataset.plus ?? btn.dataset.minus)
        b.ranks[i] += btn.dataset.plus != null ? 1 : -1
        commit()
      }
    const spend = (change) => {
      change(stock)
      if (!store(bagKey, stock)) return alert(L('Could not save changes', 'บันทึกการเปลี่ยนแปลงไม่ได้'))
      commit()
    }
    for (const btn of root.querySelectorAll('[data-forge]'))
      btn.onclick = () => {
        const id = btn.dataset.forge, n = levelOf(b, id), kind = Loot.stoneOf(id)
        if (n >= Loot.MAX || stock[kind][Loot.gradeOf(n)] < Loot.cost(n)) return
        spend(() => {
          stock[kind][Loot.gradeOf(n)] -= Loot.cost(n)
          levels(b, id)[worn(b, id)]++
        })
      }
    for (const btn of root.querySelectorAll('[data-unforge]'))
      btn.onclick = () => {
        const id = btn.dataset.unforge, n = levelOf(b, id), back = Loot.refund(n)
        if (!confirm(L('Take +' + n + ' back to +0? Only half of the stones return.', 'แยก +' + n + ' กลับเป็น +0 หรือไม่ ได้หินคืนแค่ครึ่งเดียว'))) return
        spend(() => {
          back.forEach((x, g) => (stock[Loot.stoneOf(id)][g] += x))
          levels(b, id)[worn(b, id)] = 0
        })
      }
    for (const btn of root.querySelectorAll('[data-fuse]'))
      btn.onclick = () => {
        const [kind, g] = btn.dataset.fuse.split('-')
        spend(() => {
          stock[kind][g] -= Loot.FUSE
          stock[kind][Number(g) + 1]++
        })
      }
    $('refund').onclick = () => {
      b.ranks.fill(0)
      commit()
    }
    const canvas = root.querySelector('.heroArt canvas'),
      c = canvas.getContext('2d'),
      img = new Image()
    if (k === 0) SerenSword.equip(v.blade ?? 0, b.wear.body)
    img.onload = async () => {
      if (k === 0) await SerenSword.ready
      let prior = -1
      const draw = (t) => {
        if (!canvas.isConnected) return
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches
        const i = still ? 0 : IdleFrames.frame(k, t)
        if (i !== prior || (level >= 5 && !still)) {
          c.clearRect(0, 0, 540, 480)
          c.save()
          c.translate(k === 0 ? 290 : 248, 425)
          const pose = ctx => IdleFrames.draw(ctx, img, k, i, 0, 0, 310, false)
          pose(c)
          if (level >= 5) WeaponLight.paint(c, {k, id:0}, 'idle', i, 310, pose, t, still, 0, level)
          c.restore()
          prior = i
        }
        frame = requestAnimationFrame(draw)
      }
      draw(performance.now())
    }
    img.src = 'art/idle' + k + '.webp'
  }
  function equipment(u, practiceSword) {
    if (!u.gear) return ''
    const w = u.k === 0 && practiceSword != null ? practiceSword + 1 : u.gear.weapon
    const name = (item) => L(item[0], item[1])
    const others = u.gear.wear ? slots.slice(1).filter((id) => u.gear.wear[id] || levelOf(u.gear, id)) : []
    return [
      (w || u.enhance) && name(weapons(u.k)[w]) + (u.enhance ? ' +' + u.enhance : ''),
      others.length && name(armor[others[0]][u.gear.wear[others[0]]]) + (others.length > 1 ? L(' and ' + (others.length - 1) + ' more', ' และอีก ' + (others.length - 1) + ' ชิ้น') : ''),
      u.bladeUsed && L('Blade effect spent', 'ใช้พลังดาบแล้ว'),
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return {
    // Opens a hero's equipment page on one slot.
    show: (k, id) => {
      tab = 'kit'
      slot = id
      location.hash = 'hero-' + k
    },
    clearTrial: () => { planner=null },
    train: (k) => {
      tab='mastery'
      location.hash='hero-'+k
    },
    towerBest, bag, cleared, boxed, buyStone, topUp, buyBox,
    coin: () => '<i class="coin" role="img" aria-label="' + L('Coins', 'เหรียญ') + '"></i>',
    caster: (k) => ({ k, ...values(k, get(k)) }),
    towerReward, starMask, starTotal, render, apply, reward, spare, drops, gem, gemName, itemName, itemText, itemArt, slotName, equipment, labSword, statGrid, statName, statIcon: (id) => icon(stats.findIndex((x) => x[0] === id)) }
})()
