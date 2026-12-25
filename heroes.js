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
  function budget() {
    return 4 + 2 * clears()
  }
  const clears = () => G.maps.filter((_, i) => read(key + '.clear.' + i) === true).length
  const starKey = 'aetherfall.stars.'
  const starMask = (level) => read(starKey + level) & 7
  const starCount = (mask) => [1, 2, 4].filter((n) => mask & n).length
  const starTotal = () => G.maps.reduce((sum, _, i) => sum + starCount(starMask(i)), 0)
  // Keep the best of every run, so each star needs earning only once.
  function addStars(level, mask) {
    const best = starMask(level) | mask
    if (best !== starMask(level)) store(starKey + level, best)
  }
  // Later wins in a cleared chapter still pay one stone, up to three times.
  const againKey = (level) => key + '.again.' + level
  const again = (level) => Math.max(0, Math.min(3, Number(read(againKey(level))) || 0))
  // The tower pays one stone for each new record floor, up to thirty.
  const towerKey = 'aetherfall.tower.best'
  const towerBest = () => Math.max(0, Math.floor(Number(read(towerKey)) || 0))
  function towerReward(floor) {
    const before = stoneBudget()
    if (floor > towerBest()) store(towerKey, floor)
    return { points: 0, stones: stoneBudget() - before }
  }
  // Stones belong to the whole party. Higher levels cost more: 1 each up to +5, 2 up to +10, 3 up to +15.
  const price = (level) => 1 + Math.floor(level / 5)
  const worth = (level) => level + Math.max(0, level - 5) + Math.max(0, level - 10)
  const forged = () => G.heroes.reduce((sum, k) => sum + spent(get(k)), 0)
  // Stones used to be handed to every hero separately. Whatever an older save already forged stays
  // forged: the pool starts that much larger, once, with nothing left over.
  const grantKey = key + '.pool'
  function grant() {
    const known = read(grantKey)
    if (Number.isInteger(known) && known >= 0) return known
    const extra = Math.max(0, forged() - earned())
    store(grantKey, extra)
    return extra
  }
  const stoneBudget = () => earned() + grant()
  const stonesLeft = () => Math.max(0, stoneBudget() - forged())
  const earned = () => 6 + Math.min(30, towerBest()) + 3 * clears() + starTotal() + G.maps.reduce((sum, _, i) => sum + again(i), 0)
  // Pay out a victory: points for every hero, stones for the shared pool.
  function reward(level, mask) {
    const before = [budget(), stoneBudget()]
    if (!award(level) && again(level) < 3) store(againKey(level), again(level) + 1)
    addStars(level, mask)
    return { points: budget() - before[0], stones: stoneBudget() - before[1] }
  }
  const spare = () => {
    if (!clears()) return false
    const stones = stonesLeft()
    return G.heroes.some((k) => {
      const b = get(k)
      return budget() > total(b) || (b.forge[b.weapon] < 15 && stones >= price(b.forge[b.weapon]))
    })
  }
  const spent = (b) => b.forge.reduce((sum, n) => sum + worth(n), 0)
  const total = (b) => b.ranks.reduce((a, n) => a + n, 0)
  function get(k) {
    const b = data()[k]
    // Older saves spent points on 5 or 13 separate stats. All of them come back to spend again.
    if (Array.isArray(b?.ranks) && [5, 13].includes(b.ranks.length)) {
      b.returned = b.ranks.some((n) => n > 0)
      b.ranks = attrs.map(() => 0)
    }
    const empty = weapons(k).map(() => 0)
    if (b && typeof b === 'object' && (!Array.isArray(b.forge) || b.forge.length !== empty.length ||
        !b.forge.every(n => Number.isInteger(n) && n >= 0 && n <= 15))) b.forge = empty
    if (
      b &&
      weapons(k)[b.weapon] &&
      armor[b.outfit] &&
      Array.isArray(b.ranks) &&
      b.ranks.length === attrs.length &&
      b.ranks.every((n) => Number.isInteger(n) && n >= 0 && n <= cap) &&
      total(b) <= budget()
    )
      return b
    return { weapon: 0, outfit: 0, forge: empty, ranks: attrs.map(() => 0) }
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
  function award(level) {
    const id = key + '.clear.' + level
    return !read(id) && store(id, true)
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
      free = budget() - total(b),
      stones = stonesLeft(),
      level = v.enhance,
      cost = price(level)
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
    const gear = (id, label, list, art) =>
      `<div class="gear" role="group" aria-label="${label}"><h4>${icon(art)}${label}</h4><div class="gearList">` +
      list
        .map(
          (row, i) =>
            `<button data-gear="${id}" data-value="${i}" title="${L(row[3], row[4])}" aria-pressed="${b[id] === i}">${text(row)}${id === 'weapon' && b.forge[i] ? ' +' + b.forge[i] : ''}</button>`,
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
 <div class="forge" style="--aura:${WeaponLight.tint(level) || '#a2afc3'}">
 <div><strong>+${level} · ${aura}</strong><span class="purse"><img src="art/stone.webp" alt="${L('Enhance stones','หินตีบวก')}">${L('Shared pool','กองกลาง')} ${stones} / ${stoneBudget()}</span></div>
 <div class="forgeTrack">${Array.from({length:15},(_,i)=>`<i ${i < level ? `class="lit" style="--lit:${WeaponLight.tint(i+1) || '#b8c6da'}"` : ''}></i>`).join('')}</div>
 <small>${L('Stones are shared by every hero · Direct damage +1 per level · Always succeeds','หินใช้ร่วมกันทั้งทีม · โจมตีตรง +1 ต่อขั้น · สำเร็จเสมอ')}</small>
 <div><button id="unforge" ${level ? '' : 'disabled'}>${L('Return','คืนหิน')} ${worth(level)}</button>
 <button id="forge" ${level === 15 || stones < cost ? 'disabled' : ''}>${level === 15 ? L('MAX','สูงสุด') : L('Enhance','ตีบวก') + ' +' + (level+1) + ' <img src="art/stone.webp" alt="">' + cost}</button></div>
 </div>
 </div><div>${gear('outfit', L('Armor', 'ชุดเกราะ'), armor, 14)}
 <p>${k === 0 && b.weapon ? L('Sword effect on first hit each battle.', 'พลังดาบทำงานเมื่อโจมตีโดนครั้งแรกของแต่ละด่าน') : L('Armor blocks physical damage. Magic bypasses it.', 'เกราะลดดาเมจกายภาพ เวททะลุเกราะ')}</p><p class="hallNote">${L('Autosaved · Applies at deployment · First clear: 2 status points for every hero and 3 stones for the shared pool · Each star adds 1 stone · Up to 3 later wins add 1 stone each', 'บันทึกอัตโนมัติ · มีผลเมื่อจัดทีมลงสนาม · ชนะครั้งแรกในแต่ละด่าน ฮีโร่ทุกคนได้ 2 แต้ม และหินเข้ากองกลาง 3 ก้อน · ดาวดวงละ 1 ก้อน · ชนะซ้ำได้ครั้งละ 1 ก้อน สูงสุด 3 ครั้งต่อด่าน')}</p></div></div>
 <div class="growth" ${tab === 'growth' ? '' : 'hidden'}><h3>${L('Attributes', 'ค่าสถานะ')} <b class="purse"><img src="art/point.webp" alt="${L('Status points','แต้มสเตตัส')}">${free} / ${budget()}</b></h3>
 ${b.returned ? `<p class="returned">${L('Attributes are new: every point you had spent is back. Spend them again as you like.', 'ค่าสถานะเป็นแบบใหม่ แต้มที่เคยอัปคืนให้ครบแล้ว เลือกอัปใหม่ได้เลย')}</p>` : ''}
 <div class="vitals">${[0, 1, 4].map((i) => `<span>${icon(i)}${L(stats[i][1], stats[i][2])} <b>${v[stats[i][0]]}</b></span>`).join('')}</div>
 ${attrs.map(([en, th, art, gives], i) => `<div class="rank">${icon(art)}<span>${L(en, th)}${suits(i) ? ` <em>${L('Suits this hero', 'เหมาะกับตัวนี้')}</em>` : ''}<small>${Object.entries(gives).map(([id, n]) => statName(id) + ' +' + n + percent(id)).join(' · ')}</small></span><button data-minus="${i}" aria-label="− ${L(en, th)}" ${!b.ranks[i] ? 'disabled' : ''}>−</button><b class="pips" role="img" aria-label="${b.ranks[i]} / ${cap}"><strong>${b.ranks[i]}</strong>${Array.from({ length: cap }, (_, n) => `<i class="${n < b.ranks[i] ? 'lit' : ''}"></i>`).join('')}</b><button data-plus="${i}" aria-label="+ ${L(en, th)}" ${!free || b.ranks[i] >= cap ? 'disabled' : ''}>+</button></div>`).join('')}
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
    $('forge').onclick = () => {
      if (stones < cost || level >= 15) return
      b.forge[b.weapon]++
      commit()
    }
    $('unforge').onclick = () => {
      b.forge[b.weapon] = 0
      commit()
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
      u.gear.outfit && name(armor[u.gear.outfit]),
      u.bladeUsed && L('Blade effect spent', 'ใช้พลังดาบแล้ว'),
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return {
    towerBest,
    towerReward, starMask, starTotal, render, apply, reward, spare, equipment, labSword, statGrid }
})()
