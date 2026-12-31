// Fire as pictures: burning ground, Kael's Thousand Suns and Ignis's Phoenix Storm. The fire sheets come from
// wiki/tools/bake-fire.py. The phoenix sheet is eight wing beats followed by eight poses of its strike.
const Blaze = (() => {
  const pi = Math.PI,
    tau = pi * 2
  // columns, frame width and height, frames, the scale they are kept at
  const sheets = { flame: [8, 180, 210, 24, 0.7], blast: [5, 288, 288, 20, 1], sun: [4, 384, 384, 16, 1], 'phoenix-fly': [4, 520, 470, 16, 1] }
  // The same frames for things a few pixels wide.
  const tiny = { blast: 0.42, sun: 0.25 }
  // The visible face fills this much of a sun frame, measured as a radius. The rest is corona.
  const FACE = 0.32
  function create({ c, art, rand, coord, glow, ellipse, poly, arrow, still, now, top }) {
    const { span, mix, clamp } = Motion
    // Every frame gets a small canvas of its own. Safari pays for the whole sheet each time a
    // piece is copied out of a picture, and a burning field copies hundreds.
    const cut = {}
    // A picture that never changes again. A bitmap copies faster than a canvas, where there is one.
    function picture(width, height, paint) {
      const image = window.OffscreenCanvas?.prototype.transferToImageBitmap ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height })
      const g = image.getContext('2d')
      g.imageSmoothingQuality = 'high'
      paint(g)
      return image.transferToImageBitmap ? image.transferToImageBitmap() : image
    }
    // Unpack each file once; reading a piece straight from a picture can unpack it again every time.
    const open = {}
    const whole = (key) => (open[key] ||= picture(art[key].width, art[key].height, (g) => g.drawImage(art[key], 0, 0)))
    function piece(key, i, small = false) {
      const [cols, fw, fh, n, full] = sheets[key], keep = small ? tiny[key] : full, name = small ? key + '.' : key
      i = ((Math.floor(i) % n) + n) % n
      if (art[key].width < fw) return null
      const wide = Math.round(fw * keep), high = Math.round(fh * keep)
      return ((cut[name] ||= [])[i] ||= picture(wide, high, (g) => g.drawImage(whole(key), (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh, 0, 0, wide, high)))
    }
    function frame(key, i, x, y, w, h, small) {
      const image = piece(key, i, small)
      if (image) c.drawImage(image, x, y, w, h)
    }
    function explosion(x, y, size, v, flip = false) {
      if (v < 0 || v >= 1) return
      c.save()
      c.translate(x, y)
      if (flip) c.scale(-1, 1)
      frame('blast', v * 20, -size / 2, -size * 0.93, size, size, size < 150)
      c.restore()
    }
    // The light around a falling ember, painted once.
    let halo
    function shine(x, y, r) {
      halo ||= picture(96, 96, (g) => {
        const light = g.createRadialGradient(48, 48, 0, 48, 48, 48)
        light.addColorStop(0, 'rgba(255,122,30,.8)')
        light.addColorStop(1, 'rgba(255,122,30,0)')
        g.fillStyle = light
        g.fillRect(0, 0, 96, 96)
      })
      c.save()
      c.globalCompositeOperation = 'lighter'
      c.drawImage(halo, x - r, y - r, 2 * r, 2 * r)
      c.restore()
    }
    // Two frames melt together, or the slow surface would visibly step.
    function sun(x, y, r, time) {
      const size = r / FACE, i = Math.floor(time)
      c.save()
      frame('sun', i, x - size / 2, y - size / 2, size, size)
      c.globalAlpha *= time - i
      frame('sun', i + 1, x - size / 2, y - size / 2, size, size)
      c.restore()
    }

    // ── Burning ground ──
    let scorched
    function scorch() {
      const image = document.createElement('canvas')
      image.width = 300
      image.height = 150
      const g = image.getContext('2d')
      g.scale(2, 1)
      for (let i = 0; i < 90; i++) {
        const q = i * 2.4, d = 52 * Math.sqrt(rand(i + 3)), r = 9 + 15 * rand(i + 9)
        const x = 75 + Math.cos(q) * d, y = 75 + Math.sin(q) * d
        const soot = g.createRadialGradient(x, y, 0, x, y, r)
        soot.addColorStop(0, 'rgba(12,7,5,.34)')
        soot.addColorStop(1, 'rgba(12,7,5,0)')
        g.fillStyle = soot
        g.fillRect(x - r, y - r, 2 * r, 2 * r)
      }
      return image
    }
    // Embers in the cracks, the same on every visit to a tile.
    function cracks(p, beat) {
      c.save()
      c.scale(1, 0.46)
      c.beginPath()
      for (let i = 0; i < 7; i++) {
        let q = (i / 7) * tau + rand(p + i) * 0.7, x = Math.cos(q) * 9, y = Math.sin(q) * 9
        c.moveTo(x, y)
        for (let j = 0; j < 3; j++) {
          q += (rand(p * 3 + i * 5 + j) - 0.5) * 1.3
          x += Math.cos(q) * 15
          y += Math.sin(q) * 15
          c.lineTo(x, y)
        }
      }
      c.strokeStyle = 'rgba(255,72,10,' + 0.55 * beat + ')'
      c.lineWidth = 5
      c.stroke()
      c.strokeStyle = 'rgba(255,214,120,' + 0.9 * beat + ')'
      c.lineWidth = 1.6
      c.stroke()
      c.restore()
    }
    // Seats of fire around the tile: place, width, height. The near ones burn in front of whoever stands there.
    const far = [[-4, -13, 66, 74], [-33, -3, 62, 82], [30, -4, 66, 96], [2, 3, 74, 78]],
      near = [[-21, 15, 50, 46], [22, 14, 54, 52], [1, 23, 46, 38]]
    // All the seats of one tile in a single picture per frame: seven copies each would be too many on an iPad.
    const beds = { far: [], near: [] }, W = 168, H = 148, FOOT = 112
    function made(key, i) {
      if (art.flame.width < 180) return null
      i = ((Math.floor(i) % 24) + 24) % 24
      return (beds[key][i] ||= picture(W * 1.5, H * 1.5, (g) => {
        g.scale(1.5, 1.5)
        const from = key === 'far' ? 0 : 4
        for (const [j, [fx, fy, fw, fh]] of (key === 'far' ? far : near).entries()) {
          const n = (i + (j + from) * 7) % 24
          g.save()
          g.translate(W / 2 + fx, FOOT + fy)
          if ((j + from) % 2) g.scale(-1, 1)
          g.drawImage(whole('flame'), (n % 8) * 180, Math.floor(n / 8) * 210, 180, 210, -fw / 2, -fh * 0.93, fw, fh)
          g.restore()
        }
      }))
    }
    function bed(key, i, wide, tall, flip) {
      const image = made(key, i)
      if (!image) return
      c.save()
      c.scale(flip ? -wide : wide, tall)
      c.drawImage(image, -W / 2, -FOOT, W, H)
      c.restore()
    }
    // One picture on each quiet frame, so nothing has to be cut in the middle of a blow.
    const queue = []
    let queued = false
    function prepare(ready) {
      if (!queued) {
        queued = true
        for (let i = 0; i < 24; i++) queue.push(['flame', i], ['far', i], ['near', i])
        for (let i = 0; i < 20; i++) queue.push(['blast', i], ['blast', i, true])
        for (let i = 0; i < 16; i++) queue.push(['sun', i], ['sun', i, true])
        for (let i = 0; i < 16; i++) queue.push(['phoenix-fly', i])
      }
      // Skip what this battle never loads; asking for it would fetch it.
      const at = queue.findIndex(([key]) => ready(key in beds ? 'flame' : key)), next = queue[at]
      // The unpacked sheets are large. Let them go once everything wanted has been cut.
      if (!next) for (const key in open) delete open[key]
      else if (next[0] in beds ? made(...next) : piece(...next)) queue.splice(at, 1)
    }
    // Drawn twice: the ground and the tall fire behind whoever stands there, then low flames at their feet.
    function ground(p, x, y, left, front) {
      const time = still() ? 0 : now() / 1000,
        size = left > 1 ? 1 : 0.74,
        i = time * 19 + rand(p) * 24,
        // Neighbours differ in pace, build and side, so a field never burns in step.
        wide = 0.94 + 0.14 * rand(p + 3),
        tall = 0.86 + 0.3 * rand(p + 5) + 0.05 * Math.sin(time * 2.3 + p),
        beat = 0.72 + 0.28 * Math.sin(time * 7 + p) * Math.sin(time * 4.3 + p * 2)
      c.save()
      c.translate(x, y)
      if (front) {
        bed('near', i, size * wide, size * tall, p % 2 === 1)
        c.restore()
        return
      }
      c.drawImage((scorched ||= scorch()), -66, -33, 132, 66)
      cracks(p, beat)
      c.save()
      c.scale(1, 0.62)
      glow(0, -14, 104 * size, '#ff5a14', 0.5 * beat)
      c.restore()
      // Dark smoke leans away above the flames.
      if (!still())
        for (let j = 0; j < 2; j++) {
          const v = (time * 0.34 + j * 0.5 + rand(p + 7)) % 1
          c.save()
          c.globalAlpha *= 0.34 * Math.sin(pi * v) * size
          const s = 46 + 50 * v
          frame('blast', 12 + j, (j ? 14 : -12) + 16 * v - s / 2, -52 - 62 * v - s * 0.7, s, s)
          c.restore()
        }
      bed('far', i, size * wide, size * tall, p % 2 === 1)
      c.globalCompositeOperation = 'lighter'
      for (let j = 0; j < (still() ? 0 : 6); j++) {
        const v = (time * (0.42 + 0.3 * rand(j + p)) + rand(j * 5 + p)) % 1, r = 1.7 * (1 - v) + 0.4
        ellipse((rand(j + p * 2) - 0.5) * 78 + 12 * Math.sin(v * 7 + j), -14 - 112 * v, r, r * 1.5, j % 2 ? '#ffd27a' : '#ff7a28')
      }
      c.restore()
    }

    // ── Kael ── Seven arrows light a sun. It feeds on them, caves in, and comes down as a thousand.
    const { travel, collapse, burst } = Ultimate.suns
    const aims = (a) => (Array.isArray(a.first) ? [...a.first, a.target] : [a.target]).map(coord)
    function place(a) {
      const all = aims(a),
        [x, y] = [0, 1].map((i) => all.reduce((n, p) => n + p[i], 0) / all.length)
      c.save()
      c.translate(x, y)
      const f = Math.min(1, Math.max(0.5, top() / 590))
      c.restore()
      return { all, x, y: y - 385 * f, f }
    }
    const fed = (fly) => Ultimate.volley.reduce((n, s) => n + span(fly, s + travel, s + travel + 0.06), 0) / Ultimate.volley.length
    function back(a, shade) {
      const { wind, fly, after } = Spectacle.phases(a),
        { x, y, f, all } = place(a),
        time = still() ? 3 : (a.elapsed ?? 0) / 78
      const lit = fed(fly), gone = fly >= burst
      // The sky darkens while he draws, and only the new sun gives it back its light.
      const dusk = span(wind, 0.25, 0.9) * (1 - span(after, 0.35, 0.95))
      c.save()
      c.globalAlpha = dusk
      shade('#120407', 0.66)
      c.restore()
      c.save()
      c.globalCompositeOperation = 'lighter'
      const heat = gone ? 1 - span(fly, burst, 0.86) : lit
      if (heat) glow(x, y, 760 * f, '#ff4d0a', 0.62 * heat)
      // The ground under every mark begins to smoulder long before anything lands.
      const warm = span(fly, 0.24, 0.9) * (1 - span(after, 0.1, 0.7))
      for (const [px, py] of all) {
        c.save()
        c.translate(px, py)
        c.scale(1, 0.5)
        glow(0, 0, 120, '#ff3d08', 0.9 * warm)
        glow(0, 0, 52, '#ffb04a', 0.7 * warm)
        c.restore()
      }
      c.restore()
      if (!lit || gone) return
      const fall = span(fly, collapse, burst),
        shake = still() ? 0 : 5 * fall * f,
        // Every arrow that arrives makes it jump.
        jolt = Ultimate.volley.reduce((n, s) => n + Math.sin(pi * clamp((fly - s - travel) / 0.07)), 0),
        r = 158 * f * (0.14 + 0.86 * lit) * (1 + 0.07 * jolt) * (1 - 0.74 * fall ** 2.2),
        ox = x + shake * Math.sin(time * 9), oy = y + shake * Math.cos(time * 11)
      c.save()
      // Matter streams back in while it caves in on itself.
      if (fall) {
        c.globalCompositeOperation = 'lighter'
        c.lineCap = 'round'
        for (let i = 0; i < 46; i++) {
          const v = clamp(fall * 1.5 - rand(i + 4) * 0.5)
          if (!v || v === 1) continue
          const q = i * 2.4 + v * 1.1, d = (1 - v) * (190 + 230 * rand(i)) * f + r * 0.7, l = 26 + 60 * v
          c.globalAlpha = Math.sin(pi * v)
          poly([[ox + Math.cos(q) * d, oy + Math.sin(q) * d], [ox + Math.cos(q - 0.06) * (d + l), oy + Math.sin(q - 0.06) * (d + l)]], null, i % 3 ? '#ff8a2c' : '#ffe6a6', 1 + 2.4 * rand(i + 8), false)
        }
        c.globalAlpha = 1
        c.globalCompositeOperation = 'source-over'
      }
      c.globalAlpha = span(fly, travel, travel + 0.03)
      sun(ox, oy, r, time)
      c.globalCompositeOperation = 'lighter'
      glow(ox, oy, r * 2.5, '#ff7a1e', 0.5)
      glow(ox, oy, r * 1.35, '#fff0c0', 0.12 + 0.88 * fall)
      c.restore()
    }
    function front(a) {
      const { fly, after } = Spectacle.phases(a),
        { x, y, f, all } = place(a),
        [sx, sy] = coord(a.from),
        dir = coord(a.target)[0] < sx ? -1 : 1,
        bx = sx + dir * 51, by = sy - 91 - Ultimate.lift(a),
        time = still() ? 3 : (a.elapsed ?? 0) / 78
      c.save()
      if (!fly) glow(bx, by, 57, '#ff9526', span(a.t, a.release * 0.63, a.release))
      // The volley bends upward and meets at one point.
      for (const [i, start] of Ultimate.volley.entries()) {
        const v = (fly - start) / travel
        if (v <= 0 || v >= 1.35) continue
        if (v >= 1) {
          const q = (v - 1) / 0.35
          c.save()
          c.globalCompositeOperation = 'lighter'
          c.globalAlpha = 1 - q
          glow(x, y, (70 + 90 * q) * f, '#ffd27a', 1)
          ellipse(x, y, (30 + 210 * q) * f, (30 + 210 * q) * f, null, '#ffb24a', 5 * (1 - q) + 0.5)
          c.restore()
          continue
        }
        const e = v ** 0.85, cx = mix(bx, x, 0.32), cy = Math.min(by, y) - 40 + (i - 3) * 26,
          px = (1 - e) ** 2 * bx + 2 * e * (1 - e) * cx + e * e * x, py = (1 - e) ** 2 * by + 2 * e * (1 - e) * cy + e * e * y,
          vx = (1 - e) * (cx - bx) + e * (x - cx), vy = (1 - e) * (cy - by) + e * (y - cy)
        glow(bx, by, 48, '#ffad33', Math.max(0, 1 - v * 4))
        arrow(px, py, Math.atan2(vx, -vy), (i === 6 ? 1.08 : 0.84) * (1 - 0.35 * e), 71 + i)
      }
      // It bursts: a white flash, a ring across the sky, and the shell of fire flying apart.
      const b = (fly - burst) / 0.36
      if (b > 0 && b < 1) {
        // No ground up here, so the shell is a fireball and its reflection, at a slant.
        for (const turn of [0.35, 0.35 + pi]) {
          c.save()
          c.translate(x, y)
          c.rotate(turn)
          explosion(0, 34 * f, 640 * f, b * 0.86 + 0.1, turn > pi)
          c.restore()
        }
        c.save()
        c.globalCompositeOperation = 'lighter'
        glow(x, y, 540 * f, '#ffe2a0', (1 - b) ** 2)
        const wave = 1 - (1 - b) ** 2.4
        c.globalAlpha = (1 - b) ** 1.4
        ellipse(x, y, 620 * wave * f, 260 * wave * f, null, '#fff0c4', 12 * (1 - b) + 1)
        c.restore()
        if (b < 0.16) shadeWhite(0.5 * (1 - b / 0.16))
      }
      // The thousand: each is a small sun with a tail. The last and largest land with the blow.
      const count = still() ? 12 : 44
      for (let i = 0; i < count + all.length; i++) {
        const last = i >= count,
          [tx, ty] = all[i % all.length], q = rand(i + 17) * tau, d = last ? 0 : 92 * Math.sqrt(rand(i + 51)),
          ex = tx + Math.cos(q) * d, ey = ty + Math.sin(q) * d * 0.5,
          land = last ? 1 : 0.74 + 0.25 * rand(i + 33), v = (fly - burst) / (land - burst)
        if (v <= 0) continue
        const past = fly + after * 0.6 - land
        if (v < 1) {
          const cx = x + Math.cos(q * 1.7) * (190 + 260 * rand(i + 5)) * f, cy = y - (40 + 190 * rand(i + 9)) * f,
            e = v ** 1.35, px = (1 - e) ** 2 * x + 2 * e * (1 - e) * cx + e * e * ex, py = (1 - e) ** 2 * y + 2 * e * (1 - e) * cy + e * e * ey,
            vx = (1 - e) * (cx - x) + e * (ex - cx), vy = (1 - e) * (cy - y) + e * (ey - cy),
            r = last ? 25 : 6 + 7 * rand(i + 70)
          c.save()
          c.translate(px, py)
          c.rotate(Math.atan2(-vx, vy))
          frame('flame', time * 1.6 + i * 5, -r * 2.1, -r * 9.4, r * 4.2, r * 10.2)
          c.restore()
          shine(px, py, r * 3.4)
          const size = r / FACE
          frame('sun', time + i, px - size / 2, py - size / 2, size, size, true)
        } else if (!last && past < 0.2) explosion(ex, ey + 6, 84 + 50 * rand(i + 2), past / 0.2, i % 2 === 0)
      }
      // The blow itself.
      if (after)
        for (const [i, [tx, ty]] of all.entries()) {
          const v = clamp((after - i * 0.035) / 0.86)
          if (!v || v === 1) continue
          c.save()
          c.globalCompositeOperation = 'lighter'
          glow(tx, ty - 40, 330, '#ff8a2a', 0.9 * (1 - span(v, 0, 0.55)))
          const wave = 1 - (1 - clamp(v / 0.5)) ** 2.6
          c.globalAlpha = 1 - clamp(v / 0.5)
          ellipse(tx, ty, 270 * wave, 128 * wave, null, '#ffd89a', 11 * (1 - wave) + 1)
          c.restore()
          explosion(tx - 46, ty - 12, 250, v * 1.15 - 0.1, true)
          explosion(tx + 50, ty - 6, 230, v * 1.2 - 0.16)
          explosion(tx, ty + 24, 372, v)
          c.save()
          c.globalCompositeOperation = 'lighter'
          // Glowing stones thrown clear of the fire, falling back in arcs.
          for (let j = 0; j < (still() ? 0 : 22); j++) {
            const q = j * 2.4 + i, far = (70 + 190 * rand(j + i * 7)) * v, up = (170 + 330 * rand(j + 70)) * v * (1 - v * 1.05) * 1.6, r = (1 - v) * (1.5 + 2.6 * rand(j)) + 0.4
            ellipse(tx + Math.cos(q) * far, ty + Math.sin(q) * far * 0.5 - Math.max(0, up), r, r, j % 3 ? '#ff7a2c' : '#ffe08c')
          }
          c.restore()
        }
      c.restore()
    }
    function shadeWhite(alpha) {
      if (still()) return
      c.save()
      c.globalAlpha = alpha
      c.fillStyle = '#fff3d6'
      c.fillRect(-3000, -3000, 7600, 6900)
      c.restore()
    }
    // ── Ignis ── The phoenix bursts from a knot of fire above him, climbs on its own wings, folds and strikes.
    // Where it is while the skill is in flight: a climb to the top of the sky, then the fall on the target.
    function course(a) {
      const [sx, sy] = coord(a.from), [tx, ty] = coord(a.target), dir = tx < sx ? -1 : 1,
        f = Math.min(1, Math.max(0.6, top() / 590)),
        born = [sx, sy - 250 * f],
        apex = [Math.max(230, Math.min(1370, mix(sx, tx, 0.5) - dir * 330 * f)), Math.max(150, Math.min(sy, ty) - 370 * f)],
        strike = [tx - dir * 40 * f, ty - 125 * f]
      const bend = (p, q, r, e) => [0, 1].map((i) => (1 - e) ** 2 * p[i] + 2 * e * (1 - e) * q[i] + e * e * r[i])
      const point = (v) => {
        v = clamp(v)
        if (v < 0.52) {
          const e = v / 0.52
          return bend(born, [born[0] - dir * 250 * f, born[1] + 40 * f], apex, e * e * (1.9 - 0.9 * e))
        }
        const e = ((v - 0.52) / 0.48) ** 1.7
        return bend(apex, [mix(apex[0], strike[0], 0.55), apex[1] - 40 * f], strike, e)
      }
      return { sx, sy, tx, ty, dir, f, born, strike, point }
    }
    // One pose of the bird, its chest at (x, y). It is drawn facing right and mirrored for the other way.
    function bird(i, x, y, size, dir, tilt = 0, alpha = 1) {
      const image = piece('phoenix-fly', i)
      if (!image || alpha <= 0) return
      c.save()
      c.translate(x, y)
      c.scale(dir * size, size)
      c.rotate(tilt)
      c.globalAlpha *= alpha
      glow(0, 0, 210, '#ff5a14', 0.42)
      c.drawImage(image, -330, -245, 520, 470)
      c.restore()
    }
    const beat = (time) => (still() ? 2 : Math.floor(time * 17) % 8)
    function stormBack(a, shade) {
      const { wind, fly, after } = Spectacle.phases(a), { sx, sy, tx, ty, f, born } = course(a),
        alpha = span(wind, 0.1, 0.5) * (1 - span(after, 0.55, 1)), time = still() ? 0 : (a.elapsed ?? 0) / 1000
      if (!alpha) return
      c.save()
      c.globalAlpha = alpha
      shade('#1c0503', 0.66)
      c.restore()
      c.save()
      // Heat spreads under everyone the storm will reach, and a great seal turns there.
      c.translate(tx, ty)
      c.scale(1, 0.5)
      glow(0, 0, 270, '#ff4a10', 0.8 * alpha * span(wind, 0.5, 1))
      c.globalAlpha *= alpha * (1 - span(after, 0, 0.2))
      c.rotate(time * 0.9)
      for (const [r, w] of [[205, 3], [172, 1.5]]) ellipse(0, 0, r * span(wind, 0.35, 1), r * span(wind, 0.35, 1), null, '#ffb14a', w)
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12)
        poly([[172, -5], [192, 0], [172, 5], [158, 0]], '#ff8a2c')
      }
      c.restore()
      // Fire winds up from his feet into one knot overhead.
      const gather = span(wind, 0.05, 0.55), spent = span(wind, 0.55, 0.72)
      if (gather && spent < 1 && !fly) {
        c.save()
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 26; i++) {
          const v = (time * 0.9 + rand(i + 3)) % 1, q = i * 2.4 + v * 6 + time * 2,
            r = (1 - v) * 130 * f + 14
          c.globalAlpha = gather * (1 - spent) * Math.sin(pi * v)
          frame('flame', time * 18 + i, sx + Math.cos(q) * r - 22, mix(sy, born[1], v) + Math.sin(q) * r * 0.34 - 44, 44, 52)
        }
        c.globalAlpha = gather * (1 - spent)
        glow(born[0], born[1], 150 * gather * f, '#ff8a2a', 1)
        glow(born[0], born[1], 60 * gather * f, '#fff0c0', 1)
        c.restore()
      }
    }
    // A wake of flames hung along the path just flown, pointing back the way it came.
    function wake(point, v, size, time, reach) {
      for (let i = 9; i >= 1; i--) {
        const past = v - i * reach
        if (past <= 0) continue
        const [x, y] = point(past), [nx, ny] = point(past + 0.02), r = (26 - i * 2) * size
        c.save()
        c.translate(x + (rand(i + 2) - 0.5) * 16, y + (rand(i + 9) - 0.5) * 16)
        c.rotate(Math.atan2(-(nx - x), ny - y))
        c.globalAlpha *= 1 - i / 11
        frame('flame', time * 22 + i * 3, -r * 1.6, -r * 4.6, r * 3.2, r * 5.2)
        c.restore()
      }
    }
    function stormFront(a) {
      const { wind, fly, after } = Spectacle.phases(a), { sx, sy, tx, ty, dir, f, born, strike, point } = course(a),
        time = still() ? 0 : (a.elapsed ?? 0) / 1000, size = 1.22 * f
      c.save()
      if (!fly) {
        // It bursts out of the knot, beats its wings twice and screams.
        const birth = (wind - 0.55) / 0.3
        if (birth > 0 && birth < 1) explosion(born[0], born[1] + 120 * f, 340 * f, birth)
        const grow = span(wind, 0.56, 0.74), scream = wind > 0.84
        if (grow) bird(scream ? 8 : beat(time), born[0], born[1] + (scream ? 0 : Math.sin(time * 14) * 9), size * (0.3 + 0.7 * grow), dir, 0, span(wind, 0.56, 0.63))
        if (scream) {
          const v = span(wind, 0.84, 1)
          c.globalAlpha = 1 - v
          for (const k of [1, 0.6]) ellipse(born[0] + dir * 40 * f, born[1] - 50 * f, 330 * v * k * f, 210 * v * k * f, null, '#ffd89a', 9 * (1 - v) + 1)
        }
      } else if (!after) {
        const [x, y] = point(fly), [px, py] = point(fly - 0.015), [nx, ny] = point(fly + 0.015)
        wake(point, fly, size * (fly > 0.72 ? 1.25 : 0.85), time, fly > 0.62 ? 0.022 : 0.036)
        // Climbing it flaps; then it tips over, folds its wings, becomes a comet and throws its talons out.
        const pose = fly < 0.5 ? beat(time) : fly < 0.58 ? 9 : fly < 0.7 ? 10 : fly < 0.9 ? 11 : 12
        const lean = pose < 8 ? [-0.1, 0.12] : pose === 9 ? [0.1, 0.2] : pose === 10 ? [0.34, 0.45] : pose === 11 ? [0.64, 0.45] : [0.3, 0.2]
        // The bird faces the way it flies on the way down; on the climb it keeps looking at its prey.
        const slope = Math.atan2(ny - py, Math.abs(nx - px) || 0.01),
          tilt = pose < 8 ? clamp((slope + 0.5) / 1) * lean[1] * 2 - lean[1] : Math.max(-lean[1], Math.min(lean[1], slope - lean[0]))
        bird(pose, x, y + (pose < 8 ? Math.sin(time * 17 * tau / 8) * 12 : 0), size, dir, tilt)
      } else {
        const grow = 1 - (1 - after) ** 3, fade = 1 - span(after, 0.5, 1)
        c.save()
        c.translate(tx, ty)
        c.globalCompositeOperation = 'lighter'
        glow(0, -50, 430, '#ff7a22', 0.85 * (1 - span(after, 0, 0.6)))
        c.scale(1, 0.5)
        c.globalAlpha *= 1 - span(after, 0.05, 0.36)
        ellipse(0, 0, 320 * grow, 320 * grow, null, '#ffe6a0', 14 * (1 - after))
        c.restore()
        // A wall of flame races outward across the whole circle and settles into the burning ground.
        for (let ring = 0; ring < 2; ring++) {
          const v = clamp((after - ring * 0.09) / 0.5)
          if (!v || v === 1) continue
          const reach = (ring ? 150 : 245) * (1 - (1 - v) ** 2.4), tall = (ring ? 120 : 165) * Math.sin(pi * clamp(v * 0.85 + 0.15))
          for (let i = 0; i < 18; i++) {
            const q = (i / 18) * tau + ring * 0.17, x = tx + Math.cos(q) * reach, y = ty + Math.sin(q) * reach * 0.5
            c.save()
            c.globalAlpha *= 1 - span(v, 0.55, 1)
            frame('flame', time * 20 + i * 5, x - tall * 0.43, y - tall * 0.9, tall * 0.86, tall)
            c.restore()
          }
        }
        for (const [dx, dy, s, late] of [[0, 26, 430, 0], [-92, -6, 250, 0.05], [98, 8, 260, 0.09]])
          explosion(tx + dx, ty + dy, s, (after - late) / 0.55, dx < 0)
        if (after < 0.16) {
          // The blow: talons first.
          bird(13, strike[0] + dir * 14, strike[1] + 30 * span(after, 0, 0.16), size * 1.08, dir, 0, 1)
          if (after < 0.05) shadeWhite(0.55 * (1 - after / 0.05))
        } else {
          // Then it beats down hard, rises out of its own fire and is gone.
          const up = span(after, 0.16, 0.95), y = strike[1] - 300 * f * up ** 1.4, x = strike[0] + dir * 90 * f * up
          const pose = after < 0.34 ? 14 : after < 0.52 ? 15 : beat(time)
          bird(pose, x, y, size * (1.08 + 0.12 * up), dir, -0.12 * up, 1 - span(after, 0.68, 0.95))
        }
        // Feathers of light drift down after it.
        c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < (still() ? 14 : 56); i++) {
          const v = clamp(after * 1.25 - rand(i) * 0.35)
          if (!v) continue
          const x = tx + (rand(i + 4) - 0.5) * 520 * Math.sqrt(v) + Math.sin(v * 9 + i) * 14,
            y = ty - 40 - 300 * f * rand(i + 9) * Math.sin(pi * Math.min(1, v * 0.8)) + 60 * v * v
          c.globalAlpha = fade
          ellipse(x, y, 3.2 * (1 - v) + 0.5, 7 * (1 - v) + 0.6, i % 3 ? '#ff9a3a' : '#ffeaa8')
        }
      }
      c.restore()
    }
    return { ground, back, front, prepare, stormBack, stormFront }
  }
  return { create }
})()
