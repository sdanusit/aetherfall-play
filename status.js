// Temporary conditions, most urgent first. The battlefield, unit card and tests share this one list.
const Status = (() => {
  // Harmful icons are round with a red rim. Helpful icons are square with a blue rim.
  function list(u, s, covered = false) {
    const out = []
    const add = (on, id, good = false, n = 0) => on && out.push({ id, good, n })
    add(u.broken, 'stun')
    add(u.frost === 'freeze', 'freeze')
    // Break and freeze already include the stop and the bind, so those are not repeated.
    const held = u.broken || u.frost === 'freeze'
    add(u.stopped && !held, 'stop')
    add(u.briar, 'briar')
    add(u.frost && u.frost !== 'freeze', 'chill')
    add(u.bound && !held && !u.stopped && !u.briar && !u.frost, 'bind')
    add(u.exposed, 'exposed')
    add(u.silent, 'silent')
    add(u.enemy && u.blind >= s.turn, 'blind')
    add(u.burning, 'burning', false, u.burning)
    add(!u.burning && u.brand >= s.turn, 'brand', false, u.brand - s.turn + 1)
    add(u.poison, 'poison', false, u.poison)
    add(u.hidden, 'hidden', true)
    add(u.guard, 'guard', true)
    add(u.wings, 'wings', true, u.wings)
    add(u.enemy && !u.broken && u.steady >= s.turn, 'steady', true)
    add(covered, 'cover', true)
    add(u.coat, 'coat', true)
    add(u.focus, 'focus', true, u.focus)
    add(u.life, 'life', true, u.life)
    return out
  }
  const info = (e, s) =>
    ({
      stun: () => [L('Break', 'เสียหลัก'), L('Skips its action · Takes 25% more damage', 'งดออกท่า · รับดาเมจเพิ่ม 25%')],
      freeze: () => [L('Frozen', 'แช่แข็ง'), L('Cannot move or act', 'เดินและออกท่าไม่ได้')],
      stop: () => [L('Stopped', 'หยุดเวลา'), L('Cannot move or act', 'เดินและออกท่าไม่ได้')],
      briar: () => [L('Briar', 'หนามพันธนาการ'), L('Cannot move · No cover', 'เดินไม่ได้ · ไม่พรางตัว')],
      chill: () => [L('Ice bind', 'น้ำแข็งตรึง'), L('Cannot move · Attacks always hit', 'เดินไม่ได้ · ถูกโจมตีโดนแน่นอน')],
      bind: () => [L('Bound', 'ถูกตรึง'), L('Cannot move · Attacks always hit', 'เดินไม่ได้ · ถูกโจมตีโดนแน่นอน')],
      exposed: () => [L('Exposed', 'เปราะบาง'), L('Takes 50% more damage', 'รับดาเมจเพิ่ม 50%')],
      silent: () => [L('Silenced', 'ใบ้'), L('No seals or special moves', 'ใช้ตราเวทและท่าพิเศษไม่ได้')],
      blind: () => [L('Blinded by steam', 'หมอกบังตา'), L('Hit chance −25% until the turn ends', 'แม่นยำ −25% จนจบเทิร์น')],
      poison: () => [
        L('Poison', 'พิษ'),
        L((s.perks?.includes(12) ? 14 : 6) + ' damage a turn · ' + e.n + ' left', 'เสียเลือด ' + (s.perks?.includes(12) ? 14 : 6) + ' ต่อเทิร์น · เหลือ ' + e.n + ' เทิร์น'),
      ],
      brand: () => [L('Flame brand', 'ตราเพลิง'), L('No damage yet · Any fire sets it ablaze · ' + e.n + ' turns', 'ยังไม่เสียเลือด · โดนไฟอีกครั้งจะไฟลุก · เหลือ ' + e.n + ' เทิร์น')],
      burning: () => [L('Ablaze', 'ไฟลุก'), L('10 damage a turn · ' + e.n + ' left', 'เสียเลือด 10 ต่อเทิร์น · เหลือ ' + e.n + ' เทิร์น')],
      hidden: () => [L('Hidden', 'ซ่อนตัว'), L('Enemies cannot target this hero', 'ศัตรูเลือกเป็นเป้าไม่ได้')],
      guard: () => [L('Guard', 'ตั้งรับ'), L('Takes half damage', 'รับดาเมจครึ่งเดียว')],
      wings: () => [L('Wings', 'ติดปีก'), L('Flies · ' + e.n + ' turns left', 'บินได้ · เหลือ ' + e.n + ' เทิร์น')],
      steady: () => [L('Steady', 'ตั้งหลักได้แล้ว'), L('Break bar holds this turn', 'เทิร์นนี้เกจเสียหลักไม่เพิ่ม')],
      cover: () => [L('Cover', 'พรางตัว'), L('Ranged damage −50%', 'ดาเมจระยะไกล −50%')],
      coat: () => [L('Moonlit blade', 'ดาบเคลือบจันทรา'), L('Next sword skill +100%', 'ท่าดาบครั้งต่อไปแรงขึ้น 100%')],
      focus: () => [L('Focus ', 'สมาธิ ') + e.n + '/3', L('Next sword skill +' + e.n * 25 + '%', 'ท่าดาบครั้งต่อไปแรงขึ้น ' + e.n * 25 + '%')],
      life: () => [L('Spirit', 'อสูรรับใช้'), L('Stays ' + e.n + ' more turns', 'อยู่ต่ออีก ' + e.n + ' เทิร์น')],
    })[e.id]()

  // Glyphs are drawn in a 24-unit box around the origin and kept bold enough for a phone.
  const line = (g, d, color, w = 2.2) => {
    g.strokeStyle = color
    g.lineWidth = w
    g.stroke(new Path2D(d))
  }
  const fill = (g, d, color) => {
    g.fillStyle = color
    g.fill(new Path2D(d))
  }
  const shield = 'M0-7.5L6.5-5V0C6.5 4 3.5 6.5 0 8C-3.5 6.5-6.5 4-6.5 0V-5Z'
  const links = (g, color) => {
    g.save()
    g.rotate(-Math.PI / 4)
    line(g, 'M-1-3H-5A3 3 0 0 0-5 3H-1M1-3H5A3 3 0 0 1 5 3H1M-3 0H3', color, 2.3)
    g.restore()
  }
  const flake = (g, color) => {
    for (let i = 0; i < 3; i++) {
      g.save()
      g.rotate((i * Math.PI) / 3)
      line(g, 'M0-7.6V7.6M-2.4-6.6L0-4.2L2.4-6.6M-2.4 6.6L0 4.2L2.4 6.6', color, 1.7)
      g.restore()
    }
  }
  const glyphs = {
    stun(g) {
      let d = ''
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 3.7 : 8.2,
          a = (i * Math.PI) / 5 - Math.PI / 2
        d += (i ? 'L' : 'M') + r * Math.cos(a) + ' ' + r * Math.sin(a)
      }
      fill(g, d + 'Z', '#ffd84a')
    },
    freeze: (g) => flake(g, '#a8f4ff'),
    stop: (g) => line(g, 'M0-7A7 7 0 1 1-.01-7M0-3.6V0L3 2', '#d9c2ff', 2.1),
    briar(g) {
      line(g, 'M-7 5C-3 6-3-1 0-1S3-6 7-5', '#ff9d6b', 2.3)
      fill(g, 'M-5.5 4L-6.5-1.5L-2.6 2.6ZM-1-1L-1.5-6.5L2.4-2.4ZM.6-.2L4.8 4L3.4-2.8Z', '#ff9d6b')
    },
    chill: (g) => links(g, '#a8f4ff'),
    bind: (g) => links(g, '#c8ff8a'),
    exposed(g) {
      fill(g, shield, '#ff8a7a')
      line(g, 'M1.5-8L-1.8-2.5L2-.2L-1.2 8.4', '#2a0d18', 2.2)
    },
    silent(g) {
      fill(g, 'M-5-7H5A2.5 2.5 0 0 1 7.5-4.5V1A2.5 2.5 0 0 1 5 3.5H0L-4 7.5V3.5H-5A2.5 2.5 0 0 1-7.5 1V-4.5A2.5 2.5 0 0 1-5-7Z', '#e6d8ff')
      line(g, 'M-2.6-4.4L2.6.8M2.6-4.4L-2.6.8', '#5a1636', 2)
    },
    blind(g) {
      line(g, 'M-8-2.6C-4.4 3 4.4 3 8-2.6M-5.4.4L-7.2 3.6M-1.9 1.6L-2.6 5.4M1.9 1.6L2.6 5.4M5.4.4L7.2 3.6', '#dcecf5', 2.1)
    },
    poison(g) {
      fill(g, 'M0-8.5C3-4 5.8-1 5.8 2.4A5.8 5.8 0 0 1-5.8 2.4C-5.8-1-3-4 0-8.5Z', '#8dec4f')
      line(g, 'M-2.8 2.6A3 3 0 0 0 0 5.4', '#e8ffd0', 1.5)
    },
    brand(g) {
      line(g, 'M0-8A8 8 0 1 1-.01-8', '#ffb14a', 1.8)
      fill(g, 'M.6-5.6C2.4-2.6 4.4-1 4.2 1.8A4.2 4.2 0 0 1-4.2 1.8C-4.2-.2-2.6-1-2-2.8C-1.2-2-.8-1.6-.6-.8C.6-2 .8-3.6 .6-5.6Z', '#ff8a34')
    },
    burning(g) {
      fill(g, 'M1-9C4-4.6 7.6-2 7 3A7 7 0 0 1-7 3C-7-.6-4.4-1.6-3.6-5C-2-3.6-1.4-2.6-1-1.4C.8-3.2 1.4-6 1-9Z', '#ff6a1e')
      fill(g, 'M.4-1.6C2-.2 3.4 1.4 3.2 4A3.2 3.2 0 0 1-3.2 4C-3.2 1.8-.2 1.2 .4-1.6Z', '#ffe58a')
    },
    coat(g) {
      fill(g, 'M3-8.4A8.6 8.6 0 1 0 8.4 3.6A7 7 0 0 1 3-8.4Z', '#bcd6ff')
      line(g, 'M-2.5 5.5L7.5-6.5', '#ffffff', 1.8)
    },
    focus(g) {
      line(g, 'M0-7.6A7.6 7.6 0 1 1-.01-7.6', '#a9c4ff', 1.8)
      fill(g, 'M0-4.2L1.5-1.5L4.2 0L1.5 1.5L0 4.2L-1.5 1.5L-4.2 0L-1.5-1.5Z', '#ffffff')
    },
    hidden(g) {
      line(g, 'M-7.5 0C-4-5.2 4-5.2 7.5 0C4 5.2-4 5.2-7.5 0Z', '#d3c4ff', 1.9)
      fill(g, 'M0-2.3A2.3 2.3 0 1 1-.01-2.3Z', '#d3c4ff')
      line(g, 'M-6 6.5L6-6.5', '#0c1a36', 4)
      line(g, 'M-6 6.5L6-6.5', '#d3c4ff', 1.9)
    },
    guard(g) {
      fill(g, shield, '#7fd4ff')
      fill(g, 'M0-7.5L6.5-5V0C6.5 4 3.5 6.5 0 8Z', '#3f9fe0')
    },
    wings: (g) => fill(g, 'M-7 6C-7-2-2-7 7.5-7.5C7-5 6-3.6 4.4-2.8C5-2.6 5.2-2.4 5.4-2C4.4 0 3 .8 1.4 1C2 1.2 2.2 1.6 2.2 2C.4 4.4-2.4 4-4 4.2Z', '#c9fbff'),
    steady: (g) => line(g, 'M0-4.4V7M-3.4-1.4H3.4M-6.8 1.6C-6.4 5-3.4 7 0 7S6.4 5 6.8 1.6M0-8A1.8 1.8 0 1 1-.01-8', '#ffe3a0', 2),
    cover(g) {
      fill(g, 'M-5.5 5.5C-9.5-4-1-8 7-7.5C7.5 2.5 2 7.5-5.5 5.5Z', '#a6ee6c')
      line(g, 'M-7 7.5L2.5-2.5', '#1d5a34', 1.7)
    },
    life: (g) => fill(g, 'M0-8C1-3 3-1 8 0C3 1 1 3 0 8C-1 3-3 1-8 0C-3-1-1-3 0-8Z', '#fff2a8'),
  }
  // Each finished icon is painted once at high resolution and reused.
  const cache = {}
  function icon(e) {
    const key = e.id
    if (cache[key]) return cache[key]
    const image = document.createElement('canvas')
    image.width = image.height = 112
    const g = image.getContext('2d')
    g.translate(56, 56)
    g.scale(4, 4)
    g.lineCap = g.lineJoin = 'round'
    g.beginPath()
    if (e.good) g.roundRect(-12, -12, 24, 24, 6)
    else g.arc(0, 0, 12.4, 0, Math.PI * 2)
    g.fillStyle = e.good ? '#0c1a36' : '#2a0d18'
    g.fill()
    g.strokeStyle = '#050a16'
    g.lineWidth = 3
    g.stroke()
    g.strokeStyle = e.good ? '#5cc4ff' : '#ff5a5f'
    g.lineWidth = 1.7
    g.stroke()
    glyphs[key](g)
    return (cache[key] = image)
  }
  // One centred row, at most three icons, then a count of the rest. Returns the height it uses.
  function paint(c, items, x, bottom, size) {
    if (!items.length) return 0
    const shown = items.slice(0, 3),
      rest = items.length - shown.length,
      step = size + 1,
      y = bottom - size / 2
    const text = (value, tx, ty, font) => {
      c.save()
      c.font = '900 ' + font + 'px Lato, Thonburi, sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.lineJoin = 'round'
      c.lineWidth = 3.4
      c.strokeStyle = '#050a16'
      c.strokeText(value, tx, ty)
      c.fillStyle = '#fff'
      c.fillText(value, tx, ty)
      c.restore()
    }
    let left = x - ((shown.length + (rest ? 0.8 : 0)) * step) / 2 + step / 2
    for (const e of shown) {
      // The bitmap has a small margin around the badge.
      const full = (size * 28) / 26
      c.drawImage(icon(e), left - full / 2, y - full / 2, full, full)
      if (e.n) text(e.n, left + size * 0.36, y + size * 0.3, size * 0.56)
      left += step
    }
    if (rest) text('+' + rest, left - step * 0.1, y, size * 0.6)
    return size + 3
  }
  const urls = {}
  const url = (e) => (urls[e.id] ||= icon(e).toDataURL())
  const html = (items, s) =>
    items.length
      ? '<ul class="statuses">' +
        items
          .map((e) => {
            const [name, effect] = info(e, s)
            return '<li><img alt="" src="' + url(e) + '"><span><b>' + name + '</b> ' + effect + '</span></li>'
          })
          .join('') +
        '</ul>'
      : ''
  return { list, info, paint, html, icon, url, ids: Object.keys(glyphs) }
})()
if (typeof module === 'object') module.exports = Status
