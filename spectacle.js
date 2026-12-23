// Large set pieces for finishers. `back` paints behind the units, `front` over them.
// Everything is placed from the target tile, so it reads the same on every map.
const Spectacle = (() => {
  const ids = [45, 48, 49]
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
  function create({ c, art, rand, coord, glow, poly, ellipse, still, top, now }) {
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
    return {
      arrived,
      colossus,
      back: (a) => ({ 45: axeBack, 48: clockBack, 49: beastBack })[a.a](a),
      front: (a) => ({ 45: axeFront, 48: clockFront, 49: beastFront })[a.a](a),
    }
  }
  return { has, phases, create }
})()
