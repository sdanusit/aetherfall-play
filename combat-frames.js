// The two action strips are chosen by class rather than by spell color.
const CombatFrames = (() => {
  const primary = [1, 4, 8, 13, 12, 13, 14, 17, 20, 23, 26, 29, 32, 35, 38, 53]
  const key = (k) => (k === 6 ? 'nyx-frames' : 'frames' + k)
  function strip(k, a) {
    if (a.walk) return 0
    if (a.guard) return 1
    if (k >= 3 && k <= 5) return a.heavyPose ? 2 : 1
    if (k === 13) return a.melee ? 1 : 2
    if (k === 15) return a.a === 54 ? 2 : 1
    if (k === 6) return a.melee ? 1 : 2
    if (a.a === primary[k] || [2, 9, 21].includes(a.a)) return 1
    return 2
  }
  function frame(k, a) {
    if (k === 6) return NyxFrames.frame(a)
    if (k === 14 && !a.walk) return ignis(a)
    if (k === 7 && a.walk) return 24 + (Math.floor(Motion.wingbeat(a) * 8) % 8)
    if (a.walk) return Math.floor(Motion.stride(a) * 4) % 8
    if (a.guard) return a.t < 0.15 || a.t > 0.85 ? 8 : 9
    if (k === 0 && a.a === 1 && a.t < a.hit) {
      const r = a.t / a.hit
      return r < 0.12 ? 8 : r < 0.25 ? 9 : r < 0.4 ? 10 : r < 0.94 ? 11 : 10
    }
    // Aurelia blesses with the staff held high and her wings open, unlike the forward thrust of Sun Ray.
    if (k === 7 && (a.a === 18 || a.a === 19)) {
      const lift = a.t < a.release ? a.t / a.release : 1 - Math.max(0, (a.t - a.hit) / (1 - a.hit))
      return lift < 0.15 ? 0 : lift < 0.38 ? 1 : lift < 0.62 ? 2 : 3
    }
    const start = strip(k, a) * 8
    // Match the fifth pose to contact for melee, or to release for projectiles.
    const impact = a.melee || a.leap ? a.hit : a.release
    const time = a.t < impact ? a.t / impact : (a.t - impact) / (1 - impact)
    const thresholds = a.t < impact ? [0.17, 0.42, 0.68] : [0.19, 0.43, 0.72]
    const pose = time < thresholds[0] ? 0 : time < thresholds[1] ? 1 : time < thresholds[2] ? 2 : 3
    return start + (a.t < impact ? 0 : 4) + pose
  }
  // Ignis braces with crossed arms, throws with one hand, casts with both and detonates with a snap.
  function ignis(a) {
    if (a.guard) return 15
    const before = a.t < a.release, r = before ? a.t / a.release : (a.t - a.release) / (1 - a.release)
    if (a.a === 52) return before ? (r < 0.55 ? 16 : 22) : r < 0.72 ? 23 : 16
    const base = strip(14, a) * 8, pose = Math.min(3, Math.floor(r * 4))
    return before ? base + pose : base === 8 ? [12, 13, 14, 8][pose] : [20, 21, 22, 16][pose]
  }
  // Rotate the two-handed grip around the rear fist. Keep the blade outside
  // the atlas cell while raised so the tip is not cut off at the top.
  function overhead(c, img, angle) {
    const draw = () => c.drawImage(img, 960, 640, 320, 320, 0, 0, 160, 160)
    function weapon() {
      c.moveTo(0, 0)
      for (const [x, y] of [
        [160, 0],
        [160, 64],
        [70, 64],
        [58, 48],
        [51, 48],
        [29, 56],
        [0, 56],
      ])
        c.lineTo(x, y)
      c.closePath()
    }
    c.save()
    c.beginPath()
    c.rect(0, 0, 160, 160)
    weapon()
    c.clip('evenodd')
    draw()
    c.restore()
    c.save()
    // Bridge the far gauntlet to the leading fist with the armored sleeve from pose 10.
    const fx = 33 + 20 * Math.cos(angle) + 7 * Math.sin(angle)
    const fy = 51 + 20 * Math.sin(angle) - 7 * Math.cos(angle)
    c.translate(64, 66)
    c.rotate(Math.atan2(fy - 66, fx - 64))
    const reach = Math.hypot(fx - 64, fy - 66)
    c.beginPath()
    c.ellipse(reach / 2, 0, reach / 2, 4, 0, 0, Math.PI * 2)
    c.clip()
    c.drawImage(img, 731, 805, 37, 16, 0, -4, reach, 8)
    c.restore()
    c.save()
    c.translate(33, 51)
    c.rotate(angle)
    c.translate(-33, -51)
    c.beginPath()
    weapon()
    c.clip()
    draw()
    c.restore()
  }
  function draw(c, img, k, i, x, y, size, flip, swing) {
    if (k === 6) return NyxFrames.draw(c, img, i, x, y, size, flip)
    const atlas = CombatAtlas[k]
    const [sx, sy, w, h, px, py] = atlas.frames[i]
    const scale = size / atlas.height
    c.save()
    c.translate(x, y)
    if (flip) c.scale(-1, 1)
    if (k === 0 && i < 8) {
      SerenSword.carry(c, img, true, i, px, py, scale)
      c.restore()
      return
    }
    if (k === 0) img = SerenSword.fight(img)
    if (k === 0 && i === 11 && swing != null) {
      c.translate(-px * scale, -py * scale)
      c.scale(2 * scale, 2 * scale)
      overhead(c, img, swing)
    } else c.drawImage(img, sx, sy, w, h, -px * scale, -py * scale, w * scale, h * scale)
    c.restore()
  }
  return { draw, key, frame, strip }
})()
