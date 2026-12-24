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
  ]
  const stats = [
    ['max', 'HP', 'พลังชีวิต', 10],
    ['maxMp', 'MP', 'มานา', 15],
    ['power', 'Direct damage', 'โจมตีตรง', 2],
    ['armor', 'Armor', 'เกราะ', 1],
    ['regen', 'MP per turn', 'มานาต่อเทิร์น', 2],
    ['atk','Attack','โจมตีกายภาพ',3],
    ['matk','Magic attack','โจมตีเวท',3],
    ['def','Defense','ป้องกันกายภาพ',2],
    ['mdef','Magic defense','ป้องกันเวท',2],
    ['aim','Accuracy','แม่นยำ',4],
    ['evade','Evasion','หลบหลีก',3],
    ['crit','Crit chance','โอกาสคริ',4],
    ['mult','Crit damage','แรงคริ',10],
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
  const stoneBudget = () => 6 + Math.min(30, towerBest()) + 3 * clears() + starTotal() + G.maps.reduce((sum, _, i) => sum + again(i), 0)
  // Pay out a victory and report exactly what every hero gained.
  function reward(level, mask) {
    const before = [budget(), stoneBudget()]
    if (!award(level) && again(level) < 3) store(againKey(level), again(level) + 1)
    addStars(level, mask)
    return { points: budget() - before[0], stones: stoneBudget() - before[1] }
  }
  const spare = () =>
    G.heroes.some((k) => {
      const b = get(k)
      return clears() && (budget() > total(b) || stoneBudget() > spent(b))
    })
  const spent = b => b.forge.reduce((sum, n) => sum + n, 0)
  const total = (b) => b.ranks.reduce((a, n) => a + n, 0)
  function get(k) {
    const b = data()[k]
    if (Array.isArray(b?.ranks) && b.ranks.length === 5)
      b.ranks.push(...Array(stats.length - 5).fill(0))
    const empty = weapons(k).map(() => 0)
    if (b && typeof b === 'object' && (!Array.isArray(b.forge) || b.forge.length !== empty.length ||
        !b.forge.every(n => Number.isInteger(n) && n >= 0 && n <= 15) || spent(b) > stoneBudget())) b.forge = empty
    if (
      b &&
      weapons(k)[b.weapon] &&
      armor[b.outfit] &&
      Array.isArray(b.ranks) &&
      b.ranks.length === stats.length &&
      b.ranks.every((n) => Number.isInteger(n) && n >= 0 && n <= 4) &&
      total(b) <= budget()
    )
      return b
    return { weapon: 0, outfit: 0, forge: empty, ranks: stats.map(() => 0) }
  }
  function values(k, b) {
    const [maxMp, regen] = G.mana[G.heroes.indexOf(k)]
    const v = { max: G.cast[k][2], maxMp, regen, power: 0, armor: 0 }
    for (const item of [weapons(k)[b.weapon], armor[b.outfit]])
      for (const [id, n] of Object.entries(item[2])) v[id] = (v[id] || 0) + n
    stats.forEach(([id, , , step], i) => (v[id] = (v[id] || 0) + step * b.ranks[i]))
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
  let frame, advanced = false
  // Cells of art/stat-icons.webp: the 13 stats in order, then sword, coat and laurel.
  const cell = (i) => `--x:${((i % 4) * 100) / 3}%;--y:${(Math.floor(i / 4) * 100) / 3}%`
  const icon = (i) => `<i class="ico" style="${cell(i)}"></i>`
  const auras = { 0: '#ffd36b', 1: '#a98bff', 2: '#ff7a62', 6: '#c07bff', 7: '#ffe39a', 8: '#ff6450', 9: '#7fd8ff', 10: '#ffab5c', 11: '#8ea8ff', 12: '#7fe08c' }
  const weaponIcon = { 1: 6, 2: 9, 6: 5, 7: 6, 8: 12, 9: 6, 10: 12, 11: 6, 12: 6 }
  function statGrid(u,s) {
    const a = G.attributes(u,s)
    return '<div class="combatStats">' + [5,6,7,8,3,9,10,11,12].map(i => {
      const [id,en,th] = stats[i]
      return '<span style="' + cell(i) + '">' + L(en,th) + ' <b>' + a[id] + (i >= 9 ? '%' : '') + '</b></span>'
    }).join('') + '</div>'
  }
  function render(root, k, refresh) {
    const from = query.get('from') === 'tower' || G.maps[Number(query.get('from')) - 1] ? query.get('from') : ''
    cancelAnimationFrame(frame)
    const b = get(k),
      v = values(k, b),
      free = budget() - total(b),
      stones = stoneBudget() - spent(b),
      level = v.enhance
    const aura = level < 5 ? L('No aura','ไม่มีแสง') : [
      L('Pale light','ขาวฟ้า'), L('Blue','น้ำเงิน'), L('Violet','ม่วง'), L('Rose','ชมพู'),
      L('Crimson','แดงเข้ม'), L('Gold','ทอง'), L('Jade','หยก'),
      L('Emerald','มรกต'), L('Opal','โอปอล'),
      L('Radiant opal','โอปอลเรืองรอง'), L('Starlit opal','โอปอลแสงดาว')
    ][level-5]
    const combat = G.attributes({k,...v})
    const canTrain = id => {
      if (id === 'atk') return !combat.spell
      if (id === 'matk') return combat.spell || [0, 2, 10].includes(k)
      return true
    }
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
 <div class="heroArt"><div class="plate"><h2>${tr(G.cast[k][0])}</h2><span>${tr(G.cast[k][1])}</span></div><div class="dais"><canvas width="540" height="480"></canvas></div><div class="talent"><i style="${passiveIcon(k)}"></i><span><b>${passiveText(k, 0)}</b><small>${passiveText(k, 2)}</small></span></div>${statGrid({k,...v})}</div>
 <div class="kit"><h3>${L('Equipment', 'อุปกรณ์')}</h3>
 ${gear('weapon', L('Weapon', 'อาวุธ'), weapons(k), weaponIcon[k] ?? 13)}
 <div class="forge" style="--aura:${WeaponLight.tint(level) || '#a2afc3'}">
 <div><strong>+${level} · ${aura}</strong><span class="purse"><img src="art/stone.webp" alt="${L('Enhance stones','หินตีบวก')}">${stones} / ${stoneBudget()}</span></div>
 <div class="forgeTrack">${Array.from({length:15},(_,i)=>`<i ${i < level ? `class="lit" style="--lit:${WeaponLight.tint(i+1) || '#b8c6da'}"` : ''}></i>`).join('')}</div>
 <small>${L('1 stone · Direct damage +1 · Always succeeds','หิน 1 ก้อน · โจมตีตรง +1 · สำเร็จเสมอ')}</small>
 <div><button id="unforge" ${level ? '' : 'disabled'}>${L('Refund all','คืนหิน')} ${level}</button>
 <button id="forge" ${!stones || level === 15 ? 'disabled' : ''}>${level === 15 ? L('MAX','สูงสุด') : L('Enhance','ตีบวก') + ' +' + (level+1)}</button></div>
 </div>
 ${gear('outfit', L('Armor', 'ชุดเกราะ'), armor, 14)}
 <p>${k === 0 && b.weapon ? L('Sword effect on first hit each battle.', 'พลังดาบทำงานเมื่อโจมตีโดนครั้งแรกของแต่ละด่าน') : L('Armor blocks physical damage. Magic bypasses it.', 'เกราะลดดาเมจกายภาพ เวททะลุเกราะ')}</p></div>
 <div class="growth"><h3>${L('Attributes', 'ค่าสถานะ')} <b class="purse"><img src="art/point.webp" alt="${L('Status points','แต้มสเตตัส')}">${free} / ${budget()}</b></h3>
 <div class="statTabs"><button id="coreStats" aria-pressed="${!advanced}">${L('Core','พื้นฐาน')}</button><button id="battleStats" aria-pressed="${advanced}">${L('Combat','การต่อสู้')}</button></div>
 ${stats.map(([id, en, th, n], i) => (i >= 5) !== advanced || (!canTrain(id) && !b.ranks[i]) ? '' : `<div class="rank">${icon(i)}<span>${L(en, th)} <small>+${n}${i >= 9 ? '%' : ''}</small></span><strong>${id === 'power' ? '+' : ''}${combat[id] ?? v[id]}${i >= 9 ? '%' : ''}</strong><button data-minus="${i}" aria-label="− ${L(en, th)}" ${!b.ranks[i] ? 'disabled' : ''}>−</button><b class="pips" role="img" aria-label="${b.ranks[i]} / 4">${[0,1,2,3].map(n => `<i class="${n < b.ranks[i] ? 'lit' : ''}"></i>`).join('')}</b><button data-plus="${i}" aria-label="+ ${L(en, th)}" ${!free || b.ranks[i] >= 4 ? 'disabled' : ''}>+</button></div>`).join('')}
 <button id="refund" ${total(b) ? '' : 'disabled'}>${L('Refund points', 'คืนแต้มทั้งหมด')}</button>
 </div></div>
 <p class="hallNote">${L('Autosaved · Applies at deployment · First clear grants each hero 2 points and 3 stones · Each star adds 1 stone · Up to 3 later wins add 1 stone each', 'บันทึกอัตโนมัติ · มีผลเมื่อจัดทีมลงสนาม · ชนะครั้งแรกในแต่ละด่าน ฮีโร่ทุกคนได้ 2 แต้มและหิน 3 ก้อน · ดาวดวงละ 1 ก้อน · ชนะซ้ำได้ครั้งละ 1 ก้อน สูงสุด 3 ครั้งต่อด่าน')}</p>
 </section>`,
    )
    $('homeBack').onclick = () => (from ? (location.href = 'index.html?play=' + from) : (location.hash = 'home'))
    for (const el of root.querySelectorAll('[data-hero]'))
      el.onclick = () => (location.hash = 'hero-' + el.dataset.hero)
    function commit() {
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
    $('coreStats').onclick = () => { advanced = false; refresh() }
    $('battleStats').onclick = () => { advanced = true; refresh() }
    $('forge').onclick = () => {
      if (!stones || level >= 15) return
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
