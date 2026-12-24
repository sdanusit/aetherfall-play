// Coordinates are percentages of the painted atlas. The scout view uses actual board tiles.
const Story = (() => {
  const chapters = [
    {
      art: 'story', name: ['The Stolen Sky', 'ท้องฟ้าที่ถูกขโมย'],
      sites: [[14, 78], [57, 66], [84, 40], [53, 35], [22, 21], [85, 13]],
      trail: 'M14 78 C31 88 34 60 57 66 S73 50 84 40 Q67 48 53 35 Q26 50 22 21 Q43 3 85 13',
    },
    {
      art: 'story2', name: ['The Long Winter', 'ฤดูหนาวไม่สิ้นสุด'],
      sites: [[20, 78], [63, 74], [84, 50], [55, 47], [24, 29], [77, 18]],
      trail: 'M20 78 C32 70 42 78 63 74 S92 66 84 50 Q68 68 55 47 Q34 52 24 29 Q50 40 77 18',
    },
    {
      art: 'story3', name: ['The Drowned Season', 'ฤดูกาลที่จมน้ำ'],
      sites: [[21, 76], [62, 76], [87, 53], [48, 46], [26, 26], [77, 20]],
      trail: 'M21 76 C32 62 48 66 62 76 S96 74 87 53 Q66 44 48 46 Q22 54 26 26 Q52 40 77 20',
    },
  ]
  function scout(s) {
    const tiles = [],
      tokens = []
    const spawns = Game.deploymentTiles(s.level)
    for (const p of Game.cells) {
      const b = s.board[p],
        x = 230 + (Game.X(p) - Game.Y(p)) * 20
      const y = 24 + (Game.X(p) + Game.Y(p) - 3) * 13 - b.h * 7
      const fill =
        { gap: '#080d21', water: '#168cb8', brush: '#247647', snow: ['#dcebf7', '#eef6fc', '#ffffff'][b.h], ice: '#8fd6f2' }[b.ground] ||
        ['#607475', '#999560', '#e5be6b'][b.h]
      tiles.push(
        `<path transform="translate(${x} ${y})" d="M-20 0L0 -13 20 0 0 13Z" fill="${fill}" stroke="#132436" stroke-width="1"/>`,
      )
      const foe = Game.at(s, p)?.enemy
      if (foe || spawns.includes(p))
        tokens.push(
          `<circle cx="${x}" cy="${y}" r="9" fill="${foe ? '#ef3854' : '#29bfff'}" stroke="white" stroke-width="2"/>`,
        )
      else if (b.obj?.kind === 4)
        tokens.push(
          `<path transform="translate(${x} ${y})" d="M0 -14L9 0 0 14 -9 0Z" fill="#bf48fe" stroke="white" stroke-width="2"/>`,
        )
      else if (b.obj?.kind === 6)
        tokens.push(
          `<path transform="translate(${x} ${y})" d="M-9 6L0 -10 9 6Z" fill="#ffffff" stroke="#3d6ea5" stroke-width="2.5"/>`,
        )
      else if (b.rune)
        tokens.push(
          `<path transform="translate(${x} ${y})" d="M-7 0H7M0 -7V7" stroke="${b.rune === 'mana' ? '#72eaff' : '#8dff78'}" stroke-width="5"/>`,
        )
    }
    return `<svg class="scout" viewBox="0 0 460 212" role="img" aria-label="${L('Battlefield', 'สนามรบ')}">${tiles.join('')}${tokens.join('')}</svg>`
  }
  function portrait(k, job) {
    return Game.raiders[job]
      ? `<i class="raider ${job}" aria-hidden="true"></i>`
      : `<img class="${job || ''}" src="art/unit${k}.webp" alt="">`
  }
  function trait(job) {
    if (job === 'fang') return L('+18 vs isolated heroes', 'เป้าไร้เพื่อนติดกัน +18')
    if (job === 'winter') return L('Bind 1 turn · Guard or fly', 'ตรึง 1 เทิร์น · ตั้งรับหรือบินป้องกัน')
    if (job === 'howler') return L('+18 vs heroes on snow or ice', 'เป้าบนหิมะหรือน้ำแข็ง +18')
    if (job === 'stormer') return L('Shocks everyone in the same water', 'ช็อตทุกคนในน้ำผืนเดียวกัน')
    if (job === 'rime') return L('Bind 1 turn · Rules the snow', 'ตรึง 1 เทิร์น · คุมหิมะทั้งสนาม')
    if (job === 'gale') return L('Shocks shared water · Rules the storm', 'ช็อตน้ำผืนเดียวกัน · คุมพายุ')
    if (job === 'bomber') return L('Adjacent heroes take 16', 'ระเบิดใส่คนข้างเคียง 16')
    if (job === 'sentinel') return L('Armor 10 · Weak to magic', 'เกราะ 10 · แพ้เวท')
    if (job === 'siphon') return L('Steals 15 MP on hit', 'โจมตีดูด 15 MP')
    if (job === 'eater') return L('Heals 16 HP on hit', 'โจมตีฟื้น 16 HP')
    return ''
  }
  function render(i, slots, status) {
    const map = Game.maps[i],
      s = Game.start(i),
      saved = slots[i]
    const enemies = new Map()
    for (const u of Game.alive(s, true)) {
      const name = tr(u.job && u.k !== 5 ? u.role : u.name)
      if (!enemies.has(name)) enemies.set(name, { u, count: 0 })
      enemies.get(name).count++
    }
    const cleared = Game.maps.map((_, j) => read('aetherfall.heroes.1.clear.' + j) === true)
    const part = Math.floor(i / Game.CHAPTER), first = part * Game.CHAPTER
    const { art, sites, trail } = chapters[part], total = Game.maps.length
    return `<section class="journey">
      <header><button id="homeBack">‹ ${L('Home', 'หน้าหลัก')}</button>
        <strong>${L('Story Map', 'แผนที่เนื้อเรื่อง')}</strong> <small>✦ ${cleared.filter(Boolean).length} / ${total} · ★ ${Heroes.starTotal()} / ${total * 3}</small></header>
      <div class="atlas" style="--map:url(art/${art}.webp)">
        <div class="acts" role="group">${chapters
          .map((c, j) => `<button data-chapter="${j}" aria-pressed="${j === part}"><b>${L('Chapter ', 'บท ') + (j + 1)}</b><span>${L(...c.name)}</span></button>`)
          .join('')}</div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path id="trail" d="${trail}" stroke="#271708" stroke-width=".77"/>
          <path d="${trail}" stroke="#ffea99" stroke-width=".44" stroke-dasharray=".65 .85"/>
        </svg>
        ${sites
          .map(
            (
              [x, y],
              k,
              all,
              j = first + k,
            ) => `<button class="site" data-node="${j + 1}" aria-pressed="${j === i}" style="left:${x}%;top:${y}%">
          <b>${k + 1}</b><span>${cleared[j] ? '✓ ' : ''}${tr(Game.maps[j].name)}${cleared[j] ? ` <em class="stars">${[1, 2, 4].map((n) => (Heroes.starMask(j) & n ? '★' : '☆')).join('')}</em>` : ''}</span></button>`,
          )
          .join('')}
      </div>
      <article class="mission">
        <div class="brief">
          <small>✦ ${L('CHAPTER ', 'บท ')}${part + 1} · ${L('STAGE ', 'ด่าน ')}${i - first + 1} ${cleared[i] ? L(' · Cleared', ' · ผ่านแล้ว') : ''}</small>
          <h2>${tr(map.name)}</h2>
          <p>${tr(map.story)}</p>
          <strong>⚔ ${tr(map.goal)}</strong>
          ${scout(s)}
          <div class="legend"><span>🔵 ${L('Deploy', 'จัดทัพ')}</span><span>🔴 ${L('Enemies', 'ศัตรู')}</span>${Game.rifts(s) ? L('◆ Crystals', '◆ ผลึก') : ''}<span>✚ HP / MP</span></div>
          <div class="roster">${Array.from(enemies, ([name, { u, count }]) => `<div>${portrait(u.k, u.job)}<span>${name} ×${count}<small>HP ${u.max} · ${L('Range', 'ระยะ')} ${Game.reach(u, s)} ${trait(u.job)}</small></span></div>`).join('')}</div>
          <p>✧ ${Locale.route(i)}</p>
          <p>★ ${questText(i)} · ★ ${L('No hero falls', 'ไม่มีฮีโร่ล้ม')}</p>
        </div>
        <footer>${saved ? `<button data-resume="${i + 1}">${L('Continue', 'เล่นต่อ')} · ${status(saved)}</button>` : ''}
        <button data-stage="${i + 1}">${L('Start battle', 'เริ่มด่าน')} ›</button></footer>
      </article></section>`
  }
  return { render, trait, portrait }
})()
