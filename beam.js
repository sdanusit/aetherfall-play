// Kael's shot as a lance of light: gathered at the bow, thrown as a comet of shards, burst on the target.
const LightBeam = (() => {
  const pi = Math.PI,
    tau = pi * 2
  // rim is painted solid so the light still reads on bright ground; the rest adds up towards white.
  const inks = {
    fire: { rim: '#f0370f', edge: '#ff3b1f', mid: '#ff8a1c', hot: '#ffd35c', core: '#fffbe6', arc: '#ff5a86', smoke: '#4a1024' },
    leaf: { rim: '#1f9c3a', edge: '#23c552', mid: '#7bea3c', hot: '#d6ff7a', core: '#fbffe9', arc: '#4dffc0', smoke: '#0d3a2c' },
  }
  function create({ c, rand, coord, glow, poly, ellipse, still, now }) {
    const { span, mix, clamp } = Motion
    const inkOf = (kind) => inks[kind] || inks.fire
    const bow = (a) => {
      const [sx, sy] = coord(a.from), [tx, ty] = coord(a.target)
      const dir = Math.sign(tx - sx) || 1
      return { x: sx + dir * 45, y: sy - 66, tx, ty: ty - 46, sx, sy, dir }
    }
    // A shard along the x axis: a hair at the tail, widest near the head, then a point.
    const shard = (from, to, y, half, color, spread = 1) =>
      poly([[from, y * 0.25], [mix(from, to, 0.72), y * spread - half], [to, y * 0.55], [mix(from, to, 0.72), y * spread + half]], color)

    function charge(a) {
      const r = clamp(a.t / a.release), power = span(r, 0.05, 0.85) * (1 - span(a.t, a.release, a.release + 0.05))
      if (power <= 0) return
      const { x, y, tx, ty, dir } = bow(a), ink = inkOf(a.kind)
      const pull = span(r, 0.12, 0.88), nock = x - dir * (11 + 47 * pull), beat = still() ? 0.5 : (now() / 90) % 1
      c.save()
      c.globalAlpha = power
      poly([[x, y - 32], [nock, y], [x, y + 32]], null, ink.core, 1.6, false)
      glow(x, y, 30 + 34 * pull, ink.mid, 0.85)
      c.save()
      c.translate(nock, y)
      c.rotate(Math.atan2(ty - y, tx - x))
      shard(-14, 78 + 10 * pull, 0, 5 * pull, ink.edge)
      shard(-6, 84 + 10 * pull, 0, 2.6 * pull + 0.5, ink.core)
      c.restore()
      // Light is drawn in from all around and lands on the arrowhead.
      for (let i = 0; i < 16; i++) {
        const f = still() ? 0.4 : (rand(i) + r * 2.6) % 1, q = i * 2.4, d = 92 * (1 - f) ** 1.5 + 6
        const px = x + Math.cos(q) * d, py = y + Math.sin(q) * d * 0.8
        poly([[px, py], [mix(px, x, -0.32), mix(py, y, -0.32)]], null, i % 3 ? ink.hot : ink.core, 2.4 * f + 0.4, false)
      }
      const star = 26 * pull + 5 * beat
      poly([[x - star, y], [x, y - 2.5], [x + star, y], [x, y + 2.5]], ink.core)
      poly([[x, y - star], [x + 2.5, y], [x, y + star], [x - 2.5, y]], ink.core)
      c.restore()
    }

    // Feathers of light thrown back around the archer by the recoil.
    function crown(a, { x, y, tx, ty }, ink) {
      const age = clamp((a.t - a.release) / ((a.hit - a.release) + (1 - a.hit) * 0.62)), fade = 1 - span(age, 0.45, 1)
      if (fade <= 0) return
      const grow = 1 - (1 - clamp(age * 2.6)) ** 3
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(ty - y, tx - x))
      c.globalAlpha = fade
      for (const [color, thick] of [[ink.edge, 1.25], [ink.mid, 0.75], [ink.hot, 0.3]]) {
        c.globalCompositeOperation = color === ink.hot ? 'lighter' : 'source-over'
        const sheen = c.createRadialGradient(0, 0, 14, 0, 0, 112 * grow + 1)
        sheen.addColorStop(0, color + '00')
        sheen.addColorStop(0.55, color + 'cc')
        sheen.addColorStop(1, color + '40')
        c.fillStyle = sheen
        for (const side of [-1, 1])
          for (let i = 0; i < 9; i++) {
            // Each feather leaves the bow, bows outward, and sweeps back past the archer.
            const open = 0.9 + i * 0.21 + 0.12 * rand(i + side + 30), long = (54 + 48 * rand(i * 3 + side + 5)) * (1 - 0.03 * i) * grow, near = long * (0.1 + 0.62 * age)
            const at = (q, d) => [Math.cos(q) * d, side * Math.sin(q) * d]
            const tail = at(open - 0.28, near), tip = at(open + 0.3, long * 1.15), wide = (0.07 + 0.07 * rand(i + side + 60)) * thick
            c.beginPath()
            c.moveTo(...tail)
            c.quadraticCurveTo(...at(open - 0.12 - wide, long * 0.86), ...tip)
            c.quadraticCurveTo(...at(open - 0.02 + wide, long * 0.66), ...tail)
            c.fill()
          }
      }
      c.restore()
    }

    function flight(a) {
      if (a.t < a.release) return
      const spot = bow(a), { x, y, tx, ty, sy } = spot, ink = inkOf(a.kind)
      const f = clamp((a.t - a.release) / (a.hit - a.release)), after = clamp((a.t - a.hit) / (1 - a.hit))
      const far = Math.hypot(tx - x, ty - y), angle = Math.atan2(ty - y, tx - x), quiet = still()
      const head = far * Math.min(1, f * 1.04), fade = 1 - span(after, 0.12, 0.62), slim = 1 - span(after, 0, 0.34)
      c.save()
      crown(a, spot, ink)
      if (fade > 0 && head > 4) {
        // The ground under the shot catches its light.
        const gx = x + Math.cos(angle) * head, gy = mix(sy, ty + 46, head / far)
        c.save()
        c.translate(gx, gy)
        c.scale(1, 0.42)
        glow(0, 0, 100, ink.mid, 0.5 * slim)
        c.restore()
        c.translate(x, y)
        c.rotate(angle)
        c.globalAlpha = fade
        const tail = Math.max(0, head - 330) * slim, tip = head + 34 * slim, wide = 0.12 + 0.88 * slim
        const body = c.createLinearGradient(tail, 0, tip, 0)
        body.addColorStop(0, ink.edge + '00')
        body.addColorStop(0.45, ink.edge + 'aa')
        body.addColorStop(1, ink.mid)
        c.globalCompositeOperation = 'source-over'
        shard(tail, tip, 0, 17 * wide, body)
        for (let i = 0; i < 7; i++) {
          const from = mix(tail, head, 0.1 + 0.5 * rand(i + 3)), side = (i - 3) * 3.6 * wide
          shard(from, mix(from, tip, 0.72 + 0.3 * rand(i + 9)), side, 3 * wide, ink.rim + '88')
        }
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 12; i++) {
          const flick = quiet ? 0.5 : rand(i * 7 + Math.floor(now() / 34)), from = mix(tail, head, 0.55 * rand(i + 21))
          const side = (rand(i + 40) - 0.5) * 34 * wide
          shard(from, mix(from, tip, 0.7 + 0.36 * flick), side, (1.6 + 2.4 * flick) * wide, i % 3 ? ink.mid : ink.hot)
        }
        shard(tail, tip, 0, 9 * wide, ink.hot)
        shard(mix(tail, tip, 0.12), tip + 4, 0, 4.6 * wide + 0.7, ink.core)
        glow(head, 0, 46 * slim, ink.mid, 0.9)
        glow(head, 0, 20 * slim, ink.core, 1)
        // Ribbons wind around the shaft and loosen once it lands.
        for (const side of [-1, 1]) {
          const line = []
          for (let i = 0; i <= 22; i++) {
            const s = i / 22
            line.push([mix(tail - 46 * slim, head, s), side * Math.sin(s * 7 + (quiet ? 0 : now() / 70)) * (15 + 16 * after) * (1 - s * 0.7)])
          }
          poly(line, null, side > 0 ? ink.arc : ink.hot, 1.6, false)
        }
        for (let i = 0; i < 14; i++) {
          const s = rand(i + 60), drift = (rand(i + 77) - 0.5) * (26 + 74 * after)
          if (s < head / far) ellipse(s * far + 18 * after, drift, 2.6 * fade, 1.5, i % 2 ? ink.hot : ink.core)
        }
      }
      c.restore()
    }

    // v runs 0 to 1 over the life of the burst.
    function impact(e, v) {
      const [x, ground] = coord(e.p), y = ground - 46, ink = inkOf(e.kind), quiet = still()
      const [sx, sy] = coord(e.from), angle = e.p === e.from ? 0 : Math.atan2(ground - sy, x - sx)
      const open = 1 - (1 - clamp(v / 0.2)) ** 3, fade = 1 - span(v, 0.2, 0.52)
      c.save()
      // Tinted smoke rolls out behind the light and outlives it.
      for (let i = 0; i < 9; i++) {
        const q = i * 2.4, d = (44 + 62 * rand(i + 2)) * (0.35 + 0.65 * Math.sqrt(v)), r = 30 + 34 * Math.sqrt(v)
        const px = x + Math.cos(q) * d, py = y + 30 + Math.sin(q) * d * 0.5 - 18 * v
        const puff = c.createRadialGradient(px, py, 0, px, py, r)
        puff.addColorStop(0, ink.smoke)
        puff.addColorStop(1, ink.smoke + '00')
        c.globalAlpha = 0.17 * clamp(v * 9) * (1 - span(v, 0.25, 0.8))
        ellipse(px, py, r, r, puff)
      }
      c.globalAlpha = 1
      c.save()
      c.translate(x, ground)
      c.scale(1, 0.45)
      glow(0, 0, 150 * open, ink.edge, 0.7 * fade)
      c.restore()
      ellipse(x, ground, 96 * Math.sqrt(v), 43 * Math.sqrt(v), null, ink.mid + '99', 5 * (1 - span(v, 0, 0.6)))
      if (fade > 0) {
        glow(x, y, 126 * open, ink.edge, 0.6 * fade)
        c.save()
        c.translate(x, y)
        // Spikes shoot out, longest along the line of the shot, then let go of the center.
        for (const layer of [0, 1, 2]) {
          c.globalCompositeOperation = layer ? 'lighter' : 'source-over'
          c.globalAlpha = fade * (layer ? 1 : 0.55)
          for (let i = 0; i < 26; i++) {
            const q = (i / 26) * tau + (rand(i + 11) - 0.5) * 0.42
            const long = (34 + 92 * rand(i + 31) ** 2.2) * (1 + 0.55 * Math.max(0, Math.cos(q - angle)) ** 3) * open
            const near = long * span(v, 0.1, 0.5) * 0.8, half = [5, 3.2, 1.3][layer] * (0.5 + 0.9 * rand(i + 51))
            const cos = Math.cos(q), sin = Math.sin(q), mid = mix(near, long, 0.4)
            poly([[cos * near, sin * near], [cos * mid - sin * half, sin * mid + cos * half], [cos * long, sin * long],
              [cos * mid + sin * half, sin * mid - cos * half]], [ink.rim, i % 4 ? ink.mid : ink.arc, ink.core][layer])
          }
        }
        c.restore()
        const flash = 1 - span(v, 0.08, 0.32)
        glow(x, y, 62 * open, ink.hot, flash)
        glow(x, y, 34, ink.core, flash)
      }
      // Loose current crawls around the wound.
      const live = span(v, 0.06, 0.14) * (1 - span(v, 0.45, 0.72))
      if (live > 0) {
        c.globalCompositeOperation = 'lighter'
        c.globalAlpha = live
        const beat = quiet ? 0 : Math.floor(now() / 55)
        for (let i = 0; i < 5; i++) {
          const q = i * 1.3 + rand(i + beat) * 0.7, d = 48 + 34 * rand(i + 71), line = []
          for (let j = 0; j < 6; j++)
            line.push([x + Math.cos(q + j * 0.13) * (d + (rand(beat * 5 + i * 9 + j) - 0.5) * 26), y + Math.sin(q + j * 0.13) * (d + (rand(beat * 3 + i * 7 + j) - 0.5) * 26) * 0.85])
          poly(line, null, ink.arc, 4, false)
          poly(line, null, ink.core, 1.5, false)
        }
      }
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha = 1 - span(v, 0.5, 1)
      for (let i = 0; i < (quiet ? 8 : 26); i++) {
        const q = rand(i + 90) * tau, d = (40 + 92 * rand(i + 120)) * (1 - (1 - v) ** 2.4), size = (1.4 + 2 * rand(i)) * (1 - v)
        ellipse(x + Math.cos(q) * d + Math.cos(angle) * 34 * v, y + Math.sin(q) * d * 0.7 + 62 * v * v, size, size, i % 3 ? ink.hot : ink.core)
      }
      c.restore()
    }
    return { charge, flight, impact, owns: (a) => a.bow && !a.ultimate }
  }
  return { create }
})()
