// World motion and action timing. CombatFrames selects the corresponding sprite.
// Progress and the instant of contact come from the same render clock.
const Motion = (() => {
  const clamp = (t) => Math.min(1, Math.max(0, t))
  const mix = (a, b, t) => a + (b - a) * t
  const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
  const span = (t, a, b) => smooth((t - a) / (b - a))
  function move(u, path, fast) {
    const n = path.length - 1
    const step =
      [248, 255, 226, 268, 255, 286][u.k] || [186, 238, 299, 248, 275, 252, 230, 205][u.k - 6] || 245
    // Ignis does not run: he burns away and crosses as a fireball.
    const flame = u.k === 14 && !u.wings
    return {
      id: u.id,
      path,
      from: path[0],
      target: path[n],
      walk: true,
      flame,
      ms: (flame ? 1150 + n * 40 : n * step + 80) * (fast ? 0.62 : 1),
      foot: 0,
    }
  }
  function attack(u, a, target, kind, fast, first) {
    const dash = a === 16 || a === 43 || a === 55,
      leap = a === 3,
      guard = a === 11,
      melee = dash || (a === 35 && Game.dist(u.p, target) === 1) || [1, 2, 13, 14, 20, 21, 26, 53].includes(a),
      bow = u.k === 2 && !guard && a !== 36
    const special = !fast && ((a >= 40 && ![52, 53, 54, 55].includes(a)) || [3, 5, 6, 10].includes(a))
    const flight = Game.dist(u.p, target)
    const ultimate = a === 50 || Game.skills[a]?.ultimate ? Ultimate.profile(a) : null
    const windup =
      a === 22
        ? 650
        : ultimate
          ? ultimate.wind
          : dash
            ? 295 + 14 * flight
            : guard
              ? 280
              : leap
                ? 840
                : melee
                  ? u.k === 5
                    ? 620
                    : { 6: 420, 8: 560, 10: 610 }[u.k] || (u.k === 0 && a === 1 ? 545 : 425)
                  : special
                    ? 850
                    : bow
                      ? 490
                      : 585
    const travel =
      u.job === 'bomber'
        ? 375
        : a === 17
          ? 170
          : a === 39
            ? 520
          : a === 18
            ? 300
        : a === 22
          ? 390
          : ultimate
            ? ultimate.flight
            : guard || melee || leap
              ? 0
              : bow
                ? 120 + flight * 26
                : u.k >= 6 && flight
                  ? 175 + flight * 32
                  : 145
    const recover =
      a === 14
        ? 480
        : a === 17
          ? 600
          : a === 18
            ? 640
        : a === 22
          ? 590
          : ultimate
            ? ultimate.recovery
            : guard
              ? 270
              : leap
                ? 455
                : melee
                  ? 410
                  : 355
    const total = windup + travel + recover
    const release = windup / total,
      hit = (windup + travel) / total
    return {
      id: u.id,
      from: u.p,
      target,
      first,
      a,
      kind,
      fast,
      dash,
      leap,
      guard,
      melee,
      bow,
      special,
      ultimate: !!ultimate,
      release,
      hit,
      ms: total * (fast ? 0.55 : 1),
    }
  }
  // Replace a sharp corner with a short quadratic around the waypoint. Keep
  // the exact endpoints, including for single-step walks and uphill runs.
  function along(path, d, coord) {
    const n = path.length - 1
    const pos = (q) => {
      q = Math.max(0, Math.min(q, n))
      const i = Math.min(n - 1, Math.floor(q)),
        a = coord(path[i]),
        b = coord(path[i + 1])
      return [mix(a[0], b[0], q - i), mix(a[1], b[1], q - i)]
    }
    const r = 0.21,
      j = Math.round(d)
    if (j > 0 && j < n && Math.abs(d - j) < r) {
      const a = pos(j - r),
        b = pos(j),
        c = pos(j + r),
        t = (d - j + r) / (2 * r)
      return a.map((v, k) => mix(mix(v, b[k], t), mix(b[k], c[k], t), t))
    }
    return pos(d)
  }
  function stride(m) {
    const n = m.path.length - 1,
      r = 0.13 / n,
      t = m.t
    return (
      (n * (t < r ? (t * t) / (2 * r) : t > 1 - r ? 1 - r - (1 - t) ** 2 / (2 * r) : t - r / 2)) / (1 - r)
    )
  }
  // Aurelia crosses the board on her wings. One beat lasts this long at any speed setting,
  // and starts with the wings high, so the first downstroke lifts her off the ground.
  const BEAT = 520
  const winged = (u) => u.k === 7
  const wingbeat = (m) => (m.t * m.ms) / BEAT
  function soar(m) {
    const edge = Math.min(0.42, 300 / m.ms),
      up = Math.min(span(m.t, 0, edge), span(1 - m.t, 0, edge))
    // The push of the wings carries her up, the recovery lets her sink.
    return up * (Math.min(42, 24 + 6 * (m.path.length - 1)) - 4 * Math.cos(2 * Math.PI * (wingbeat(m) - 0.12)))
  }
  function sample(m, u, coord) {
    const t = m.t
    const [sx, sy] = coord(m.from),
      [tx, ty] = coord(m.target)
    if (m.walk && u.wings) {
      const f = smooth(t)
      return {
        x: mix(sx, tx, f),
        y: mix(sy, ty, f),
        lift: Math.sin(Math.PI * f) * 112,
        flip: tx < sx,
      }
    }
    if (m.walk && m.flame) {
      const f = clamp((t - 0.14) / 0.4) ** 1.6,
        // He arrives faster than he can stop, and skids the last few steps.
        short = Math.sign(tx - sx) * 30 * (1 - (1 - clamp((t - 0.54) / 0.2)) ** 3)
      return {
        x: mix(sx, tx - Math.sign(tx - sx) * 30, f) + short,
        y: mix(sy, ty, f),
        lift: Math.sin(Math.PI * f) * 46,
        flip: tx === sx ? !!u.flip : u.enemy ? tx > sx : tx < sx,
      }
    }
    if (m.walk) {
      const n = m.path.length - 1,
        d = Math.max(0, Math.min(n, stride(m))),
        [x, y] = along(m.path, d, coord)
      const dx = along(m.path, d + 0.04, coord)[0] - along(m.path, d - 0.04, coord)[0]
      const lift = winged(u) ? soar(m) : [4, 13].includes(u.k)
        ? 7 + 4 * Math.sin(d * Math.PI)
        : Math.max(0, Math.cos(2 * Math.PI * d)) * 4
      return { x, y, lift, flip: u.enemy ? dx > 0 : dx < 0 }
    }
    const r = clamp(t / m.release),
      v = clamp((t - m.hit) / (1 - m.hit))
    let x = sx,
      y = sy,
      lift = 0
    const dir = Math.sign(tx - sx) || (u.enemy ? -1 : 1)
    if (m.ultimate) {
      if (m.passes && t >= m.release && t < m.hit) {
        const { next, phase } = Ultimate.dance(m)
        const [ax, ay] = m.passes[next - 1]?.end || [sx, sy]
        const [bx, by] = m.passes[next]?.end || [tx, ty]
        const f = span(phase, 0.05, 0.96)
        const last = next === m.passes.length
        const height = mix(next ? 14 : 65, last ? 0 : 14, f)
        return {
          x: mix(ax, bx, f),
          y: mix(ay, by, f),
          flip: bx < ax,
          lift: height + Math.sin(f * Math.PI) * (last ? 94 : 19),
        }
      }
      const travel = m.a === 43 ? span(t, m.passes ? m.release : m.release * 0.84, m.hit) : 0
      return {
        x: mix(sx, tx, travel),
        y: mix(sy, ty, travel),
        lift: Ultimate.lift(m),
        flip: u.enemy ? dir > 0 : dir < 0,
      }
    }
    if (m.guard) {
      lift = -5 * Math.sin(t * Math.PI)
    } else if (m.leap) {
      const jump = clamp((r - 0.28) / 0.72)
      x = mix(sx, tx, smooth(jump))
      y = mix(sy, ty, smooth(jump))
      lift = 4 * jump * (1 - jump) * 148 + (!m.done ? m.rise * jump : 0)
    } else if (m.melee) {
      const anticipation = span(r, 0.05, 0.6),
        drive = m.dash ? span(r, 0.43, 0.96) : span(r, 0.62, 0.99),
        settle = span(v, 0.26, 1)
      const advance = drive * (1 - settle)
      const dist = Math.hypot(tx - sx, ty - sy) || 1
      const amt =
        -12 * anticipation * (1 - drive) + (m.dash ? dist * drive : Math.max(12, dist - 62) * advance)
      x += (amt * (tx - sx)) / dist
      y += (amt * (ty - sy)) / dist
      lift = Math.sin(Math.PI * drive) * (m.dash ? 13 : 6)
    } else {
      const gather = span(r, 0.1, 0.9),
        fire = span(r, 0.87, 1)
      x += dir * ((m.bow ? -7 : -5) * gather + (m.bow ? 3 : 13) * fire) * (1 - span(v, 0.05, 1))
      // Draw, hold at full extension and kick back on release.
      if (m.bow) x -= dir * 11 * span(r, 0.3, 0.85) * (1 - span(t, m.release, m.release + 0.12))
      lift = (m.bow ? 0 : 12) * gather * (1 - span(t, m.release, 1))
      if (m.a === 6 && m.done && u.p !== m.from) [x, y] = coord(u.p)
    }
    return { x, y, lift, flip: u.enemy ? dir > 0 : dir < 0 }
  }
  function condition(u) {
    if (u.frost === 'freeze') return 'freeze'
    if (u.stopped || u.broken) return 'stun'
    if (u.bound) return 'bind'
    return ''
  }
  function impactType(a, actor, target, event) {
    if (target.guard) return 'block'
    if (a?.bow || actor?.job === 'sniper' || [8, 10, 27, 42].includes(a?.a)) return 'shot'
    if (a?.melee || a?.dash || [22, 40, 45].includes(a?.a)) return 'slash'
    if (event.kind === 'arc' || event.element === 'shock') return 'shock'
    return 'blast'
  }
  // Timings in milliseconds. Foot displacement, lift and torso lean are independent.
  function flinch(type, ms, power = 1) {
    const length = {
      slash: 460,
      shot: 350,
      blast: 495,
      shock: 435,
      bind: 540,
      freeze: 420,
      stun: 520,
      block: 270,
    }[type]
    const t = clamp(ms / length)
    const kick = span(t, 0, 0.14) * (1 - span(t, 0.18, 1))
    const spring = Math.sin(t * 10) * (1 - t) ** 2
    const wave = Math.sin(t * Math.PI)
    let x = 0,
      lift = 0,
      lean = 0
    switch (type) {
      case 'slash':
        x = 24 * kick + 7 * spring
        lift = 12 * kick - 6 * Math.sin(Math.PI * span(t, 0.32, 0.85))
        lean = 0.32 * spring + 0.12 * kick
        break
      case 'shot':
        x = 12 * kick
        lean = 0.32 * spring
        lift = -6 * wave
        break
      case 'blast':
        x = 27 * kick
        lift = 27 * Math.sin(Math.PI * span(t, 0, 0.76)) - 5 * Math.sin(Math.PI * span(t, 0.7, 1))
        lean = 0.24 * kick
        break
      case 'shock':
        x = 6 * Math.sin(t * 46) * (1 - t)
        lift = 6 * wave
        lean = 0.11 * Math.sin(t * 38) * (1 - t)
        break
      case 'block':
        x = 6 * kick
        lean = 0.08 * spring
        break
      case 'bind':
        lean = 0.23 * spring + 0.06 * Math.sin(t * 22) * wave
        break
      case 'freeze':
        lean = 0.12 * Math.sin(t * 35) * (1 - span(t, 0, 0.7))
        break
      case 'stun':
        lean = 0.34 * spring
        lift = -11 * kick
        break
    }
    return { t, x: x * power, lift: lift * power, lean: lean * power }
  }
  return { condition, impactType, flinch, move, attack, clamp, mix, span, sample, stride, along, winged, wingbeat }
})()
