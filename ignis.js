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
    // His way of moving: a pillar takes him, a fireball crosses, a burst gives him back.
    function dash(t, at, size) {
      const time = still() ? 0 : now() / 90
      for (const [end, v] of [[0, span(t, 0.01, 0.3)], [1, span(t, 0.5, 0.68)]]) {
        if (v <= 0 || v >= 1) continue
        const [x, y] = at(end), swell = Math.sin(pi * v)
        c.save()
        glow(x, y - size * 0.4, size * 1.1, '#ff6a14', (end ? 0.45 : 0.75) * swell)
        ellipse(x, y - 8, size * (0.2 + 0.75 * v), size * (0.09 + 0.34 * v), null, '#ffc45a', 6 * (1 - v) + 0.5)
        for (const [color, scale] of layers)
          for (let i = 0; i < 9; i++) {
            const q = (i / 9) * tau + i, d = size * 0.3 * (end ? 0.4 + v : 1 - 0.5 * v)
            tongue(x + Math.cos(q) * d, y - 6 + Math.sin(q) * d * 0.45, size * 0.14 * scale, size * (end ? 0.14 + 0.2 * rand(i + 4) : 0.5 + 0.7 * rand(i + 4)) * swell * scale ** 0.6, Math.sin(time + i) * 10, color)
          }
        c.restore()
      }
      // Sparks thrown ahead from under his boots while he skids.
      const skid = span(t, 0.54, 0.58) * (1 - span(t, 0.66, 0.8))
      if (skid) {
        const [x, y] = at(t), dir = Math.sign(at(0.6)[0] - at(0.2)[0]) || 1
        c.save()
        c.globalCompositeOperation = 'lighter'
        c.globalAlpha *= skid
        for (let i = 0; i < 16; i++) {
          const v = (time * 0.12 + rand(i)) % 1
          ellipse(x + dir * (14 + 80 * v), y - 6 - 34 * rand(i + 5) * Math.sin(pi * v), 5 * (1 - v) + 1, 2.5 * (1 - v) + 0.5, i % 2 ? '#ffd27a' : '#ff7a22')
        }
        c.restore()
      }
      const flight = span(t, 0.08, 0.17) * (1 - span(t, 0.52, 0.58))
      if (!flight) return
      const [x, y] = at(t), [px, py] = at(t - 0.03), [nx, ny] = at(t + 0.03),
        [ax, ay] = at(0.14), [bx, by] = at(0.54),
        angle = Math.atan2(ny - py, nx - px || 0.01)
      c.save()
      c.globalAlpha *= flight
      c.globalCompositeOperation = 'lighter'
      // Embers left hanging along the way.
      for (let i = 1; i <= 14; i++) {
        const past = t - i * 0.022
        if (past < 0.14) break
        const [ex, ey] = at(past), r = 7 * (1 - i / 15) + 1
        ellipse(ex + Math.sin(i * 5 + time) * i * 1.1, ey - size * 0.42 + Math.cos(i * 3 + time) * i * 1.3, r, r, i % 2 ? '#ff8a2a' : '#ffd27a')
      }
      c.globalCompositeOperation = 'source-over'
      // At the two ends it has not yet found its direction.
      ball(x, y - size * 0.42, size * 0.17 * (0.6 + 0.4 * flight), Math.hypot(bx - ax, by - ay) ? angle : pi / 2)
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
    const casts = { 38: hurl, 39: dragon, 52: snare }
    return { coil, brand, blaze, dash, owns: (id) => id in casts, cast: (a) => casts[a.a](a) }
  }
  return { create }
})()
