// Coordinates in 35-unit actor space, measured from the foot pivot.
// Each line describes a blade edge, bow limb, focus or a pair of daggers.
const WeaponLight = (() => {
  const palette = ['#dcf8ff', '#278aff', '#b45aff', '#ff488e', '#cc1029', '#ffcd36', '#35f48a']
  function tint(level, time = 0) {
    if (level < 5) return null
    if (level <= 11) return palette[level - 5]
    if (level === 12) return '#54ffb0'
    const hue = time * 0.11 + 145
    return 'hsl(' + hue + ' 100% 63%)'
  }
  const idle = [
    [[6, -21, 23, -39]],
    [[6, -20, 16, -34]],
    [[7, -34, 15, -21, 8, -10]],
    [[-13, -24, -19, -13, -15, -8]],
    [[-10, -25, -14, -27]],
    [[-3, -14, -16, -3]],
    [
      [10, -16, 15, -10],
      [-4, -14, -11, -7],
    ],
    [[6, -20, 14, -30]],
    [[5, -15, 14, -19, 13, -24]],
    [[7, -18, 14, -27]],
    [[5, -16, 15, -25]],
    [[6, -16, 13, -29]],
    [[5, -15, 13, -31]],
    [[8, -27, 16, -24]],
  ]
  // Windup, strike, recovery. Heroes whose blades sweep across the torso need extra anchors.
  const poses = {
    0: [
      [7, -21, 23, -39],
      [6, -23, 21, -35],
      [7, -15, 26, -8],
      [6, -11, 27, -6],
      [6, -16, 24, -26],
      [5, -20, 22, -39],
    ],
    3: [
      [-13, -24, -18, -12],
      [-11, -31, -5, -36],
      [-14, -16, -23, -11],
    ],
    5: [
      [-5, -14, -18, -4],
      [4, -24, 16, -34],
      [-6, -13, -22, -2],
    ],
    6: [
      [7, -15, 15, -7],
      [6, -17, 17, -25],
      [6, -12, 21, -4],
    ],
    8: [
      [5, -15, 14, -21],
      [-3, -21, -14, -28],
      [8, -12, 19, -4],
    ],
    10: [
      [5, -16, 14, -24],
      [3, -24, 10, -34],
      [9, -10, 17, -4],
    ],
  }
  const mask = document.createElement('canvas')
  mask.width = mask.height = 240
  const g = mask.getContext('2d')
  function paint(c, u, type, i, size, draw, time, still, lift, level = 15) {
    if (level < 5) return
    const k = u.k,
      t = still ? 0.37 : time * 0.001 + u.id * 0.63
    const color = tint(level, t * 1000)
    const strength = [0.24, 0.56, 0.66, 0.77, 0.98, 1, 1.07, 1.13, 1.2, 1.3, 1.4][level - 5]
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.6)
    let paths = type === 'twin' ? NyxFrames.twinEdges[i] : idle[k]
    if (k === 0 && ((type === 'idle' && (!u.guard || lift)) || (type === 'fight' && i < 8)))
      paths = [SerenSword.edge(type === 'fight', i, lift)]
    if (type === 'fight' && i >= 8 && poses[k]) {
      const n = i % 8
      if (k === 0 && i >= 16)
        paths = [n >= 4 && n <= 6 ? [5, -14, 10, -1] : n === 7 ? [6, -16, 24, -25] : [5, -16, 5, -41]]
      else if (n > 0 && n < 7) paths = [poses[k][k === 0 ? [0, 0, 1, 1, 2, 3, 4, 5][n] : n <= 3 ? 1 : 2]]
    }
    if (type === 'ult' && k === 0)
      paths = [i < 2 || i >= 13 ? [5, -15, 24, -24] : i < 8 ? [5, -20, 5, -40] : [7, -16, 15, -3]]
    if (k === 2) {
      if (type === 'fight' && i < 8) paths = [[9, -25, 16, -14, 7, -5]]
      if ((type === 'ult' && i >= 5 && i <= 11) || (type === 'fight' && i >= 18 && i <= 21))
        paths = [[2, -37, 15, -32, 18, -21]]
    }
    if (k === 6 && type === 'ult' && i >= 9 && i <= 11)
      paths = [
        [-16, -28, 16, -10],
        [-16, -10, 16, -28],
      ]
    if (k === 5 && type === 'ult' && i >= 4 && i < 10) paths = [[-6, -30, -19, -35]]
    if (k === 10 && type === 'ult' && i >= 4 && i <= 9) paths = [[2, -22, -8, -36]]
    if (type === 'idle' && k === 11) paths = [[6, -16, 13 + i * 0.55, -29 - i * 0.7]]
    if (type === 'idle' && k === 4) paths = [[-10, -25, -14, -27 - i * 0.5]]
    c.save()
    c.scale(size / 35, size / 35)
    c.shadowBlur = 0
    c.filter = 'none'
    const alpha = c.globalAlpha * strength
    // Render the exact current pose to an alpha mask. The hot core never fills the air.
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, 240, 240)
    g.setTransform(4, 0, 0, 4, 120, 200)
    g.save()
    g.scale(35 / size, 35 / size)
    draw(g)
    g.restore()
    g.globalCompositeOperation = 'source-in'
    const axis = paths[0]
    const grad = g.createLinearGradient(axis[0],axis[1],axis.at(-2),axis.at(-1))
    const band = f => level >= 13 ? tint(level, t * 1000 + f * 2650) : color
    for (let stop = 0; stop <= 6; stop++) grad.addColorStop(stop/6,band(stop/6))
    g.strokeStyle = grad
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.lineWidth = k === 0 ? 5 : 6.5
    g.beginPath()
    for (const path of paths) {
      g.moveTo(path[0], path[1])
      for (let j = 2; j < path.length; j += 2) g.lineTo(path[j], path[j + 1])
    }
    g.stroke()
    g.globalCompositeOperation = 'source-over'
    // A pigment pass keeps red and blue distinct even over polished silver.
    c.globalAlpha = Math.min(0.56, alpha * (level === 9 ? 0.68 : 0.48))
    c.drawImage(mask, -30, -50, 60, 60)
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = alpha * (k === 0 ? 0.055 + 0.07 * pulse : 0.16 + 0.11 * pulse)
    c.drawImage(mask, -30, -50, 60, 60)
    for (const path of paths) {
      const point = (f) => {
        const v = f * (path.length / 2 - 1),
          j = Math.min(path.length - 4, Math.floor(v) * 2),
          r = v - j / 2
        return [path[j] + (path[j + 2] - path[j]) * r, path[j + 1] + (path[j + 3] - path[j + 1]) * r]
      }
      for (let j = 0; j < 5; j++) {
        const [x, y] = point((j + 1) / 5),
          r = 6.4 + pulse
        const halo = c.createRadialGradient(x, y, 0, x, y, r)
        halo.addColorStop(0, band((j + 1) / 5))
        halo.addColorStop(1, 'transparent')
        c.globalAlpha = alpha * (k === 0 ? 0.095 : 0.15)
        c.fillStyle = halo
        c.fillRect(x - r, y - r, r * 2, r * 2)
      }
      if (level >= 11) {
        c.save()
        c.globalAlpha = Math.min(1, alpha * (0.55 + pulse * 0.25))
        c.strokeStyle = level >= 13 ? '#eaffff' : '#c0ffdf'
        c.lineWidth = level >= 14 ? 0.42 : 0.24
        c.shadowColor = color
        c.shadowBlur = 6
        for (let bolt = 0; bolt < (level === 15 ? 2 : 1); bolt++) {
          c.beginPath()
          for (let step = 0; step <= 12; step++) {
            const [x,y] = point(step / 12)
            const noise = Math.floor(t * 12) + step * 35.73 + bolt * 13
            const span = Math.sin(Math.PI * step / 12) * (1.1 + (level - 11) * 0.39)
            c.lineTo(x + Math.sin(noise) * span, y + Math.cos(noise * 0.8) * span)
          }
          c.stroke()
        }
        c.restore()
      }
      for (let j = 0; j < level - 2; j++) {
        const f = (t * 0.93 + j * 0.347) % 1
        const [x, y] = point(j === 0 ? f : j === 1 ? 1 : (j * 0.731) % 1)
        const r = j < 2 ? 1.6 + 2.7 * Math.sin(f * Math.PI) ** 6 : 0.42 + 0.43 * Math.sin(f * Math.PI)
        c.save()
        c.translate(x + (j < 2 ? 0 : Math.sin(j * 13 + t * 2) * 4), y - (j < 2 ? 0 : f * 8))
        c.rotate(t * 0.58 + j)
        c.globalAlpha = Math.min(1, alpha * Math.sin(f * Math.PI))
        c.fillStyle = j < 2 ? '#fffef4' : band(j / (level - 2))
        c.beginPath()
        for (let v = 0; v < 8; v++) {
          const l = v % 2 ? r * 0.2 : r
          c.lineTo(l * Math.cos((v * Math.PI) / 4), l * Math.sin((v * Math.PI) / 4))
        }
        c.fill()
        c.restore()
      }
    }
    c.restore()
  }
  return { paint, tint }
})()
