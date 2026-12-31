// Large set pieces for finishers. `back` paints behind the units, `front` over them.
// Everything is placed from the target tile, so it reads the same on every map.
const Spectacle = (() => {
  const ids = [42, 43, 45, 47, 48, 49, 51, 56]
  const pi = Math.PI,
    tau = pi * 2
  const has = (a) => !!a?.ultimate && ids.includes(a.a)
  // Three phases, each 0–1: gathering, flight to contact, aftermath.
  function phases(a) {
    const { span, clamp } = Motion
    return {
      wind: span(a.t, 0, a.release),
      fly: clamp((a.t - a.release) / (a.hit - a.release)),
      after: clamp((a.t - a.hit) / (1 - a.hit)),
    }
  }
  const spirit = {
    fire: ['#ff7a2a', '#ffe08a'],
    water: ['#24b9ff', '#c4f6ff'],
    ice: ['#9be6ff', '#ffffff'],
    brush: ['#6bdc3c', '#eaffa0'],
    peak: ['#ffbd4a', '#fff0b8'],
    stone: ['#3fffc0', '#dcfff0'],
  }
  function create({ c, art, rand, coord, glow, poly, ellipse, still, top, now, fire, steel }) {
    const { span, mix, clamp } = Motion
    let layer, layerKey
    function shade(color, alpha) {
      c.save()
      c.globalAlpha *= alpha
      c.fillStyle = color
      c.fillRect(-3000, -3000, 7600, 6900)
      c.restore()
    }
    // Shrink tall pieces that would run into the top edge of the screen.
    function fit(height) {
      return Math.min(1, Math.max(0.5, top() / height))
    }
    function ring(radius, color, width) {
      ellipse(0, 0, radius, radius, null, color, width)
    }
    function hand(angle, length, width, color) {
      c.save()
      c.rotate(angle)
      poly([[0, 22], [-width, 0], [-width * 0.45, -length * 0.72], [0, -length], [width * 0.45, -length * 0.72], [width, 0]], color, '#fffbe0', 1.2)
      c.restore()
    }
    function gear(x, y, radius, teeth, angle, color) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      const points = []
      for (let i = 0; i < teeth * 4; i++) {
        const q = (i / (teeth * 4)) * tau,
          d = i % 4 < 2 ? radius : radius * 0.84
        points.push([Math.cos(q) * d, Math.sin(q) * d])
      }
      poly(points, color + '26', color, 2)
      ring(radius * 0.52, color, 2)
      for (let i = 0; i < 5; i++) {
        c.rotate(tau / 5)
        poly([[radius * 0.13, 0], [radius * 0.52, 0]], null, color, 3, false)
      }
      c.restore()
    }
    // ── Selene ──
    function clockAngles(a) {
      const { wind, fly, after } = phases(a)
      // Seconds tick forward, hang for a breath, then the whole day runs backwards.
      const tick = Math.floor(wind * 6) + Math.min(1, ((wind * 6) % 1) * 4)
      const back = span(fly, 0.24, 1) ** 1.7
      const settle = after ? Math.sin(after * 34) * 0.07 * Math.max(0, 1 - after * 5) : 0
      return { minute: (tick * tau) / 60 - back * tau * 4 + settle, hour: 1.15 - back * tau * 0.75, back }
    }
    function clockBack(a) {
      const { wind, fly, after } = phases(a)
      const open = span(wind, 0.5, 1),
        alpha = open * (1 - span(after, 0.55, 1))
      if (!alpha) return
      const [x, y] = coord(a.target),
        { minute, hour, back } = clockAngles(a)
      c.save()
      c.globalAlpha = alpha
      c.save()
      c.globalCompositeOperation = 'saturation'
      shade('#808080', 0.9)
      c.restore()
      shade('#0b0733', 0.6)
      c.translate(x, y)
      // Dial cast across the ground.
      c.save()
      c.scale(1, 0.48)
      glow(0, 0, 400, '#7a4bff', 0.5)
      c.rotate(-back * 2.4)
      for (const [r, w] of [[325, 4], [306, 1.5], [232, 1.5]]) ring(r * (0.7 + 0.3 * open), '#d7b4ff', w)
      for (let i = 0; i < 60; i++) {
        c.rotate(tau / 60)
        poly([[i % 5 ? 294 : 262, 0], [306, 0]], null, i % 5 ? '#b18cff' : '#ffe9a6', i % 5 ? 2 : 6, false)
      }
      c.restore()
      const f = fit(455)
      c.scale(f, f)
      c.translate(0, -232)
      const s = 0.62 + 0.38 * open + 0.05 * Math.sin(pi * Math.min(1, after * 4))
      c.scale(s, s)
      glow(0, 0, 345, '#7c46ff', 0.85)
      ellipse(0, 0, 208, 208, '#120b3fd9')
      gear(-74, 62, 74, 14, -minute * 0.5, '#8d6bff')
      gear(58, 78, 46, 10, minute * 0.8 + 0.2, '#b98cff')
      gear(66, -66, 60, 12, -minute * 0.62, '#8d6bff')
      for (const [r, w, col] of [[214, 9, '#ffd77c'], [203, 2, '#fff7cf'], [150, 2, '#ffdf96aa'], [224, 2, '#fff2b8']]) ring(r, col, w)
      for (let i = 0; i < 60; i++) {
        c.save()
        c.rotate((i * tau) / 60)
        poly([[0, -198], [0, i % 5 ? -190 : -182]], null, '#ffe9ad', i % 5 ? 2 : 5, false)
        c.restore()
      }
      c.font = 'bold 27px Cinzel, serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#fff0bd'
      for (const [i, n] of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].entries())
        c.fillText(n, Math.sin((i * tau) / 12) * 167, -Math.cos((i * tau) / 12) * 167)
      // Speed smears while the hands race backwards.
      if (fly > 0.24 && fly < 1 && !still())
        for (let i = 1; i < 6; i++) {
          c.save()
          c.globalAlpha *= 0.32 - i * 0.05
          hand(minute + i * 0.17, 142, 7, '#cda5ff')
          c.restore()
        }
      hand(hour, 96, 10, '#ffcf6b')
      hand(minute, 142, 7, '#fff0b0')
      ellipse(0, 0, 11, 11, '#fff6cf', '#c98a2e', 3)
      glow(0, 0, 60, '#fff1c0', 0.55)
      c.restore()
    }
    function clockFront(a) {
      const { wind, fly, after } = phases(a),
        [x, y] = coord(a.target),
        { back } = clockAngles(a)
      c.save()
      c.translate(x, y)
      c.globalCompositeOperation = 'lighter'
      // The instant time stops: one clean ripple across the field.
      if (fly > 0 && fly < 0.5) {
        const q = span(fly, 0, 0.5)
        c.globalAlpha = 1 - q
        ellipse(0, 0, 620 * q, 298 * q, null, '#efe2ff', 5)
      }
      // Golden sand falls upward into the dial.
      const flow = span(wind, 0.7, 1) * (1 - span(after, 0.1, 0.6))
      if (flow)
        for (let i = 0; i < (still() ? 24 : 110); i++) {
          const v = (rand(i + 3) + back * 2.6 + a.t * 0.35) % 1,
            q = i * 2.4 + v * 3.2,
            d = 30 + 225 * rand(i + 51) * (1 - v * 0.72)
          c.globalAlpha = flow * Math.sin(pi * v)
          const px = Math.cos(q) * d,
            py = Math.sin(q) * d * 0.45 - v * 245
          poly([[px, py], [px, py + 7 + 24 * back * (1 - back)]], null, i % 3 ? '#ffd778' : '#d9b8ff', 1.4 + rand(i) * 2, false)
        }
      if (after) {
        const q = span(after, 0, 0.45)
        c.globalAlpha = 1 - q
        ellipse(0, 0, 70 + 330 * q, 33 + 158 * q, null, '#ffeab0', 9 * (1 - q) + 1)
        ellipse(0, 0, 40 + 230 * q, 19 + 110 * q, null, '#c79aff', 5)
        glow(0, -30, 190, '#b58bff', 0.65 * (1 - q))
        for (let i = 0; i < 12; i++) {
          const w = (i * tau) / 12
          poly([[Math.cos(w) * 250 * q, Math.sin(w) * 120 * q], [Math.cos(w) * (250 * q + 34), Math.sin(w) * (120 * q + 16)]], null, '#fff4c7', 4 * (1 - q), false)
        }
      }
      c.restore()
    }
    // ── Ragnar ──
    function axe() {
      const wood = c.createLinearGradient(0, -8, 0, 8)
      wood.addColorStop(0, '#8d3a1d')
      wood.addColorStop(1, '#250806')
      poly([[-46, -7], [352, -9], [352, 9], [-46, 7]], wood, '#ff9a4a', 2)
      for (let i = 0; i < 6; i++) poly([[8 + i * 25, -9], [18 + i * 25, 9]], null, '#ffc477', 3, false)
      ellipse(-50, 0, 13, 13, '#ff6a22', '#ffe2a0', 3)
      for (const side of [-1, 1]) {
        c.save()
        c.scale(1, side * (side < 0 ? 0.72 : 1))
        // Black iron that only burns along its edge.
        const steel = c.createLinearGradient(0, 4, 0, 138)
        steel.addColorStop(0, '#1a0f14')
        steel.addColorStop(0.45, '#4a2329')
        steel.addColorStop(0.7, '#8e2413')
        steel.addColorStop(0.86, '#ff6a1c')
        steel.addColorStop(1, '#fff6d2')
        c.beginPath()
        c.moveTo(286, 6)
        c.quadraticCurveTo(286, 46, 246, 58)
        c.lineTo(232, 44)
        c.lineTo(214, 66)
        c.quadraticCurveTo(196, 74, 172, 62)
        c.quadraticCurveTo(206, 142, 322, 142)
        c.quadraticCurveTo(438, 142, 472, 62)
        c.quadraticCurveTo(448, 74, 430, 66)
        c.lineTo(412, 44)
        c.lineTo(398, 58)
        c.quadraticCurveTo(358, 46, 358, 6)
        c.closePath()
        c.fillStyle = steel
        c.fill()
        c.lineWidth = 2.5
        c.strokeStyle = '#ff9d4d'
        c.stroke()
        c.beginPath()
        c.moveTo(176, 68)
        c.quadraticCurveTo(212, 138, 322, 138)
        c.quadraticCurveTo(432, 138, 468, 68)
        c.lineWidth = 5
        c.strokeStyle = '#fff3c0'
        c.stroke()
        // Molten runes set into the iron.
        for (const [px, r] of [[264, 9], [322, 15], [380, 9]])
          poly([[px, 82 - r * 1.7], [px + r, 82], [px, 82 + r * 1.7], [px - r, 82]], '#ffb648', '#fff1bd', 1.5)
        poly([[273, 82], [306, 82]], null, '#ff8a35', 3, false)
        poly([[338, 82], [371, 82]], null, '#ff8a35', 3, false)
        c.restore()
      }
      poly([[352, -13], [402, 0], [352, 13]], '#3a1a1d', '#ffb060', 2)
      if (!still())
        for (let i = 0; i < 22; i++) {
          const v = (rand(i + 70) + now() / 520) % 1,
            q = pi * (0.12 + 0.76 * rand(i + 71))
          glow(322 + Math.cos(q) * 146, 62 + Math.sin(q) * 76 - v * 22, 26 * (1 - v), i % 2 ? '#ff7a1f' : '#ffc65a', 0.55 * Math.sin(pi * v))
        }
    }
    // Fixed jagged paths, so a crack grows in place without flickering.
    const cracks = Array.from({ length: 13 }, (_, i) => {
      const angle = (i / 13) * tau + (rand(i + 7) - 0.5) * 0.35,
        length = 150 + rand(i + 21) * 215
      return Array.from({ length: 8 }, (_, j) => {
        const d = (length * j) / 7,
          q = angle + (j ? (rand(i * 9 + j) - 0.5) * 0.42 : 0)
        return [Math.cos(q) * d, Math.sin(q) * d]
      })
    })
    function fissure(path, grow, width, color) {
      const n = Math.max(2, Math.ceil(path.length * grow)),
        left = [],
        right = []
      for (let i = 0; i < n; i++) {
        const [px, py] = path[i],
          [qx, qy] = path[Math.min(path.length - 1, i + 1)]
        const [ox, oy] = i === path.length - 1 ? [path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]] : [qx - px, qy - py]
        const l = Math.hypot(ox, oy) || 1,
          w = width * (1 - i / (n - 1))
        left.push([px - (oy / l) * w, py + (ox / l) * w])
        right.unshift([px + (oy / l) * w, py - (ox / l) * w])
      }
      poly([...left, ...right], color)
    }
    function axeBack(a) {
      const { wind, after } = phases(a),
        alpha = span(wind, 0.35, 1) * (1 - span(after, 0.62, 1))
      if (!alpha) return
      const [x, y] = coord(a.target)
      c.save()
      c.globalAlpha = alpha
      shade('#1b0306', 0.66)
      glow(x, y - 430, 620, '#c0160a', 0.55)
      if (after) {
        const grow = span(after, 0, 0.16),
          heat = 1 - span(after, 0.45, 0.95)
        c.translate(x, y)
        c.scale(1, 0.5)
        glow(0, 0, 390 * grow, '#ff3a08', 0.75 * heat)
        for (const p of cracks) fissure(p, grow, 21, '#140302')
        for (const p of cracks) fissure(p, grow, 14, '#e2340a')
        c.globalAlpha = alpha * heat
        for (const p of cracks) fissure(p, grow, 7, '#ffc24d')
      }
      c.restore()
    }
    function axeFront(a) {
      const { wind, fly, after } = phases(a),
        [x, y] = coord(a.target),
        [sx] = coord(a.from),
        dir = Math.sign(x - sx) || 1
      const shown = span(wind, 0.42, 0.85) * (1 - span(after, 0.24, 0.52))
      c.save()
      c.translate(x, y)
      if (shown) {
        const f = fit(690) * 1.06,
          rest = 0.18,
          raise = -1.3 - 0.26 * span(wind, 0.7, 1),
          angle = mix(raise, rest, fly ** 3) + (after ? Math.sin(after * 60) * 0.035 * Math.max(0, 1 - after * 6) : 0)
        c.save()
        c.scale(dir * f, f)
        c.translate(-(322 * Math.cos(rest) - 128 * Math.sin(rest)), -(322 * Math.sin(rest) + 128 * Math.cos(rest)))
        // Burning wake along the arc of the head.
        if (fly > 0.2 && after < 0.12 && !still()) {
          c.save()
          c.globalCompositeOperation = 'lighter'
          const from = mix(raise, rest, Math.max(0, fly - 0.3) ** 3)
          for (let i = 0; i < 9; i++) {
            c.globalAlpha = 0.17 * (1 - after / 0.12)
            c.beginPath()
            c.arc(0, 0, 268 + i * 17, mix(from, angle, i / 14), angle)
            c.lineWidth = 21
            c.strokeStyle = i > 5 ? '#ffc864' : '#ff4a12'
            c.stroke()
          }
          c.restore()
        }
        c.rotate(angle)
        c.globalAlpha = shown
        glow(320, 20, 210, '#ff4a14', 0.75)
        axe()
        c.restore()
      }
      c.globalCompositeOperation = 'lighter'
      const embers = span(wind, 0.3, 1) * (1 - span(after, 0.6, 1))
      for (let i = 0; i < (still() ? 16 : 60); i++) {
        const v = (rand(i + 5) + a.t * 1.5) % 1
        c.globalAlpha = embers * Math.sin(pi * v)
        const px = (rand(i + 40) - 0.5) * 760 + Math.sin(v * 7 + i) * 18
        ellipse(px, 90 - v * 470 + (rand(i + 90) - 0.5) * 120, 1.6 + rand(i) * 2.6, 3 + rand(i + 2) * 4, i % 3 ? '#ff7a2c' : '#ffd77f')
      }
      if (after) {
        const wave = span(after, 0, 0.42)
        for (let j = 0; j < 3; j++) {
          const r = wave * (250 + j * 95)
          c.globalAlpha = 1 - wave
          ellipse(0, 0, r, r * 0.48, null, j === 1 ? '#fff0b5' : '#ff4b16', 9 - j * 2)
        }
        c.globalAlpha = 1
        glow(0, -20, 230, '#ff9a3c', 0.8 * (1 - span(after, 0, 0.2)))
        // Lava thrown from the wound, then slabs of the floor tumbling past.
        for (let i = 0; i < (still() ? 20 : 120); i++) {
          const life = clamp((after - rand(i + 11) * 0.16) / 0.52)
          if (!life || life === 1) continue
          const q = i * 2.4,
            d = (30 + rand(i + 61) * 250) * life,
            up = (150 + rand(i + 83) * 330) * life * (1 - life) * 2.1
          c.globalAlpha = 1 - life ** 2
          ellipse(Math.cos(q) * d, Math.sin(q) * d * 0.45 - up, 2.5 + rand(i) * 4.5, 3.5 + rand(i + 1) * 7, i % 4 ? '#ff5f17' : '#ffe08c')
        }
        c.globalCompositeOperation = 'source-over'
        for (let i = 0; i < (still() ? 6 : 24); i++) {
          const life = clamp(after / (0.42 + rand(i + 31) * 0.2))
          if (life === 1) continue
          const q = i * 2.4 + 0.4,
            d = 40 + (60 + rand(i + 14) * 230) * life,
            up = (190 + rand(i + 46) * 300) * life * (1 - life) * 2,
            r = 7 + rand(i + 3) * 17
          c.save()
          c.globalAlpha = 1 - life ** 3
          c.translate(Math.cos(q) * d, Math.sin(q) * d * 0.45 - up)
          c.rotate(i + life * (rand(i) - 0.5) * 9)
          poly([[-r, -r * 0.4], [-r * 0.1, -r], [r, -r * 0.35], [r * 0.7, r * 0.6], [-r * 0.5, r * 0.8]], '#75504a', '#ffb070', 2)
          c.restore()
        }
      }
      c.restore()
    }
    // ── Orion ──
    function beast(filter) {
      if (layer && layerKey === filter) return layer
      layer ||= document.createElement('canvas')
      layer.width = layer.height = 440
      const g = layer.getContext('2d'),
        img = art.unit13
      if (img.width < 2) return layer
      g.filter = filter
      g.drawImage(img, 0, 0, 440, 440)
      layerKey = filter
      return layer
    }
    // Shrinks from a colossus into the companion that stays on the board.
    const arrived = (a) => a.a !== 49 || phases(a).after > 0.42
    function beastBack(a) {
      const { wind, after } = phases(a),
        alpha = span(wind, 0.45, 1) * (1 - span(after, 0.45, 0.95))
      if (!alpha) return
      const [x, y] = coord(a.target),
        [color, pale] = spirit[a.element] || spirit.stone
      c.save()
      c.globalAlpha = alpha
      shade('#02110f', 0.64)
      c.translate(x, y)
      c.save()
      c.scale(1, 0.48)
      glow(0, 0, 360, color, 0.75)
      c.rotate(still() ? 0 : a.t * 1.6)
      const open = span(wind, 0.5, 1)
      for (const [r, w] of [[232, 5], [214, 1.5], [128, 2]]) ring(r * open, pale, w)
      for (const turn of [0, pi / 3]) {
        c.save()
        c.rotate(turn)
        poly([0, 1, 2].map((i) => [Math.cos((i * tau) / 3) * 214 * open, Math.sin((i * tau) / 3) * 214 * open]), null, color, 3)
        c.restore()
      }
      for (let i = 0; i < 18; i++) {
        c.rotate(tau / 18)
        poly([[182 * open, 0], [198 * open, -9], [209 * open, 0], [198 * open, 9]], i % 3 ? color : pale)
      }
      c.restore()
      // Light pours up through the seal.
      const beam = c.createLinearGradient(0, 0, 0, -560)
      beam.addColorStop(0, color + 'b0')
      beam.addColorStop(1, color + '00')
      c.save()
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha *= 0.13 * (1 - span(after, 0, 0.4))
      for (let i = 0; i < 9; i++) {
        const half = (22 + i * 17) * open
        poly([[-half, 0], [half, 0], [half * 1.25, -560], [-half * 1.25, -560]], beam)
      }
      c.restore()
      c.restore()
    }
    function colossus(a) {
      const { fly, after } = phases(a),
        alpha = 1 - span(after, 0.45, 0.95),
        rise = span(fly, 0, 0.62),
        [x, y] = coord(a.target),
        [color] = spirit[a.element] || spirit.stone
      c.save()
      c.translate(x, y)
      if (rise && after < 0.42) {
        const small = span(after, 0.06, 0.42),
          roar = Math.sin(pi * span(fly, 0.6, 1)),
          size = mix(510 * fit(520) * (1 + 0.07 * roar), 96, small)
        const hue = { fire: 190, ice: 40, brush: -60, peak: 230 }[a.element] || 0
        glow(0, -size * 0.45, size * 0.72, color, 0.6)
        c.beginPath()
        c.rect(-700, -900, 1400, 922)
        c.clip()
        c.globalAlpha = alpha * (0.94 - 0.2 * (1 - rise))
        const shake = still() ? 0 : roar * 3 * Math.sin(a.t * 190)
        c.drawImage(beast('hue-rotate(' + hue + 'deg)'), -size / 2 + shake, 22 - size * rise, size, size)
      }
      c.restore()
    }
    function beastFront(a) {
      const { wind, fly, after } = phases(a),
        [x, y] = coord(a.target),
        [color, pale] = spirit[a.element] || spirit.stone,
        size = 510 * fit(520)
      c.save()
      c.translate(x, y)
      c.globalCompositeOperation = 'lighter'
      // The roar leaves the jaw in widening arcs.
      const roar = span(fly, 0.58, 1)
      if (roar && after < 0.2)
        for (let i = 0; i < 4; i++) {
          const v = clamp((fly - 0.58 - i * 0.07) / 0.34 + after * 2)
          if (!v || v >= 1) continue
          c.globalAlpha = 1 - v
          c.beginPath()
          c.arc(size * 0.33, 22 - size * 0.63, 30 + 370 * v, -0.62, 0.72)
          c.lineWidth = 11 * (1 - v) + 1
          c.strokeStyle = i % 2 ? color : pale
          c.stroke()
        }
      const flow = span(wind, 0.5, 1) * (1 - span(after, 0.4, 0.9))
      for (let i = 0; i < (still() ? 20 : 90); i++) {
        const v = (rand(i + 9) + a.t * 1.35) % 1,
          q = i * 2.4 + v * 4.4,
          d = 60 + 190 * rand(i + 33)
        c.globalAlpha = flow * Math.sin(pi * v)
        c.save()
        c.translate(Math.cos(q) * d, Math.sin(q) * d * 0.45 - v * 330)
        c.rotate(q)
        ellipse(0, 0, 2 + rand(i) * 2.5, 5 + rand(i + 4) * 7, i % 3 ? color : pale)
        c.restore()
      }
      if (after) {
        // The colossus folds into the tile.
        const pull = span(after, 0.06, 0.42)
        for (let i = 0; i < 26 && pull < 1; i++) {
          const q = i * 2.4,
            d = 260 * (1 - pull)
          c.globalAlpha = Math.sin(pi * pull)
          poly([[Math.cos(q) * d, Math.sin(q) * d * 0.7 - 70], [Math.cos(q) * (d + 40), Math.sin(q) * (d + 40) * 0.7 - 70]], null, pale, 2.5, false)
        }
        const wave = span(after, 0.38, 0.8)
        if (wave) {
          c.globalAlpha = 1 - wave
          ellipse(0, 0, 230 * wave, 110 * wave, null, pale, 7 * (1 - wave) + 1)
          glow(0, -40, 130, color, 0.8 * (1 - wave))
        }
      }
      c.restore()
    }
    // Every tile the skill was aimed at, in casting order, and the middle of them.
    const aims = (a) => (Array.isArray(a.first) ? [...a.first, a.target] : [a.target]).map(coord)
    function middle(a) {
      const all = aims(a)
      return [0, 1].map((i) => all.reduce((n, p) => n + p[i], 0) / all.length)
    }
    // ── Kael ── a second sun climbs behind the field, then falls on it as arrows.
    function flames(radius, count, reach, color, spin) {
      const points = []
      for (let i = 0; i < count * 2; i++) {
        const q = (i / (count * 2)) * tau + spin,
          d = i % 2 ? radius : radius + reach * (0.55 + 0.45 * Math.sin(i * 2.3 + spin * 9))
        points.push([Math.cos(q) * d, Math.sin(q) * d])
      }
      poly(points, color)
    }
    function sunBack(a) {
      const { wind, fly, after } = phases(a),
        alpha = span(wind, 0.2, 0.8) * (1 - span(after, 0.6, 1))
      if (!alpha) return
      const [x, y] = middle(a),
        spin = still() ? 0 : now() / 5200
      c.save()
      c.globalAlpha = alpha
      shade('#2a0b02', 0.6)
      c.translate(x, y)
      const f = fit(610),
        r = 176 * span(wind, 0.2, 1) * (1 + 0.1 * fly)
      c.translate(0, mix(-250, -400, span(wind, 0.2, 1)) * f)
      c.scale(f, f)
      c.globalCompositeOperation = 'lighter'
      glow(0, 0, 620, '#ff6a12', 0.7)
      const ray = c.createLinearGradient(r * 0.8, 0, r + 390, 0)
      ray.addColorStop(0, '#ffb04c')
      ray.addColorStop(1, '#ff6a1200')
      for (let i = 0; i < 16; i++) {
        c.save()
        c.rotate((i / 16) * tau - spin * 0.6)
        c.globalAlpha = alpha * (i % 2 ? 0.3 : 0.55)
        poly([[r * 0.8, -11], [r + 390, -52], [r + 390, 52], [r * 0.8, 11]], ray)
        c.restore()
      }
      c.globalAlpha = alpha * 0.85
      for (const [n, reach, color, turn] of [[34, 78, '#c92a04', 1], [27, 56, '#ff5a10', -1.4], [41, 34, '#ffa53a', 2]])
        flames(r * 0.97, n, reach, color, spin * turn + n)
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = alpha
      const disc = c.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, Math.max(1, r))
      disc.addColorStop(0, '#fffdf0')
      disc.addColorStop(0.45, '#ffe58a')
      disc.addColorStop(0.8, '#ffa632')
      disc.addColorStop(1, '#f4570e')
      ellipse(0, 0, r, r, disc)
      c.globalCompositeOperation = 'lighter'
      glow(0, 0, r * 1.45, '#ffc04a', 0.55)
      c.globalCompositeOperation = 'source-over'
      // The bow seal turns in front of the disc.
      for (const [d, w] of [[0.8, 2.5], [0.62, 1.5]]) ring(r * d, '#c2480e66', w)
      c.rotate(spin * 2)
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8)
        poly([[r * 0.62, 0], [r * 0.71, -8], [r * 0.8, 0], [r * 0.71, 8]], '#c2480e77')
      }
      c.restore()
    }
    function sunFront(a) {
      const { wind, fly, after } = phases(a),
        points = aims(a),
        [mx] = middle(a)
      c.save()
      c.globalCompositeOperation = 'lighter'
      // The rain. Each arrow has its own start and always lands on one of the three marks.
      const count = still() ? 18 : 78
      for (let i = 0; i < count && fly > 0.3; i++) {
        const [x, y] = points[i % points.length],
          q = rand(i + 17) * tau,
          d = 74 * Math.sqrt(rand(i + 51)),
          tx = x + Math.cos(q) * d,
          ty = y + Math.sin(q) * d * 0.5,
          at = 0.32 + 0.6 * rand(i + 33),
          v = clamp((fly + after * 0.5 - at) / 0.17)
        if (!v) continue
        if (v < 1) {
          const sx = mix(tx, mx, 0.3) + (rand(i + 4) - 0.5) * 170,
            sy = ty - 560,
            px = mix(sx, tx, v),
            py = mix(sy, ty, v),
            l = Math.hypot(tx - sx, ty - sy),
            ux = (tx - sx) / l,
            uy = (ty - sy) / l
          c.globalAlpha = 0.95
          poly([[px, py], [px - ux * 130 - uy * 5, py - uy * 130 + ux * 5], [px - ux * 130 + uy * 5, py - uy * 130 - ux * 5]], '#ff7a1c')
          poly([[px, py], [px - ux * 62 - uy * 2.4, py - uy * 62 + ux * 2.4], [px - ux * 62 + uy * 2.4, py - uy * 62 - ux * 2.4]], '#fff4c0')
          glow(px, py, 26, '#ffb13d', 0.8)
        } else {
          const s = clamp((fly + after * 0.5 - at - 0.17) / 0.2)
          c.globalAlpha = 1 - s
          ellipse(tx, ty, 8 + s * 34, 4 + s * 16, null, '#ffc65a', 3)
          glow(tx, ty - 8, 34, '#ff8a2a', 0.7 * (1 - s))
        }
      }
      for (const [i, [x, y]] of points.entries()) {
        const t = clamp((after - i * 0.05) / 0.62)
        c.save()
        c.translate(x, y)
        const mark = span(wind, 0.35 + i * 0.13, 0.62 + i * 0.13) * (1 - span(after, 0, 0.2))
        if (mark) {
          c.save()
          c.globalAlpha = mark
          c.scale(1, 0.5)
          c.rotate(a.t * 5)
          ring(70 + 26 * (1 - mark), '#ffb13d', 4)
          for (let j = 0; j < 4; j++) {
            c.rotate(tau / 4)
            poly([[88, 0], [58, -11], [58, 11]], '#ffe39a')
          }
          c.restore()
        }
        if (t && t < 1) {
          // Columns of fire, widest on the first beat.
          const h = 520 * span(t, 0, 0.16),
            w = 74 * (1 - span(t, 0.2, 1))
          c.globalAlpha = 1 - span(t, 0.45, 1)
          for (const [k, color] of [[1, '#ff4a0c'], [0.62, '#ff9b28'], [0.28, '#fff5c8']]) {
            const side = (s) => Array.from({ length: 9 }, (_, j) => [s * w * k * (1 - j / 11) * (1 + 0.24 * Math.sin(j * 1.7 + t * 24 + s)), -h * (j / 8)])
            poly([...side(-1), ...side(1).reverse()], color)
          }
          glow(0, -30, 220, '#ff8a2a', 0.8 * (1 - t))
          for (let j = 0; j < 2; j++) {
            const r = (90 + j * 80) * span(t, 0, 0.6)
            ellipse(0, 0, r, r * 0.5, null, j ? '#ff6a1c' : '#fff0b5', 7 * (1 - t) + 1)
          }
          for (let j = 0; j < (still() ? 8 : 26); j++) {
            const q = j * 2.4 + i,
              d = (30 + rand(j + i * 7) * 170) * t,
              up = (130 + rand(j + 70) * 260) * t * (1 - t) * 2
            ellipse(Math.cos(q) * d, Math.sin(q) * d * 0.5 - up, 2 + rand(j) * 3, 3 + rand(j + 1) * 5, j % 3 ? '#ff7a2c' : '#ffe08c')
          }
        }
        c.restore()
      }
      c.restore()
    }
    // ── Nyx ── the moon slides over the sun while she cuts, and the last stroke splits the dark.
    function eclipseBack(a) {
      const { wind, fly, after } = phases(a),
        alpha = span(wind, 0.15, 0.75) * (1 - span(after, 0.55, 1))
      if (!alpha) return
      const [x, y] = coord(a.target)
      c.save()
      c.globalAlpha = alpha
      shade('#0a0318', 0.76)
      c.translate(x, y)
      const f = fit(600),
        r = 168,
        cover = span(wind, 0.2, 1),
        split = 30 * span(after, 0, 0.3)
      c.translate(0, -390 * f)
      const shut = 1 - span(after, 0.5, 0.86)
      c.scale(f * shut, f * shut)
      c.save()
      c.globalCompositeOperation = 'lighter'
      glow(0, 0, 560, '#6a2bd6', 0.75)
      glow(0, 0, 330, '#6cff8a', 0.4 * cover)
      const spin = still() ? 0 : now() / 6400
      for (let i = 0; i < 46; i++) {
        const q = (i / 46) * tau + spin,
          d = r + 40 + 150 * rand(i + 5) * (0.7 + 0.3 * Math.sin(now() / 260 + i)),
          w = 0.035
        c.globalAlpha = alpha * 0.5 * cover
        poly([[Math.cos(q - w) * r, Math.sin(q - w) * r], [Math.cos(q + 0.06) * d, Math.sin(q + 0.06) * d], [Math.cos(q + w) * r, Math.sin(q + w) * r]], i % 3 ? '#a45cff' : '#8dff9d')
      }
      c.restore()
      c.globalAlpha = 1
      ellipse(0, 0, r + 4, r + 4, '#fff6dc')
      // The last cut parts the moon along its own line.
      for (const side of [-1, 1]) {
        c.save()
        c.rotate(-0.62)
        c.translate(side * split * 0.4, side * split)
        c.beginPath()
        c.arc(mix(300, 0, cover), 0, r + 1, side < 0 ? pi : 0, side < 0 ? tau : pi)
        c.closePath()
        c.clip()
        const face = c.createRadialGradient(-50, -60, 10, 0, 0, r * 1.05)
        face.addColorStop(0, '#2c1550')
        face.addColorStop(0.7, '#12061f')
        face.addColorStop(1, '#05020b')
        ellipse(mix(300, 0, cover), 0, r + 1, r + 1, face)
        c.restore()
      }
      if (split) {
        c.save()
        c.rotate(-0.62)
        c.globalCompositeOperation = 'lighter'
        poly([[-r - 150, 0], [0, -split * 0.8], [r + 150, 0], [0, split * 0.8]], '#c9ffd2')
        c.restore()
      }
      c.restore()
      // Her shadow spreads across the floor.
      c.save()
      c.globalAlpha = alpha * 0.85
      c.translate(x, y)
      c.scale(1, 0.5)
      const pool = span(fly, 0, 0.4) * (1 - span(after, 0.2, 0.7))
      if (pool) {
        ellipse(0, 0, 235 * pool, 235 * pool, '#07020fb0', '#8a48ff', 3)
        c.rotate(a.t * 7)
        for (let i = 0; i < 8; i++) {
          c.rotate(tau / 8)
          poly([[235 * pool, 0], [205 * pool, -13], [196 * pool, 0], [205 * pool, 13]], '#a5ff9f')
        }
      }
      c.restore()
    }
    function crescent(radius, width, from, to, color) {
      const out = [],
        back = []
      for (let i = 0; i <= 22; i++) {
        const v = i / 22,
          q = mix(from, to, v),
          w = width * Math.sin(pi * v)
        out.push([Math.cos(q) * (radius + w), Math.sin(q) * (radius + w)])
        back.unshift([Math.cos(q) * (radius - w * 0.25), Math.sin(q) * (radius - w * 0.25)])
      }
      poly([...out, ...back], color)
    }
    function eclipseFront(a) {
      const { fly, after } = phases(a),
        [x, y] = coord(a.target)
      c.save()
      c.translate(x, y - 46)
      c.globalCompositeOperation = 'lighter'
      // Petals of shadow circle in while she is too fast to see.
      const storm = span(fly, 0.05, 0.25) * (1 - span(after, 0, 0.16))
      for (let i = 0; i < (still() ? 10 : 44) && storm; i++) {
        const q = rand(i) * tau + a.t * (13 + rand(i + 3) * 9),
          d = 85 + rand(i + 8) * 170
        c.save()
        c.globalAlpha = storm * (0.35 + 0.5 * rand(i + 2))
        c.translate(Math.cos(q) * d, Math.sin(q) * d * 0.46 - rand(i + 6) * 110)
        c.rotate(q + 1.2)
        poly([[-17, 0], [0, -4.5], [19, 0], [0, 3]], i % 3 ? '#a865ff' : '#93ff9a')
        c.restore()
      }
      if (after) {
        const cut = span(after, 0, 0.1),
          fade = 1 - span(after, 0.16, 0.55)
        for (const side of [-1, 1]) {
          c.save()
          c.globalAlpha = fade
          c.scale(side, 1)
          c.rotate(-0.66)
          const reach = mix(0.1, 0.44, cut)
          c.translate(0, 700 - 24 * after)
          for (const [w, color] of [[50, '#7e35f0'], [27, '#7dff93'], [10, '#fbfff6']]) crescent(700, w, -pi / 2 - reach, -pi / 2 + reach, color)
          c.restore()
        }
        glow(0, 0, 250, '#b98aff', 0.9 * (1 - span(after, 0, 0.2)))
        const wave = span(after, 0.02, 0.5)
        c.globalAlpha = 1 - wave
        for (let j = 0; j < 2; j++) ellipse(0, 46, wave * (240 + j * 110), wave * (120 + j * 55), null, j ? '#8a48ff' : '#c9ffd2', 7 - j * 3)
        for (let i = 0; i < (still() ? 12 : 64); i++) {
          const life = clamp((after - 0.03 - rand(i + 13) * 0.1) / 0.55)
          if (!life || life === 1) continue
          const q = i * 2.4,
            d = (40 + 310 * rand(i + 21)) * (1 - (1 - life) ** 2),
            s = 5 + rand(i + 4) * 13
          c.save()
          c.globalAlpha = 1 - life
          c.translate(Math.cos(q) * d, Math.sin(q) * d * 0.6 - 60 * life)
          c.rotate(i + life * 6)
          poly([[-s, s * 0.4], [0, -s], [s * 0.8, s * 0.6]], i % 3 ? '#5b2ba8' : '#8dff9d', '#d9b8ff', 1.2)
          c.restore()
        }
      }
      c.restore()
    }
    // ── Magnus ── three pillars older than the sky drop onto the marks and remake the land.
    const landed = (i, n) => 0.5 + (0.5 * (i + 1)) / n
    const beamLight = () => {
      const g = c.createLinearGradient(0, 0, 0, -760)
      g.addColorStop(0, '#ffcf6a')
      g.addColorStop(0.5, '#ffb03a88')
      g.addColorStop(1, '#ff9a2000')
      return g
    }
    function pillar(i) {
      const img = art.pillar,
        h = 440,
        w = (h * img.width) / img.height
      c.save()
      if (i % 2) c.scale(-1, 1)
      c.drawImage(img, -w / 2, -h, w, h)
      c.restore()
    }
    function genesisBack(a) {
      const { wind, fly, after } = phases(a),
        alpha = span(wind, 0.15, 0.7) * (1 - span(after, 0.6, 1))
      if (!alpha) return
      const [mx, my] = middle(a)
      c.save()
      c.globalAlpha = alpha
      shade('#170f04', 0.6)
      // The seal in the sky the pillars fall out of.
      c.save()
      c.translate(mx, my)
      const f = fit(560)
      c.translate(0, -430 * f)
      c.globalCompositeOperation = 'lighter'
      glow(0, 0, 520, '#e8951f', 0.55)
      c.scale(f, f * 0.36)
      const turn = still() ? 0 : now() / 2600
      for (const [d, w, n, dir] of [[330, 7, 12, 1], [262, 3, 8, -1], [150, 5, 6, 1.6]]) {
        const r = d * span(wind, 0.15, 0.85)
        ring(r, '#ffc65a', w)
        c.save()
        c.rotate(turn * dir)
        for (let i = 0; i < n; i++) {
          c.rotate(tau / n)
          poly([[r * 0.84, 0], [r * 0.91, -r * 0.07], [r * 0.98, 0], [r * 0.91, r * 0.07]], null, '#ffe9a6', 3)
        }
        if (n < 12) poly(Array.from({ length: n / 2 }, (_, i) => [Math.cos((i / n) * 2 * tau) * r, Math.sin((i / n) * 2 * tau) * r]), null, '#ffd98088', 4)
        c.restore()
      }
      c.restore()
      const points = aims(a)
      for (const [i, [x, y]] of points.entries()) {
        const hit = landed(i, points.length),
          down = clamp((fly + after * 0.6 - hit) / 0.4)
        c.save()
        c.translate(x, y)
        // Light marks the spot first, then the floor breaks open under the weight.
        const beam = span(wind, 0.4 + i * 0.12, 0.7 + i * 0.12) * (1 - span(fly, hit - 0.1, hit))
        if (beam) {
          c.save()
          c.globalAlpha = alpha * beam * 0.42
          c.globalCompositeOperation = 'lighter'
          poly([[-50, 0], [-30, -760], [30, -760], [50, 0]], beamLight())
          c.restore()
        }
        c.scale(1, 0.5)
        ring(74, '#ffd36b', 4)
        if (down) {
          c.save()
          c.scale(0.56, 0.56)
          const heat = 1 - span(after, 0.4, 0.95)
          for (const p of cracks) fissure(p, down, 19, '#1a0e06')
          c.globalAlpha = alpha * heat
          for (const p of cracks) fissure(p, down, 9, '#ffbe45')
          c.restore()
        }
        c.restore()
      }
      c.restore()
    }
    function genesisFront(a) {
      const { wind, fly, after } = phases(a),
        points = aims(a)
      c.save()
      // Far pillars first, so a near one covers those behind it.
      const order = [...points.keys()].sort((i, j) => points[i][1] - points[j][1])
      for (const i of order) {
        const [x, y] = points[i],
          hit = landed(i, points.length),
          drop = clamp((fly - (hit - 0.4)) / 0.4),
          since = Math.max(0, (fly - hit) * 0.35 + after),
          sink = span(after, 0.3, 0.72)
        c.save()
        c.translate(x, y)
        if (drop && sink < 1) {
          const lift = (1 - drop ** 2.4) * 820
          c.save()
          // The pillar goes into the ground: everything under the floor line is hidden.
          c.beginPath()
          c.rect(-500, -1600, 1000, 1600 + 16)
          c.clip()
          c.translate(Math.sin(since * 90) * 5 * Math.max(0, 1 - since * 7), 30 - lift + sink * 470)
          c.scale(0.92, 0.92)
          if (lift) {
            c.save()
            c.globalCompositeOperation = 'lighter'
            c.globalAlpha = 0.6
            poly([[-50, -200], [-20, -1100], [20, -1100], [50, -200]], '#ffb93f')
            c.restore()
          }
          pillar(i)
          c.restore()
        }
        const t = clamp(since / 0.5)
        if (drop === 1 && t < 1) {
          c.save()
          c.globalCompositeOperation = 'lighter'
          c.globalAlpha = 1 - t
          for (let j = 0; j < 2; j++) {
            const r = (120 + j * 95) * (1 - (1 - t) ** 3)
            ellipse(0, 0, r, r * 0.5, null, j ? '#ff9d2e' : '#fff3c4', 8 * (1 - t) + 1)
          }
          glow(0, -20, 190, '#ffbf4d', 0.9 * (1 - span(t, 0, 0.4)))
          c.restore()
          for (let j = 0; j < (still() ? 5 : 20); j++) {
            const q = j * 2.4 + i,
              d = 44 + (40 + rand(j + i * 9) * 170) * t,
              up = (120 + rand(j + 40) * 250) * t * (1 - t) * 2,
              r = 5 + rand(j + 3) * 14
            c.save()
            c.globalAlpha = 1 - t ** 3
            c.translate(Math.cos(q) * d, Math.sin(q) * d * 0.5 - up)
            c.rotate(j + t * (rand(j) - 0.5) * 10)
            poly([[-r, -r * 0.4], [-r * 0.1, -r], [r, -r * 0.35], [r * 0.7, r * 0.6], [-r * 0.5, r * 0.8]], j % 3 ? '#8a6645' : '#c59a63', '#ffdf9a', 1.5)
            c.restore()
          }
          for (let j = 0; j < 8; j++) {
            const side = j % 2 ? 1 : -1
            glow(side * (50 + j * 13) * (0.5 + t), -8 - j * 2, 62, '#b98d58', 0.34 * (1 - t))
          }
        }
        c.restore()
      }
      // Gold dust climbs back to the seal and falls again over the new ground.
      c.globalCompositeOperation = 'lighter'
      const dust = span(wind, 0.3, 1) * (1 - span(after, 0.7, 1))
      for (let i = 0; i < (still() ? 12 : 54); i++) {
        const [x, y] = points[i % points.length],
          v = (rand(i + 5) + a.t * 1.2) % 1
        c.globalAlpha = dust * Math.sin(pi * v)
        ellipse(x + (rand(i + 40) - 0.5) * 250, y + 26 - v * 390, 2 + rand(i) * 2, 3 + rand(i + 2) * 4, i % 3 ? '#ffc65a' : '#fff3c4')
      }
      c.restore()
    }
    const pieces = {
      42: [sunBack, sunFront],
      43: [eclipseBack, eclipseFront],
      45: [axeBack, axeFront],
      47: [genesisBack, genesisFront],
      48: [clockBack, clockFront],
      49: [beastBack, beastFront],
      51: [(a) => fire.stormBack(a, shade), (a) => fire.stormFront(a)],
      56: [(a) => steel.moonBack(a, shade), (a) => steel.moonFront(a)],
    }
    return {
      arrived,
      colossus,
      back: (a) => pieces[a.a][0](a),
      front: (a) => pieces[a.a][1](a),
    }
  }
  return { has, phases, create }
})()
