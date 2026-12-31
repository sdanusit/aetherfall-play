// Moonlight on Hayate's steel: the glow of a coated scabbard, his gathered focus, and the shapes his cuts leave.
const MoonSteel = (() => {
  const pi = Math.PI,
    tau = pi * 2
  const pale = '#a9c8ff', white = '#f6fbff', deep = '#4a6cff'
  function create({ c, rand, coord, glow, poly, ellipse, still, now }) {
    const { span, mix, clamp } = Motion
    // A tapering stroke: thin at both ends, bright in the middle.
    function stroke(ax, ay, bx, by, width, color, bow = 0) {
      const n = 22, len = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / len, ny = (bx - ax) / len, up = [], down = []
      for (let i = 0; i <= n; i++) {
        const f = i / n, w = width * Math.sin(pi * f) ** 0.7, b = bow * Math.sin(pi * f)
        const x = mix(ax, bx, f) + nx * b, y = mix(ay, by, f) + ny * b
        up.push([x + nx * w, y + ny * w])
        down.unshift([x - nx * w * 0.35, y - ny * w * 0.35])
      }
      poly([...up, ...down], color)
    }
    function crescent(r, thick, color) {
      c.beginPath()
      c.arc(0, 0, r, -pi * 0.5, pi * 0.5)
      c.quadraticCurveTo(r * (1 - thick) * 1.25, 0, 0, -r)
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    // Coated steel shines out of the scabbard. Each point of focus is a small crescent circling his feet.
    function aura(u, x, bottom, size, front) {
      const time = still() ? 0 : now() / 1000 + u.id, dir = u.flip ? -1 : 1
      if (!u.coat && !u.focus) return
      c.save()
      c.globalCompositeOperation = 'lighter'
      if (u.coat && front) {
        const beat = 0.6 + 0.22 * Math.sin(time * 2.6), at = (dx, dy) => [x + dir * dx * size, bottom - dy * size]
        const a = at(-0.46, 0.31), b = at(0.34, 0.525)
        c.globalAlpha *= beat
        for (let i = 0; i < 5; i++) glow(mix(a[0], b[0], i / 4), mix(a[1], b[1], i / 4), size * 0.13, deep, 0.42)
        stroke(...a, ...b, size * 0.022, pale)
        const f = (time * 0.45) % 1
        glow(mix(a[0], b[0], f), mix(a[1], b[1], f), size * 0.1, white, Math.sin(pi * f))
        for (let i = 0; i < 6; i++) {
          const v = (time * 0.4 + rand(i + 2)) % 1, p = rand(i + 9)
          ellipse(mix(a[0], b[0], p), mix(a[1], b[1], p) - v * size * 0.34, 1.5 * (1 - v) + 0.4, 2.4 * (1 - v) + 0.4, i % 2 ? pale : white)
        }
        c.globalAlpha /= beat
      }
      for (let i = 0; i < (u.focus || 0); i++) {
        const q = time * 1.1 + (i * tau) / 3
        if (Math.sin(q) > 0 !== front) continue
        c.save()
        c.translate(x + Math.cos(q) * size * 0.44, bottom - size * 0.12 + Math.sin(q) * size * 0.13)
        glow(0, 0, 13, deep, 0.6)
        c.rotate(-0.5)
        crescent(6.5, 0.55, white)
        c.restore()
      }
      c.restore()
    }
    // One clean line, then light bleeding out of it. A prepared blade cuts longer and brighter.
    function gash(x, y, angle, length, v, power) {
      if (v <= 0 || v >= 1) return
      const open = 1 - (1 - clamp(v * 5)) ** 3, fade = 1 - span(v, 0.3, 1), dx = Math.cos(angle) * length * open, dy = Math.sin(angle) * length * open
      c.save()
      c.globalAlpha *= fade
      glow(x, y, length * 0.6, deep, 0.16 + 0.22 * power)
      stroke(x - dx, y - dy, x + dx, y + dy, (6 + 9 * power) * fade, pale)
      stroke(x - dx, y - dy, x + dx, y + dy, (2.6 + 3 * power) * fade, white)
      for (let i = 0; i < 8 + 14 * power; i++) {
        const f = rand(i + 3) * 2 - 1, d = span(v, 0, 0.9) * (18 + 46 * rand(i + 7)), side = i % 2 ? 1 : -1
        ellipse(x + dx * f - Math.sin(angle) * d * side, y + dy * f + Math.cos(angle) * d * side, 1.8 * fade, 1.8 * fade, i % 3 ? pale : white)
      }
      c.restore()
    }
    const power = (a, u) => (a.keen ??= Math.min(1, (u?.coat ? 0.55 : 0) + (u?.focus || 0) * 0.15))
    const after = (a) => clamp((a.t - a.hit) / (1 - a.hit))
    function slash(a, u) {
      const [sx, sy] = coord(a.from), [tx, ty] = coord(a.target), dir = Math.sign(tx - sx) || 1, p = power(a, u)
      const r = a.t / a.hit
      if (r < 1) {
        // Stillness: light collects at the mouth of the scabbard.
        const f = span(r, 0.1, 0.8)
        glow(sx + dir * 8, sy - 44, 14 + 26 * f, deep, 0.7 * f)
        const s = span(r, 0.84, 1)
        if (s) {
          c.save()
          c.translate(mix(sx, tx, 0.42), mix(sy, ty, 0.55) - 46)
          c.scale(dir, 0.42)
          c.globalAlpha *= s
          c.rotate(-0.5)
          crescent(72 + 34 * p, 0.3, pale)
          crescent(68 + 34 * p, 0.12, white)
          c.restore()
        }
      } else {
        // One draw, one line. Crossing cuts belong to Nyx.
        gash(tx, ty - 44, dir * -0.3, 78 + 60 * p, after(a) * 1.25, p)
      }
    }
    function coat(a) {
      const [x, y] = coord(a.from), f = span(a.t, 0, a.release), v = after(a), fade = 1 - span(v, 0.2, 1), time = still() ? 0 : now() / 1000
      c.save()
      c.globalAlpha *= fade
      glow(x, y - 70, 120 * f, deep, 0.26)
      c.save()
      c.translate(x, y - 84)
      c.rotate(-0.45)
      c.globalAlpha *= f * 0.62
      crescent(92, 0.24, pale + '77')
      crescent(89, 0.09, white)
      c.restore()
      for (let i = 0; i < 26; i++) {
        const q = i * 2.4 + time * 1.6, d = (1 - ((f * 1.6 + rand(i)) % 1)) * 105
        ellipse(x + Math.cos(q) * d, y - 58 + Math.sin(q) * d * 0.62, 1.8, 2.6, i % 3 ? pale : white)
      }
      if (v) ellipse(x, y, 96 * Math.sqrt(v), 44 * Math.sqrt(v), null, white, 5 * (1 - v))
      c.restore()
    }
    // The line he ran stays in the air a moment, then every foe on it is cut at once.
    function flash(a, u) {
      const [sx, sy] = coord(a.from), [tx, ty] = coord(a.target), p = power(a, u), r = a.t / a.hit, run = span(r, 0.45, 0.97), v = after(a)
      if (r < 0.5) {
        const f = span(r, 0.05, 0.42)
        glow(sx, sy - 44, 18 + 34 * f, deep, 0.75 * f)
      }
      if (!run) return
      const hx = mix(sx, tx, run), hy = mix(sy, ty, run), fade = 1 - span(v, 0.25, 0.95)
      c.save()
      c.globalAlpha *= fade
      stroke(sx, sy - 42, hx, hy - 42, (7 + 10 * p) * (1 - v * 0.6), deep)
      stroke(sx, sy - 42, hx, hy - 42, (4 + 6 * p) * (1 - v * 0.6), pale)
      stroke(sx, sy - 42, hx, hy - 42, 1.8 + 2 * p, white)
      c.restore()
      if (!v) return
      const n = Math.max(1, Math.round(Game.dist(a.from, a.target)))
      for (let i = 1; i < n; i++) gash(mix(sx, tx, i / n), mix(sy, ty, i / n) - 42, -0.3 * (Math.sign(tx - sx) || 1), 58 + 34 * p, v * 1.35 - i * 0.05, p)
    }
    // Moonfall: night falls, the moon hangs over the strip, and one cut parts them both.
    const phase = (a) => ({ wind: span(a.t, 0, a.release), fly: clamp((a.t - a.release) / (a.hit - a.release)), v: after(a) })
    function lane(a) {
      const [sx, sy] = coord(a.from), [tx, ty] = coord(a.target), n = Game.dist(a.from, a.target) || 1
      return [sx, sy, sx + ((tx - sx) / n) * 4.4, sy + ((ty - sy) / n) * 4.4]
    }
    function moon(x, y, r, alpha, split) {
      c.save()
      c.translate(x, y)
      c.globalAlpha *= alpha
      glow(0, 0, r * 2.5, deep, 0.5)
      for (const side of [-1, 1]) {
        c.save()
        c.rotate(-0.42)
        c.translate(side * split * 26, side * split * 52)
        c.beginPath()
        c.rect(-r * 1.2, side < 0 ? -r * 1.2 : 0, r * 2.4, r * 1.2)
        c.clip()
        ellipse(0, 0, r, r, '#e6eeff')
        for (const [dx, dy, d] of [[-0.35, -0.3, 0.24], [0.3, -0.45, 0.15], [0.4, 0.22, 0.27], [-0.2, 0.42, 0.18], [-0.62, 0.15, 0.12]])
          for (const [k, tint] of [[1, '#a9bfec38'], [0.78, '#a9bfec40'], [0.5, '#9db5e848']])
            ellipse(dx * r, dy * r, d * r * k * 1.25, d * r * k, tint)
        // Shade toward one limb, so it reads as a ball and not a plate.
        const limb = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.3, 0, 0, r * 1.02)
        limb.addColorStop(0, '#ffffff66')
        limb.addColorStop(0.55, '#c6d6ff00')
        limb.addColorStop(1, '#4a63b0aa')
        ellipse(0, 0, r, r, limb)
        c.restore()
      }
      c.restore()
    }
    function moonBack(a, shade) {
      const { wind, v } = phase(a), alpha = span(wind, 0.05, 0.5) * (1 - span(v, 0.62, 1))
      if (!alpha) return
      const [sx, sy, ex, ey] = lane(a)
      shade('#030818', 0.72 * alpha)
      // A pool of moonlight marks the ground about to be cut.
      c.save()
      c.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 5; i++) glow(mix(sx, ex, 0.16 + i * 0.2), mix(sy, ey, 0.16 + i * 0.2), 118, deep, 0.42 * alpha * span(wind, 0.4, 1))
      c.restore()
    }
    function moonFront(a) {
      const { wind, fly, v } = phase(a), [sx, sy, ex, ey] = lane(a), mx = (sx + ex) / 2, my = (sy + ey) / 2, time = still() ? 0 : now() / 1000
      // Over the scenery, high enough to leave the fighters clear.
      moon(mx, my - 262 - 40 * (1 - wind), 82, span(wind, 0.05, 0.5) * (1 - span(v, 0.62, 1)), span(v, 0.14, 0.85))
      c.save()
      c.globalCompositeOperation = 'lighter'
      if (!v) {
        glow(sx, sy - 48, 26 + 40 * wind, pale, 0.5 * wind)
        for (let i = 0; i < 30; i++) {
          const f = (wind * 2 + rand(i)) % 1, q = i * 2.4 + time
          ellipse(sx + Math.cos(q) * 130 * (1 - f), sy - 50 + Math.sin(q) * 80 * (1 - f), 2, 2, i % 3 ? pale : white)
        }
      }
      const cut = Math.max(span(fly, 0.55, 1), v ? 1 : 0)
      if (cut) {
        const fade = 1 - span(v, 0.35, 0.9), wide = 1 - 0.65 * v, hx = mix(sx, ex, cut), hy = mix(sy, ey, cut)
        c.globalAlpha *= fade
        stroke(sx, sy - 34, hx, hy - 34, 46 * wide, deep + '99', -14)
        stroke(sx, sy - 34, hx, hy - 34, 24 * wide, pale, -14)
        stroke(sx, sy - 34, hx, hy - 34, 8 * wide, white, -14)
        if (v) {
          glow(mx, my - 30, 300, deep, 0.6 * (1 - span(v, 0, 0.3)))
          // Three aftercuts open across the strip, each a breath after the last.
          const base = Math.atan2(ey - sy, ex - sx)
          for (let i = 0; i < 3; i++) gash(mix(sx, ex, 0.3 + i * 0.24), mix(sy, ey, 0.3 + i * 0.24) - 38, base + 1.2, 150, v * 1.7 - 0.12 - i * 0.12, 1)
          for (let i = 0; i < (still() ? 14 : 48); i++) {
            const f = rand(i + 4), d = span(v, 0, 0.9)
            ellipse(mix(sx, ex, f) + (rand(i + 20) - 0.5) * 190 * d, mix(sy, ey, f) - 30 - (rand(i + 31) * 190 - 40) * d, 2.4 * (1 - d) + 0.4, 3.6 * (1 - d) + 0.4, i % 3 ? pale : white)
          }
        }
      }
      c.restore()
    }
    const casts = { 53: slash, 54: coat, 55: flash }
    function cast(a, u) {
      c.save()
      c.globalCompositeOperation = 'lighter'
      casts[a.a](a, u)
      c.restore()
    }
    return { aura, cast, moonBack, moonFront, owns: (id) => id in casts }
  }
  return { create }
})()
