// Equipment rig in half-resolution pose coordinates: guard, tip, grip length.
const SerenSword = (() => {
  const rest = [104, 69, 157, 4, 59, 62, 111]
  const ult = [
    [77, 111, 156, 122, 47],
    [91, 99, 155, 65, 41],
    [96, 85, 135, 17, 43],
    [85, 77, 83, 3, 44],
    [79, 62, 79, -11, 44],
    [83, 47, 83, -25, 43],
    [82, 36, 81, -35, 44],
    [85, 23, 86, -49, 42],
    [91, 13, 41, -40, 36],
    [104, 38, 38, 2, 34],
    [108, 98, 121, 164, 41],
    [105, 100, 124, 165, 43],
    [104, 101, 127, 169, 42],
    [91, 105, 155, 79, 43],
    [90, 94, 155, 61, 41],
    [90, 94, 155, 56, 41],
  ]
  const fight = [
    ...Array.from({ length: 8 }, () => [104, 75, 158, 6, 58, 56, 108]),
    [98, 80, 154, 6, 52],
    [97, 79, 150, 12, 49],
    [82, 60, 145, 1, 43],
    [69, 42, 156, 14, 53],
    [81, 88, 159, 114, 53],
    [85, 115, 160, 131, 52],
    [88, 88, 156, 37, 49],
    [98, 78, 155, 6, 49],
    ...[1, 3, 4, 6, 10, 11, 12, 15].map((i) => ult[i]),
  ]
  let cache = new WeakMap()
  let selected = 0
  const colors = ['#ffbd36', '#ff531e', '#67edff', '#9690ff', '#fc47b7']
  const blades = new Image(),
    armor = new Image()
  blades.src = 'art/seren-blades.webp'
  armor.src = 'art/seren-armor.webp'
  const ready = Promise.all([blades.decode(), armor.decode()])
  const centers = [257, 573, 887, 1202, 1521]
  // Shoulder pivot and lean, independently aligned to the 160-unit pose cells.
  const idleShoulder = [62, 71, 0]
  const leap = [
    [45, 96, 0],
    [57, 94, 6],
    [61, 91, 4],
    [61, 89, 0],
    [59, 87, 0],
    [64, 80, 5],
    [72, 80, 8],
    [72, 66, 5],
    [82, 56, 16],
    [86, 69, 22],
    [69, 94, 14],
    [70, 94, 14],
    [70, 94, 14],
    [61, 91, 8],
    [55, 88, 7],
    [54, 91, 7],
  ]
  const running = [
    [61, 84, 28],
    [63, 83, 28],
    [64, 81, 28],
    [64, 85, 28],
    [62, 86, 28],
    [62, 81, 28],
    [63, 83, 28],
    [63, 84, 28],
    [51, 88, 4],
    [51, 87, 6],
    [48, 86, 4],
    [66, 82, -16],
    [42, 72, -9],
    [50, 89, 25],
    [48, 85, 12],
    [50, 88, 6],
    ...[1, 3, 4, 6, 10, 11, 12, 15].map((i) => leap[i]),
  ]
  let outfit = 0
  function dress(c, pose) {
    const [x, y, angle] = pose
    const part = (row, dx, dy, w, h) => {
      const sy = [0, 394, 811][row]
      c.drawImage(armor, (outfit - 1) * 418, sy, 418, [391, 414, 443][row], dx, dy, w, h)
    }
    c.save()
    c.translate(x, y)
    c.rotate((angle * Math.PI) / 180)
    part(2, -17, 20, 41, 26)
    part(1, -6, -4, 28, 32)
    part(0, -19, -16, 31, 30)
    c.restore()
  }
  function equip(i, suit = outfit) {
    if (!Number.isInteger(i) || !colors[i]) return
    suit = [1, 2, 3].includes(suit) ? suit : 0
    if (i === selected && suit === outfit) return
    selected = i
    outfit = suit
    cache = new WeakMap()
    bodies = new WeakMap()
  }
  function drawBlade(c, len, id) {
    const w = Math.min(46, len * 0.55)
    c.drawImage(blades, centers[id] - 153, 0, 306, 560, -w / 2, -len, w, len + 10)
  }
  // Raised blades extend up to 98 source pixels beyond the pose cell.
  // Render in actor space, outside the atlas clip, using the same foot pivot.
  function raisedBlade(c, i, px, py, scale) {
    if (i < 4 || i > 8) return
    const [x, y, a, b] = ult[i]
    c.save()
    c.translate((2 * x - px) * scale, (2 * y - py) * scale)
    c.scale(2 * scale, 2 * scale)
    c.rotate(Math.atan2(b - y, a - x) + Math.PI / 2)
    drawBlade(c, Math.hypot(a - x, b - y), selected)
    c.restore()
  }
  function equipped(img, poses) {
    if (cache.has(img)) return cache.get(img)
    if (!img.complete || !img.naturalWidth || !blades.naturalWidth || !armor.naturalWidth) return img
    const sheet = document.createElement('canvas')
    sheet.dataset.atlas = img.src
    sheet.width = img.width
    sheet.height = img.height
    const c = sheet.getContext('2d')
    c.imageSmoothingQuality = 'high'
    c.drawImage(img, 0, 0)
    poses.forEach(([x, y, a, b, h, gx, gy], i) => {
      const left = (i % 4) * 320,
        top = Math.floor(i / 4) * 320
      c.save()
      c.translate(left, top)
      c.beginPath()
      c.rect(0, 0, 320, 320)
      c.clip()
      c.scale(2, 2)
      const raised = poses === ult && i >= 4 && i <= 8
      if (raised) {
        // Feather the old light trail where it met the sheet boundary.
        c.save()
        const fade = c.createLinearGradient(0, 0, 0, 6)
        fade.addColorStop(0, 'black')
        fade.addColorStop(1, 'transparent')
        c.globalCompositeOperation = 'destination-out'
        c.fillStyle = fade
        c.fillRect(0, 0, 160, 6)
        c.restore()
      }
      if (outfit) {
        dress(c, poses === ult ? leap[i] : poses === fight ? running[i] : idleShoulder)
        // Re-expose the original gauntlets along the grip in front of the cuirass.
        c.save()
        const dir = gx ? Math.atan2(gy - y, gx - x) : Math.atan2(y - b, x - a)
        c.translate(x, y)
        c.rotate(dir)
        c.beginPath()
        c.rect(9, -6, h - 12, 12)
        c.clip()
        c.rotate(-dir)
        c.translate(-x, -y)
        c.drawImage(img, left, top, 320, 320, 0, 0, 160, 160)
        c.restore()
      }
      c.translate(x, y)
      const angle = Math.atan2(b - y, a - x)
      c.rotate(angle + Math.PI / 2)
      const len = Math.hypot(a - x, b - y)
      if (!ult.includes(poses[i]) || [0, 1, 2, 3, 13, 14, 15].includes(ult.indexOf(poses[i]))) {
        c.clearRect(-19, -len - 4, 35, len - 14)
        c.clearRect(-13, -19, 26, 10)
      }
      const cx = centers[selected]
      if (raised) c.clearRect(-10, -len - 3, 20, len - 4)
      else drawBlade(c, len, selected)
      if (gx) c.rotate(Math.atan2(gy - y, gx - x) - angle - Math.PI)
      for (const [lo, hi] of [
        [10, 12],
        [21, 31],
        [44, 54],
      ]) {
        const start = 560 + (lo - 10) * 7.2,
          end = 560 + (hi - 10) * 7.2
        c.drawImage(blades, cx - 43, start, 86, end - start, -6, (lo * h) / 54, 12, ((hi - lo) * h) / 54)
      }
      c.restore()
    })
    cache.set(img, sheet)
    return sheet
  }
  // The low carry is registered to the forward fist. Positive pitch lifts the tip behind Seren.
  const strides = [
    [62, 105, 0.06],
    [63, 103, 0.01],
    [65, 101, -0.08],
    [65, 104, -0.12],
    [62, 106, -0.04],
    [64, 102, 0.02],
    [65, 102, 0.09],
    [64, 105, 0.12],
  ]
  function carryPose(run, i, lift = 0) {
    if (run) return strides[i]
    const pitch = 0.24 + Math.sin(i * 0.43) * 0.04
    return [69 - 24 * lift, 97 + i * 0.26 - 34 * lift, pitch + 1.19 * lift]
  }
  function edge(run, i, lift) {
    const [x, y, r] = carryPose(run, i, lift)
    const [px, py] = run ? CombatAtlas[0].frames[i].slice(4) : [133, 288]
    const scale = 35 / (run ? 225 : 236)
    const point = (d) => [(2 * (x - d * Math.cos(r)) - px) * scale, (2 * (y - d * Math.sin(r)) - py) * scale]
    return [...point(16), ...point(100)]
  }
  let bodies = new WeakMap()
  // Local +X follows the hilt toward the pommel. The right thumb is on
  // the far side and the four articulated fingers cradle the grip from below.
  const glove = []
  function openPalm(c, front) {
    const layer = +front
    if (!glove[layer]) {
      const image = document.createElement('canvas')
      image.width = image.height = 40
      const g = image.getContext('2d')
      g.translate(20, 20)
      g.scale(2, 2)
      paintPalm(g, front)
      glove[layer] = image
    }
    c.drawImage(glove[layer], -10, -10, 20, 20)
  }
  function paintPalm(c, front) {
    const silver = c.createLinearGradient(0, -3, 0, 8)
    for (const [at, color] of [
      [0, '#fff9dc'],
      [0.35, '#c2b9bc'],
      [0.56, '#fff7dd'],
      [0.82, '#968395'],
      [1, '#433452'],
    ]) {
      silver.addColorStop(at, color)
    }
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.lineWidth = 0.4
    c.strokeStyle = '#5d403e'
    c.fillStyle = silver
    if (!front) {
      c.beginPath()
      c.moveTo(-6, 4)
      c.quadraticCurveTo(-7, -3, -4, -5)
      c.quadraticCurveTo(-2, -6, -2, 0)
      c.lineTo(6, 2)
      c.lineTo(4, 7)
      c.lineTo(-4, 7)
      c.closePath()
      c.fill()
      c.stroke()
      return
    }
    c.beginPath()
    c.moveTo(-6, 2)
    c.quadraticCurveTo(0, 4, 6, 1)
    c.quadraticCurveTo(5, 9, -3, 7)
    c.lineTo(-6, 5)
    c.closePath()
    c.fill()
    c.stroke()
    for (const [x, y, lean] of [
      [-4.5, -1.6, -1],
      [-1.7, -2.6, -0.3],
      [1.1, -2, 0.45],
      [3.8, -0.7, 1.3],
    ]) {
      c.beginPath()
      const plate = c.createLinearGradient(x - 1.4, 3, x + 1.3, 3 - lean * 0.42)
      plate.addColorStop(0, '#847688')
      plate.addColorStop(0.38, '#fff5d8')
      plate.addColorStop(0.7, '#c3b3ae')
      plate.addColorStop(1, '#66566a')
      c.fillStyle = plate
      c.moveTo(x - 1.2, 4.6)
      c.lineTo(x + lean - 1.15, y + 1.1)
      c.quadraticCurveTo(x + lean, y - 1.1, x + lean + 1.15, y + 1.1)
      c.lineTo(x + 1.2, 4.6)
      c.quadraticCurveTo(x, 6, x - 1.2, 4.6)
      c.fill()
      c.stroke()
      c.fillStyle = '#795542'
      c.fillRect(x + lean * 0.6 - 1, 1.4, 2, 0.45)
      c.fillStyle = silver
    }
    c.strokeStyle = '#bf8945'
    c.lineWidth = 0.8
    c.beginPath()
    c.moveTo(-6, 5)
    c.quadraticCurveTo(-1, 8, 4, 5.6)
    c.stroke()
  }
  function carry(c, img, run, i, px, py, scale, lift) {
    const [x, y, r] = carryPose(run, i, lift)
    const sx = (i % 4) * 320,
      sy = Math.floor(i / 4) * 320
    let sheet = bodies.get(img)
    if (!sheet) {
      sheet = document.createElement('canvas')
      sheet.width = 1280
      sheet.height = 640
      sheet.dataset.atlas = img.src
      bodies.set(img, sheet)
      // Keep the uncovered sleeves separate from swappable armor.
      const sleeves = document.createElement('canvas')
      sleeves.width = sheet.width
      sleeves.height = sheet.height
      sleeves.getContext('2d').drawImage(img, 0, 0)
      sheet.sleeves = sleeves
      const g = sheet.getContext('2d')
      for (let j = 0; j < 8; j++) {
        const left = (j % 4) * 320,
          top = Math.floor(j / 4) * 320
        g.save()
        g.translate(left, top)
        g.scale(2, 2)
        g.beginPath()
        const contour = run
          ? [
              [0, 0],
              [95, 0],
              [95, 54],
              [90, 61],
              [89, 67],
              [86, 71],
              [80, 76],
              [75, 78],
              [78, 95],
              [92, 94],
              [127, 120],
              [127, 160],
              [0, 160],
            ]
          : [
              [0, 0],
              [94, 0],
              [94, 46],
              [91, 53],
              [88, 59],
              [82, 65],
              [80, 66],
              [81, 78],
              [85, 89],
              [118, 117],
              [118, 160],
              [0, 160],
            ]
        for (const v of contour) g.lineTo(...v)
        g.clip()
        g.drawImage(img, left, top, 320, 320, 0, 0, 160, 160)
        g.restore()
        if (outfit) {
          g.save()
          g.translate(left, top)
          g.scale(2, 2)
          dress(g, run ? running[j] : idleShoulder)
          g.restore()
        }
      }
    }
    c.drawImage(sheet, sx, sy, 320, 320, -px * scale, -py * scale, 320 * scale, 320 * scale)
    c.save()
    c.translate(-px * scale, -py * scale)
    c.scale(2 * scale, 2 * scale)
    c.shadowBlur = 0
    // Align the armored sleeves from this frame with the two wrist pivots.
    function arm(ax, ay, bx, by) {
      c.save()
      c.translate(ax, ay)
      c.rotate(Math.atan2(by - ay, bx - ax))
      const len = Math.hypot(bx - ax, by - ay)
      c.beginPath()
      c.ellipse(len / 2, 0, len / 2 + 3, 6.3, 0, 0, Math.PI * 2)
      c.clip()
      c.scale(len / 17, 1)
      c.rotate(-0.76)
      c.translate(run ? -51 : -60, run ? -91 : -83)
      c.drawImage(sheet.sleeves, sx, sy, 320, 320, 0, 0, 160, 160)
      c.restore()
    }
    const fx = x + 19 * Math.cos(r),
      fy = y + 19 * Math.sin(r)
    arm(run ? 76 : 79, run ? 88 : 79, fx, fy)
    arm(run ? 51 : 59, run ? 90 : 82, x - 4 * Math.sin(r), y + 4 * Math.cos(r))
    c.save()
    c.translate(x, y)
    c.rotate(r)
    openPalm(c, false)
    c.restore()
    c.save()
    c.translate(x, y)
    c.rotate(r - Math.PI / 2)
    c.translate(0, -15)
    drawBlade(c, 89, selected)
    c.drawImage(blades, centers[selected] - 43, 560, 86, 327, -5, 10, 10, 38)
    c.restore()
    c.save()
    c.translate(x, y)
    c.rotate(r)
    openPalm(c, true)
    c.restore()
    c.save()
    c.translate(fx, fy)
    c.rotate(r + 0.7)
    c.beginPath()
    c.ellipse(0, 0, 6.2, 5.4, 0, 0, Math.PI * 2)
    c.clip()
    c.translate(run ? -62 : -74, run ? -104 : -96)
    c.drawImage(sheet.sleeves, sx, sy, 320, 320, 0, 0, 160, 160)
    c.restore()
    c.restore()
  }
  function preview(canvas, id) {
    const c = canvas.getContext('2d')
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.save()
    c.translate(130, 175)
    c.rotate(0.34)
    c.imageSmoothingQuality = 'high'
    c.drawImage(blades, centers[id] - 153, 0, 306, 887, -57, -164, 114, 328)
    c.restore()
  }
  return {
    carry,
    edge,
    raisedBlade,
    ready,
    equip,
    preview,
    colors,
    get color() {
      return colors[selected]
    },
    idle: (img) => equipped(img, Array(8).fill(rest)),
    fight: (img) => equipped(img, fight),
    ult: (img) => equipped(img, ult),
  }
})()
