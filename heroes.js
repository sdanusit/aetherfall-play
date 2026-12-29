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
  const armor = [
    ['Field garb', 'ชุดเดินทาง', {}, 'Standard', 'พื้นฐาน'],
    ['Sunplate', 'เกราะสุริยัน', { armor: 4, maxMp: -10 }, 'Armor +4 · MP −10', 'เกราะ +4 · มานา −10'],
    [
      'Moonweave',
      'เสื้อคลุมจันทรา',
      { maxMp: 25, regen: 3, max: -10 },
      'MP +25 · Regen +3 · HP −10',
      'มานา +25 · ฟื้น +3 · ชีวิต −10',
    ],
    ['Wildwood mail', 'เกราะพฤกษา', { max: 20, armor: 1 }, 'HP +20 · Armor +1', 'ชีวิต +20 · เกราะ +1'],
  ]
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
  function bag() {
    const b = read(bagKey)
    if (b && four(b.weapon) && four(b.outfit)) return { ...b, own: b.own || {}, dry: b.dry || {}, runs: b.runs || [] }
    return unpack()
  }
  // Saves from before 1.15 had one kind of stone, counted from achievements. What was left becomes star shards,
  // whatever is worn or forged stays owned, and attribute points come back because ranks now cost more.
  function unpack() {
    const old = data(), veteran = clears() > 0 || Object.keys(old).length > 0
    const worth = (n) => n + Math.max(0, n - 5) + Math.max(0, n - 10)
    const b = { weapon: [2, 0, 0, 0], outfit: [2, 0, 0, 0], own: {}, dry: {}, runs: [] }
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
          outfit: armor.map((_, i) => i).filter((i) => i && v.outfit === i),
        }
        if (Array.isArray(v.ranks) && v.ranks.some((n) => n > 0)) Object.assign(v, { ranks: attrs.map(() => 0), returned: true })
      }
      const left = Math.max(0, earned - used)
      b.weapon = [Math.ceil(left / 2), 0, 0, 0]
      b.outfit = [Math.floor(left / 2), 0, 0, 0]
      store(key, old)
    }
    store(bagKey, b)
    return b
  }
  const owns = (k, slot, i, b = bag()) => i === 0 || !!b.own[k]?.[slot]?.includes(i)
  const carry = (b, stones) => stones.forEach((v) => b[v.kind][v.grade]++)
  // Pay out a victory: points, stones, and sometimes a piece of gear. A battle pays once, even if it is
  // loaded from a manual save and won again.
  function reward(s, mask) {
    const b = bag(), { level, party, hard } = s
    if (s.run && b.runs.includes(s.run)) return { team: 0, bench: 0, stones: [], gear: null }
    const first = read(key + '.clear.' + level) !== true
    const veterans = first ? [] : wonBy(level)
    const fresh = party.filter((k) => !veterans.includes(k))
    const loot = Loot.roll({
      level, hard: !!hard, first, party, stars: addStars(level, mask), misses: b.dry[level] || 0,
      owned: ([k, slot, i]) => owns(k, slot, i, b),
    })
    carry(b, loot.stones)
    if (loot.gear && !loot.gear.repeat) {
      const mine = (b.own[loot.gear.k] ||= { weapon: [], outfit: [] })
      mine[loot.gear.slot].push(loot.gear.i)
    }
    b.dry[level] = loot.misses
    if (s.run) b.runs = [...b.runs, s.run].slice(-40)
    store(bagKey, b)
    store(wonKey(level), [...new Set([...veterans, ...party])])
    if (first) store(key + '.clear.' + level, true)
    return { team: first ? 2 : 1, who: first ? null : fresh, bench: first ? 1 : 0, stones: loot.stones, gear: loot.gear }
  }
  function towerReward(s) {
    const { floor } = s.tower, b = bag()
    if (s.run && b.runs.includes(s.run)) return { stones: [] }
    const record = floor > towerBest()
    const stones = Loot.tower(floor, record)
    if (record) store(towerKey, floor)
    carry(b, stones)
    if (s.run) b.runs = [...b.runs, s.run].slice(-40)
    store(bagKey, b)
    return { stones }
  }
  // Can any of these heroes be improved right now?
  const spare = (list = G.heroes) => {
    if (!clears()) return false
    const stock = bag()
    const affordable = (slot, level) => level < Loot.MAX && stock[slot][Loot.gradeOf(level)] >= Loot.cost(level)
    return list.some((k) => {
      const b = get(k), free = budget(k) - total(b)
      return b.ranks.some((n) => n < cap && Loot.rankCost(n) <= free) ||
        affordable('weapon', b.forge[b.weapon]) || affordable('outfit', b.plate[b.outfit])
    })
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
    if (b && typeof b === 'object' && !(four(b.plate) && b.plate.every((n) => n <= Loot.MAX))) b.plate = armor.map(() => 0)
    if (
      b &&
      weapons(k)[b.weapon] &&
      armor[b.outfit] &&
      Array.isArray(b.ranks) &&
      b.ranks.length === attrs.length &&
      b.ranks.every((n) => Number.isInteger(n) && n >= 0 && n <= cap) &&
      total(b) <= budget(k)
    ) {
      if (!owns(k, 'weapon', b.weapon, stock)) b.weapon = 0
      if (!owns(k, 'outfit', b.outfit, stock)) b.outfit = 0
      return b
    }
    return { weapon: 0, outfit: 0, forge: empty, plate: armor.map(() => 0), ranks: attrs.map(() => 0) }
  }
  function values(k, b) {
    const [maxMp, regen] = G.mana[G.heroes.indexOf(k)]
    const v = { max: G.cast[k][2], maxMp, regen, power: 0, armor: 0 }
    for (const item of [weapons(k)[b.weapon], armor[b.outfit]])
      for (const [id, n] of Object.entries(item[2])) v[id] = (v[id] || 0) + n
    attrs.forEach(([, , , gives], i) => {
      for (const [id, n] of Object.entries(gives)) if (b.ranks[i]) v[id] = (v[id] || 0) + n * b.ranks[i]
    })
    v.enhance = b.forge[b.weapon]
    v.power += v.enhance
    // Each armor level adds health, and every third one armor.
    v.max += 3 * b.plate[b.outfit]
    v.armor += Math.floor(b.plate[b.outfit] / 3)
    return v
  }
  function apply(s) {
    if (!s.deploying && !s.practice) return
    for (const u of s.units) {
      if (!G.heroes.includes(u.k)) continue
      const b = get(u.k),
        v = values(u.k, b)
      const injured = u.hp < u.max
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
  const itemName = (k, slot, i) => L(...(slot === 'weapon' ? weapons(k) : armor)[i])
  const itemText = (k, slot, i) => L(...(slot === 'weapon' ? weapons(k) : armor)[i].slice(3))
  const stageName = (level) => L('Ch. ', 'บท ') + (Math.floor(level / G.CHAPTER) + 1) + L(' · Stage ', ' ด่าน ') + ((level % G.CHAPTER) + 1)
  // What a stage can drop, for its page on the map.
  function drops(level) {
    const b = bag(), mix = Loot.mix(level), pct = (n) => Math.round(n * 100) + '%', dry = b.dry[level] || 0
    const first = read(key + '.clear.' + level) !== true
    const list = Loot.items(level).map((v) => ({ v, mine: owns(...v, b) }))
    const chance = Loot.gearChance(level, first, dry)
    const sure = Loot.PATIENCE + 1 - dry
    return `<section class="drops"><h3>${L('Drops here', 'ของที่ดรอป')}<small>${L('Gear on a win ', 'โอกาสได้อุปกรณ์ ')}<b>${pct(chance)}</b>${chance < 1 ? L(' · certain within ' + sure + (sure === 1 ? ' win' : ' wins'), ' · ได้แน่ภายใน ' + sure + ' ครั้ง') : ''}</small></h3>
      <div class="dropGear">${list.map(({ v: [k, slot, i], mine }) => `<span class="${mine ? 'mine' : ''}" title="${itemText(k, slot, i)}"><img src="art/unit${k}.webp" alt=""><em>${itemName(k, slot, i)}<small>${tr(G.cast[k][0])}${mine ? L(' · ✓ owned', ' · ✓ มีแล้ว') : ''}</small></em></span>`).join('')}</div>
      <div class="dropStones">${mix.map((n, grade) => n ? `<span>${gem(Loot.lean(level) < 0.5 ? 'outfit' : 'weapon', grade)}${L(...Loot.grades[grade])} <b>${pct(n)}</b></span>` : '').join('')}<small>${L('for weapons ', 'หินอาวุธ ') + pct(Loot.lean(level)) + L(' · for armor ', ' · หินเกราะ ') + pct(1 - Loot.lean(level))}${Loot.isBoss(level) ? L(' · Eclipse mode: 1 Eclipse crystal for certain', ' · โหมดคราส: ได้ผลึกคราสแน่นอน 1 ก้อน') : ''}</small></div></section>`
  }
  let frame, tab = new URLSearchParams(location.search).get('tab') === 'growth' ? 'growth' : 'kit'
  // Cells of art/stat-icons.webp: the 13 stats in order, then sword, coat and laurel.
  const cell = (i) => `--x:${((i % 4) * 100) / 3}%;--y:${(Math.floor(i / 4) * 100) / 3}%`
  const icon = (i) => `<i class="ico" style="${cell(i)}"></i>`
  const auras = { 0: '#ffd36b', 1: '#a98bff', 2: '#ff7a62', 6: '#c07bff', 7: '#ffe39a', 8: '#ff6450', 9: '#7fd8ff', 10: '#ffab5c', 11: '#8ea8ff', 12: '#7fe08c', 14: '#ff8a3a' }
  const weaponIcon = { 1: 6, 2: 9, 6: 5, 7: 6, 8: 12, 9: 6, 10: 12, 11: 6, 12: 6, 14: 6 }
  function statGrid(u,s) {
    const a = G.attributes(u,s)
    return '<div class="combatStats">' + [5,6,7,8,3,9,10,11,12].map(i => {
      const [id,en,th] = stats[i]
      return '<span style="' + cell(i) + '">' + L(en,th) + ' <b>' + a[id] + (i >= 9 ? '%' : '') + '</b></span>'
    }).join('') + '</div>'
  }
  // Everything this hero can do, readable before any point is spent.
  function skillBook(k) {
    const card = (style, name, tags, text, css) =>
      `<article class="${css}"><i class="art" style="${style}"></i><div><h4>${name}</h4><p class="tags">${tags.filter(Boolean).map((t) => '<span>' + t + '</span>').join('')}</p><p>${text}</p></div></article>`
    const cards = G.cast[k][4].map((id) => {
      const a = G.skills[id]
      return card(skillIcon(id), tr(a.name), [
        a.ultimate ? '✦ ' + L('Ultimate · needs a full gauge', 'ท่าไม้ตาย · ใช้เมื่อเกจเต็ม') : a.cost ? a.cost + L(' MP', ' มานา') : L('Free', 'ไม่เสียมานา'),
        a.range ? L('Range ', 'ระยะ ') + a.range : '',
        a.cooldown && !a.ultimate ? L('Cooldown ', 'คูลดาวน์ ') + a.cooldown + L(a.cooldown === 1 ? ' turn' : ' turns', ' เทิร์น') : '',
      ], Locale.skillTip(id), a.ultimate ? 'tome ult' : 'tome')
    })
    cards.push(card(passiveIcon(k), passiveText(k, 0), [L('Passive · always on', 'พาสซีฟ · ทำงานเอง')], passiveText(k, 2), 'tome passive'))
    return `<div class="skillBook" ${tab === 'skills' ? '' : 'hidden'}><h3>${L('Skills', 'สกิล')}</h3><div class="skillCards">${cards.join('')}</div></div>`
  }
  function render(root, k, refresh) {
    const from = query.get('from') === 'tower' || G.maps[Number(query.get('from')) - 1] ? query.get('from') : ''
    cancelAnimationFrame(frame)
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
    const statName = (id) => { const row = stats.find((x) => x[0] === id); return L(row[1], row[2]) }
    const percent = (id) => (['aim', 'evade', 'crit', 'mult'].includes(id) ? '%' : '')
    const text = (item) => L(item[0], item[1])
    const levels = { weapon: b.forge, outfit: b.plate }
    const plus = (id, i) => (levels[id][i] ? ' +' + levels[id][i] : '')
    // The forge for whichever weapon or armor is worn now.
    const forgeBox = (id) => {
      const n = levels[id][b[id]], grade = Loot.gradeOf(n), cost = Loot.cost(n), top = n === Loot.MAX
      const back = Loot.refund(n).reduce((a, x) => a + x, 0)
      const effect = id === 'weapon'
        ? L('Direct damage +1 per level', 'โจมตีตรง +1 ต่อขั้น')
        : L('HP +3 per level · Armor +1 every 3 levels', 'ชีวิต +3 ต่อขั้น · เกราะ +1 ทุก 3 ขั้น')
      return `<div class="forge" style="--aura:${WeaponLight.tint(n) || '#a2afc3'}">
 <div><strong>+${n}${id === 'weapon' ? ' · ' + aura : ''}</strong><span class="purse">${top ? L('MAX', 'สูงสุด') : gem(id, grade) + `<span class="${stock[id][grade] < cost ? 'short' : ''}">${stock[id][grade]} / ${cost}</span>`}</span></div>
 <div class="forgeTrack">${Array.from({ length: Loot.MAX }, (_, i) => `<i class="${i < n ? 'lit' : ''}${Loot.tops.includes(i) ? ' step' : ''}" style="--lit:${WeaponLight.tint(i + 1) || '#b8c6da'}"></i>`).join('')}</div>
 <small>${effect} · ${L('Always succeeds', 'สำเร็จเสมอ')}</small>
 <div><button data-unforge="${id}" ${n ? '' : 'disabled'}>${L('Take apart', 'แยกคืนครึ่งหนึ่ง')}${back ? ' ' + back : ''}</button>
 <button data-forge="${id}" class="hot" ${top || stock[id][grade] < cost ? 'disabled' : ''}>${top ? L('MAX', 'สูงสุด') : L('Enhance', 'ตีบวก') + ' +' + (n + 1)}</button></div></div>`
    }
    const satchel = `<div class="satchel"><h4>${L('Stones · shared by the whole party', 'กระเป๋าหิน · ใช้ร่วมกันทั้งทีม')}<small>${L('Tap three of a grade to fuse them into one of the next', 'แตะหินที่มีครบ 3 ก้อน เพื่อรวมเป็นเกรดถัดไป 1 ก้อน')}</small></h4>
 <div>${['weapon', 'outfit'].flatMap((kind) => Loot.grades.map((_, g) => {
   const n = stock[kind][g], fuse = g < 3 && n >= Loot.FUSE
   return `<button data-fuse="${kind}-${g}" class="${n ? '' : 'none'}" ${fuse ? '' : 'disabled'}>${gem(kind, g)}<b>${n}</b><small>${L(...Loot.grades[g])}</small>${fuse ? '<em>3 → 1</em>' : ''}</button>`
 })).join('')}</div></div>`
    const gear = (id, label, list, art) =>
      `<div class="gear" role="group" aria-label="${label}"><h4>${icon(art)}${label}</h4><div class="gearList">` +
      list
        .map(
          (row, i) =>
            owns(k, id, i, stock)
              ? `<button data-gear="${id}" data-value="${i}" title="${L(row[3], row[4])}" aria-pressed="${b[id] === i}">${text(row)}${plus(id, i)}</button>`
              : `<button class="locked" disabled title="${L(row[3], row[4])}">${text(row)}<small>${L('Found in ', 'ดรอปที่ ') + stageName(Loot.home(k, id, i))}</small></button>`,
        )
        .join('') +
      `</div><small>${L(list[b[id]][3], list[b[id]][4])}</small></div>`
    root.insertAdjacentHTML(
      'beforeend',
      `<section class="hall" style="--hero:${auras[k]};--soft:${auras[k]}55">
 <button id="homeBack">‹ ${from ? L('Back to battle', 'กลับไปด่าน') : L('Home', 'หน้าหลัก')}</button>
 <h1>${L('Heroes', 'ฮีโร่')}</h1>
 <div class="roster">${G.heroes.map((id) => `<button data-hero="${id}" style="--hero:${auras[id]};--soft:${auras[id]}66" aria-pressed="${k === id}"><img src="art/unit${id}.webp" alt=""><span>${tr(G.cast[id][0])}</span></button>`).join('')}</div>
 <div class="build">
 <div class="heroArt"><div class="plate"><h2>${tr(G.cast[k][0])}</h2><span>${tr(G.cast[k][1])}</span></div><div class="dais"><canvas width="540" height="480"></canvas></div>${statGrid({k,...v})}</div>
 <div class="panel"><div class="hallTabs">${[['kit', L('Equipment', 'อุปกรณ์')], ['growth', L('Attributes', 'ค่าสถานะ')], ['skills', L('Skills', 'สกิล')]].map(([id, label]) => `<button data-tab="${id}" aria-pressed="${tab === id}">${label}</button>`).join('')}<button data-try>${L('Try this hero', 'ทดลองฮีโร่ตัวนี้')} ›</button></div>
 <div class="kit" ${tab === 'kit' ? '' : 'hidden'}><div>
 ${gear('weapon', L('Weapon', 'อาวุธ'), weapons(k), weaponIcon[k] ?? 13)}
 ${forgeBox('weapon')}
 </div><div>${gear('outfit', L('Armor', 'ชุดเกราะ'), armor, 14)}
 ${forgeBox('outfit')}</div>
 ${satchel}</div>
 <div class="growth" ${tab === 'growth' ? '' : 'hidden'}><h3>${L('Attributes', 'ค่าสถานะ')} <b class="purse"><img src="art/point.webp" alt="${L('Status points','แต้มสเตตัส')}">${free} / ${budget(k)}</b></h3>
 <p class="hallNote">${L('First clear of a stage: 1 point for everyone, and 1 more for each hero who fought. Win a cleared stage with a new hero to earn that hero’s point too.', 'ผ่านด่านครั้งแรก ทุกคนได้ 1 แต้ม คนที่ลงสนามได้เพิ่มอีก 1 · พาตัวอื่นกลับไปชนะด่านเดิม ตัวนั้นก็ได้แต้มของด่านนั้นด้วย')}</p>
 ${b.returned ? `<p class="returned">${L('Higher ranks now cost more, so every point you had spent is back. Spend them again as you like.', 'ขั้นสูงใช้แต้มมากขึ้นแล้ว แต้มที่เคยอัปจึงคืนให้ครบ เลือกอัปใหม่ได้เลย')}</p>` : ''}
 <div class="vitals">${[0, 1, 4].map((i) => `<span>${icon(i)}${L(stats[i][1], stats[i][2])} <b>${v[stats[i][0]]}</b></span>`).join('')}</div>
 ${attrs.map(([en, th, art, gives], i) => `<div class="rank">${icon(art)}<span>${L(en, th)}${suits(i) ? ` <em>${L('Suits this hero', 'เหมาะกับตัวนี้')}</em>` : ''}<small>${Object.entries(gives).map(([id, n]) => statName(id) + ' +' + n + percent(id)).join(' · ')}</small></span><button data-minus="${i}" aria-label="− ${L(en, th)}" ${!b.ranks[i] ? 'disabled' : ''}>−</button><b class="pips" role="img" aria-label="${b.ranks[i]} / ${cap}"><strong>${b.ranks[i]}</strong>${Array.from({ length: cap }, (_, n) => `<i class="${n < b.ranks[i] ? 'lit' : ''}"></i>`).join('')}</b><button data-plus="${i}" aria-label="+ ${L(en, th)}" ${b.ranks[i] >= cap || Loot.rankCost(b.ranks[i]) > free ? 'disabled' : ''}>+<small>${b.ranks[i] < cap ? Loot.rankCost(b.ranks[i]) : ''}</small></button></div>`).join('')}
 <button id="refund" ${total(b) ? '' : 'disabled'}>${L('Refund points', 'คืนแต้มทั้งหมด')}</button>
 </div>${skillBook(k)}</div></div>

 </section>`,
    )
    for (const el of root.querySelectorAll('[data-try]'))
      el.onclick = () => (location.href = 'index.html?practice&hero=' + k + (from ? '&from=' + from : ''))
    for (const el of root.querySelectorAll('[data-tab]'))
      el.onclick = () => {
        tab = el.dataset.tab
        refresh()
      }
    $('homeBack').onclick = () => (from ? (location.href = 'index.html?play=' + from) : (location.hash = 'home'))
    for (const el of root.querySelectorAll('[data-hero]'))
      el.onclick = () => (location.hash = 'hero-' + el.dataset.hero)
    function commit() {
      delete b.returned
      const ok = store(key, { ...data(), [k]: b })
      if (!ok) alert(L('Could not save changes', 'บันทึกการเปลี่ยนแปลงไม่ได้'))
      refresh()
    }
    for (const btn of root.querySelectorAll('[data-gear]'))
      btn.onclick = () => {
        b[btn.dataset.gear] = Number(btn.dataset.value)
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
        const id = btn.dataset.forge, n = levels[id][b[id]]
        if (n >= Loot.MAX || stock[id][Loot.gradeOf(n)] < Loot.cost(n)) return
        spend(() => {
          stock[id][Loot.gradeOf(n)] -= Loot.cost(n)
          levels[id][b[id]]++
        })
      }
    for (const btn of root.querySelectorAll('[data-unforge]'))
      btn.onclick = () => {
        const id = btn.dataset.unforge, n = levels[id][b[id]], back = Loot.refund(n)
        if (!confirm(L('Take +' + n + ' back to +0? Only half of the stones return.', 'แยก +' + n + ' กลับเป็น +0 หรือไม่ ได้หินคืนแค่ครึ่งเดียว'))) return
        spend(() => {
          back.forEach((x, g) => (stock[id][g] += x))
          levels[id][b[id]] = 0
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
    if (k === 0) SerenSword.equip(v.blade ?? 0, b.outfit)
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
    return [
      (w || u.enhance) && name(weapons(u.k)[w]) + (u.enhance ? ' +' + u.enhance : ''),
      (u.gear.outfit || u.gear.plate?.[u.gear.outfit]) && name(armor[u.gear.outfit]) + (u.gear.plate?.[u.gear.outfit] ? ' +' + u.gear.plate[u.gear.outfit] : ''),
      u.bladeUsed && L('Blade effect spent', 'ใช้พลังดาบแล้ว'),
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return {
    towerBest,
    towerReward, starMask, starTotal, render, apply, reward, spare, drops, gem, gemName, itemName, itemText, equipment, labSword, statGrid }
})()
