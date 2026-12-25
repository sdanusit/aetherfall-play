// Everything that burns around Ignis: the ribbon of fire he wears, and the shapes his spells take.
const IgnisFire = (() => {
  const pi = Math.PI,
    tau = pi * 2
  const layers = [['#c22a06', 1], ['#ff6a14', 0.7], ['#ffb93a', 0.42], ['#fff3b0', 0.17]]
  function create({ c, art, rand, coord, glow, poly, ellipse, still, now }) {
    const { span, mix, clamp } = Motion
    // One tongue of flame: base at the origin, tip leaning by `lean`.
    function tongue(x, y, w, h, lean, color) {
      c.beginPath()
      c.moveTo(x - w, y)
      c.bezierCurveTo(x - w, y - h * 0.4, x + lean * 0.2 - w * 0.2, y - h * 0.55, x + lean, y - h)
      c.bezierCurveTo(x + lean * 0.7 + w * 0.5, y - h * 0.5, x + w * 1.1, y - h * 0.32, x + w, y)
      c.quadraticCurveTo(x, y + w * 0.8, x - w, y)
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    // A ribbon climbing from his boots to his shoulders. Half of it is painted before the body, half after.
    function coil(x, bottom, size, front, power = 1, id = 0) {
      if (power <= 0) return
      const time = still() ? 0 : now() / 1000 + id * 1.7,
        turns = 2.05, n = 168, pts = []
      for (let i = 0; i <= n; i++) {
        const s = i / n,
          a = s * turns * tau - time * 2.5,
          r = size * (0.5 - 0.17 * s) * (1 + 0.05 * Math.sin(time * 3 + s * 9)),
          depth = Math.sin(a)
        pts.push({
          x: x + Math.cos(a) * r,
          y: bottom - 4 - size * (0.02 + 0.72 * s) + depth * r * 0.3 + Math.sin(time * 4.1 + s * 14) * size * 0.012,
          near: depth > 0,
          w: size * 0.075 * Math.sin(pi * clamp(s * 1.02)) ** 0.55 * (0.78 + 0.22 * Math.sin(s * 23 - time * 9)) * (0.8 + 0.2 * depth),
          a, s, i,
        })
      }
      c.save()
      c.globalAlpha *= power
      c.lineCap = 'round'
      for (let i = 0; i <= n; i += 18) if (pts[i].near === front) glow(pts[i].x, pts[i].y, size * 0.17, '#ff6a18', 0.2)
      // One ragged sheet of flame per visible stretch: its lower edge follows the ribbon, its
      // upper edge flares into tongues that stream back along the way it came.
      const runs = []
      for (const p of pts) {
        if (p.near !== front) continue
        const last = runs.at(-1)
        if (last && last.at(-1).i === p.i - 1) last.push(p)
        else runs.push([p])
      }
      const flare = (p) => {
        const u = p.i * 0.33 + time * 5
        const peak = 1 - Math.abs(((u / 2.1) % 1) * 2 - 1), small = 1 - Math.abs(((u / 0.83 + 0.3) % 1) * 2 - 1)
        return 0.35 + peak ** 1.7 * (1 + 0.75 * Math.sin(p.i * 0.13 + time * 3)) + small ** 1.5 * 0.42
      }
      for (const [color, scale] of layers)
        for (const run of runs) {
          if (run.length < 3) continue
          c.beginPath()
          run.forEach((p, i) => (i ? c.lineTo(p.x, p.y + p.w * 0.3 * scale) : c.moveTo(p.x, p.y)))
          for (let i = run.length - 1; i >= 0; i--) {
            const p = run[i], h = p.w * 1.5 * flare(p) * scale ** 0.8 * Math.min(1, i / 5, (run.length - 1 - i) / 5)
            c.lineTo(p.x + Math.sin(p.a) * h * 0.75, p.y - h)
          }
          c.closePath()
          c.fillStyle = color
          c.fill()
        }
      c.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 9; i++) {
        const f = (time * 0.55 + rand(i + id)) % 1, a = i * 2.4 + time * 1.3
        if (Math.sin(a) > 0 !== front) continue
        const r = 1 + 1.7 * (1 - f)
        ellipse(x + Math.cos(a) * size * (0.46 - 0.1 * f), bottom - size * 0.95 * f, r, r * 1.5, i % 2 ? '#ffd27a' : '#ff8a34')
      }
      c.restore()
    }
    // A branded foe carries a floating mark. A burning one is wrapped in small flames.
    function brand(x, y, size, front) {
      if (!front) return
      const beat = still() ? 0.6 : 0.5 + 0.5 * Math.sin(now() / 260), s = size / 105
      c.save()
      c.translate(x, y - size * 0.44)
      c.scale(s, s)
      glow(0, 0, 25, '#ff5a1e', 0.4 + 0.25 * beat)
      c.globalAlpha *= 0.82
      ellipse(0, 0, 14, 14, '#2a0b06b0', '#ffb14a', 1.8)
      tongue(0, 9, 6.5, 19, 1.5, '#ff5a18')
      tongue(0, 8.5, 3.6, 11, -0.8, '#ffe08a')
      c.restore()
    }
    function blaze(x, bottom, size, front) {
      const time = still() ? 0.4 : now() / 1000
      c.save()
      if (!front) glow(x, bottom - size * 0.36, size * 0.7, '#ff5a14', 0.42)
      for (const [color, scale] of layers)
        for (let i = 0; i < 9; i++) {
          if ((i % 2 === 0) !== front) continue
          const a = (i / 9) * tau, h = size * (0.2 + 0.2 * rand(i + 3)) * (0.75 + 0.25 * Math.sin(time * 10 + i * 2.1)) * (front ? 0.85 : 1.5)
          tongue(x + Math.cos(a) * size * 0.31, bottom - 4 + (front ? 5 : -5), size * 0.075 * scale ** 0.7, h * scale ** 0.6, Math.sin(time * 6 + i) * 6, color)
        }
      c.restore()
    }
    function ball(x, y, r, angle) {
      const time = still() ? 0 : now() / 90
      c.save()
      c.translate(x, y)
      glow(0, 0, r * 3.6, '#ff5a14', 0.6)
      c.rotate(angle - pi / 2)
      for (const [color, scale] of layers) {
        for (let i = -2; i <= 2; i++) tongue(i * r * 0.36 * scale, r * 0.3, r * 0.46 * scale, r * (3.1 - Math.abs(i) * 0.75 + 0.5 * Math.sin(time + i * 2)) * scale, i * r * 0.16, color)
        ellipse(0, 0, r * scale * 1.05, r * scale * 1.05, color)
      }
      c.restore()
    }
    // The dragon is one drawing, bent slice by slice so its body swims as it flies.
    function dragon(a) {
      const img = art['flame-dragon']
      if (img.width < 2) return
      const [sx, sy] = coord(a.from), dir = a.line,
        ax = sx, ay = sy - 52, bx = dir[0], by = dir[1] - 46
      const reach = Math.hypot(bx - ax, by - ay), angle = Math.atan2(by - ay, bx - ax), flip = Math.cos(angle) < 0 ? -1 : 1
      const f = clamp((a.t - a.release) / (mix(a.hit, 1, 0.62) - a.release))
      if (!f || f >= 1) return
      const length = 330, high = length * img.height / img.width * 1.15,
        head = f * (reach + length * 1.05) + 24, time = still() ? 0 : now() / 110
      c.save()
      c.translate(ax, ay)
      c.rotate(angle)
      c.scale(1, flip)
      c.globalAlpha *= 1 - span(f, 0.86, 1)
      const slices = 60, w = img.width / slices, dw = length / slices
      for (let pass = 0; pass < 2; pass++) {
        c.globalCompositeOperation = pass ? 'lighter' : 'source-over'
        const strength = pass ? 0.3 : 1
        for (let i = 0; i < slices; i++) {
          const d = head - length + i * dw
          if (d < 0 || d > reach + 74) continue
          c.save()
          c.globalAlpha *= strength * Math.min(1, d / 40) * (1 - span(d, reach + 30, reach + 74))
          const sway = Math.sin(d * 0.021 - time * 0.7) * 11 * (1 - (i / slices) * 0.5)
          c.drawImage(img, i * w, 0, w + 0.6, img.height, d, sway - high / 2, dw + 0.8, high)
          c.restore()
        }
      }
      c.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 26; i++) {
        const d = head - rand(i) * length * 1.3
        if (d > 0 && d < reach + 60) ellipse(d, (rand(i + 8) - 0.5) * 90 + Math.sin(time + i) * 8, 2.2, 1.5, i % 2 ? '#ffd880' : '#ff7a28')
      }
      c.restore()
    }
    // Detonate closes a ring of runes around the foe, then the snap of his fingers sets it off.
    function snare(a) {
      const [x, y] = coord(a.target), r = clamp(a.t / a.hit), v = clamp((a.t - a.hit) / (1 - a.hit)),
        time = still() ? 0 : now() / 700
      c.save()
      c.translate(x, y - 6)
      if (r < 1) {
        const near = span(r, 0.05, 0.9)
        glow(0, -34, 60 + 40 * near, '#ff4a12', 0.5 * near)
        c.scale(1, 0.5)
        c.rotate(time * (1 + near * 2))
        c.globalAlpha *= near
        const radius = 128 - 84 * near ** 2
        ellipse(0, 0, radius, radius, null, '#ffb14a', 3)
        ellipse(0, 0, radius * 0.8, radius * 0.8, null, '#ff5a18', 1.6)
        for (let i = 0; i < 6; i++) {
          c.rotate(tau / 6)
          c.save()
          c.translate(0, radius)
          for (const [color, scale] of layers) tongue(0, 0, 9 * scale, 40 * scale, 0, color)
          c.restore()
        }
      } else if (v < 1) {
        const grow = 1 - (1 - v) ** 3, fade = 1 - span(v, 0.35, 1)
        c.globalAlpha *= fade
        glow(0, -34, 250, '#ff7a22', 0.7)
        for (const [color, scale] of layers)
          for (let i = 0; i < 15; i++) {
            const q = (i / 15) * tau, d = 96 * grow * (0.35 + 0.65 * rand(i + 2))
            tongue(Math.cos(q) * d, Math.sin(q) * d * 0.5, 15 * scale * (1 - v * 0.5), (70 + 95 * rand(i)) * Math.sin(pi * Math.min(1, v * 0.8 + 0.25)) * scale ** 0.6, Math.cos(q) * 22, color)
          }
        ellipse(0, 0, 176 * grow, 84 * grow, null, '#ffd27a', 7 * (1 - v))
      }
      c.restore()
    }
    function hurl(a) {
      const [sx, sy] = coord(a.from), [tx, ty] = coord(a.target), dir = Math.sign(tx - sx) || 1
      const x0 = sx + dir * 40, y0 = sy - 62
      if (a.t < a.release) {
        const f = span(a.t / a.release, 0.1, 0.9)
        if (f) ball(sx + dir * mix(-24, 20, f), sy - 58, 5 + 9 * f, -pi / 2 + pi)
        return
      }
      if (a.t >= a.hit) return
      const f = clamp((a.t - a.release) / (a.hit - a.release)), y1 = ty - 44
      ball(mix(x0, tx, f), mix(y0, y1, f) - Math.sin(pi * f) * 26, 15, Math.atan2(y1 - y0 - 26 * pi * Math.cos(pi * f), tx - x0))
    }
    // The phoenix rises behind its caster, folds, then falls on the field.
    function bird(x, y, scale, flap, alpha) {
      const img = art.phoenix
      if (img.width < 2 || alpha <= 0) return
      const w = img.width, h = img.height, mid = 0.13
      c.save()
      c.translate(x, y)
      c.scale(scale, scale)
      c.globalAlpha *= alpha
      glow(0, 0, w * 0.6, '#ff5a14', 0.5)
      for (const side of [-1, 1]) {
        c.save()
        c.beginPath()
        // Wings hinge at the shoulder; the body in the middle stays whole.
        c.transform(side < 0 ? 1 - flap * 0.16 : 1 - flap * 0.16, side * flap * 0.34, 0, 1, side * w * mid / 2, 0)
        const sw = w * (0.5 - mid / 2), sx = side < 0 ? 0 : w * (0.5 + mid / 2)
        c.drawImage(img, sx, 0, sw, h, side < 0 ? -sw : 0, -h / 2, sw, h)
        c.restore()
      }
      c.drawImage(img, w * (0.5 - mid / 2) - 1, 0, w * mid + 2, h, -w * mid / 2 - 1, -h / 2, w * mid + 2, h)
      c.restore()
    }
    const phase = (a) => ({
      wind: span(a.t, 0, a.release),
      fly: clamp((a.t - a.release) / (a.hit - a.release)),
      after: clamp((a.t - a.hit) / (1 - a.hit)),
    })
    function stormBack(a, shade) {
      const { wind, fly, after } = phase(a), alpha = span(wind, 0.1, 0.5) * (1 - span(after, 0.55, 1))
      if (!alpha) return
      const [sx, sy] = coord(a.from), [tx, ty] = coord(a.target), beat = still() ? 0 : now() / 1000
      c.save()
      shade('#1c0503', 0.62 * alpha)
      // Heat spreads under everyone the storm will reach.
      c.save()
      c.translate(tx, ty)
      c.scale(1, 0.5)
      glow(0, 0, 260, '#ff4a10', 0.75 * alpha * span(wind, 0.5, 1))
      c.globalAlpha *= alpha
      c.rotate(beat * 0.5)
      for (const [r, w] of [[205, 3], [172, 1.5]]) ellipse(0, 0, r * span(wind, 0.4, 1), r * span(wind, 0.4, 1), null, '#ffb14a', w)
      for (let i = 0; i < 10; i++) {
        c.rotate(tau / 10)
        poly([[172, -5], [190, 0], [172, 5], [160, 0]], '#ff8a2c')
      }
      c.restore()
      if (fly < 1) {
        const rise = span(wind, 0.25, 1), climb = span(fly, 0, 0.42)
        // While it climbs it stands behind him; the dive belongs to the front layer.
        if (climb < 1) bird(mix(sx, mix(sx, tx, 0.55), climb), mix(sy + 40, sy - 165, rise) - 120 * climb, 0.2 + 0.36 * rise + 0.08 * climb, Math.sin(beat * 6) * 0.7, rise * (1 - span(climb, 0.8, 1)))
      }
      c.restore()
    }
    function stormFront(a) {
      const { wind, fly, after } = phase(a), [sx, sy] = coord(a.from), [tx, ty] = coord(a.target),
        beat = still() ? 0 : now() / 1000
      c.save()
      if (fly > 0.36 && !after) {
        const f = span(fly, 0.36, 1) ** 1.7
        bird(mix(mix(sx, tx, 0.55), tx, f), mix(sy - 285, ty - 60, f), 0.64 + 0.24 * f, mix(-0.6, 1.5, f), span(fly, 0.36, 0.48))
      }
      if (after) {
        const grow = 1 - (1 - after) ** 3, fade = 1 - span(after, 0.45, 1)
        c.translate(tx, ty)
        glow(0, -50, 420, '#ff7a22', 0.75 * fade)
        c.save()
        c.globalAlpha *= 1 - span(after, 0.1, 0.45)
        c.scale(1, 0.5)
        ellipse(0, 0, 300 * grow, 300 * grow, null, '#ffe6a0', 12 * (1 - after))
        c.restore()
        // Spirals of flame climb out of the ground across the whole circle.
        c.globalAlpha *= fade
        for (const [color, scale] of layers)
          for (let i = 0; i < 34; i++) {
            const d = 212 * Math.sqrt(rand(i + 5)) * (0.45 + 0.55 * grow), q = i * 2.4 + after * 2.2,
              h = (80 + 190 * rand(i + 11)) * Math.sin(pi * clamp(after * 1.15 + 0.16)) * (1.25 - d / 300)
            if (h > 2) tongue(Math.cos(q) * d, Math.sin(q) * d * 0.5, 21 * scale, h * scale ** 0.55, Math.cos(q + 1.2) * 30 + Math.sin(beat * 9 + i) * 8, color)
          }
        // Its spirit leaves upward, wings wide.
        bird(0, -120 - 210 * grow, 0.62 + 0.3 * grow, Math.sin(after * 9) * 0.5, 0.8 * (1 - span(after, 0.3, 0.8)))
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < (still() ? 14 : 60); i++) {
          const f = clamp(after * 1.2 - rand(i) * 0.3), q = i * 2.4
          ellipse(Math.cos(q) * 260 * f * rand(i + 4), Math.sin(q) * 90 * f - 330 * f * rand(i + 9), 3 * (1 - f) + 0.4, 5 * (1 - f) + 0.4, i % 3 ? '#ff9a3a' : '#ffeaa8')
        }
      } else if (wind > 0.2 && !fly) {
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 24; i++) {
          const f = (beat * 0.8 + rand(i)) % 1
          ellipse(sx + Math.sin(i * 2.4) * 95 * (1 - f * 0.5), sy + 14 - 210 * f, 2.4, 4, i % 2 ? '#ffb04c' : '#ff6a20')
        }
      }
      c.restore()
    }
    const casts = { 38: hurl, 39: dragon, 52: snare }
    return { coil, brand, blaze, stormBack, stormFront, owns: (id) => id in casts, cast: (a) => casts[a.a](a) }
  }
  return { create }
})()
