// Coordinates are percentages of the painted atlas. Each trail follows the road in the painting, leg by leg.
const Story = (() => {
  const chapters = [
    {
      art: 'story', name: ['The Stolen Sky', 'ท้องฟ้าที่ถูกขโมย'],
      sites: [[19, 86], [47, 68.5], [80, 47.5], [55, 46.5], [24, 22], [83, 18]],
      trail: [
        [[25, 83], [32, 80], [34, 77], [32, 75.5], [37, 73.5], [44, 71.5]],
        [[56, 64], [65, 60.5], [74, 58], [77, 56], [83, 52], [78, 49.5]],
        [[73, 46], [66, 43.5], [60, 45]],
        [[47, 43], [43, 36], [37, 30], [30, 25]],
        [[40, 27], [52, 30], [62, 32.5], [68, 31], [74, 29], [76, 26.5], [71.5, 23.5], [78, 20.5]],
      ],
    },
    {
      art: 'story2', name: ['The Long Winter', 'ฤดูหนาวไม่สิ้นสุด'],
      sites: [[16, 89], [55, 77.5], [85, 56], [51, 57.5], [32, 36], [74, 25]],
      trail: [
        [[20, 85], [24, 81], [29, 78], [34, 74.5], [40, 73.5], [45, 77.5], [50, 79]],
        [[69, 71], [79, 70], [86, 70], [87, 66], [81, 61]],
        [[76, 58], [70, 55], [64, 57], [57, 58.5]],
        [[44, 56], [38, 55], [33, 52.5], [26, 50], [29, 45], [27, 41.5], [33, 39]],
        [[42, 38], [52, 39], [62, 43.5], [71, 40], [71, 37], [67, 33], [76, 29], [72, 26.5]],
      ],
    },
    {
      art: 'story3', name: ['The Drowned Season', 'ฤดูกาลที่จมน้ำ'],
      sites: [[11, 85], [57, 70.5], [93, 63], [40, 62], [27, 40.5], [74, 29.5]],
      trail: [
        [[18, 80], [25, 76], [29, 72], [36, 71], [44, 71], [50, 69.5]],
        [[64, 72.5], [70, 76.5], [77, 77], [82, 75], [89, 74.5], [94, 69]],
        [[90, 56], [82, 51.5], [71, 49], [63, 54], [55, 58], [48, 63]],
        [[31, 60], [31, 54], [21.5, 50], [24, 46], [28, 44]],
        [[36, 39], [46, 38], [55, 36.5], [60, 37], [64, 38.5], [65, 35], [72, 32], [69, 30.5]],
      ],
    },
  ]
  // One smooth curve through every point of a leg.
  function curve(points) {
    const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))]
    const mix = (a, b, c, side) => [0, 1].map((i) => +(b[i] + (side * (c[i] - a[i])) / 6).toFixed(2)).join(' ')
    return 'M' + points[0].join(' ') + points.slice(1).map((p, i) =>
      ' C' + mix(at(i - 1), at(i), p, 1) + ' ' + mix(at(i), p, at(i + 2), -1) + ' ' + p.join(' ')).join('')
  }
  // A cut crystal in a gold claw, floating over its own light.
  const beacon = `<svg viewBox="0 0 40 58" aria-hidden="true"><ellipse class="pool" cx="20" cy="51" rx="15" ry="5"/>
    <g class="gem"><path class="gold" d="M20 1L35 21 20 46 5 21Z"/><path class="body" d="M20 5L31.5 21 20 41 8.500 21Z"/>
    <path class="lit" d="M20 5L8.500 21 15 21Z"/><path class="pale" d="M20 5L15 21H25Z"/><path class="deep" d="M31.500 21L20 41 25 21Z"/><path class="glint" d="M18.500 9L13 18"/></g></svg>`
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
    if (job === 'ram') return L('Drives heroes into water, mountains and ravines', 'พุ่งชนเราลงน้ำ อัดภูเขา หรือตกเหว')
    if (job === 'mender') return L('Heals allies 28 HP · Defeat it first', 'รักษาพวกมัน 28 HP · ควรจัดการก่อน')
    if (job === 'siphon') return L('Steals 15 MP on hit', 'โจมตีดูด 15 MP')
    if (job === 'eater') return L('Heals 16 HP on hit', 'โจมตีฟื้น 16 HP')
    return ''
  }
  // How many of the three stars this stage has given so far, always in view above its pin.
  function pinStars(j) {
    const n = [1, 2, 4].filter((bit) => Heroes.starMask(j) & bit).length
    return `<em class="stars" role="img" aria-label="${n} / 3 ${L('stars', 'ดาว')}">${[0, 1, 2].map((k) => `<b class="${k < n ? 'lit' : ''}">${k < n ? '★' : '☆'}</b>`).join('')}</em>`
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
    const reached = cleared.slice(first, first + Game.CHAPTER)
    const kinds = i - first === Game.CHAPTER - 1 ? L('Boss', 'บอส') : L('Stage ', 'ด่าน ') + (i - first + 1)
    return `<section class="journey">
      <header><button id="homeBack">‹ ${L('Home', 'หน้าหลัก')}</button>
        <strong>${L('Story Map', 'แผนที่เนื้อเรื่อง')}</strong> <small>✦ ${cleared.filter(Boolean).length} / ${total} · ★ ${Heroes.starTotal()} / ${total * 3}</small></header>
      <div class="atlas act${part + 1}" style="--map:url(art/${art}.webp)">
        <svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${trail
          .map((leg, k) => `<path class="${reached[k] ? 'walked' : ''}" d="${curve([sites[k], ...leg, sites[k + 1]])}"/>`)
          .join('')}</svg>
        ${sites
          .map(([x, y], k, all, j = first + k) => `<button class="site${cleared[j] ? ' done' : ''}${k === Game.CHAPTER - 1 ? ' boss' : ''}${y > 80 ? ' low' : all.some(([a, b]) => b > y && b - y < 26 && Math.abs(a - x) < 14) ? ' flip' : x < 20 ? ' east' : x > 80 ? ' west' : ''}" data-node="${j + 1}" aria-pressed="${j === i}" style="left:${x}%;top:${y}%">
          ${beacon}<span><i>${L('Stage ', 'ด่าน ')}${k + 1}${cleared[j] ? ' ✓' : ''}</i>${tr(Game.maps[j].name)}</span>${pinStars(j)}</button>`)
          .join('')}
        <div class="acts" role="group">${chapters
          .map((c, j) => `<button data-chapter="${j}" aria-pressed="${j === part}"><b>${L('Chapter ', 'บท ') + (j + 1)}</b><span>${L(...c.name)}</span></button>`)
          .join('')}</div>
      </div>
      <article class="mission" style="--map:url(art/${art}.webp)">
        <div class="brief">
          <small class="eyebrow">${L('Chapter ', 'บท ')}${part + 1} · ${kinds}${cleared[i] ? L(' · Cleared', ' · ผ่านแล้ว') : ''}</small>
          <h2>${tr(map.name)}</h2>
          <figure class="scout"><img src="art/stage${i + 1}.webp" width="720" height="405" alt="${L('Battlefield', 'สนามรบ')}"><figcaption>${tr(map.goal)}</figcaption></figure>
          <p class="tale">${tr(map.story)}</p>
          <div class="roster">${Array.from(enemies, ([name, { u, count }]) => `<div><u>${portrait(u.k, u.job)}</u><span>${name} ×${count}<small>HP ${u.max} · ${L('Range', 'ระยะ')} ${Game.reach(u, s)} ${trait(u.job)}</small></span></div>`).join('')}</div>
          ${Heroes.drops(i)}
          <ul class="hints"><li>✧ ${Locale.route(i)}</li>${[[1, L('Win the stage', 'ชนะด่าน')], [2, L('No hero falls', 'ไม่มีฮีโร่ล้ม')], [4, questText(i)]]
            .map(([bit, text]) => `<li class="star"><span>${Heroes.starMask(i) & bit ? '★' : '☆'} ${text}</span>${starDone(i, bit)}</li>`).join('')}</ul>
        </div>
        <footer>${saved
          ? `<button data-stage="${i + 1}">${L('Restart', 'เริ่มใหม่')}</button><button class="go" data-resume="${i + 1}">${L('Continue', 'เล่นต่อ')}<small>${status(saved).split(' · ').pop()}</small></button>`
          : `<button class="go" data-stage="${i + 1}">${L('Start battle', 'เริ่มด่าน')}</button>`}</footer>
      </article></section>`
  }
  return { render, trait, portrait }
})()
