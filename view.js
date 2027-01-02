// Project the board back to front. Actors and interface stay upright.
const View = (() => {
  const G = Game,
    $ = (id) => document.getElementById(id),
    canvas = $('field'),
    ctx = canvas.getContext('2d')
  let c = ctx,
    scale = 1,
    left = 0,
    top = 0,
    dpr = 1,
    cache = null,
    painted = null,
    model,
    hover = null,
    now = 0,
    anim = null,
    effects = [],
    w = 36.25 / 0.6,
    h = 36.25,
    depth = 31
  const lastStride = new WeakMap()
  // Art that has not arrived yet draws as nothing and is fetched, so a frame never fails.
  const loaded = {},
    blank = document.createElement('canvas')
  blank.width = blank.height = 1
  const art = new Proxy(loaded, {
    get(_, k) {
      if (!loaded[k]) fetchArt(k).then(() => { cache = null; surface = '' }, () => {})
      return loaded[k] || blank
    },
  })
  const pi = Math.PI,
    tau = pi * 2,
    rand = (n) => Math.abs(Math.sin(n * 73.136) * 183.38) % 1
  const rise = (h) => depth * h
  // A shared vanishing distance keeps adjacent corners coincident at every depth.
  const perspective = 0.016
  const centerY = 448
  function project(p, across = 0, along = 0, elevation = model.s.board[p].h) {
    const column = G.X(p) - G.Y(p) + across
    const row = G.X(p) + G.Y(p) - 9 + along
    const zoom = 1 / (1 - perspective * row)
    return [800 + column * w * zoom, centerY + row * h * zoom - rise(elevation)]
  }
  const coord = (p) => project(p)
  const diamond = (p, f = 1) => [project(p, -f, 0), project(p, 0, -f), project(p, f, 0), project(p, 0, f)]
  function poly(points, fill, line, l = 1, close = true) {
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    if (close) c.closePath()
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (line) {
      c.strokeStyle = line
      c.lineWidth = l
      c.stroke()
    }
  }
  function ellipse(x, y, rx, ry, fill, line, l = 1) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, tau)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (line) {
      c.strokeStyle = line
      c.lineWidth = l
      c.stroke()
    }
  }
  function glow(x, y, r, col, alpha = 1) {
    c.save()
    c.globalAlpha *= alpha
    c.globalCompositeOperation = 'lighter'
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, 'transparent')
    ellipse(x, y, r, r, g)
    c.restore()
  }
  function label(txt, x, y, color, size = 18) {
    txt = tr(txt)
    c.save()
    c.font = 'bold ' + size + 'px Lato, Thonburi, sans-serif'
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.lineWidth = 4
    c.strokeStyle = '#081020ef'
    c.strokeText(txt, x, y)
    c.fillStyle = color
    c.fillText(txt, x, y)
    c.restore()
  }
  function sprite(img, x, y, height, flip = false) {
    const width = (height * img.width) / img.height
    c.save()
    c.translate(x, y)
    if (flip) c.scale(-1, 1)
    c.drawImage(img, -width / 2, -height, width, height)
    c.restore()
  }
  function shadow(x, y, r) {
    c.save()
    c.translate(x, y)
    c.scale(1, 0.42)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, '#030d16d9')
    g.addColorStop(0.56, '#0d1a2080')
    g.addColorStop(1, '#0a111700')
    ellipse(0, 0, r, r, g)
    c.restore()
  }
  // Camera offsets are in stage pixels. HUD coordinates never pass through this transform.
  let zoom = 1,
    panX = 0,
    panY = 0
  const touches = new Map()
  let gesture = null,
    drag = null,
    consumed = false
  const screenCoord = (p) => {
    const [x, y] = coord(p)
    return [800 + (x - 800) * zoom + panX, 450 + (y - 450) * zoom + panY]
  }
  function clampCamera() {
    const bound = (offset, radius) => Math.max(-radius * (zoom - 1), Math.min(radius * (zoom - 1), offset))
    panX = bound(panX, innerWidth / (2 * scale))
    // Let the nearest and farthest tiles slide clear of the skill bar and the turn order.
    const spare = innerHeight / (2 * scale),
      hud = Math.min(top / scale, 115),
      near = Math.max(...G.cells.map((p) => G.X(p) + G.Y(p) - 9)),
      far = Math.max(...G.cells.map((p) => 9 - G.X(p) - G.Y(p))),
      reach = near / (1 - near * perspective),
      back = far / (1 + far * perspective),
      lowest = 450 + (centerY + (reach + 1) * h - 450) * zoom,
      highest = 450 + (centerY - (back + 1) * h - 90 - 450) * zoom
    panY = Math.max(
      Math.min(-spare * (zoom - 1), 725 + hud - lowest),
      Math.min(Math.max(spare * (zoom - 1), 165 - hud - highest), panY),
    )
  }
  // A battle opens with the whole field in view if its tiles are big enough to touch, and otherwise on the party.
  const FINGER = 64
  function frameParty() {
    zoom = Math.max(1, Math.min(1.5, FINGER / (2 * w * scale)))
    const party = G.alive(model.s, false).map((u) => coord(u.p))
    if (party.length) {
      const middle = (i) => party.reduce((n, v) => n + v[i], 0) / party.length
      panX = (800 - middle(0)) * zoom
      panY = (450 - middle(1)) * zoom
    }
    clampCamera()
  }
  function anchor(x, y, distance = 1) {
    return { x: (x - 800 - panX) / zoom, y: (y - 450 - panY) / zoom, distance, zoom }
  }
  function navigate(start, x, y, ratio) {
    zoom = Math.max(1, Math.min(2.5, start.zoom * ratio))
    panX = x - 800 - start.x * zoom
    panY = y - 450 - start.y * zoom
    clampCamera()
    hover = null
  }
  function pair() {
    const [[a, b], [x, y]] = [...touches.values()]
    return [(a + x) / 2, (b + y) / 2, Math.max(1, Math.hypot(x - a, y - b))]
  }
  let heldHero = null
  function cancelHero() {
    clearTimeout(heldHero?.timer)
    heldHero = null
    canvas.style.cursor = ''
  }
  function worldPoint(e) {
    const [sx, sy] = point(e)
    return [800 + (sx - 800 - panX) / zoom, 450 + (sy - 450 - panY) / zoom]
  }
  // The number sits on the front corner of its tile, clear of the figure.
  const slotOffset = 24
  function heroUnderPointer(x, y) {
    const heroes = G.alive(model.s, false)
    return (
      heroes.find((u) => {
        const [a, b] = coord(u.p)
        return Math.hypot(x - a, y - b) < 17
      }) ||
      heroes
        .filter((u) => {
          const [a, b] = coord(u.p)
          return Math.abs(x - a) < 30 && y <= b + 5 && y > b - stature(u) * 0.84
        })
        .sort((a, b) => coord(b.p)[1] - coord(a.p)[1])[0]
    )
  }
  function grabHero(e) {
    if (!model.s.deploying || !model.canPlace?.() || e.button !== 0 || !e.isPrimary) return
    const [x, y] = worldPoint(e)
    const unit = heroUnderPointer(x, y)
    if (!unit) return
    const [a, b] = coord(unit.p)
    heldHero = {
      unit,
      id: e.pointerId,
      dx: a - x,
      dy: b - y,
      x,
      y,
      clientX: e.clientX,
      clientY: e.clientY,
      active: false,
    }
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
    heldHero.timer = setTimeout(() => {
      if (!heldHero || heldHero.active || !model.s.deploying) return
      heldHero.active = consumed = true
      heldHero.target = unit.p
      heldHero.x = a
      heldHero.y = b
    }, 160)
  }
  function placementTarget(e) {
    if (heldHero && Math.hypot(e.clientX - heldHero.clientX, e.clientY - heldHero.clientY) < 5)
      return heldHero.unit.p
    const [x, y] = worldPoint(e)
    const center = model.legal.find((p) => {
      const [a, b] = coord(p)
      return Math.hypot(x - a, y - b) < 18
    })
    if (center != null) return center
    const unit = heroUnderPointer(x, y)
    if (unit && unit !== heldHero?.unit) return unit.p
    const tile = pick(e)
    return model.legal.includes(tile) ? tile : null
  }
  function bindNavigation() {
    canvas.addEventListener('pointerdown', (e) => {
      grabHero(e)
      if (e.pointerType === 'touch') {
        if (!touches.size) consumed = false
        touches.set(e.pointerId, point(e))
        canvas.setPointerCapture(e.pointerId)
        if (touches.size === 1 && !heldHero) {
          const [x, y] = point(e)
          drag = { id: e.pointerId, x, y, start: anchor(x, y) }
        }
        if (touches.size === 2) {
          cancelHero()
          consumed = true
          drag = null
          gesture = anchor(...pair())
          canvas.dispatchEvent(new Event('pointerleave'))
        }
      } else if (e.button === 0) {
        consumed = false
        const [x, y] = point(e)
        if (heldHero) return
        drag = { id: e.pointerId, x, y, start: anchor(x, y) }
      }
    })
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (heldHero?.id === e.pointerId) {
          const h = heldHero
          if (touches.has(e.pointerId)) touches.set(e.pointerId, point(e))
          if (!h.active && Math.hypot(e.clientX - h.clientX, e.clientY - h.clientY) < 5) return
          consumed = h.active = true
          const [x, y] = worldPoint(e)
          h.x = x + h.dx
          h.y = y + h.dy
          h.target = placementTarget(e)
          e.stopImmediatePropagation()
          return
        }
        if (touches.has(e.pointerId)) {
          touches.set(e.pointerId, point(e))
          if (gesture && touches.size === 2) {
            const [x, y, d] = pair()
            navigate(gesture, x, y, d / gesture.distance)
          } else if (drag?.id === e.pointerId) {
            // One finger slides the map. A small wobble still counts as a tap.
            const [x, y] = point(e)
            if (consumed || Math.hypot(x - drag.x, y - drag.y) * scale > 10) {
              if (!consumed) canvas.dispatchEvent(new Event('pointerleave'))
              consumed = true
              navigate(drag.start, x, y, 1)
            }
          }
          e.stopImmediatePropagation()
        } else if (drag?.id === e.pointerId) {
          const [x, y] = point(e)
          if (!consumed && Math.hypot(x - drag.x, y - drag.y) * scale < 7) return
          consumed = true
          if (!canvas.hasPointerCapture(e.pointerId)) canvas.setPointerCapture(e.pointerId)
          navigate(drag.start, x, y, 1)
          e.stopImmediatePropagation()
        }
      },
      true,
    )
    function release(e) {
      if (heldHero?.id === e.pointerId) {
        const h = heldHero
        const dest = h.active && e.type === 'pointerup' ? placementTarget(e) : null
        cancelHero()
        if (e.type === 'pointerup' && h.active && model.s.units[h.unit.id] === h.unit) {
          const p = dest
          if (p != null) model.dropHero(h.unit.id, p)
        }
      }
      if (touches.delete(e.pointerId)) gesture = touches.size === 2 ? anchor(...pair()) : null
      if (drag?.id === e.pointerId) drag = null
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      window.addEventListener(type, release, true)
    window.addEventListener('keydown', cancelHero, true)
    window.addEventListener('blur', () => {
      cancelHero()
      touches.clear()
      gesture = drag = null
    })
    canvas.addEventListener(
      'click',
      (e) => {
        if (consumed) {
          e.preventDefault()
          e.stopImmediatePropagation()
        }
      },
      true,
    )
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        const [x, y] = point(e)
        const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
        navigate(anchor(x, y), x, y, Math.exp(-delta * (e.ctrlKey ? 0.009 : 0.0016)))
      },
      { passive: false },
    )
  }
  function applyNavigation() {
    // Blend back to the cinematic framing, then restore the player's view.
    const a = anim
    const weight = a?.ultimate ? 1 - Motion.span(a.t, 0, 0.16) + Motion.span(a.t, 0.84, 1) : 1
    const z = 1 + (zoom - 1) * weight
    c.translate(800 + panX * weight, 450 + panY * weight)
    c.scale(z, z)
    c.translate(-800, -450)
  }
  function resize() {
    const W = innerWidth,
      H = innerHeight
    scale = Math.min(W / 1600, H / 900)
    left = (W - 1600 * scale) / 2
    top = (H - 900 * scale) / 2
    const stage = $('stage')
    stage.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')'
    const dy = Math.min(top / scale, 115),
      // Keep the panels beside an iPhone's camera cutout when it is held sideways.
      cutout = parseFloat(getComputedStyle($('game') || document.body).scrollPaddingLeft) || 0,
      dx = Math.min(left / scale, 220),
      hudX = Math.max(0, Math.min(dx, (left - cutout) / scale))
    // The whole stage shrinks on small screens; buttons that commit an action stay a full fingertip tall.
    stage.style.setProperty('--tap', Math.max(68, Math.min(108, 48 / scale)) + 'px')
    stage.style.setProperty('--hud-top', -dy + 'px')
    stage.style.setProperty('--hud-left', -hudX + 'px')
    document.querySelector('header').style.cssText =
      'top:var(--hud-top);left:var(--hud-left);right:var(--hud-left)'
    document.querySelector('footer').style.cssText =
      'bottom:-' + dy + 'px;left:-' + hudX + 'px;right:-' + hudX + 'px'
    $('overlay').style.cssText =
      'left:-' +
      left / scale +
      'px;top:-' +
      top / scale +
      'px;width:' +
      W / scale +
      'px;height:' +
      H / scale +
      'px'
    dpr = Math.min(devicePixelRatio, 2, 2560 / W)
    canvas.width = W * dpr
    canvas.height = H * dpr
    // Tiles are as wide as lets both far corners of the field into view at normal zoom.
    h = 36.25 + dy * 0.082
    w = Math.min((780 + dx) / 13.65, h / 0.6 + dx * 0.018)
    h = Math.min(h, w * 0.66)
    clampCamera()
    cache = null
  }
  // Clip overlays on the lower tier against the visible faces of elevated neighbors.
  function topClip(p, x, y) {
    const high = (q) => rise(Math.max(0, (model.s.board[q]?.h || 0) - model.s.board[p].h))
    const left = high(G.offset(p, 0, 1)),
      right = high(G.offset(p, 1, 0)),
      front = high(G.offset(p, 1, 1))
    if (!left && !right && !front) return
    const corners = diamond(p)
    const [bx, by] = corners[3]
    // Each raised neighbor masks the part below its projected back edge.
    for (const [i, drop] of [
      [0, left],
      [2, right],
    ]) {
      if (!drop) continue
      const [ax, ay] = corners[i]
      const edge = (xx) => ay - drop + ((by - ay) * (xx - ax)) / (bx - ax)
      poly([
        [x - 140, y - 200],
        [x + 140, y - 200],
        [x + 140, edge(x + 140)],
        [x - 140, edge(x - 140)],
      ])
      c.clip()
    }
    if (front) {
      const [lx, ly] = project(p, -1, 2),
        [rx, ry] = project(p, 1, 2)
      c.beginPath()
      c.rect(x - 160, y - 180, 320, 360)
      c.moveTo(bx, by - front)
      c.lineTo(lx, ly - front)
      c.lineTo(rx, ry - front)
      c.closePath()
      c.clip('evenodd')
    }
  }
  // Trace only exposed edges. At a corner shared by two separate pools,
  // turn along the same tile rather than joining them across the diagonal.
  const currents = []
  const edgeNeighbors = (p) => [G.offset(p, -1, 0), G.offset(p, 0, -1), G.offset(p, 1, 0), G.offset(p, 0, 1)]
  function terrainOutline(cells, broken = false) {
    const edges = [],
      starts = new Map()
    const key = ([x, y]) => Math.round(x * 100) + ',' + Math.round(y * 100)
    for (const p of cells) {
      const corners = diamond(p)
      edgeNeighbors(p).forEach((q, i) => {
        if (cells.has(q)) return
        const edge = { p, i, a: corners[i], b: corners[(i + 1) % 4] }
        edges.push(edge)
        const k = key(edge.a)
        if (!starts.has(k)) starts.set(k, [])
        starts.get(k).push(edge)
      })
    }
    const outline = new Path2D(),
      bank = []
    for (const start of edges) {
      if (start.used) continue
      let edge = start
      const loop = []
      do {
        edge.used = true
        const options = starts.get(key(edge.b))
        const next = options.find((e) => e.p === edge.p) || options[0]
        const { a, b } = edge,
          d = next.b
        for (let j = 0; j < 18; j++) {
          const f = j / 18,
            t = 1 - f
          const curve = (i) => 0.5 * t * t * (a[i] + b[i]) + 2 * f * t * b[i] + 0.5 * f * f * (b[i] + d[i])
          const x = curve(0),
            y = curve(1)
          const dx = 2.8 * Math.sin(y * 0.113 + x * 0.043) + 1.8 * Math.cos(x * 0.29 + y * 0.047)
          const dy = 2.5 * Math.sin(x * 0.089 - y * 0.073) + 1.2 * Math.cos(y * 0.31 + x * 0.14)
          const jitter = broken ? rand(edge.p * 71 + edge.i * 18 + j) - 0.5 : 0
          loop.push([x + dx + jitter * 8, y + dy + jitter * 7])
        }
        edge = next
      } while (edge !== start)
      loop.forEach(([x, y], j) => {
        if (j === 0) outline.moveTo(x, y)
        else outline.lineTo(x, y)
        const [a, b] = loop[(j + 1) % loop.length]
        const len = Math.hypot(a - x, b - y) || 1
        bank.push([x, y, (b - y) / len, (x - a) / len])
      })
      outline.closePath()
    }
    return { outline, bank }
  }
  function river(cells) {
    if (!cells.size) return
    const { outline, bank } = terrainOutline(cells)
    const level = model.s.level
    const [deep, mid, shallow, moss, leaf] = [
      ['#075176', '#0e9fa8', '#74dac2', '#47603a', '#b3d764'],
      ['#142f68', '#1367a0', '#56c4df', '#2e5052', '#7fceb0'],
      ['#193e57', '#217884', '#67b8a3', '#715335', '#e5b559'],
      ['#123d6d', '#2a86b8', '#a5e6f2', '#8fa9bd', '#f4fbff'],
      ['#0d2f4c', '#1f6680', '#6fb7bd', '#33544a', '#7fae62'],
    ][G.theme(level)]
    let seed = 721
    const r = () => rand(++seed)
    c.save()
    c.lineJoin = 'round'
    const ribbon = (width, tint) => {
      c.lineWidth = width
      c.strokeStyle = tint
      c.stroke(outline)
    }
    ribbon(26, '#09162828')
    ribbon(18, '#2a3027a8')
    ribbon(13, '#766648')
    ribbon(9, '#b59b69')
    ribbon(6, '#453f34')
    c.fillStyle = deep
    c.fill(outline)
    c.save()
    c.clip(outline)
    for (let j = 22; j > 0; j--) {
      c.globalAlpha = 0.14
      ribbon(j * 2.6, j > 8 ? mid : shallow)
    }
    c.globalAlpha = 1
    // Fine, overlapping bands of reflected skylight in world space.
    for (const p of cells) {
      const [x, y] = coord(p)
      for (let i = 0; i < 190; i++) {
        const xx = x + (r() - 0.5) * w * 2.4,
          yy = y + (r() - 0.5) * h * 2.5
        const noise = Math.sin(0.14 * xx + Math.sin(yy * 0.32) * 1.8) + Math.cos(yy * 0.45 + xx * 0.067)
        ellipse(
          xx,
          yy,
          1 + 9 * r(),
          0.24 + r() * 1.3,
          noise > 1.4 ? '#c9fff951' : noise < -0.7 ? '#04275732' : '#78fdea20',
        )
      }
    }
    ribbon(10, '#83ffed4d')
    ribbon(3, '#d2ffecd4')
    c.restore()
    function stone(x, y, size) {
      c.save()
      c.translate(x, y)
      c.scale(size, size * (0.45 + r() * 0.34))
      c.rotate(r() - 0.5)
      ellipse(0, 0.55, 1.25, 0.88, '#06203378')
      ellipse(0, 0.34, 1.05, 0.85, '#1c3037')
      ellipse(0, 0, 1, 0.87, '#495353')
      ellipse(-0.12, -0.25, 0.86, 0.6, r() > 0.5 ? '#879083' : '#aca084')
      ellipse(-0.32, -0.55, 0.47, 0.18, '#e9dfa9b0')
      c.restore()
    }
    for (const [x, y, nx, ny] of bank) {
      const offset = 3 + r() * 6,
        a = x + nx * offset,
        b = y + ny * offset
      ellipse(a, b, 1 + r() * 4, 1 + r() * 2, r() > 0.5 ? moss : '#a69669')
      if (r() < 0.085) {
        const size = 4 + r() * 6
        stone(a - nx * 5, b - ny * 5, size)
        stone(a + ny * size, b - nx * size, size * 0.54)
        stone(a - ny * size, b + nx * size, size * 0.36)
      } else if (r() < 0.53) {
        for (let k = 0; k < 6; k++) {
          const tx = a + r() * 8 - 4,
            ty = b + r() * 4 - 2
          poly(
            [
              [tx - 1.5, ty],
              [tx - 4 + 9 * r(), ty - 3 - r() * 8],
              [tx + 1, ty],
            ],
            k % 3 ? moss : leaf,
          )
        }
      }
      if (r() < 0.51) ellipse(x - nx * 3, y - ny * 3, r() * 3 + 0.6, r() + 0.3, '#e5ffffbe')
    }
    c.restore()
    currents.push({ outline, cells })
  }
  // Which stage pixels are water. Look the glints up here: clipping to the banks makes Safari
  // work through the whole shoreline again for each thing drawn.
  let waterMask = null
  function waterSurface() {
    const xs = [], ys = []
    for (const { cells } of currents)
      for (const p of cells)
        for (const [x, y] of diamond(p)) {
          xs.push(x)
          ys.push(y)
        }
    // The banks wander a few pixels past the tiles.
    const x = Math.floor(Math.min(...xs)) - 12, y = Math.floor(Math.min(...ys)) - 12
    const mask = document.createElement('canvas')
    const width = (mask.width = Math.ceil(Math.max(...xs)) + 12 - x), height = (mask.height = Math.ceil(Math.max(...ys)) + 12 - y)
    const g = mask.getContext('2d', { willReadFrequently: true })
    g.translate(-x, -y)
    for (const { outline } of currents) g.fill(outline)
    // Files opened from disk are fine here: only paths were drawn, never a picture.
    const { data } = g.getImageData(0, 0, width, height)
    return (px, py) => {
      const i = Math.round(px - x), j = Math.round(py - y)
      return i >= 0 && j >= 0 && i < width && j < height && data[(j * width + i) * 4 + 3] > 127
    }
  }
  function flowingWater() {
    if (!currents.length) return
    const wet = (waterMask ||= waterSurface())
    const t = reducedMotion.matches ? 0 : now * 0.001
    // One path for every glint, so the whole surface is a single fill.
    const glints = new Path2D()
    for (const { cells } of currents)
      for (const p of cells) {
        const [x, y] = coord(p)
        for (let i = 0; i < 6; i++) {
          const v = (t * 0.47 + rand(p * 9 + i)) % 1
          const a = x + (rand(i + 42 * p) - 0.5) * w * 1.5 + v * 9,
            b = y + (rand(13 * i + p) - 0.5) * h * 1.4,
            rx = Math.sin(v * pi) * 5
          if (!wet(a - rx, b) || !wet(a + rx, b)) continue
          glints.moveTo(a + rx, b)
          glints.ellipse(a, b, rx, 0.7, 0, 0, tau)
        }
      }
    c.fillStyle = '#eaffffb8'
    c.fill(glints)
  }
  let abyss
  function chasm(cells) {
    abyss = null
    if (!cells.size) return
    const { outline, bank } = terrainOutline(cells, true)
    const [mist, light, stone, lip, moss] = [
      ['#3049c7', '#6ceeff', '#525867', '#bebdaf', '#587346'],
      ['#5026b6', '#cdb4ff', '#424361', '#9ca4bf', '#37726a'],
      ['#a11639', '#ff9441', '#51363e', '#bd8964', '#844830'],
      ['#3f6fc4', '#a9ecff', '#5d6c86', '#e6f1fb', '#b9d3e8'],
      ['#2f3f8a', '#9fb4ff', '#39465a', '#8b9caf', '#3f6a55'],
    ][G.theme(model.s.level)]
    abyss = { outline, cells, light, mist }
    let seed = 91
    const r = () => rand(++seed)
    c.save()
    c.lineJoin = 'round'
    for (const [size, color] of [
      [22, '#0a10182a'],
      [13, stone],
      [8, lip],
      [4, '#241f32'],
    ]) {
      c.strokeStyle = color
      c.lineWidth = size
      c.stroke(outline)
    }
    c.fillStyle = '#040519'
    c.fill(outline)
    c.save()
    c.clip(outline)
    for (const p of cells) {
      const [x, y] = coord(p)
      glow(x, y + 15, 64, mist, 0.57)
    }
    // The far wall descends into the mist. Vary the length and split each
    // outcrop into lit and shaded facets, leaving dark space under the near lip.
    for (let i = 0; i < bank.length; i += 2) {
      const [x, y, nx, ny] = bank[i]
      if (ny > -0.12) continue
      const len = 19 + r() * 26,
        half = 6 + r() * 7,
        lean = (r() - 0.5) * 8
      const shade = c.createLinearGradient(x, y, x + lean, y + len)
      shade.addColorStop(0, stone)
      shade.addColorStop(0.36, '#252437')
      shade.addColorStop(1, '#07082100')
      poly(
        [
          [x - half, y - 6],
          [x + half, y - 7],
          [x + half * 0.65 + lean, y + len * 0.64],
          [x + lean, y + len],
          [x - half * 0.8, y + len * 0.5],
        ],
        shade,
      )
      poly(
        [
          [x - half, y],
          [x, y - 3],
          [x + lean, y + len * 0.86],
          [x - half * 0.6, y + len * 0.4],
        ],
        '#03051c75',
      )
      poly(
        [
          [x, y],
          [x + half * 0.65, y + 2],
          [x + lean, y + len * 0.53],
        ],
        lip + '47',
      )
      if (r() > 0.67)
        poly(
          [
            [x + 2, y + 3],
            [x + lean, y + len * 0.57],
            [x - 2, y + len * 0.84],
          ],
          null,
          light + '61',
          0.9,
          false,
        )
    }
    for (const p of cells) {
      const [x, y] = coord(p)
      for (let i = 0; i < 14; i++) {
        const a = x + (r() - 0.5) * w * 1.7,
          b = y + r() * h * 0.7
        ellipse(a, b, 7 + r() * 19, 1 + r() * 5, mist + '21')
      }
      glow(x, y + 12, 36, light, 0.15)
    }
    c.restore()
    for (const [x, y, nx, ny] of bank) {
      const size = 2 + r() * 6,
        a = x + nx * 3,
        b = y + ny * 3
      if (r() > 0.2) {
        poly(
          [
            [a - size, b],
            [a - 2, b - size * 0.7],
            [a + size, b - 1],
            [a + size * 0.35, b + size * 0.72],
            [a - size * 0.6, b + size * 0.52],
          ],
          stone,
          '#141326',
          0.7,
        )
        poly(
          [
            [a - size, b],
            [a - 2, b - size * 0.7],
            [a + size, b - 1],
            [a, b + 1],
          ],
          r() > 0.8 ? moss : lip,
        )
      }
      if (r() > 0.8) {
        const k = 4 + r() * 11
        poly(
          [
            [a, b],
            [a + nx * k, b + ny * k],
            [a + nx * k * 1.2 + 4, b + ny * k * 1.2],
          ],
          null,
          '#21162792',
          1.2,
          false,
        )
      }
      if (ny > 0.28 && r() > 0.92) {
        const h = 6 + r() * 11
        poly(
          [
            [a - 3, b],
            [a - 1, b - h],
            [a + 3, b - 1],
          ],
          light,
          '#211939',
          0.7,
        )
        poly(
          [
            [a - 3, b],
            [a - 1, b - h],
            [a, b],
          ],
          mist,
        )
        glow(a, b - 4, 12, light, 0.34)
      }
    }
    c.restore()
  }
  function abyssMotes() {
    if (!abyss) return
    const t = reducedMotion.matches ? 0 : now / 1000
    const { outline, cells, light, mist } = abyss
    c.save()
    c.clip(outline)
    for (const p of cells) {
      const [x, y] = coord(p)
      c.save()
      c.translate(x + Math.sin(t * 0.55 + p) * 13, y + 10 + Math.cos(t * 0.61 + p) * 5)
      c.scale(1, 0.38)
      glow(0, 0, 55, mist, 0.26)
      c.restore()
      for (let j = 0; j < 12; j++) {
        const seed = p * 31 + j
        const f = (rand(seed) + t * (0.1 + rand(seed + 2) * 0.16)) % 1
        const a = x + (rand(seed + 91) - 0.5) * w * 1.45 + Math.sin(t + seed) * 4,
          b = y + h * (0.92 - f * 1.44)
        const intensity = Math.sin(f * pi)
        ellipse(a, b, 0.55 + intensity * 0.6, 0.6 + intensity * 1.25, light)
        if (j % 4 === 0) glow(a, b, 8, light, intensity * 0.52)
      }
    }
    c.restore()
  }

  // Two layers share a palette and a foot line. Cache individual fronds at
  // double resolution so that cover remains crisp while zooming or moving.
  const thickets = new Map()
  function shrub(p, x, y, front = false) {
    const key = [model.s.level, p % 5, front].join(':')
    if (!thickets.has(key)) {
      const image = document.createElement('canvas')
      image.width = 280
      image.height = 180
      const g = image.getContext('2d')
      g.setTransform(2, 0, 0, 2, 140, 124)
      let seed = 27 + (p % 5) * 741 + (front ? 270 : 0)
      const r = () => rand(++seed)
      const colors = [
        ['#082e28', '#125038', '#267044', '#49984b', '#7fbf53', '#b7de77'],
        ['#071f31', '#073d42', '#116257', '#25876c', '#5cb88c', '#9ce4bc'],
        ['#201e26', '#343e29', '#56672e', '#819139', '#a9b649', '#e6d673'],
        ['#12303c', '#2b5a5c', '#5c9088', '#a4c9c6', '#dcecee', '#ffffff'],
        ['#0a2528', '#123f3c', '#1f6350', '#378664', '#6bb07b', '#b2dba0'],
      ][G.theme(model.s.level)]
      function leaf(x, y, dx, dy, width, tone) {
        const len = Math.hypot(dx, dy)
        g.save()
        g.translate(x, y)
        g.rotate(Math.atan2(dy, dx))
        for (const side of [-1, 1]) {
          g.beginPath()
          g.moveTo(0, 0)
          g.quadraticCurveTo(len * 0.32, side * width, len, 0)
          g.lineTo(0, 0.4 * side)
          g.fillStyle = colors[tone + (side < 0 ? 1 : 0)]
          g.fill()
        }
        g.restore()
      }
      const clumps = front
        ? [
            [-24, 12, 28],
            [24, 12, 29],
            [0, 19, 21],
          ]
        : [
            [-26, 4, 30],
            [23, 5, 34],
            [0, 1, 43],
          ]
      for (const [cx, cy, height] of clumps) {
        g.beginPath()
        g.ellipse(cx, cy - height * 0.27, 23, height * 0.42, 0, 0, tau)
        g.fillStyle = colors[0]
        g.fill()
        for (let i = 0; i < 29; i++) {
          const dx = (r() - 0.5) * 47
          const dy = -height * (0.64 + 0.32 * r()) * (1 - (0.45 * Math.abs(dx)) / 24)
          const a = cx + dx,
            b = cy + dy
          g.beginPath()
          g.moveTo(cx, cy)
          g.lineTo(a, b)
          g.strokeStyle = colors[1]
          g.lineWidth = 1.7
          g.stroke()
          for (let j = 1; j <= 4; j++) {
            const f = j / 4,
              tone = Math.min(4, Math.floor(f * 3 + r() * 1.65))
            const lx = cx + dx * f,
              ly = cy + dy * f
            for (const sign of [-1, 1])
              leaf(lx, ly, sign * (5 + r() * 9) + dx * 0.19, -r() * 9 + 2, 4 + r() * 5, tone)
          }
        }
      }
      thickets.set(key, image)
    }
    c.drawImage(thickets.get(key), x - 70, y - 62, 140, 90)
  }
  // Two thorn whips coil around the ankles. Split the coil at the sprite plane.
  function briar(p, x, y, bound, front = false) {
    const grow = reducedMotion.matches
      ? 1
      : anim?.a === 9
        ? Motion.span(anim.t, anim.hit, anim.hit + 0.125)
        : 1
    if (!grow) return
    c.save()
    c.translate(x, y)
    c.scale(1, grow)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const time = reducedMotion.matches ? 0 : now * 0.003
    function vine(points, width) {
      poly(points, null, '#23142e', width + 2.7, false)
      poly(points, null, '#46652e', width, false)
      poly(
        points.map(([x, y]) => [x, y - 1]),
        null,
        '#ceef6c',
        width * 0.35,
        false,
      )
      for (let i = 1; i < points.length - 1; i += 2) {
        const [x, y] = points[i]
        const side = x < 0 ? -1 : 1
        const length = (bound ? 10 : 5) + rand(p + i) * 5
        const tip = [x + side * length * 0.65, y - length]
        poly([[x - 4, y], tip, [x + 4, y]], '#b43129', '#401632', 1.4)
        poly([[x - 3, y], tip, [x, y - 2]], '#ffe789')
      }
    }
    if (!front) {
      if (bound) glow(0, -10, 47, '#aaff45', 0.48)
      for (const side of [-1, 1]) {
        const points = []
        for (let j = 0; j <= 10; j++) {
          const v = j / 10
          points.push([
            side * (5 + v * 44 + 5 * Math.sin(v * 8)),
            8 - v * (bound ? 43 : 14) + Math.sin(v * 7 + p) * 4,
          ])
        }
        vine(points, bound ? 5 : 3)
      }
    }
    if (bound) {
      for (let j = 0; j < 2; j++) {
        const points = []
        for (let i = 0; i <= 14; i++) {
          const a = (pi * i) / 14,
            k = j ? 1 : -1
          points.push([
            Math.cos(a) * (35 - j * 5),
            -12 -
              j * 9 +
              Math.sin(a) * (front ? 11 : -9) +
              k * 8 * Math.cos(a) +
              Math.sin(time + p + a) * 1.4,
          ])
        }
        vine(points, 5.5)
      }
      if (front) {
        glow(0, -11, 21, '#ff3366', 0.46)
        poly(
          [
            [0, -20],
            [6, -11],
            [0, -3],
            [-6, -11],
          ],
          '#dd174b',
          '#ffcb7a',
          1.6,
        )
      }
    }
    c.restore()
  }
  function wings(x, y, u) {
    const flying = anim?.walk && anim.id === u.id
    const beat = Math.sin(now / (flying ? 90 : 320) + u.id)
    for (const dir of [-1, 1]) {
      c.save()
      c.translate(x, y)
      c.scale(dir, 1)
      c.rotate(-0.26 + beat * (flying ? 0.48 : 0.18))
      c.shadowBlur = 9
      c.shadowColor = '#54efff'
      const g = c.createLinearGradient(0, 0, 76, -32)
      g.addColorStop(0, '#2587c2')
      g.addColorStop(0.62, '#bcffff')
      g.addColorStop(1, '#fff9c9')
      c.fillStyle = g
      c.strokeStyle = '#fff7be'
      c.lineWidth = 1.2
      for (let i = 0; i < 7; i++) {
        c.beginPath()
        c.moveTo(5, 9)
        c.quadraticCurveTo(27, -29 + i * 5, 85 - i * 5, -40 + i * 11)
        c.quadraticCurveTo(65 - i * 5, -6 + i * 8, 5, 9)
        c.fill()
        c.stroke()
      }
      c.restore()
    }
  }
  // Paint into the terrain cache, keeping cracks fixed when the camera moves.
  function iceTile(p, x, y) {
    c.save()
    c.translate(x, y)
    const localEdge = (f) => diamond(p, f).map(([a, b]) => [a - x, b - y])
    const edge = localEdge(1)
    const ice = c.createLinearGradient(-34, -23, 23, 33)
    for (const [n, col] of [
      [0, '#f1ffff'],
      [0.32, '#90dbff'],
      [0.66, '#4486cb'],
      [1, '#bcfaff'],
    ])
      ice.addColorStop(n, col)
    poly(edge, ice, '#d9ffff', 3)
    c.clip()
    for (let i = 0; i < 18; i++) {
      const a = rand(p * 75 + i) * 132 - 66,
        b = rand(p * 19 + i) * 60 - 30
      poly(
        [
          [a, b],
          [a + 12, b - 19],
          [a + 42, b + 5],
        ],
        i % 3 ? '#e4ffff24' : '#3241ab23',
      )
    }
    const center = [rand(p) * 56 - 28, rand(p + 38) * 24 - 12]
    const branches = 3 + (p % 4)
    for (let i = 0; i < branches; i++) {
      const angle = (i * tau) / branches + rand(p + 3) * 2 + rand(i + p) * 0.43
      const point = (r, v) => [
        center[0] + r * Math.cos(angle) - v * Math.sin(angle),
        center[1] + 0.52 * (r * Math.sin(angle) + v * Math.cos(angle)),
      ]
      const path = [
        center,
        point(13, rand(i + p) * 11 - 5),
        point(25, 0),
        point(45, rand(p * i + 3) * 16 - 8),
        point(88, 2),
      ]
      poly(path, null, '#284f9d99', 2.7, false)
      poly(
        path.map(([a, b]) => [a, b - 1]),
        null,
        '#ecffffef',
        1.4,
        false,
      )
      poly([path[2], point(30, 10), point(48, 17)], null, '#ebffffbd', 1, false)
    }
    for (const a of [-24, -9, 27])
      poly(
        [
          [a - 48, 36],
          [a + 40, -36],
          [a + 44, -36],
          [a - 37, 36],
        ],
        '#ffffff50',
      )
    for (let j = 0; j < 62; j++)
      ellipse(130 * rand(p * 218 + j) - 65, 68 * rand(p + j * 13) - 34, 1.5, 0.8, '#ffffff98')
    poly(localEdge(0.94), null, '#eaffffae', 2.5)
    c.restore()
  }

  function frostSpark(x, y, r) {
    poly(
      [
        [x - r, y],
        [x - 1, y - 1],
        [x, y - r * 1.45],
        [x + 1, y - 1],
        [x + r, y],
        [x + 1, y + 1],
        [x, y + r * 1.45],
        [x - 1, y + 1],
      ],
      '#fff',
    )
  }

  function iceShard(px, r, h, lean, thin = false) {
    const cap = [px + lean, -h],
      l = [px - r, -h * 0.63],
      m = [px + r * 0.18, -h * 0.46],
      q = [px + r, -h * 0.68],
      base = [px + 2, 0]
    poly(
      [cap, l, [px - r * 0.75, -6], base, [px + r * 0.72, -5], q],
      thin ? '#8eeaff42' : '#328adaad',
      '#beffff',
      1.5,
    )
    poly([cap, l, m], '#ebffff95')
    poly([cap, m, q], '#72dfff80')
    poly([l, m, base, [px - r * 0.75, -6]], thin ? '#4784dc35' : '#2258bca8')
    poly([m, q, [px + r * 0.72, -5], base], thin ? '#beffff30' : '#7eeaff9b')
    poly([cap, m, base], null, '#ebffffa8', 1, false)
  }
  function iceWall(p, x, y, damaged, turned) {
    const time = reducedMotion.matches ? 0 : now / 750
    c.save()
    c.translate(x, y)
    if (turned) c.scale(-1, 1)
    c.lineJoin = 'round'
    glow(0, -27, 74, '#38caff', 0.56)
    ellipse(0, 1, 49, 14, '#68d9ff88', '#cdffffaa', 1.5)
    // Follow the projected row from the far edge towards the viewer.
    const peak = 76 + rand(p + 71) * 14
    for (const [dx, dy, r, h, lean] of [
      [31, -15, 14, 43, 12],
      [17, -9, 17, 58, 10],
      [0, 0, 22, peak, -3],
      [-18, 8, 17, 62, -13],
      [-33, 15, 13, 38, -13],
      [12, 10, 13, 40, 8],
      [-6, 16, 12, 31, -4],
    ]) {
      c.save()
      c.translate(0, dy)
      iceShard(dx, r, h, lean)
      poly(
        [
          [dx + lean, -h],
          [dx - r, -h * 0.63],
          [dx - r * 0.75, -6],
        ],
        null,
        '#f1ffff',
        1.7,
        false,
      )
      poly(
        [
          [dx + lean, -h],
          [dx + 2, -h * 0.46],
          [dx + r * 0.74, -h * 0.61],
        ],
        '#ffffff77',
      )
      c.restore()
    }
    if (damaged)
      poly(
        [
          [-13, -62],
          [0, -50],
          [-5, -45],
          [12, -30],
        ],
        null,
        '#fff',
        1.6,
        false,
      )
    glow(0, 0, 41, '#92fbff', 0.55)
    for (let i = 0; i < 8; i++) {
      const v = (time * 0.32 + rand(i + 17 * p)) % 1
      c.globalAlpha = Math.sin(pi * v)
      frostSpark(rand(i * 7 + p) * 84 - 42, -v * 86, 1 + rand(p + i) * 3)
    }
    c.restore()
  }

  function frostShell(u, x, y, size, back) {
    const full = u.frost === 'freeze'
    const time = reducedMotion.matches ? 0 : now / 800 + u.id
    c.save()
    c.translate(x, y)
    const scale = size / 118
    const impact = reactions.get(u.id)
    const growth = !reducedMotion.matches && ['freeze','bind'].includes(impact?.type)
      ? .12 + .88 * Motion.span(now-impact.time,0,full ? 240 : 145) : 1
    c.scale(scale, scale*growth)
    if (back) {
      glow(0, -40, 90, '#46ceff', 0.59)
      ellipse(0, -6, 52, 16, '#77dfff99', '#e0ffff', 2)
    }
    if (back) {
      for (const sign of [-1, 1]) iceShard(sign * 29, 15, full ? 106 : 47, sign * 18)
    } else {
      if (full) {
        c.save()
        c.globalAlpha *= 0.52
        iceShard(0, 48, 121, -9, true)
        c.restore()
      }
      for (const sign of [-1, 1]) {
        iceShard(sign * 32, 14, full ? 58 : 39, sign * 16)
        iceShard(sign * 14, 15, full ? 40 : 32, sign * 6)
      }
      iceShard(0, 13, full ? 36 : 25, -4)
      for (let i = 0; i < 7; i++) {
        const a = Math.max(0, Math.sin(time * 2 + i * 4))
        frostSpark(88 * rand(i + 11) - 44, -10 - rand(3 + i) * (full ? 91 : 33), 2 + 5 * a)
      }
    }
    c.restore()
  }
  // A soft drift with an uneven rim, so single tiles read as fallen snow and not as a white square.
  function snowTile(p, x, y) {
    c.save()
    const deep = (dx, dy) => { const q = G.offset(p, dx, dy); return q != null && model.s.board[q].ground === 'snow' }
    poly(diamond(p, 0.9), '#e6f1fbd0')
    for (const [dx, dy] of edgeSteps) {
      const q = G.offset(p, dx, dy)
      if (q == null) continue
      const [a, b] = coord(q), mx = (a - x) / 2, my = (b - y) / 2, reach = deep(dx, dy) ? 1 : 0.72
      for (let i = 0; i < 5; i++) {
        const f = (i - 2) / 2.5, ex = x + mx * reach - my * 2 * f * 0.72, ey = y + my * reach + (mx / 2) * f * 0.72
        ellipse(ex, ey, 15 + rand(p * 13 + i + dx * 5) * 8, 7 + rand(p * 7 + i + dy * 3) * 4, '#e9f3fcd8')
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = x + (rand(p * 31 + i) - 0.5) * 78, b = y + (rand(p * 17 + i) - 0.5) * 32
      ellipse(a, b + 3, 17 + rand(p + i) * 12, 6 + rand(p * 3 + i) * 3, '#a8c6e35c')
      ellipse(a, b, 16 + rand(p + i) * 12, 5 + rand(p * 3 + i) * 3, '#ffffffc8')
    }
    c.restore()
  }
  // The painted shelf leans left. Mirror it so that it always hangs over the lane it will fall into.
  function cornice(p, x, y, dir) {
    const q = G.offset(p, ...dir), right = q != null && coord(q)[0] > x
    c.save()
    c.translate(x, y + 17)
    c.scale(right ? -1 : 1, 1)
    sprite(art.prop6, 0, 0, 96)
    c.restore()
    for (let i = 0; i < 4 && !reducedMotion.matches; i++) {
      const t = (now / 1700 + rand(p + i)) % 1
      ellipse(x + (right ? 1 : -1) * (18 + i * 8), y - 34 + t * 34, 1.7, 1.7, 'rgba(255,255,255,' + (1 - t) + ')')
    }
  }
  // Build a continuous ridge. Shared edges are level seams, exposed edges get
  // broken rock, hanging turf and tiny flowers. Seed by position so cliffs don't
  // change shape when a spell invalidates the terrain cache.
  function hillside(p, tile, x, y) {
    let seed = 911 + p * 523
    const r = () => rand(++seed)
    const level = model.s.level
    const peak = tile.h === 2
    const [soil, moss, grass, sun, blossom] = [
      ['#394735', '#62823e', '#98b653', '#e4dc89', '#ffb7cb'],
      ['#213c47', '#386e68', '#69aa93', '#c1e6b7', '#b6afff'],
      ['#563d30', '#88613c', '#b69042', '#ffd77b', '#ff7450'],
      ['#4c6079', '#9db8cf', '#dcebf6', '#ffffff', '#bfe4ff'],
      ['#25353b', '#3b5f52', '#5f8a68', '#a9cc9b', '#9fb4ff'],
    ][G.theme(level)]
    const stone = [
      ['#242938', '#444348', '#777264', '#bbb19a'],
      ['#171c34', '#303851', '#526479', '#93afbe'],
      ['#2d212d', '#4d3741', '#795450', '#c3916d'],
      ['#26354d', '#445a78', '#7893b0', '#c9dcec'],
      ['#19222f', '#2f3c4c', '#536475', '#8ea2ad'],
    ][G.theme(level)]
    const corners = diamond(p)
    const drops = edgeNeighbors(p).map((q) => tile.h - (model.s.board[q]?.h || 0))
    const edges = corners.map(([a, b], i) => {
      const [endX, endY] = corners[(i + 1) % 4]
      return Array.from({ length: 15 }, (_, j) => {
        const f = j / 14
        let px = a + (endX - a) * f,
          py = b + (endY - b) * f
        if (drops[i] > 0) {
          const bend = Math.sin(f * pi)
          const roundStart = drops[(i + 3) % 4] > 0 ? (1 - f) ** 3 : 0
          const roundEnd = drops[(i + 1) % 4] > 0 ? f ** 3 : 0
          const shift = bend * (0.07 + r() * 0.17) - 0.29 * (roundStart + roundEnd)
          px += (px - x) * shift
          py += (py - y) * shift + (r() - 0.5) * 6 * bend
        }
        return [px, py]
      })
    })
    function crag(a, b, rx, ry) {
      const top = [a + rx * (r() - 0.7), b - ry],
        l = [a - rx, b - ry * 0.45],
        m = [a + rx * (r() - 0.6), b - ry * 0.2],
        rr = [a + rx, b - ry * 0.56]
      const foot = [a + rx * 0.68, b + ry * 0.44],
        root = [a - rx * 0.76, b + ry * 0.31]
      poly([l, top, rr, foot, root], stone[0], stone[0], 1)
      poly([l, top, m, root], stone[1])
      poly([m, rr, foot, root], '#070e203f')
      poly([top, [a + rx * 0.55, b - ry * 0.87], rr, m, l], stone[2])
      poly([l, top, [a + rx * 0.23, b - ry * 0.8]], stone[3])
      poly([l, m, root], r() > 0.5 ? '#ffdb9d26' : '#0b142825')
    }
    for (const i of [2, 3]) {
      if (drops[i] <= 0) continue
      const drop = rise(drops[i])
      const edge = edges[i]
      const foot = edge.map(([a, b]) => [a + (a - x) * 0.22, b + drop + 4])
      poly([...edge, ...foot.reverse()], stone[0])
      for (let j = 0; j < 14; j++) {
        const [a, b] = edge[j]
        const baseX = a + (a - x) * 0.26
        ellipse(baseX, b + drop, 16, 6, '#07152345')
        if (j % 3 === 0) crag(a, b + drop * 0.6, 11 + r() * 12, drop * (0.5 + r() * 0.42))
        if (r() > 0.25) crag(baseX, b + drop * 0.91, 5 + r() * 11, 4 + r() * 13)
        if (r() > 0.45) {
          const size = 3 + r() * 6
          ellipse(baseX, b + drop, size * 1.4, size * 0.7, moss)
          ellipse(baseX - 2, b + drop - 2, size, size * 0.45, grass)
        }
      }
    }
    const turf = edges.flat()
    c.save()
    poly(turf, soil)
    c.clip()
    const gradient = c.createLinearGradient(x - 10, y - h, x + 15, y + h)
    gradient.addColorStop(0, peak ? sun : grass)
    gradient.addColorStop(0.56, peak ? grass : moss)
    gradient.addColorStop(1, soil)
    poly(turf, gradient)
    for (let j = 0; j < 480; j++) {
      const a = x + (r() * 2 - 1) * w * 1.35,
        b = y + (r() * 2 - 1) * h * 1.4
      c.globalAlpha = 0.1 + r() * 0.36
      ellipse(
        a,
        b,
        j < 70 ? 4 + r() * 13 : 1 + r() * 3,
        j < 70 ? 1 + r() * 6 : 0.4 + r(),
        [grass, soil, moss, sun, stone[2]][j % 5],
      )
    }
    c.globalAlpha = 1
    for (let j = 0; j < 42; j++) {
      const a = x + (r() - 0.5) * w * 1.55,
        b = y + (r() - 0.5) * h * 1.45
      if (r() > 0.8) ellipse(a, b, 2 + r() * 3, 1.4, stone[2])
      else
        poly(
          [
            [a - 2, b],
            [a - 4, b - 4],
            [a, b - 1],
            [a + 2, b - 5],
            [a + 1, b],
          ],
          j % 2 ? sun + '92' : soil + '9a',
        )
    }
    c.restore()
    edges.forEach((edge, i) => {
      if (drops[i] <= 0) return
      for (const [a, b] of edge) {
        if (i >= 2 && r() > 0.6) {
          const trail = 5 + Math.floor(r() * 12)
          for (let j = 0; j < trail; j++)
            ellipse(a + Math.sin(j) * 2, b + j * 1.5, 2.6, 2, j % 3 ? moss : grass)
        }
        ellipse(a, b, 5 + r() * 3, 3 + r() * 3, soil)
        ellipse(a, b - 2, 5 + r() * 3, 2 + r() * 3, moss)
        if (i < 2 && r() > 0.78) crag(a, b, 5 + r() * 8, 6 + r() * (peak ? 21 : 10))
        for (let j = 0; j < 7; j++) {
          const sx = a + r() * 12 - 6,
            sy = b + r() * 4 - 2
          poly(
            [
              [sx - 1.8, sy],
              [sx + r() * 7 - 4, sy - 2 - r() * 8],
              [sx + 1.7, sy],
            ],
            j % 3 ? grass : sun,
          )
          if (r() > 0.91) ellipse(sx, sy - 5, 1.9, 1.5, r() > 0.5 ? blossom : '#fff4be')
        }
      }
    })
  }
  // Tint the original Heart Crystal once, including on browsers without canvas filters.
  const runeGems = []
  function runeGem(blue) {
    const index = Number(blue)
    if (runeGems[index]) return runeGems[index]
    const tile = document.createElement('canvas')
    tile.width = tile.height = 36
    const g = tile.getContext('2d')
    g.imageSmoothingQuality = 'high'
    if ('filter' in g)
      g.filter = blue ? 'hue-rotate(42deg) saturate(1.6)' : 'hue-rotate(-30deg) saturate(1.35)'
    g.drawImage(art.prop1, 0, 0, art.prop1.width, art.prop1.height * 0.87, 0, 0, 36, 36)
    g.filter = 'none'
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = blue ? '#146dff42' : '#00cd6933'
    g.fillRect(0, 0, 36, 36)
    return (runeGems[index] = tile)
  }
  function runeCrystal(p, i, front) {
    const seed = p * 41 + i + (front ? 11 : 0)
    const a = (i - 5) * 10.3,
      b = (front ? 1 : -1) * (30 - Math.abs(a) * 0.53) + rand(seed) * 3
    const h = (i % 5 === 0 ? 22 : 11) + rand(seed + 17) * 5
    return { a, b, h, seed }
  }
  function floorRune(p, front = false) {
    const blue = model.s.board[p].rune === 'mana'
    const [x, y] = coord(p),
      [right] = project(p, 1)
    const tint = blue ? '#328aff' : '#22ec89',
      light = blue ? '#a6faff' : '#c4ffae'
    const time = reducedMotion.matches ? 0 : now * 0.001
    c.save()
    c.translate(x, y)
    c.scale((right - x) / 60, (right - x) / 60)
    if (!front) {
      c.save()
      c.scale(1, 0.68)
      shadow(0, 2, 48)
      glow(0, 0, 44, tint, 0.47 + 0.1 * Math.sin(time * 2 + p))
      ellipse(0, 0, 22, 22, blue ? '#05195880' : '#00362c80', '#ffde9180', 1)
      c.save()
      c.rotate(time * 0.22)
      c.setLineDash([9, 4, 1, 4])
      ellipse(0, 0, 25, 25, null, light, 1)
      c.restore()
      c.restore()
      c.shadowColor = blue ? '#003aff' : '#008550'
      c.shadowBlur = 5
      c.lineJoin = 'round'
      if (blue) {
        poly(
          [
            [0, -17],
            [11, 0],
            [0, 15],
            [-11, 0],
          ],
          '#0653b9',
          '#ffebab',
          1.6,
        )
        poly(
          [
            [0, -14],
            [0, 10],
            [-8, 0],
          ],
          '#78f6ff',
        )
        poly(
          [
            [0, -14],
            [8, 0],
            [0, 4],
          ],
          '#259aff',
        )
        poly(
          [
            [0, -9],
            [3, 0],
            [0, 7],
            [-3, 0],
          ],
          '#ffffff',
        )
        for (const d of [-1, 1])
          poly(
            [
              [d * 10, 8],
              [d * 16, -3],
              [d * 12, 0],
              [d * 13, -7],
              [d * 18, -7],
            ],
            '#bdf9ff',
          )
      } else {
        // Four spearhead arms with a central emerald.
        for (let i = 0; i < 4; i++) {
          poly(
            [
              [-4, 0],
              [-3, -9],
              [-6, -11],
              [0, -17],
              [6, -11],
              [3, -9],
              [4, 0],
            ],
            '#fffadc',
            '#e5af4c',
            1,
          )
          poly(
            [
              [0, -15],
              [3, -11],
              [0, -5],
            ],
            '#6bed99',
          )
          c.rotate(pi / 2)
        }
        poly(
          [
            [0, -6],
            [6, 0],
            [0, 6],
            [-6, 0],
          ],
          '#009356',
          '#ffe693',
          1.5,
        )
        poly(
          [
            [0, -4],
            [0, 2],
            [-3, 0],
          ],
          '#dbfffd',
        )
      }
      c.shadowBlur = 0
    }
    // Draw the near lip after the actor's boots, leaving the center walkable.
    const gem = runeGem(blue)
    for (let i = 0; i <= 10; i++) {
      if (!front && (i === 0 || i === 10)) continue
      const { a, b, h, seed } = runeCrystal(p, i, front)
      shadow(a, b + 3, h * 0.86)
      sprite(gem, a, b + 5, h, a < 0)
      if (i % 2 === 0 || i === 5) {
        c.save()
        c.translate(a, b + 3)
        c.rotate(Math.sign(a) * 0.22)
        const peak = [0, -h],
          foot = [0, 0],
          facet = [1, -h * 0.64]
        poly(
          [peak, [-4, -h * 0.61], [-3, -2], foot, [4, -2], [5, -h * 0.59]],
          blue ? '#063488' : '#006349',
          light,
          0.55,
        )
        poly([peak, [-4, -h * 0.61], facet], '#f1ffff')
        poly([peak, facet, [5, -h * 0.59]], light)
        poly([facet, [5, -h * 0.59], [4, -2], foot], blue ? '#118bee' : '#00c280')
        poly([facet, [-4, -h * 0.61], foot], blue ? '#65dbff' : '#61fba9')
        c.restore()
      }
      const sparkle = Math.pow(Math.max(0, Math.sin(time * 2.3 + seed * 3.7)), 12)
      if (sparkle > 0.05) {
        const sx = a + Math.sign(a) * h * 0.2,
          sy = b + 5 - h * 0.8
        glow(sx, sy, 10, tint, sparkle)
        c.globalAlpha = sparkle
        poly(
          [
            [sx, sy - 5],
            [sx + 1, sy - 1],
            [sx + 4, sy],
            [sx + 1, sy + 1],
            [sx, sy + 5],
            [sx - 1, sy + 1],
            [sx - 4, sy],
            [sx - 1, sy - 1],
          ],
          '#fffde2',
        )
        c.globalAlpha = 1
      }
    }
    if (front && G.at(model.s, p)) label(blue ? '+' + G.manaBonus : '+18', 0, 32, light, 16)
    c.restore()
  }
  // The painting behind the field, already at screen size. Scaling it again for every change of
  // the ground is what made the picture stall.
  let backdrop = null, backdropKey = ''
  function scenery(img, W, H) {
    const key = [model.s.level, W, H, img.width].join()
    if (backdropKey === key) return backdrop
    backdropKey = key
    backdrop = document.createElement('canvas')
    backdrop.width = W
    backdrop.height = H
    const g = backdrop.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, 0, -H * 0.055, W, H * 1.055)
    g.fillStyle = ['#081c3133', '#07182724', '#1e0d212a', '#17355a2e', '#0610202e'][G.theme(model.s.level)]
    g.fillRect(0, 0, W, H)
    return backdrop
  }
  // Everything the painted ground depends on. Most calls for a new one change nothing you can see.
  let surface = '', spare = null
  const surfaceKey = () => [model.s.level, canvas.width, canvas.height, left, top, w, h, ...G.cells.map((p) => model.s.board[p].h + model.s.board[p].ground)].join()
  function ground() {
    const s = model.s,
      img = art[G.maps[s.level].art],
      W = canvas.width,
      H = canvas.height,
      key = surfaceKey()
    if (painted && surface === key) {
      cache = painted
      return
    }
    // Paint into the canvas before last, unless a flood still shows it.
    const old = painted
    cache = spare && spare.width === W && spare.height === H && !effects.some((e) => e.before === spare) ? spare : document.createElement('canvas')
    spare = old
    if (cache.width !== W || cache.height !== H) {
      cache.width = W
      cache.height = H
    }
    surface = key
    c = cache.getContext('2d')
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.imageSmoothingQuality = 'high'
    c.drawImage(scenery(img, W, H), 0, 0)
    c.setTransform(scale * dpr, 0, 0, scale * dpr, left * dpr, top * dpr)
    // Draw the valley first, then the foothills and summits over it.
    currents.length = 0
    waterMask = null
    for (const height of [0, 1, 2]) {
      const water = new Set()
      for (const p of G.cells) {
        if (s.board[p].h !== height) continue
        const t = s.board[p],
          [x, y] = coord(p)
        if (t.ground === 'gap') continue
        if (t.h) hillside(p, t, x, y)
        const d = diamond(p)
        if (t.ground === 'bridge') {
          poly(d, '#4b4145', '#ffc993', 3)
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 3; j++) {
              const corner = (r, t) => project(p, r / 4 - t / 3, r / 4 + t / 3 - 1)
              poly(
                [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)],
                i % 2 ? '#9d8760' : '#bfaa81',
                '#382d31',
                1,
              )
            }
        }
        if (t.ground === 'ice') iceTile(p, x, y)
        if (t.ground === 'snow') snowTile(p, x, y)
        if (t.ground === 'water') {
          water.add(p)
          continue
        }
        if (!t.h) {
          poly(d, '#132c3914', '#10243473', 1.8)
          poly(diamond(p, 0.978), null, '#ffffdc5e', 1)
        } else {
          poly(diamond(p, 0.97), null, '#fff8c255', 1)
          for (let j = 0; j < t.h; j++) {
            const yy = y + h * 0.53 - j * 6
            poly(
              [
                [x - 8, yy + 3],
                [x, yy - 1],
                [x + 8, yy + 3],
              ],
              null,
              '#1d3027bb',
              4,
              false,
            )
            poly(
              [
                [x - 8, yy + 3],
                [x, yy - 1],
                [x + 8, yy + 3],
              ],
              null,
              t.h === 2 ? '#fff4aa' : '#fffbd7',
              2,
              false,
            )
          }
        }
        if (t.ground === 'brush') {
          shadow(x, y, 60)
          shrub(p, x, y)
        }
      }
      if (height === 0) chasm(new Set(G.cells.filter((p) => s.board[p].ground === 'gap')))
      river(water)
    }
    c = ctx
  }
  function circle(x, y, r, color, spin = 1) {
    c.save()
    c.translate(x, y)
    c.scale(1, 0.48)
    c.rotate(now * 0.0008 * spin)
    for (const size of [r, r * 0.84]) ellipse(0, 0, size, size, null, color, 2)
    for (let j = 0; j < 8; j++) {
      c.rotate(pi / 4)
      poly(
        [
          [0, -r - 7],
          [5, -r],
          [0, -r + 8],
          [-5, -r],
        ],
        color,
      )
      for (let k = 1; k < 5; k++) {
        const a = (k * pi) / 20
        ellipse((r - 4) * Math.cos(a), (r - 4) * Math.sin(a), 1.5, 1.5, color)
      }
    }
    c.restore()
  }
  const palette = {
    gold: '#ffcb54',
    moon: '#a9c8ff',
    arc: '#b890ff',
    venom: '#8aff76',
    time: '#94bfff',
    spirit: '#4dffd6',
    fire: '#ff652b',
    burn: '#ff9a3a',
    heal: '#56ffd0',
    leaf: '#97fc53',
    guard: '#69cbff',
    hit: '#fff1c6',
  }
  // Diamond edges run clockwise from the left corner. Only exposed edges
  // belong to the range, including holes around impassable terrain.
  const edgeSteps = [
    [-1, 0],
    [0, -1],
    [1, 0],
    [0, 1],
  ]
  // Every reachable tile is tinted on its own surface, exactly where a tap selects it.
  // The border follows the real height; parts hidden behind a hill are dashed.
  const helpful = [5, 6, 11, 16, 18, 19, 25, 27, 31, 34, 37, 44]
  const moveInk = { dash: '#a5e4ffb0', shade: '#052b5299', line: '#4ecbff' }
  const floodInk = { dash: '#bff6ffc0', shade: '#04304a99', line: '#48dcff' }
  const reachInk = (a) => helpful.includes(a)
    ? { low: '#2fe0b030', high: '#5fffd03d', edge: '#a8ffe44d', dash: '#b4ffe8b0', shade: '#04382f99', line: '#4dffcb' }
    : { low: '#ff5a3c30', high: '#ff7a523d', edge: '#ffc2a04d', dash: '#ffcfa8b0', shade: '#4a0d0899', line: '#ff8a4f' }
  // The whole area a skill can reach, tinted even where nobody stands.
  function reachTint(s, tiles, ink) {
    for (const p of tiles) {
      if (model.legal.includes(p)) continue
      c.save()
      topClip(p, ...coord(p))
      poly(diamond(p, 0.9), s.board[p].h ? ink.high : ink.low, ink.edge, 1)
      c.restore()
    }
  }
  function movementTint(s, legal) {
    for (const p of legal) {
      c.save()
      topClip(p, ...coord(p))
      poly(diamond(p, 0.9), s.board[p].h ? '#5fd0ff4d' : '#2fa8ff38', '#a9e6ff66', 1)
      c.restore()
    }
  }
  function movementOutline(s, legal, ink = moveInk) {
    const tiles = new Set(legal)
    if (ink === moveInk) tiles.add(s.units[model.id].p)
    const border = (p) => {
      const corners = diamond(p)
      c.beginPath()
      for (let i = 0; i < 4; i++) {
        const q = G.offset(p, ...edgeSteps[i])
        if (tiles.has(q) && s.board[q].h === s.board[p].h) continue
        c.moveTo(...corners[i])
        c.lineTo(...corners[(i + 1) % 4])
      }
    }
    c.save()
    c.lineCap = 'round'
    c.setLineDash([5, 7])
    c.strokeStyle = ink.dash
    c.lineWidth = 1.6
    for (const p of tiles) {
      // A reachable hill in front already shows its own tile, so dashes there would only add noise.
      const front = [[1, 0], [0, 1], [1, 1]].map((d) => G.offset(p, ...d))
      if (front.some((q) => tiles.has(q) && s.board[q].h > s.board[p].h)) continue
      border(p)
      c.stroke()
    }
    c.setLineDash([])
    for (const p of tiles) {
      c.save()
      topClip(p, ...coord(p))
      border(p)
      c.strokeStyle = ink.shade
      c.lineWidth = 4.6
      c.stroke()
      c.strokeStyle = ink.line
      c.lineWidth = 2.6
      c.stroke()
      c.restore()
    }
    c.restore()
  }
  function overlay() {
    abyssMotes()
    flowingWater()
    dryAhead(innerWidth / scale, innerHeight / scale)
    const { s, legal, action, first, preview, threat, busy } = model
    const moving = action === 0 && !s.deploying
    for (const p of G.cells) {
      const [x, y] = coord(p),
        t = s.board[p]
      if (t.ground === 'ice' && !reducedMotion.matches) {
        const flash = Math.max(0, Math.sin(now / 510 + p * 7)) ** 7
        if (flash > 0.05) frostSpark(x + rand(p) * 58 - 29, y + rand(p + 22) * 22 - 11, flash * 7)
      }
      c.save()
      topClip(p, x, y)
      if (t.flame || t.eden || (Array.isArray(first) && first.includes(p))) {
        const tint = t.flame ? '#ff6027' : t.eden ? '#52ed88' : '#ffd087'
        // The fire speaks for itself, so its tile only needs a hint of the marker.
        poly(diamond(p, 0.96), tint + (t.flame ? '24' : '66'), tint + (t.flame ? '99' : ''), t.flame ? 1.6 : 3)
        glow(x, y, 43, tint, 0.4 + 0.24 * Math.sin(now / 270))
      }
      if (threat?.includes(p)) poly(diamond(p, 0.96), '#e224334a', '#ff947d', 1.5)
      if (!busy && !moving && legal.includes(p)) {
        const move = action === 0,
          good = helpful.includes(action),
          // A real target among empty tiles in range beats brighter than the area around it.
          lone = !s.deploying && legal.length < (model.reach?.length || 0),
          beat = reducedMotion.matches ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260)
        const g = c.createLinearGradient(x, y - h, x, y + h)
        g.addColorStop(0, move ? '#0c90ff88' : good ? '#04a99070' : '#eb424975')
        g.addColorStop(1, move ? '#00ccff70' : good ? '#66ffcc62' : '#f4ae7350')
        poly(diamond(p, 0.966), g, move ? '#87edffda' : good ? '#a1ffe7' : '#ffb19a', lone ? 3 : 1.8)
        if (lone) poly(diamond(p, 0.78 + 0.08 * beat), null, good ? '#eafff8' : '#fff0c8', 2)
      }
      if (preview?.includes(p)) poly(diamond(p, 0.95), '#ffeb9499', '#fff3ad', 2.5)
      if ((hover === p || first === p) && !busy) {
        poly(diamond(p, 0.98), moving ? null : '#fff8c632', '#fffdd5', 3.5)
        if (legal.includes(p)) poly(diamond(p, 0.84), null, '#ffffffb0', 1.5)
      }
      c.restore()
    }
    for (const m of s.deploying ? [] : s.marks) {
      for (const p of G.area(m.p)) {
        c.save()
        topClip(p, ...coord(p))
        poly(diamond(p, 0.93), '#e61e3d80', '#ffae74', 2.5)
        c.restore()
      }
      const [x, y] = coord(m.p)
      glow(x, y, 70, '#ff3627', 0.55)
      circle(x, y, 57, '#ffed8e', -2)
    }
    // Ground that breaks at turn end, and the gates of next turn's reinforcements.
    for (const p of s.cracks || []) {
      const [x, y] = coord(p), beat = 0.5 + 0.3 * Math.sin(now / 260)
      c.save()
      topClip(p, x, y)
      poly(diamond(p, 0.95), 'rgba(255,140,30,' + beat * 0.55 + ')', '#ffc36b', 2.5)
      for (const [a, b, d, e] of [[-34, -3, -8, 4], [-8, 4, 6, -9], [6, -9, 33, 2], [-8, 4, 2, 17]])
        poly([[x + a, y + b], [x + d, y + e]], null, '#1c0a05', 4, false)
      c.restore()
    }
    weatherSigns(s)
    // Open starting tiles carry a faint summoning circle etched into the ground.
    if (s.deploying)
      for (const p of model.legal) {
        if (G.at(s, p)) continue
        const [x, y] = coord(p),
          beat = reducedMotion.matches ? 0.5 : 0.5 + 0.5 * Math.sin(now / 520 + p)
        glow(x, y, 46, '#ffd98a', 0.16 + 0.12 * beat)
        c.save()
        topClip(p, x, y)
        c.globalAlpha = 0.62 + 0.3 * beat
        c.translate(x, y)
        c.scale(1, 0.5)
        ellipse(0, 0, 37, 37, '#0a1c3440', '#f3d694', 2)
        ellipse(0, 0, 30, 30, null, '#a9e6ee', 1.2)
        const star = (turn) => [0, 1, 2].map((i) => {
          const a = turn + (i * tau) / 3
          return [30 * Math.cos(a), 30 * Math.sin(a)]
        })
        poly(star(pi / 2), null, '#f3d694', 1.4)
        poly(star(-pi / 2), null, '#f3d694', 1.4)
        ellipse(0, 0, 9, 9, null, '#a9e6ee', 1.4)
        c.restore()
      }
    for (const { unit, p, free } of s.deploying ? [] : G.fallen(s)) {
      const [x, y] = coord(p),
        col = free && edenReach().includes(p) ? '#7dffa0' : free ? '#bdeeff' : '#ff9a7a'
      glow(x, y, 28, col, 0.25)
      ellipse(x, y + 1, 20, 8, '#0a182c55', col, 1.4)
    }
    for (const u of s.deploying ? [] : G.reinforcements(s)) gate(u.p)
    const route = model.routePlan?.path || model.route
    if (route?.length && !busy) {
      const pts = [coord(s.units[model.id].p), ...route.map(coord)]
      c.save()
      c.setLineDash([5, 7])
      c.lineCap = 'round'
      c.lineDashOffset = -now / 60
      poly(pts, null, '#fffae1', 4, false)
      c.restore()
    }
  }
  const arrow = (p, dir, color, shift = 0, size = 1) => {
    const q = G.offset(p, ...dir) ?? p, [x, y] = coord(p), [a, b] = coord(q)
    const flat = [dir[0] - dir[1], (dir[0] + dir[1]) * 0.5], n = Math.hypot(...flat) || 1
    const ux = q === p ? flat[0] / n : (a - x) / (Math.hypot(a - x, b - y) || 1), uy = q === p ? flat[1] / n : (b - y) / (Math.hypot(a - x, b - y) || 1)
    const at = (f, g) => [x + ux * (f * size + shift) - uy * g * size, y + uy * (f * size + shift) + ux * g * size * 0.6]
    poly([at(14, 0), at(-2, 11), at(1, 4), at(-15, 4), at(-15, -4), at(1, -4), at(-2, -11)], color, '#0a1c34aa', 1.5)
  }
  // A rift opening in the ground where a foe will step out next turn. It never tells which foe.
  function gate(p) {
    const [x, y] = coord(p), still = reducedMotion.matches,
      beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 420 + p), spin = still ? 0.3 : now / 2600
    glow(x, y, 72, '#a3122f', 0.4 + 0.2 * beat)
    c.save()
    topClip(p, x, y)
    c.translate(x, y)
    c.scale(1, 0.5)
    const pit = c.createRadialGradient(0, 0, 4, 0, 0, 41)
    pit.addColorStop(0, '#050008')
    pit.addColorStop(0.62, '#1d0524')
    pit.addColorStop(0.86, '#6d1030')
    pit.addColorStop(1, '#d8324a00')
    ellipse(0, 0, 41, 41, pit)
    c.rotate(spin)
    ellipse(0, 0, 38, 38, null, '#e9b765', 2.4)
    ellipse(0, 0, 31, 31, null, '#ff5a60', 1.3)
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6)
      poly([[31, 0], [34.5, -4], [38, 0], [34.5, 4]], '#ffdf9a')
      poly([[13, -2], [29, 0], [13, 2]], 'rgba(255,72,84,' + (0.35 + 0.45 * beat) + ')')
    }
    c.restore()
  }
  // The crest that floats over the rift: a horned war mask on a gold-rimmed blade shield.
  function omen(x, y, id) {
    const still = reducedMotion.matches, t = still ? 0 : now
    c.save()
    const beam = c.createLinearGradient(0, y - 96, 0, y)
    beam.addColorStop(0, '#ff3d5200')
    beam.addColorStop(1, '#ff3d5270')
    poly([[x - 26, y - 96], [x + 26, y - 96], [x + 33, y], [x - 33, y]], beam)
    for (let i = 0; i < 7; i++) {
      const f = (t / 1900 + rand(i + id)) % 1
      glow(x + Math.sin(i * 2.4) * 27, y - 88 * f, 6, i % 2 ? '#ff6a5e' : '#ffcf8a', Math.sin(pi * f) * 0.8)
    }
    c.translate(x, y - 58 + Math.sin(t / 520 + id) * 3.5)
    c.shadowColor = '#ff2f48'
    c.shadowBlur = 12
    const crest = [[0, -29], [9, -21], [22, -18], [20, 4], [0, 29], [-20, 4], [-22, -18], [-9, -21]]
    poly(crest, '#220a1d', '#f0c374', 2.6)
    c.shadowBlur = 0
    poly(crest.map(([a, b]) => [a * 0.8, b * 0.8]), '#6b1329', '#ff7a6a88', 1)
    // Horns, brow and jaw of the mask, then the burning eyes.
    for (const side of [-1, 1]) {
      poly([[side * 5, -7], [side * 11, -9], [side * 14.5, -17], [side * 15, -7], [side * 9.5, -1.5]], '#ffe2ad')
      poly([[side * 1, -7], [side * 9, -5], [side * 8.5, 5], [side * 4, 12], [side * 1, 14]], '#ffe2ad')
      poly([[side * 2.4, 0.5], [side * 7.4, -2.6], [side * 6.4, 2.6]], '#ff2b3f')
    }
    c.restore()
  }
  // Everything the field announces: falling rocks, lightning, the current, the wind and avalanche lanes.
  function weatherSigns(s) {
    const map = G.maps[s.level], still = reducedMotion.matches
    const beat = still ? 0.6 : 0.5 + 0.5 * Math.sin(now / 240)
    const front = effects.find((e) => e.before)
    if (map.flow)
      for (const p of G.cells) {
        if (front?.path.includes(p) && now - front.start < surgeDelay(front, p)) continue
        const q = G.offset(p, ...map.flow)
        if (s.board[p].ground !== 'water' || q == null || !['water', 'gap'].includes(s.board[q].ground)) continue
        const fall = s.board[q].ground === 'gap'
        c.save()
        c.globalAlpha = fall ? 0.65 + 0.3 * beat : 0.42
        arrow(p, map.flow, fall ? '#ff8a62' : '#d9fbff', still ? 0 : ((now / 45 + p) % 14) - 7, fall ? 1 : 0.8)
        c.restore()
      }
    if (s.deploying) return
    for (const m of s.strikes || []) {
      const bolt = m.kind === 'bolt', col = bolt ? '#cdb4ff' : '#ffb765'
      const pool = bolt && s.board[m.p].ground === 'water' ? G.flood(s, m.p, 'water') : [m.p]
      for (const p of pool) {
        c.save()
        topClip(p, ...coord(p))
        poly(diamond(p, 0.95), bolt ? 'rgba(150,110,255,' + (0.2 + 0.3 * beat) + ')' : 'rgba(255,120,30,' + (0.2 + 0.3 * beat) + ')', col, 2.6)
        c.restore()
      }
      const [x, y] = coord(m.p)
      glow(x, y, 62, col, 0.4 + 0.3 * beat)
      ellipse(x, y, 36 - 8 * beat, 17 - 4 * beat, null, col, 2)
    }
    const o = hover != null && s.board[hover]?.obj
    // A boulder rolls away from whoever strikes it, so its lane follows the active hero.
    const lane = [6, 8, 9].includes(o?.kind) ? G.trapPath(s, hover, s.units[model.id]?.enemy ? null : s.units[model.id]?.p) || [] : []
    for (const p of lane) {
      c.save()
      topClip(p, ...coord(p))
      const [fill, edge] = o.kind === 8 ? ['#ffe04a60', '#fff6b8'] : o.kind === 9 ? ['#ff9c4a60', '#ffd9a8'] : ['#d9f2ff70', '#ffffff']
      poly(diamond(p, 0.94), fill, edge, 2)
      c.restore()
    }
    // Once cracked, or when pointed at, the dam shows how far its water would reach.
    if (map.dam) {
      const p = G.cells.find((p) => s.board[p].obj?.kind === 7)
      if (p != null && (s.board[p].obj.hp === 1 || hover === p)) {
        const path = G.floodPath(s, p)
        for (const q of path) {
          c.save()
          topClip(q, ...coord(q))
          poly(diamond(q, 0.95), 'rgba(70,205,255,' + (0.13 + 0.09 * beat) + ')')
          c.restore()
        }
        movementOutline(s, path, floodInk)
      }
    }
    if (G.gusty(s))
      for (const u of s.units) if (u.hp > 0 && !G.sheltered(s, u)) arrow(u.p, map.gale, '#ffffff', 30 + 6 * beat, 1.7)
  }
  // Signs that must stay above the figures standing on the tile.
  function weatherIcons(s) {
    if (s.deploying) return
    for (const m of s.strikes || []) {
      const [x, y0] = coord(m.p), t = G.at(s, m.p)
      const y = y0 - (t ? stature(t) + 46 : 62) + (reducedMotion.matches ? 0 : 4 * Math.sin(now / 260))
      glow(x, y, 34, m.kind === 'bolt' ? '#a27bff' : '#ff8c32', 0.7)
      if (m.kind === 'bolt') poly([[x + 3, y - 20], [x - 11, y + 3], [x - 1, y + 3], [x - 5, y + 20], [x + 12, y - 5], [x + 2, y - 5], [x + 8, y - 20]], '#fff3a8', '#4b2a91', 2.4)
      else {
        for (const [dx, len] of [[-9, 13], [1, 19], [10, 12]]) {
          c.beginPath()
          c.moveTo(x + dx, y - 20)
          c.lineTo(x + dx, y - 20 - len)
          c.strokeStyle = '#ffd9a0'
          c.lineWidth = 2.6
          c.stroke()
        }
        poly([[x - 15, y - 1], [x - 11, y - 12], [x - 1, y - 16], [x + 8, y - 13], [x + 15, y - 2], [x + 10, y + 9], [x + 1, y + 15], [x - 10, y + 9]], '#a98a6b', '#3a2416', 2.4)
        poly([[x - 11, y - 12], [x - 3, y - 5], [x + 8, y - 13]], null, '#e9d0ad', 2, false)
        poly([[x - 3, y - 5], [x - 1, y + 4], [x - 6, y + 8]], null, '#5b3d28', 1.8, false)
      }
      label((m.kind === 'bolt' ? L('Lightning', 'ฟ้าผ่า') : L('Rockfall', 'หินถล่ม')) + ' −' + m.n, x, y0 + 28, m.kind === 'bolt' ? '#e8dcff' : '#ffdcae', 16)
    }
  }
  // Left half of the sheet is the cracked wall, right half the one about to burst.
  function dam(x, y, o) {
    const img = art.prop7, half = img.width / 2, tall = 116, wide = (tall * half) / img.height
    const shake = o.hp === 1 && !reducedMotion.matches ? 1.1 * Math.sin(now / 38) : 0
    c.drawImage(img, o.hp === 1 ? half : 0, 0, half, img.height, x - wide / 2 + shake, y + 24 - tall, wide, tall)
    if (reducedMotion.matches) return
    for (let i = 0; i < (o.hp === 1 ? 12 : 4); i++) {
      const t = (now / (o.hp === 1 ? 620 : 1100) + rand(i + 3)) % 1
      ellipse(x + (rand(i * 5) - 0.5) * wide * 0.6, y - 34 + t * 50, 2.6, 4 - t * 2, 'rgba(190,247,255,' + 0.85 * (1 - t) + ')')
    }
  }
  // Small arcs leap around a storm crystal now and then.
  function crackle(p, x, y) {
    const beat = Math.floor(now / 130) + p * 7
    if (rand(beat) < 0.45) return
    const a = rand(beat + 1) * tau, r = 26 + rand(beat + 2) * 16
    const at = (k) => [x + Math.cos(a + k * 0.5) * r + (rand(beat + k * 9) - 0.5) * 9, y - 34 + Math.sin(a + k * 0.5) * r * 0.8 + (rand(beat + k * 5) - 0.5) * 9]
    const points = [0, 1, 2, 3].map(at)
    poly(points, null, '#47d9ff', 4, false)
    poly(points, null, '#f4ffff', 1.6, false)
  }
  // Mountains share one foot line with the tile. Two shapes, mirrored and sized a little differently, make a range.
  // One that would hide somebody, or a tile being chosen, turns to glass.
  const behind = (p) => [G.offset(p, -1, -1), G.offset(p, -1, 0), G.offset(p, 0, -1)]
  function mountain(p) {
    const [x, y] = coord(p), img = art.mountains
    const kin = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([a, b]) => G.rock(model.s, G.offset(p, a, b))).length
    const tall = 0.9 + 0.075 * kin + 0.12 * rand(p * 3), side = rand(p * 5) < 0.5 ? -1 : 1
    const [back, ...near] = behind(p)
    const hides = (q) => q != null && (G.at(model.s, q) || G.obj(model.s, q) || (!model.busy && (hover === q || model.legal.includes(q))))
    const veil = hides(back) ? 0.42 : near.some((q) => q != null && G.at(model.s, q)) ? 0.8 : 1
    const wide = 139 / (1 - perspective * (G.X(p) + G.Y(p) - 9)), size = 300, high = wide * tall
    c.save()
    c.globalAlpha *= veil
    c.translate(x, y + h * 1.12)
    c.scale(side, 1)
    c.drawImage(img, G.theme(model.s.level) * size, (rand(p * 7) < 0.45 ? 1 : 0) * size, size, size, -wide / 2, -high, wide, high)
    c.restore()
  }
  function prop(p, o) {
    const [x, y] = coord(p),
      k = o.kind,
      size = [102, 82, 0, 73, 105, 91, 88, 104, 92, 82][k]
    shadow(x + 4, y + 5, 62)
    if (k === 1 || k === 4) glow(x, y - 40, 72, k === 1 ? '#00ffe6' : '#dc27ff', 0.47)
    if (k === 8) glow(x, y - 34, 84, '#ffe25e', 0.36 + 0.16 * (reducedMotion.matches ? 0 : Math.sin(now / 240 + p)))
    if (k === 5) iceWall(p, x, y, o.hp < o.max, o.turned)
    else if (k === 6) cornice(p, x, y, o.dir)
    else if (k === 7) dam(x, y, o)
    else sprite(art['prop' + k], x, y + 13, size)
    if (k === 1 || k === 4)
      for (let i = 0; i < 6; i++) {
        const v = (now * 0.0006 + rand(i)) % 1
        glow(x + rand(i + p) * 65 - 32, y - v * 100, 5, '#fffabc', Math.sin(v * pi))
      }
    if (k === 8 && !reducedMotion.matches) crackle(p, x, y)
    if (k === 7) {
      // Two pips, one for each blow it can still take.
      for (let i = 0; i < o.max; i++) {
        const a = x + (i - 0.5) * 24, b = y - size - 6
        poly([[a, b - 8], [a + 9, b], [a, b + 8], [a - 9, b]], i < o.hp ? '#6fe9ff' : '#142433', '#0a1622', 2.4)
      }
    } else if (o.hp < o.max || k === 4 || (hover === p && ![6, 8, 9].includes(k)))
      health(x, y - size - 1, o.hp / o.max, k === 4 ? '#ed75ff' : '#ffdd87')
  }
  function health(x, y, f, color, len = 44) {
    const x0 = x - len / 2
    c.fillStyle = '#0a1020'
    c.fillRect(x0 - 1.5, y - 1.5, len + 3, 7)
    c.fillStyle = color
    c.fillRect(x0, y, len * f, 4)
    c.fillStyle = '#ffffff80'
    c.fillRect(x0, y, len * f, 1.2)
    c.fillStyle = '#05132991'
    for (let j = 1; j < 4; j++) c.fillRect(x0 + (len * j) / 4, y, 1, 4)
  }
  // At 40% or less, the point where the game starts guiding heroes to a mana rune, the bar pulses.
  function manaBar(x, y, u, len = 44) {
    const x0 = x - len / 2,
      f = model.s.practice ? 1 : u.mp / u.maxMp,
      low = f <= 0.4,
      pulse = low ? (reducedMotion.matches ? 1 : 0.5 + 0.5 * Math.sin(now / 210)) : 0
    c.fillStyle = '#0a1020'
    c.fillRect(x0 - 1.5, y, len + 3, 5)
    if (low) {
      c.strokeStyle = 'rgba(255,196,92,' + (0.35 + 0.65 * pulse) + ')'
      c.lineWidth = 1.6
      c.strokeRect(x0 - 1.5, y, len + 3, 5)
    }
    c.fillStyle = '#5b7bff'
    c.fillRect(x0, y + 0.8, len * f, 3.2)
  }
  // A single timeline drives poses, world motion, audio cues, and combat resolution.
  let clock = 0,
    heldTime = 0,
    freezeAt = Infinity,
    freezeFor = 0,
    sealShock = -Infinity
  // Hold one peak frame per combo. Keep input and the audio clock running.
  function hitStop(ms) {
    if (reducedMotion.matches || freezeFor) return
    freezeAt = now + 34
    freezeFor = ms
  }
  function prepareDance(a) {
    const targets = G.affected(model.s,43,a.target).slice(1)
    if (!targets.length || reducedMotion.matches) return
    a.nextCut = 0
    a.passes = Ultimate.cuts.map((beat,i) => {
      const p = targets[i % targets.length]
      const [x,y] = coord(p)
      const dir = i%2 ? -1 : 1
      const angle = [.54,-.82,-.22,.94,-.6,.17,-.99][i]
      return {p, angle, dir, at:a.release+beat*(a.hit-a.release),
        end:[x+dir*48,y+Math.sin(angle)*dir*22]}
    })
  }
  function advanceDance(a) {
    while (a.nextCut<a.passes.length && a.t>=a.passes[a.nextCut].at) {
      const pass = a.passes[a.nextCut++]
      const victim = G.at(model.s,pass.p)
      if (victim) reactions.set(victim.id,{type:'slash',power:.56,dir:pass.dir,time:now})
      effects.push({...pass, danceCut:true, start:now, ms:a.fast?145:245,
        color:a.nextCut%2 ? '#78ff9c' : '#c485ff'})
    }
  }
  function danceCut(e,t) {
    const [x,y] = coord(e.p)
    const speed = 1-(1-t)**4
    c.save()
    c.translate(x,y-48)
    c.rotate(e.angle)
    c.scale(e.dir,1)
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = (1-t)**1.6
    const head = 22 + speed*114, tail = -115 + speed*81
    glow(0,0,78,e.color,.65)
    poly([[tail,0],[0,-10],[head,0],[0,6]],e.color)
    poly([[tail,0],[0,-3],[head,0],[0,2]],'#fffaff')
    for (let i=0;i<9;i++) {
      const dx = (25+rand(i+13)*90)*speed
      const dy = (rand(i+9)-.5)*114*speed
      poly([[dx,dy],[dx+19,dy*1.19]],null,e.color,2,false)
    }
    c.restore()
  }
  async function play(clip, resolveHit) {
    if ((clip.ultimate || clip.a === 50) && !loaded['ultimate' + clip.a]) await fetchArt('ultimate' + clip.a)
    if (clip.a === 47 && !loaded.pillar) await fetchArt('pillar')
    if (clip.a === 51 && !(loaded['phoenix-fly'] && loaded.blast && loaded.flame)) await Promise.all(['phoenix-fly', 'blast', 'flame'].map(fetchArt))
    if (clip.a === 42 && !(loaded.sun && loaded.blast)) await Promise.all(['sun', 'blast'].map(fetchArt))
    if (anim) throw new Error('Overlapping unit turns')
    return new Promise((resolve, reject) => {
      anim = { ...clip, t: 0, elapsed: 0, resolve, resolveHit, reject }
      const u = model.s.units[anim.id]
      if (clip.a === 43) prepareDance(anim)
      if (clip.walk) {
        if (u.wings) AudioScene.play('gather')
        return
      }
      // Alternate enemies' heavy follow-ups on even rounds and use them for ranged boss blows.
      if (u.enemy) anim.heavyPose = model.s.turn % 2 === 0 || (u.k === 5 && G.dist(u.p, clip.target) > 1)
      if (clip.leap) anim.rise = model.s.board[clip.target].h ? 0 : depth
      anim.groundBefore = groundKey()
      if (clip.a === 39) anim.line = coord(G.affected(model.s, 39, clip.target, clip.from).at(-1))
      if (clip.a === 49) anim.element = G.spiritOf(model.s.board[clip.target])
      // Clear the interface so a set piece has the whole screen.
      document.body.classList.toggle('spectacle', Spectacle.has(clip) && !clip.fast)
      if (clip.ultimate) AudioScene.ultimate(clip.a, 'charge', clip.fast)
      else if (clip.guard) AudioScene.play('guard')
      else if (clip.bow) AudioScene.play('draw')
      else if (!clip.melee) AudioScene.prepare(clip.a, clip.kind, clip.fast)
      u.flip = Motion.sample(anim, u, coord).flip
    })
  }
  function groundKey() {
    return G.cells
      .map((p) => {
        const b = model.s.board[p]
        return b.h + b.ground.slice(0, 2)
      })
      .join('')
  }
  function advance(time) {
    const a = anim
    if (!a) return
    const u = model.s.units[a.id]
    a.elapsed += Math.max(0, Math.min(time - clock, 45))
    a.t = Motion.clamp(a.elapsed / a.ms)
    if (a.walk && a.flame) {
      if (!a.released && a.t >= 0.1) {
        a.released = true
        AudioScene.play('flare')
      }
      if (!a.swung && a.t >= 0.53) {
        a.swung = true
        AudioScene.play('flareEnd')
      }
    } else if (a.walk) {
      if (Motion.winged(u) && Motion.wingbeat(a) >= (a.beats || 0) + 0.12) {
        a.beats = (a.beats || 0) + 1
        AudioScene.play('flap')
      }
      const d = Motion.stride(a)
      if (a.foot < d + 0.04 && a.foot < a.path.length - 1) {
        const p = a.path[a.foot]
        const [x, y] = coord(p),
          water = model.s.board[p].ground === 'water'
        if (![4, 7, 13].includes(u.k) && !u.wings) AudioScene.play(water ? 'splash' : 'step')
        effects.push({
          ground: true,
          x,
          y,
          water,
          air: [4, 7, 13].includes(u.k) || !!u.wings,
          feather: Motion.winged(u),
          ms: Motion.winged(u) ? 1100 : 320,
          start: time,
        })
        a.foot++
      }
    } else {
      if (a.dash && !a.launched && a.t >= a.release * 0.42) {
        a.launched = true
        AudioScene.play('shadowDash')
      }
      if ((a.melee || a.leap) && !a.swung && a.t > a.release - 0.135) {
        if (a.a === 14) AudioScene.twinSwing(a.fast)
        else AudioScene.play('swing')
        a.swung = true
      }
      if (!a.released && a.t >= a.release) {
        a.released = true
        if (a.ultimate) AudioScene.ultimate(a.a, 'launch', a.fast)
        else if (a.a !== 22 && !a.melee && !a.guard) AudioScene.play(a.bow ? 'loose' : a.a === 17 ? 'ray' : a.kind)
      }
      if (a.passes) advanceDance(a)
      if (!a.done && a.t >= a.hit) {
        a.done = true
        const startLocations = model.s.units.map((t) => t.p)
        const previous = model.s.units.map(Motion.condition)
        let events
        try {
          events = a.resolveHit()
        } catch (err) {
          anim = null
          document.body.classList.remove('spectacle')
          a.reject(err)
          return
        }
        if (a.groundBefore !== groundKey()) cache = null
        a.displaced = startLocations
        const hits = [...new Set(events.filter((f) => f.num?.startsWith('−')).map((f) => f.p))]
        if (hits.length) {
          a.shock = time
        }
        if (!hits.length && events.some((f) => f.kind === 'miss')) AudioScene.play('miss')
        else {
          const big = events.some((e) => e.fall) || a.a >= 40 || [3, 5, 6, 10, 22].includes(a.a)
          a.heavy = big || hits.length > 1
          if (hits.length && a.a === 14 && !a.fast) hitStop(55)
          if (hits.length && (a.heavy || a.leap) && !a.fast) hitStop(a.a === 50 ? 110 : a.a >= 40 ? 85 : 60)
          const [sx, sy] = coord(a.from)
          const [tx] = coord(a.target)
          if (a.ultimate)
            AudioScene.ultimate(a.a, 'impact', a.fast, Math.max(-1, Math.min(1, (tx - 800) / 800)))
          for (const p of hits) {
            const [x, y] = coord(p)
            effects.push({
              contact: true,
              p,
              actor: u.k,
              twin: a.a === 14,
              overhead: u.k === 0 && a.a === 1,
              kind: events.some((e) => e.p === p && (e.iceBreak || e.element === 'shatter'))
                ? 'guard'
                : a.kind,
              melee: a.melee || a.leap,
              dir: Math.sign(x - sx) || 1,
              angle: Math.atan2(y - sy, Math.abs(x - sx)),
              big,
              secondary: p !== a.target && (hits.includes(a.target) || p !== hits[0]),
              ms: big ? 810 : 610,
              start: now,
            })
          }
          if (!a.dash || hits.length)
            AudioScene.impact(
              a.kind,
              Math.max(-1, Math.min(1, (tx - 800) / 800)),
              big,
              hits.length ? u.k : null,
              a.bow,
              a.a,
              false,
            )
          if (!a.dash && ![14, 17, 18, 44, 52, 53, 54].includes(a.a) && !Spectacle.has(a))
            effects.push({
              burst: true,
              p: a.target,
              kind: a.kind,
              big,
              skill: a.a,
              ms: big ? 850 : 615,
              start: now,
            })
          if ((a.a === 4 || a.a === 41) && model.s.board[a.target].ground === 'water' && !events.some((e) => e.element === 'surge')) {
            const water = G.affected(model.s, 4, a.target)
            for (const p of water)
              for (const q of G.near(p)) {
                if (q > p && water.includes(q)) effects.push({ chain: q, p, ms: 410, start: now })
              }
          }
        }
        if (a.leap) events.push({ p: a.target, kind: 'gold' })
        fx(events,previous)
      }
    }
    if (a.t === 1) {
      if (a.walk) {
        u.flip = Motion.sample(a, u, coord).flip
        if (u.k === 0) lastStride.set(u, time)
        // A foe's own position changes only once this resolves, so keep it on its last tile until
        // the frame is drawn. Without this it flashes back to where it set off.
        a.arrived = true
        return
      }
      anim = null
      document.body.classList.remove('spectacle')
      a.resolve()
    }
  }
  function unitPoint(u) {
    if (anim?.id === u.id) {
      const { x, y, lift } = Motion.sample(anim, u, coord)
      return [x, y, lift]
    }
    const [x, y] = coord(u.p)
    const prior = anim?.displaced?.[u.id]
    if (prior != null && prior !== u.p) {
      const [sx, sy] = coord(prior),
        t = Motion.span(anim.t, anim.hit, anim.hit + (1 - anim.hit) * 0.72)
      // Rewound units retrace their steps along the ground.
      if (anim.a === 48) return [Motion.mix(sx, x, t), Motion.mix(sy, y, t), 0]
      return [Motion.mix(sx, x, t), Motion.mix(sy, y, t), Math.sin(Math.PI * t) * 28]
    }
    return [x, y, 0]
  }
  // The idle atlas supplies the pose. Only light motes use the continuous clock.
  function poseSprite(u, type, i, x, y, size, flip, action) {
    const k = u.k
    function draw(context) {
      if (type === 'twin') NyxFrames.twin(context,art['twin-frames'],i,0,0,size)
      else if (type === 'idle') IdleFrames.draw(context, art['idle' + k], k, i, 0, 0, size, false, u.guard && !action?.lift, action?.lift)
      else if (type === 'ult') Ultimate.draw(context, art['ultimate' + action], action, i, 0, 0, size, false)
      else CombatFrames.draw(context, art[CombatFrames.key(k)], k, i, 0, 0, size, false, action?.swing)
    }
    c.save()
    c.translate(x, y)
    if (flip) c.scale(-1, 1)
    draw(c)
    const level = model.s.practice && model.maxWeapons ? model.auraLevel : u.enhance || 0
    if (level >= 5)
      WeaponLight.paint(c, u, type, i, size, draw, now, reducedMotion.matches || held(u), action?.lift, level)
    c.restore()
  }
  // Ice and stopped time hold a body perfectly still: no breathing, floating or swaying.
  const held = (u) => !!(u.stopped || u.frost)
  function rest(u, x, bottom, size) {
    const k = u.k,
      phase =
        now * 0.001 * [2.55, 2.05, 2.85, 1.85, 2.1, 1.62, 2.48, 1.94, 2.68, 2.2, 1.8, 2.16, 2.32, 3.1, 2.4, 1.75][k] +
        u.id * 2.31
    const breath = Math.sin(phase - 0.26 * Math.cos(phase))
    const sign = u.flip ? -1 : 1
    const color = [
      '#ffdb70',
      '#bcb2ff',
      '#ff883d',
      '#ff4940',
      '#fc59ff',
      '#ffa331',
      '#84d5ff',
      '#ffed8a',
      '#ff753d',
      '#8edfff',
      '#ffbd68',
      '#ffda94',
      '#52fbdb',
      '#a1ffff',
      '#ff8a3a',
      '#a9c8ff',
    ][k]
    c.save()
    c.translate(x, bottom)
    const poised = !model.busy && model.id === u.id && model.action > 0 && model.draft == null && !u.enemy
    // Seren's wind-up frames have a smaller body relative to the blade.
    // Keep the equipped standing pose until the attack animation actually begins.
    if (poised && k !== 0) {
      const aiming = hover != null && model.legal.includes(hover)
      const facing = aiming ? coord(hover)[0] < x : u.flip
      if (Ultimate.profile(model.action))
        poseSprite(u, 'ult', Number(aiming), 0, 0, size, facing, model.action)
      else {
        const pose =
          k === 6
            ? model.action === 15
              ? 16
              : 8
            : CombatFrames.strip(k, { a: model.action }) * 8 + Number(aiming)
        poseSprite(u, 'fight', pose, 0, 0, size, facing)
      }
    } else {
      const pose = reducedMotion.matches || held(u) ? 0 : IdleFrames.frame(k, now, u.id)
      const facing = poised && hover != null && model.legal.includes(hover) ? coord(hover)[0] < x : u.flip
      const elapsed = now - (lastStride.get(u) ?? -Infinity)
      const settling = elapsed < 325 && !u.guard && !reducedMotion.matches
        ? -0.14 * Math.cos(elapsed * 0.016) * (1 - elapsed / 325) ** 2 : 0
      poseSprite(u, 'idle', pose, 0, 0, size, facing, settling ? { lift: settling } : undefined)
      // A moving glint follows each character's focus, in local sprite coordinates.
      const [dx, dy] = [
        k !== 0 || u.guard ? [0.43, 0.72] : SerenSword.edge(false, pose, settling).slice(2).map((v,i) => v / (i ? -35 : 35)),
        [0.48, 0.89],
        [0.43, 0.67],
        [-0.38, 0.44],
        [-0.32, 0.77],
        [-0.27, 0.23],
      ][k] || [0.26, -0.02 + 0.76]
      const pulse = held(u) ? 0 : Math.max(0, Math.sin(phase * 0.72)) ** 6
      const xx = dx * size * (k === 0 ? (facing ? -1 : 1) : sign),
        yy = -size * dy
      if (k === 4 || k === 5) glow(xx, yy, 18 + (held(u) ? 0 : breath * 4), color, 0.31)
      if (u.enemy && pulse > 0.03) {
        c.save()
        c.translate(xx, yy)
        c.rotate(phase * 0.32)
        c.globalAlpha *= pulse * 0.8
        glow(0, 0, 14, color)
        poly(
          [
            [-9, 0],
            [-1, -1],
            [0, -7],
            [1, -1],
            [9, 0],
            [1, 1],
            [0, 7],
            [-1, 1],
          ],
          '#fffad5',
        )
        c.restore()
      }
    }
    if (k === 1 || k === 4 || k === 5 || (!model.overview && model.id === u.id)) {
      for (let j = 0; j < 5; j++) {
        const f = (now * 0.00055 + rand(j + u.id)) % 1
        const dx = Math.cos(phase * 0.65 + j * 2.4) * (34 + 10 * rand(j + 12))
        glow(dx, -12 - f * size * 0.87, 4 + (j % 3), color, Math.sin(f * pi) * 0.84)
      }
    }
    c.restore()
  }
  // Spell emission points in the characters' local 200-unit art space.
  const rigs = [
    { reach: [159, 112], tint: '#86ff8f' },
    { reach: [145, 48], tint: '#ffdf77' },
    { reach: [144, 122], tint: '#ff6742' },
    { reach: [150, 80], tint: '#85efff' },
    { reach: [149, 124], tint: '#ffbe66' },
    { reach: [139, 42], tint: '#e1aaff' },
    { reach: [139, 60], tint: '#aaff87' },
    { reach: [149, 94], tint: '#54ffe3' },
  ]
  // Hand-aligned source rectangles keep the feet planted between poses.
  const raiderFrames = [
    [[36,0,305,325],[390,0,321,322],[739,0,313,325],[1060,0,386,325]],
    [[12,330,330,358],[352,332,357,356],[731,325,329,363],[1064,337,383,351]],
    [[25,720,308,345],[351,720,350,345],[730,690,286,375],[1012,720,434,345]],
    [[0,0,255,294],[279,0,270,287],[573,0,265,242],[862,0,270,246]],
    [[0,323,229,275],[253,323,282,258],[559,323,252,293],[835,323,294,264]],
  ]
  // The first three rows live on one sheet, the later recruits on a second.
  const raiderArt = (job) => (G.raiders[job].row < 3 ? 'raiders' : 'raiders2')
  function drawRaider(u,x,y,size,sample,restFrame=0) {
    const row = G.raiders[u.job].row
    const frame = !sample ? restFrame : anim.walk ? (Math.floor(Motion.stride(anim)*2)%2 ? 1 : 0)
      : anim.t < anim.release * .18 ? 0 : anim.t < anim.release * .95 ? 2 : anim.t < .9 ? 3 : 0
    const rect = raiderFrames[row][frame]
    const scale = size / raiderFrames[row][0][3]
    c.save()
    c.translate(x,y)
    c.scale((sample?.flip ?? u.flip) ? -scale : scale,scale)
    c.drawImage(art[raiderArt(u.job)],...rect,-rect[2]/2 - (row===2 && frame===3 ? 40 : 0),-rect[3],rect[2],rect[3])
    if (!held(u)) {
      const t = reducedMotion.matches ? 0 : now/230 + u.id
      if (row===2 && !sample) glow(-108,-154,23+6*Math.cos(t*3),'#ff8224',.85)
      if (row===1 && !sample) glow(-97,-260,45+8*Math.sin(t),'#85edff',.6)
      if (row===0 && !sample) glow(-86,-172,16+4*Math.cos(t),'#ff53b2',.7)
    }
    c.restore()
  }
  // Resolve by unit ID: the original tile may be empty or occupied by somebody
  // else after a shove. A status-only spell can have no damage events at all.
  function registerImpacts(events, previous) {
    const hits = new Map()
    for (const e of events) {
      if (e.id == null || e.mana || e.fall || e.dead || !e.num?.startsWith('−')) continue
      if (!hits.has(e.id) || e.critical) hits.set(e.id,e)
    }
    const source = anim && model.s.units[anim.id]
    for (const u of model.s.units) {
      if (!u.hp) { reactions.delete(u.id); continue }
      const hit = hits.get(u.id)
      const status = Motion.condition(u)
      const changed = previous && status && status !== previous[u.id]
      if (!changed && !hit) continue
      // A guard break still shows the weapon's impact before the persistent daze.
      const type = changed && !(hit && u.broken && status === 'stun')
        ? status : Motion.impactType(anim,source,u,hit)
      const p = hit?.p ?? u.p
      const dir = (anim && Math.sign(coord(p)[0]-coord(anim.from)[0])) || (u.enemy ? 1 : -1)
      const power = hit?.critical ? 1.35 : anim?.heavy ? 1.14 : 1
      reactions.set(u.id,{type,dir,power,time:now})
    }
  }

  function impactPose(u,x,y,size) {
    const hurt = reactions.get(u.id)
    const status = Motion.condition(u)
    const reduced = reducedMotion.matches
    const t = reduced ? 0 : now / 230 + u.id
    if (status === 'stun' && !reduced && !u.frost) {
      // Leave the feet anchored while the body slumps and loses balance.
      c.translate(x,y)
      c.rotate((u.flip ? -1 : 1) * (.14 + Math.sin(t)*.09))
      c.translate(-x,-y)
    }
    if (!hurt) return
    const f = Motion.flinch(hurt.type,now-hurt.time,hurt.power)
    if (f.t === 1) {
      reactions.delete(u.id)
      return
    }
    const pinned = status === 'bind' || status === 'freeze'
    if (!reduced) {
      c.translate(x+(pinned ? 0 : hurt.dir*f.x),y-(pinned ? 0 : f.lift))
      c.rotate(hurt.dir*f.lean)
      c.translate(-x,-y)
    }
    if (f.t < .27) {
      const light = 1+(reduced ? .4 : 1.65)*(1-f.t/.27)
      c.filter = (c.filter === 'none' ? '' : c.filter+' ') + 'brightness('+light+')'
    }
    if (reduced || f.t > .65) return
    const tint = {shot:'#ffdc88',slash:'#ff9267',freeze:'#75eaff',
      bind:u.frost?'#75eaff':'#baff58',stun:'#ffe46a',shock:'#ca99ff',block:'#67dfff',blast:'#ff7628'}[hurt.type]
    const cy = y - size * (hurt.type==='bind' ? .15 : .57)
    const alpha = 1-f.t/.65
    glow(x,cy,53,tint,alpha*.8)
    c.save()
    c.globalAlpha *= alpha
    c.globalCompositeOperation = 'lighter'
    for (let i=0;i<10;i++) {
      const angle = i*2.4
      const dx = hurt.type==='shot' ? hurt.dir*(1+rand(i)) : Math.cos(angle)
      const dy = pinned ? -rand(i+41) : Math.sin(angle)
      const r = 12 + f.t*(60+rand(i+4)*54)
      poly([[x+dx*r,cy+dy*r],[x+dx*(r+13),cy+dy*(r+13)]],null,tint,2,false)
    }
    c.restore()
  }

  function dazed(u,x,y,size) {
    const phase = reducedMotion.matches ? 0 : now/200
    c.save()
    c.translate(x,y-size*.91)
    for (let i=0;i<3;i++) {
      const a = phase + i*tau/3
      const sx = 30*Math.cos(a), sy=9*Math.sin(a)
      glow(sx,sy,18,'#ffaf27',.9)
      poly(Array.from({length:10},(_,j)=>{
        const r=j%2 ? 4 : 9, theta=j*pi/5-phase
        return [sx+r*Math.cos(theta),sy+r*Math.sin(theta)]
      }),'#ffed70','#8e4d08',1.2)
    }
    c.restore()
  }
  function drawActor(u, x, bottom, size) {
    const sample = anim?.id === u.id ? Motion.sample(anim, u, coord) : null
    const hurt = reactions.get(u.id)
    if (!sample && hurt && !reducedMotion.matches) {
      const elapsed = now - hurt.time
      // Play footwork in reverse for the recovery step. Roots and ice lock both feet.
      if (!u.bound && !u.guard && ['slash','blast','shot'].includes(hurt.type) && elapsed < 240) {
        if (G.raiders[u.job]) return drawRaider(u,x,bottom,size,null,1)
        const pose = elapsed < 75 ? 3 : elapsed < 165 ? 2 : 1
        return poseSprite(u,'fight',pose,x,bottom,size,u.flip)
      }
    }
    if (G.raiders[u.job]) return drawRaider(u,x,bottom,size,sample)
    // Burning away at one end of the dash, taking shape again at the other.
    if (sample && anim.flame) {
      const t = anim.t
      if (t < 0.3) {
        const solid = 1 - Motion.span(t, 0.04, 0.17)
        if (solid > 0.01) {
          c.save()
          c.globalAlpha *= solid
          rest(u, x, bottom, size)
          c.restore()
        }
      } else if (t >= 0.53)
        // Down low with a hand on the ground, head up, rising, and a flame in his palm.
        poseSprite(u, 'fight', t < 0.69 ? 0 : t < 0.81 ? 1 : t < 0.88 ? 2 : 3, x, bottom, size, sample.flip)
      return
    }
    if (!sample) {
      rest(u, x, bottom, size)
      return
    }
    if (anim.ultimate) {
      const sheet = art['ultimate' + anim.a]
      if (anim.dash && !reducedMotion.matches) {
        for (let i = 3; i >= 1; i--) {
          const t = anim.t - i * 0.033
          if (t < anim.release * 0.84 || t > anim.hit) continue
          const a = { ...anim, t },
            ghost = Motion.sample(a, u, coord)
          c.save()
          c.globalAlpha *= 0.12 * (4 - i)
          Ultimate.draw(
            c,
            sheet,
            a.a,
            Ultimate.frame(a),
            ghost.x,
            ghost.y + 10 - ghost.lift,
            size,
            ghost.flip,
          )
          c.restore()
        }
      }
      return poseSprite(u, 'ult', Ultimate.frame(anim), x, bottom, size, sample.flip, anim.a)
    }
    if (anim.dash && !reducedMotion.matches) {
      c.save()
      const r = anim.t / anim.hit
      for (let i = 4; i >= 1; i--) {
        const t = anim.t - i * 0.085 * anim.hit
        if (t <= anim.hit * 0.43 || t >= anim.hit * 0.96) continue
        const ghost = Motion.sample({ ...anim, t }, u, coord)
        c.globalAlpha *= (5 - i) * 0.105 * (1 - Motion.span(r, 1, 1.32))
        if (u.k !== 6) {
          poseSprite(u, 'fight', CombatFrames.frame(u.k, { ...anim, t }), ghost.x, ghost.y + 10 - ghost.lift, size, ghost.flip, {})
          c.globalAlpha = 1
          continue
        }
        NyxFrames.draw(
          c,
          art['nyx-frames'],
          NyxFrames.frame({ ...anim, t }),
          ghost.x,
          ghost.y + 10 - ghost.lift,
          size,
          ghost.flip,
        )
        c.globalAlpha = 1
      }
      c.restore()
    }
    if (anim.a === 14 && u.k === 6) {
      const progress = anim.t < anim.hit ? anim.t / anim.hit : 1 + (anim.t-anim.hit)/(1-anim.hit)
      return poseSprite(u,'twin',Math.min(7,Math.floor(progress*4)),x,bottom,size,sample.flip)
    }
    if (anim.a === 15) c.globalAlpha *= 1 - 0.52 * Motion.span(anim.t, anim.release, anim.hit)
    const r = anim.t / anim.hit
    if (u.k === 0 && anim.a === 1 && r < 0.54) {
      const lift = Motion.span(r, 0.02, 0.54)
      return poseSprite(u, 'idle', Math.floor(r * 10), x, bottom, size, sample.flip, { lift })
    }
    const swing =
      u.k === 0 && anim.a === 1
        ? -1.55 * Motion.span(r, 0.34, 0.54) * (1 - Motion.span(r, 0.75, 0.94))
        : undefined
    poseSprite(u, 'fight', CombatFrames.frame(u.k, anim), x, bottom, size, sample.flip, { swing })
  }
  // A close-up during anticipation, followed by a move to the impact plane.
  function ultimateCamera(a) {
    if (a.fast || reducedMotion.matches) return
    const { span, mix } = Motion,
      { tilt } = Ultimate.profile(a.a),
      big = Spectacle.has(a)
    const t = a.t,
      enter = span(t, 0, a.release * 0.64),
      follow =
        a.passes ? span(t,a.release*.68,a.release+.04) :
        a.a === 44
          ? span(t, a.release * 0.57, a.hit)
          : a.a === 42
            ? span(t, a.release * 0.98, a.release + (a.hit - a.release) * 0.24)
          : big
            ? span(t, a.release * 0.5, a.release + (a.hit - a.release) * 0.3)
            : span(t, a.release * 0.82, a.hit + 0.025)
    const exit = span(t, big ? a.hit + (1 - a.hit) * 0.5 : a.hit + 0.075, 1),
      weight = enter * (1 - exit)
    const [sx, sy] = coord(a.from),
      ends = (a.passes ? [...a.passes.map(v=>v.p),a.target] : Array.isArray(a.first) ? [...a.first, a.target] : [a.target]).map(coord)
    const axis = (i) => ends.map((p) => p[i])
    const center = (i) => (Math.max(...axis(i)) + Math.min(...axis(i))) / 2
    const spread = (i) => Math.max(...axis(i)) - Math.min(...axis(i))
    const endZoom = Math.min(big ? 1.16 : 1.55, 1320 / (spread(0) + 360), 665 / (spread(1) + 260))
    const boss = a.a === 50
    const close = a.a === 41 ? 1.94 : boss ? 2.1 + 1.01 * span(t, 0.13, a.release * 0.92) : 2.38
    const zoom =
      1 +
      weight *
        (mix(close, boss ? 1.84 - 0.52 * span(t, a.hit, a.hit + 0.15) : Math.max(1.04, endZoom), follow) - 1)
    const x = mix(sx, center(0), follow),
      y =
        mix(sy - (boss ? 85 : 65) - Ultimate.lift(a), center(1) - (a.a === 44 ? 176 : big ? 190 : 52), follow) -
        (a.a === 42 ? 144 * span(t, a.release - 0.035, a.release + 0.1) * (1 - follow) : 0)
    const f = a.shock == null ? 1 : Math.min(1, (now - a.shock) / 270)
    const kick = (boss ? 24 : 17) * (1 - f) ** 2
    // Keep the camera inside the painted stage, even at a corner tile.
    const pan = (v, mid, gutter) =>
      Math.max(
        -(mid + gutter - 72) * (zoom - 1),
        Math.min((mid + gutter - 72) * (zoom - 1), (mid - v) * zoom * weight),
      )
    c.translate(
      800 + pan(x, 800, left / scale) + kick * Math.sin(31 * f),
      450 + pan(y, 450, top / scale) + kick * Math.sin(22 * f),
    )
    c.rotate(tilt * weight * (1 - follow))
    c.scale(zoom, zoom)
    c.translate(-800, -450)
  }
  // The crest rises in the layer behind Lyra, then sweeps in front of the units.
  function tidalWave(a) {
    const { span, mix, clamp } = Motion
    const [sx, sy] = coord(a.from),
      [tx, ty] = coord(a.target)
    const dir = Math.sign(tx - sx) || 1
    const grow = span(a.t, a.release * 0.19, a.release)
    const run = clamp((a.t - a.release) / (a.hit - a.release))
    const breakage = span(a.t, a.hit - 0.032, a.hit + 0.19)
    if (!grow || breakage === 1) return
    const progress = run * run * (2 - run)
    const x = mix(sx - dir * 142, tx - dir * 26, progress) + dir * breakage * 105
    const y = mix(sy - 6, ty, progress)
    const time = a.t * 12
    c.save()
    c.translate(x, y)
    c.scale(dir, 1)
    c.globalAlpha = grow * (1 - breakage) * (reducedMotion.matches ? 0.65 : 1)
    c.scale(0.7 + 0.3 * grow + 0.4 * breakage, 0.11 + grow * (1 - breakage) * 0.95)
    // A continuous field of current lines, with a transparent foot and wind-blown crest.
    const curl = run * 44 + breakage * 57
    c.save()
    c.scale(1, 0.34)
    glow(-32, 0, 216, '#2ebae6', 0.56)
    glow(14, -12, 136, '#00edde', 0.31)
    c.restore()
    const water = c.createLinearGradient(0, -205, 0, 26)
    for (const [offset, tint] of [
      [0, '#adffff00'],
      [0.14, '#6fffff55'],
      [0.34, '#12bcd757'],
      [0.68, '#04448265'],
      [0.94, '#089ed622'],
      [1, '#1cdfff00'],
    ])
      water.addColorStop(offset, tint)
    c.lineCap = 'round'
    for (let i = 0; i < 67; i++) {
      const f = i / 66,
        phase = time * 1.6 + f * 16
      const wobble = Math.sin(phase) * 7 + Math.sin(phase * 2.7) * 3
      const lip = -177 + f * 74 + wobble + curl
      const tip = 56 + f * 31 + curl * 0.5 + Math.sin(phase * 0.58) * 9
      c.beginPath()
      c.moveTo(-237 + f * 352, 18)
      c.bezierCurveTo(-89 + f * 146, 2, -93 + 62 * f, -137 + f * 34, -33 + f * 44, -178 + f * 50 + wobble)
      c.quadraticCurveTo(23 + f * 32, -225 + f * 65 + wobble, tip, lip)
      c.lineWidth = 6
      c.strokeStyle = water
      c.stroke()
    }
    c.save()
    c.globalCompositeOperation = 'screen'
    glow(-15, -150, 103, '#15c5e5', 0.38)
    const shine = c.createLinearGradient(0, -208, 0, 15)
    shine.addColorStop(0, '#dcffff00')
    shine.addColorStop(0.13, '#b3fffe88')
    shine.addColorStop(0.62, '#5bfff732')
    shine.addColorStop(1, '#50dfff00')
    for (let i = 0; i < 93; i++) {
      const f = rand(i + 22),
        v = (rand(i * 3) + a.t * 1.45) % 1
      const drift = 9 * Math.sin(f * 22 + time)
      c.beginPath()
      c.moveTo(-214 + f * 296, 24)
      c.bezierCurveTo(
        -103 + f * 154 + drift,
        -28,
        -85 + f * 64,
        -134 + drift,
        -31 + f * 43,
        -183 + f * 54 + drift,
      )
      c.quadraticCurveTo(21 + f * 26, -217 + f * 68 + drift, 68 + f * 37 + drift, -148 + curl + drift)
      c.setLineDash([16 + rand(i + 42) * 45, 305])
      c.lineDashOffset = -v * 345
      c.lineWidth = 0.6 + rand(i + 84) * 2.2
      c.strokeStyle = shine
      c.stroke()
    }
    c.setLineDash([])
    for (let i = 0; i < 440; i++) {
      const f = rand(i + 29),
        v = (rand(i * 17 + 8) + a.t * 2.1) % 1
      const ang = -2.83 + f * 2.57
      const mist = rand(i * 11 + 3)
      const xx = 13 + Math.cos(ang) * 79 + v * (12 + mist * 69) + curl * f * f
      const yy =
        -109 +
        Math.sin(ang) * 80 +
        curl * f ** 4 +
        Math.sin(time * 2 + f * 16) * 10 -
        v * mist * 97 +
        v * v * 105 +
        16 * (rand(i + 9) - 0.5)
      const r = 0.65 + rand(i + 78) ** 3 * 3.8
      c.globalAlpha = grow * (1 - breakage) * Math.sin(pi * v) * (reducedMotion.matches ? 0.33 : 0.85)
      ellipse(xx, yy, r * 0.72, r, i % 3 ? '#caffff' : '#70dfff')
    }
    for (let j = 0; j < 150; j++) {
      const f = (rand(j + 6) + a.t * 0.79) % 1
      c.globalAlpha = grow * (1 - breakage) * Math.sin(pi * f) * 0.64
      ellipse(
        f * 370 - 200,
        Math.cos(j * 13) * 24 + Math.sin(f * 14 + time) * 6,
        3 + rand(j) * 16,
        0.5 + rand(j + 71) * 1.8,
        '#81efff',
      )
    }
    c.restore()
    if (!reducedMotion.matches) {
      const seed = Math.floor(time * 3)
      for (let j = 0; j < 2; j++) {
        const points = Array.from({ length: 13 }, (_, i) => [
          13 - i * (j ? 10 : 5) + 23 * (rand(seed + i) - 0.5),
          -184 + i * 14 + 14 * rand(i + seed + j),
        ])
        poly(points, null, '#548eff80', 7, false)
        poly(points, null, '#e6ffffd9', 1.25, false)
      }
    }
    c.restore()
  }
  // Local +Y is the tail of the shaft. Keep the arrowhead at the trajectory point.
  function fireArrow(x, y, angle, scale, seed) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(scale, scale)
    const trail = c.createLinearGradient(0, 0, 0, 199)
    trail.addColorStop(0, '#fff4a2')
    trail.addColorStop(0.27, '#ff9d14df')
    trail.addColorStop(0.55, '#ff3500b0')
    trail.addColorStop(1, '#ff480000')
    poly(
      [
        [-3, 5],
        [-10, 65],
        [-2, 199],
        [10, 63],
        [3, 5],
      ],
      trail,
    )
    glow(0, 18, 32, '#ff5304', 0.92)
    for (let j = 0; j < 18; j++) {
      const f = (rand(j + seed) + now * 0.003) % 1
      ellipse(
        (rand(j * 8 + seed) - 0.5) * (10 + f * 32),
        24 + f * 132,
        2 * (1 - f),
        6 * (1 - f),
        j % 2 ? '#fff9b4' : '#ff6619',
      )
    }
    poly(
      [
        [-2, 16],
        [-2, 85],
        [2, 85],
        [2, 16],
      ],
      '#fff5b2',
      '#76260b',
      1.3,
    )
    for (const d of [-1, 1])
      poly(
        [
          [0, 83],
          [d * 7, 94],
          [d * 6, 75],
          [0, 65],
        ],
        '#ff621a',
        '#fff1ad',
        1,
      )
    poly(
      [
        [0, 0],
        [-10, 25],
        [0, 19],
        [10, 25],
      ],
      '#ffce4f',
      '#fffbe0',
      2,
    )
    poly(
      [
        [0, 1],
        [0, 18],
        [8, 23],
      ],
      '#bb3b10',
    )
    c.restore()
  }
  // A soft reveal travels from the roots to the canopy. Keep the characters
  // in front of the tree and the healing streams above the character layer.
  let edenLayer
  function edenTree(a) {
    const { span } = Motion
    const [x, y] = coord(a.target)
    const bloom = span(a.t, a.release * 0.82, a.hit + 0.045)
    const alpha = span(a.t, a.release * 0.65, a.release) * (1 - span(a.t, a.hit + 0.175, 1))
    if (!alpha) return
    const still = reducedMotion.matches
    const phase = still ? 0 : a.t
    c.save()
    c.translate(x, y)
    c.globalAlpha = alpha
    c.fillStyle = '#03192799'
    c.fillRect(-3000, -3000, 6000, 6000)
    // Leave room for the crown on elevated tiles and near the top HUD.
    const matrix = c.getTransform()
    const headroom = (matrix.f / dpr - 110 * scale) / (matrix.d / dpr)
    const fit = Math.min(1, Math.max(0.38, headroom / 405))
    c.scale(fit, fit)
    const halo = 245 + 54 * bloom
    glow(0, -185, halo * 1.42, '#35ffca', 0.75)
    glow(0, -220, halo, '#ffde56', 0.65)
    c.save()
    c.translate(0, -196)
    c.rotate(phase * 0.52)
    for (let i = 0; i < 48; i++) {
      c.rotate(tau / 48)
      const length = halo * (0.79 + 0.62 * rand(i + 1))
      poly(
        [
          [0, 0],
          [length * 0.6, -(i % 3 ? 3 : 12)],
          [length, 0],
          [length * 0.6, 4],
        ],
        i % 3 ? '#eafff64f' : '#ffef9077',
      )
    }
    for (const radius of [halo * 0.77, halo * 0.81]) {
      ellipse(0, 0, radius, radius, null, '#fff7b8ae', 1.6)
    }
    c.restore()
    circle(0, 0, 92 + 120 * bloom, '#ffec95', still ? 0 : -1)
    c.save()
    c.scale(1, 0.43)
    glow(0, 0, 315, '#85ffe9', 0.88)
    c.restore()
    if (!edenLayer) {
      edenLayer = document.createElement('canvas')
      edenLayer.width = edenLayer.height = 768
    }
    const g = edenLayer.getContext('2d')
    g.clearRect(0, 0, 768, 768)
    g.drawImage(art.eden, 0, 0, 768, 768)
    if (bloom < 1) {
      const edge = 768 - 950 * bloom
      const gradient = g.createLinearGradient(0, edge, 0, edge + 180)
      gradient.addColorStop(0, 'transparent')
      gradient.addColorStop(1, 'white')
      g.globalCompositeOperation = 'destination-in'
      g.fillStyle = gradient
      g.fillRect(0, 0, 768, 768)
      g.globalCompositeOperation = 'source-over'
    }
    c.drawImage(edenLayer, -216, -401, 432, 432)
    glow(0, -146, 55, '#c4fff0', 0.48)
    for (let i = 0; i < 62; i++) {
      const t = (rand(i + 31) + phase * 1.4) % 1
      const dx = (rand(i + 17) - 0.5) * 476 + 16 * Math.cos(t * 6 + i)
      const dy = -405 + 340 * t
      c.globalAlpha = alpha * Math.sin(pi * t) * bloom
      if (i % 3 === 0) frostSpark(dx, dy, 3 + rand(i) * 6)
      else {
        c.save()
        c.translate(dx, dy)
        c.rotate(i + 6 * t)
        ellipse(0, 0, 2, 6, i % 2 ? '#fff6af' : '#91ffe7')
        c.restore()
      }
    }
    c.restore()
  }
  function edenBlessing(a) {
    const [x, y] = coord(a.target)
    const t = Motion.clamp((a.t - a.hit) / (1 - a.hit))
    if (!t) return
    const progress = reducedMotion.matches ? 1 : Motion.span(t, 0, 0.67)
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = Math.sin(pi * t)
    ellipse(x, y, 295 * progress, 145 * progress, null, '#a0ffdf', 5 * (1 - t))
    for (const u of G.alive(model.s, false)) {
      if (G.dist(u.p, a.target) > 2) continue
      const [tx, ty] = coord(u.p)
      circle(tx, ty, 45, '#ffed88', reducedMotion.matches ? 0 : 2)
      for (let j = 0; j < 12; j++) {
        const f = Math.max(0, progress - j * 0.027)
        const px = x + (tx - x) * f + Math.sin(pi * f) * 32
        const py = y - 146 + (ty - y + 100) * f - 60 * Math.sin(pi * f)
        glow(px, py, 15 - j, '#bcffbc', 0.33)
      }
      glow(tx, ty - 45, 72, '#6dffbc', progress * 0.35)
    }
    c.restore()
  }
  const ignis = IgnisFire.create({
    c, art, rand, coord, glow, poly, ellipse, still: () => reducedMotion.matches, now: () => now,
  })
  const lance = LightBeam.create({
    c, rand, coord, glow, poly, ellipse, still: () => reducedMotion.matches, now: () => now,
  })
  const moonsteel = MoonSteel.create({
    c, rand, coord, glow, poly, ellipse, still: () => reducedMotion.matches, now: () => now,
  })
  // Room above the current origin, in board units, below the screen's top edge.
  const headroom = () => {
    const m = ctx.getTransform()
    return (m.f / dpr - 14 * scale) / (m.d / dpr)
  }
  const blaze = Blaze.create({
    c, art, rand, coord, glow, poly, ellipse, arrow: fireArrow, still: () => reducedMotion.matches, now: () => now, top: headroom,
  })
  const setPiece = Spectacle.create({
    blaze,
    steel: moonsteel,
    c: ctx,
    art,
    rand,
    coord,
    glow,
    poly,
    ellipse,
    still: () => reducedMotion.matches,
    now: () => now,
    top: headroom,
  })
  // Job colors add to a filter already in place, such as the stopped-time gray.
  const tint = (value) => (c.filter = c.filter === 'none' ? value : value + ' ' + c.filter)
  // While time is stopped everyone but Selene loses color. Going back, each unit trails its past selves.
  function echoes(u) {
    const { fly, after } = Spectacle.phases(anim)
    if (u.id === anim.id) return
    const prior = anim.displaced?.[u.id]
    if (after && prior != null && prior !== u.p && after < 0.86) {
      const [sx, sy] = coord(prior),
        [x, y] = coord(u.p)
      for (let i = 5; i > 0; i--) {
        const t = Motion.span(after - i * 0.055, 0, 0.72)
        c.save()
        c.globalAlpha = (0.42 - i * 0.055) * (1 - Motion.span(after, 0.6, 0.86))
        c.filter = 'sepia(1) hue-rotate(200deg) saturate(2.4) brightness(1.3)'
        drawActor(u, Motion.mix(sx, x, t), Motion.mix(sy, y, t) + 10, stature(u))
        c.restore()
      }
    }
    const frozen = Motion.span(fly, 0, 0.18) * (1 - Motion.span(after, 0, 0.3))
    if (frozen) c.filter = 'grayscale(' + frozen.toFixed(2) + ') brightness(' + (1 - 0.15 * frozen).toFixed(2) + ')'
  }
  function ultimateLight(a) {
    const { span, clamp } = Motion,
      { color } = Ultimate.profile(a.a)
    const t = a.t,
      wind = span(t, 0, a.release),
      strike = clamp((t - a.release) / (a.hit - a.release))
    const fade = 1 - span(t, a.hit, 1),
      [sx, sy] = coord(a.from)
    const points = Array.isArray(a.first) ? [...a.first, a.target] : [a.target]
    const dim = reducedMotion.matches ? 0.47 : 1
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = dim * wind * (1 - strike)
    const radius = 48 + wind * 37
    circle(sx, sy, radius, color, 3)
    for (let j = 0; j < 28; j++) {
      const p = (j / 28 + t * 1.8) % 1,
        theta = j * 2.4 + wind * 4
      const x = sx + Math.sin(theta) * radius * (1 - p * 0.44)
      const y = sy - 165 * p + 26 * Math.cos(theta) - Ultimate.lift(a) * p
      glow(x, y, 10, color, Math.sin(pi * p))
      poly(
        [
          [x, y - 9],
          [x + 2, y],
          [x, y + 4],
          [x - 2, y],
        ],
        '#fffee0',
      )
    }
    if (Spectacle.has(a)) {
      c.restore()
      return setPiece.front(a)
    }
    for (const point of points) {
      const [x, y] = coord(point)
      c.save()
      c.translate(x, y - 35)
      c.globalAlpha =
        dim *
        fade *
        span(t, a.a === 41 || a.a === 42 ? a.hit - 0.035 : a.release * (a.a === 50 ? 1.08 : 0.79), a.hit)
      const echo = span(t, a.hit, 1),
        r = 60 + strike * 55 + echo * 87
      if (a.a !== 44) glow(0, 0, 220, color, 0.32)
      const ray = (angle, len, width, col) => {
        c.save()
        c.rotate(angle)
        poly(
          [
            [0, 0],
            [len * 0.32, -width],
            [len, 0],
            [len * 0.32, width],
          ],
          col,
        )
        c.restore()
      }
      switch (a.a) {
        case 40:
          for (let j = 0; j < 4; j++) ray((j * pi) / 2, 235 + echo * 65, 13, color)
          ray(-pi / 2, 600, 7, '#fffadc')
          break
        case 41:
          for (let j = 0; j < 3; j++) {
            const radius = 52 + echo * 154 + j * 18
            ellipse(0, 32, radius, radius * 0.43, null, j === 1 ? '#efffff' : color, 4 - j)
          }
          for (let j = 0; j < 36; j++) {
            const v = (echo + rand(j) * 0.35) % 1,
              side = j % 2 ? 1 : -1
            ellipse(
              side * (56 + rand(j + 1) * 110) * v,
              27 - 125 * Math.sin(pi * v) * rand(j + 4),
              4 * (1 - v),
              10 * (1 - v),
              '#b8ffff',
            )
          }
          break
        case 42:
          if (t >= a.hit) ellipse(0, 30, 52 + echo * 63, 22 + echo * 24, null, '#ffba32', 4)
          break
        case 43:
          if (t < a.hit) break
          for (let j = 0; j < 4; j++) ray(0.63 + (j * pi) / 2, 198, 7, j % 2 ? color : '#d590ff')
          break
        case 44:
          // The healing wave is drawn in world space after the tree.
          break
        case 45:
        case 47:
          c.scale(1, 0.56)
          for (let j = 0; j < 12; j++) {
            c.rotate(pi / 6)
            const d = r * (0.7 + rand(j) * 0.62)
            poly(
              [
                [0, 0],
                [d * 0.4, 17],
                [d * 0.55, -2],
                [d, 21],
              ],
              null,
              color,
              5,
            )
            if (a.a === 47)
              poly(
                [
                  [d - 12, 0],
                  [d, -32],
                  [d + 12, 0],
                  [d, 18],
                ],
                '#ff995960',
                '#ffda97',
                2,
              )
          }
          break
        case 46:
          for (let j = 0; j < 6; j++) {
            c.rotate(pi / 3)
            ray(0, r, 9, color)
            poly(
              [
                [r * 0.42, -34],
                [r * 0.7, 0],
                [r * 0.42, 34],
              ],
              null,
              '#e6ffff',
              4,
              false,
            )
          }
          break
        case 48:
          c.rotate(-t * 9)
          ellipse(0, 0, r, r, null, color, 4)
          for (let j = 0; j < 12; j++) {
            c.rotate(pi / 6)
            poly(
              [
                [r * 0.84, 0],
                [r, 0],
              ],
              null,
              '#ffef98',
              4,
              false,
            )
          }
          ray(-echo * 11, r * 0.86, 5, '#fff4bb')
          ray(2, r * 0.62, 6, color)
          break
        case 50:
          for (let j = 0; j < 3; j++) {
            const wave = 70 + echo * (220 + j * 94)
            ellipse(0, 34, wave, wave * 0.38, null, j === 1 ? '#fff6ac' : '#ff4320', 6 - j * 2)
          }
          for (let j = 0; j < 32; j++) {
            const angle = j * 2.4
            const reach = (80 + rand(j) * 200) * (0.42 + echo)
            ray(angle, reach, 3 + rand(j + 4) * 5, j % 3 ? '#f13314' : '#ffb84d')
          }
          c.rotate((sx < x ? 1 : -1) * 0.51)
          for (const side of [-1, 1]) {
            ray((side * pi) / 2, 920, 39 * (1 - echo), '#d72109')
            ray((side * pi) / 2, 900, 10 * (1 - echo), '#fffad2')
          }
          break
        case 49:
          for (let j = 0; j < 36; j++) {
            const q = j / 36,
              ang = t * 14 + q * 8
            glow(Math.cos(ang) * r * 0.7, 60 - 210 * q, 6 + 16 * q, color, 0.8)
          }
      }
      c.restore()
    }
    c.restore()
  }
  function camera() {
    const a = anim
    if (!a || a.walk || a.guard) return
    if (a.ultimate) return ultimateCamera(a)
    const [sx, sy] = coord(a.from),
      [tx, ty] = coord(a.target)
    const weight = Motion.span(a.t, 0, a.release * 0.82) * (1 - Motion.span(a.t, a.hit + 0.035, 1))
    const zoom = 1 + weight * (a.special ? 0.24 : a.melee ? 0.22 : 0.14)
    const f = a.shock == null ? 1 : (now - a.shock) / (a.heavy ? 245 : 155)
    const kick =
      !reducedMotion.matches && f >= 0 && f < 1 ? (1 - f) ** 1.5 * (a.heavy ? 14 : a.melee ? 8 : 5) : 0
    const x = sx * 0.48 + tx * 0.52,
      y = sy * 0.48 + ty * 0.52 - 50
    c.translate(x + Math.sin(f * 23) * kick, y + Math.sin(f * 34) * kick)
    c.scale(zoom, zoom)
    c.translate(-x, -y)
  }
  // Two loose feathers rock down to the ground behind her.
  function feathers(e, v) {
    for (let i = 0; i < 2; i++) {
      const seed = e.x + i * 31, sway = Math.sin(v * 7 + seed)
      c.save()
      c.translate(e.x + (rand(seed) - 0.5) * 46 + sway * 9, e.y - (1 - v) * (52 + 26 * rand(seed + 5)))
      c.rotate(0.5 + sway * 0.7)
      c.globalAlpha *= Math.min(1, v * 6, (1 - v) * 3)
      c.beginPath()
      c.moveTo(-7, 0)
      c.quadraticCurveTo(-1, -4, 7, -1)
      c.quadraticCurveTo(0, 3.4, -7, 0)
      c.fillStyle = '#fbf7ff'
      c.fill()
      c.strokeStyle = '#c9b77f'
      c.lineWidth = 0.7
      c.stroke()
      c.restore()
    }
  }
  function footstep(e, v) {
    if (e.feather) return feathers(e, v)
    c.save()
    c.globalAlpha = 1 - v
    if (e.water && !e.air) ellipse(e.x, e.y, 8 + 31 * v, 3 + 14 * v, null, '#b1faff', 1.5)
    for (let i = 0; i < 7; i++) {
      const x = e.x + (rand(i * 17) - 0.5) * (8 + 48 * v),
        y = e.y - (6 + rand(i + 16) * 20) * Math.sin(v * pi)
      ellipse(x, y, (1 - v) * 3 + 1, (1 - v) * 2 + 1, e.air ? '#eba2ff' : e.water ? '#b5ffff' : '#eedaadba')
    }
    c.restore()
  }
  // Split each spiral at the camera plane so the wind wraps around Ragnar.
  function whirlwind(a, front) {
    const { span } = Motion
    const t = a.t, low = reducedMotion.matches
    const rise = span(t, 0, a.hit * 0.83)
    const burst = span(t, a.hit - 0.09, a.hit + 0.12)
    const fade = span(t, a.hit, 1)
    const energy = span(t, 0, 0.19) * (1 - fade)
    if (!energy) return
    const [x, y] = coord(a.from)
    const spin = low ? t * 2 : 15 * t + 10 * t * t
    const height = 42 + rise * 218 + fade * 45
    const radius = h => (52 + 108 * h * h + 28 * Math.sin(h * 3)) * (0.52 + rise * 0.48) +
      burst * (1 - h) * 120
    c.save()
    c.translate(x, y)
    c.globalCompositeOperation = 'lighter'
    if (!front) {
      glow(0, -42, 160, '#ff590d', energy * 0.65)
      glow(0, -height * 0.82, 190, '#ff9638', energy * 0.32)
      c.save()
      c.scale(1, 0.54)
      c.strokeStyle = '#ffb339'
      c.lineWidth = 6
      c.globalAlpha = energy * 0.8
      c.beginPath()
      c.arc(0, 0, 48 + 39 * rise + 122 * burst, 0, 2 * Math.PI)
      c.stroke()
      c.restore()
    }
    // Broad translucent wind bands with narrower incandescent leading edges.
    for (let i = 0; i < 26; i++) {
      const h0 = (i + 0.5) / 26
      const phase = spin + i * 2.4 + h0 * 4
      const arc = 2.6 + rand(i + 47) * 2.4
      const width = 6 + rand(i + 31) * 20
      const points = []
      for (let j = 0; j <= 44; j++) {
        const f = j / 44, angle = phase + f * arc
        const depth = Math.sin(angle)
        if ((depth >= 0) !== front) continue
        const h = h0 + (f - 0.5) * 0.19
        const r = radius(h) * (0.85 + rand(i + 17) * 0.22)
        points.push([r * Math.cos(angle) + 18 * h * Math.sin(spin * 0.4 + h * 4),
          -height * h + depth * r * 0.29, width * Math.sin(f * Math.PI) * (0.45 + f), j])
      }
      if (!points.length) continue
      for (const edge of [false, true]) {
        c.fillStyle = edge ? (i % 3 ? '#ffca65' : '#fff8cd') : (i % 2 ? '#ff5819' : '#ff993a')
        c.globalAlpha = energy * (edge ? 0.83 : 0.21) * (front && h0 < 0.54 ? 0.55 : 1)
        c.beginPath()
        for (let start = 0; start < points.length;) {
          let end = start
          while (end + 1 < points.length && points[end + 1][3] === points[end][3] + 1) end++
          c.moveTo(points[start][0], points[start][1])
          for (let j = start; j <= end; j++) c.lineTo(points[j][0], points[j][1])
          for (let j = end; j >= start; j--) {
            const [px, py, w] = points[j]
            c.lineTo(px, py + w * (edge ? 0.13 : 1))
          }
          c.closePath()
          start = end + 1
        }
        c.fill()
      }
    }
    for (let i = 0; i < (low ? 24 : 104); i++) {
      const h = (rand(i + 16) + t * 1.5) % 1
      const angle = spin * (0.6 + rand(i) * 0.4) + i * 5
      if ((Math.sin(angle) >= 0) !== front) continue
      const r = radius(h) * (1 + rand(i + 71) * 0.46)
      const rock = i % 5 === 0
      c.save()
      c.translate(r * Math.cos(angle), -height * h + r * 0.29 * Math.sin(angle))
      c.rotate(rock ? angle * 2 : Math.atan2(0.29 * Math.cos(angle) - 0.18, -Math.sin(angle)))
      c.globalAlpha = energy * Math.sin(h * Math.PI)
      if (rock) c.globalCompositeOperation = 'source-over'
      c.fillStyle = rock ? '#653525' : '#ffdb78'
      c.fillRect(-4, -1, rock ? 8 : 13, rock ? 6 : 2)
      c.fillStyle = '#fff4af'
      c.fillRect(-4, -1, 5, 1.5)
      c.restore()
    }
    c.restore()
  }
  // Two mirrored blade trails. Both edges pass the centre on the one combat hit.
  function fangCross(a, x, y, dir) {
    const dt = (a.t-a.hit)*a.ms/(a.fast ? .55 : 1)
    if (dt < -106 || dt > 365) return
    const fade = 1-Motion.span(dt,85,365)
    c.save()
    c.translate(x+dir*14,y-48)
    c.scale(dir*.68,.80)
    for (const sign of [-1,1]) {
      const f = Motion.span(dt,-96+sign*9,96+sign*9)
      const tint = sign < 0 ? '#73ff97' : '#58e4ff'
      const point = (v,offset=0) => [
        (v-.5)*136,
        sign*((v-.5)*151 + 14*Math.sin(tau*v)/tau)+offset,
      ]
      c.save()
      c.globalAlpha = fade*.82
      const path = []
      for(let i=0;i<=20;i++) {
        const v=f*i/20
        path.push(point(v))
      }
      poly(path,null,tint,10,false)
      poly(path,null,'#fbffff',3.6,false)
      poly(path.map(([px,py])=>[px,py+sign*10]),null,tint,1.4,false)
      glow(...point(f),24,tint,1-f)
      c.restore()
    }
    glow(0,0,32,'#d6ff83',.55*fade*Motion.span(dt,-42,20))
    c.restore()
  }
  // A solid shaft of sunlight held on the target until the wound is burned in.
  function sunRay(a, sx, sy, tx, ty, dir) {
    const { span } = Motion
    const v = Math.max(0, (a.t - a.hit) / (1 - a.hit))
    if (a.t < a.release || v > 0.8) return
    const size = sizes[7] / 200, still = reducedMotion.matches
    const x = sx + dir * 80 * size, y = sy + 10 - 146 * size
    const head = span(a.t, a.release, a.release + (a.hit - a.release) * 0.75)
    const hold = 1 - span(v, 0.42, 0.8), throb = still ? 1 : 1 + 0.1 * Math.sin(now / 24)
    const far = Math.hypot(tx - x, ty - 42 - y), length = far * head
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan2(ty - 42 - y, tx - x))
    const shaft = (half, stops, alpha) => {
      const g = c.createLinearGradient(0, -half, 0, half)
      stops.forEach(([at, ink]) => g.addColorStop(at, ink))
      c.globalAlpha = alpha
      c.fillStyle = g
      c.beginPath()
      c.moveTo(0, -half * 0.45)
      c.lineTo(Math.min(26, length), -half)
      c.lineTo(length, -half)
      c.quadraticCurveTo(length + half * 0.9, 0, length, half)
      c.lineTo(Math.min(26, length), half)
      c.lineTo(0, half * 0.45)
      c.closePath()
      c.fill()
    }
    shaft(34 * hold * throb, [[0, '#ff9a1a00'], [0.5, '#ffb52ecc'], [1, '#ff9a1a00']], 0.75)
    shaft(17 * hold * throb, [[0, '#ffc83a00'], [0.25, '#ffd75e'], [0.5, '#fff3b8'], [0.75, '#ffd75e'], [1, '#ffc83a00']], 1)
    shaft(7 * hold, [[0, '#ffffff'], [1, '#ffffff']], 0.95)
    // Light runs down the shaft towards the target.
    c.globalAlpha = hold
    for (let i = 0; i < 11; i++) {
      const f = still ? i / 11 : (now / 300 + i / 11) % 1
      const at = f * length, side = ((i % 5) - 2) * 5
      if (at > 12) poly([[at - 26, side], [at, side]], null, i % 2 ? '#ffffff' : '#ffe27a', 2, false)
    }
    c.restore()
    c.save()
    c.globalAlpha = hold
    const star = (px, py, r, spin, n) => {
      for (let i = 0; i < n; i++) {
        const q = spin + (i * tau) / n, l = r * (i % 2 ? 0.62 : 1)
        poly([[px + Math.cos(q - 0.1) * 9, py + Math.sin(q - 0.1) * 9], [px + Math.cos(q) * l, py + Math.sin(q) * l],
          [px + Math.cos(q + 0.1) * 9, py + Math.sin(q + 0.1) * 9]], '#ffe58acc')
      }
    }
    const spin = still ? 0 : now / 420
    glow(x, y, 48, '#ffc93f', hold)
    star(x, y, 40 * hold, spin, 12)
    if (head > 0.92) {
      glow(tx, ty - 42, 78 * throb, '#ffb52e', hold)
      glow(tx, ty - 42, 30, '#ffffff', hold)
      star(tx, ty - 42, 62 * hold * throb, -spin, 14)
      ellipse(tx, ty, 30 + 46 * v, 13 + 20 * v, null, '#ffdc7a', 3.5 * hold)
      for (let i = 0; i < 16; i++) {
        const f = (v * 1.5 + rand(i)) % 1, q = rand(i + 40) * tau
        ellipse(tx + Math.cos(q) * f * 78, ty - 42 + Math.sin(q) * f * 52 + 34 * f * f, 2.4 * (1 - f) + 0.6, 2.4 * (1 - f) + 0.6, '#fff2b0')
      }
    }
    c.restore()
  }
  // Grace never flies across the field: it wells up around the one being healed.
  function graceLight(a, tx, ty) {
    const { span } = Motion
    const v = Math.max(0, (a.t - a.hit) / (1 - a.hit)), still = reducedMotion.matches
    const rise = span(a.t, a.release * 0.55, a.hit), fade = 1 - span(v, 0.5, 1), light = rise * fade
    if (light <= 0) return
    const turn = still ? 0 : now / 900
    c.save()
    // A soft column, widest and brightest at the ground.
    for (const [half, ink, alpha] of [[50, '#1fbf6e', 0.24], [30, '#3fd98a', 0.16]]) {
      const g = c.createLinearGradient(0, ty - 250, 0, ty)
      g.addColorStop(0, ink + '00')
      g.addColorStop(1, ink)
      c.globalAlpha = alpha * light
      poly([[tx - half * 0.7, ty - 250], [tx + half * 0.7, ty - 250], [tx + half, ty], [tx - half, ty]], g)
    }
    // A flower of light opens on the ground.
    c.globalAlpha = light
    for (let i = 0; i < 8; i++) {
      const q = turn + (i * tau) / 8, r = 64 * rise
      const at = (d, w) => [tx + Math.cos(q + w) * d, ty + Math.sin(q + w) * d * 0.45]
      poly([at(16, 0), at(r * 0.66, -0.24), at(r, 0), at(r * 0.66, 0.24)], '#2fd07a30', '#5fe79c', 1.4)
    }
    ellipse(tx, ty, 70 * rise, 31 * rise, null, '#ffe79a', 2.4)
    // Two ribbons wind upward around the hero.
    for (const side of [0, pi]) {
      const ribbon = Array.from({ length: 48 }, (_, i) => {
        const f = (i / 47) * rise
        return [tx + Math.cos(side + f * 6.6 + turn * 3) * (48 - 12 * f), ty - f * 126 + Math.sin(side + f * 6.6 + turn * 3) * 17]
      })
      poly(ribbon, null, side ? '#c9942e' : '#1fae62', 6, false)
      poly(ribbon, null, side ? '#ffe08a' : '#86ffbd', 2, false)
    }
    // Healing crosses drift up.
    for (let i = 0; i < 9; i++) {
      const f = ((still ? 0 : now / 1100) + i / 9) % 1, s = (4 + 4 * rand(i)) * Math.sin(pi * f)
      const px = tx + (rand(i + 9) - 0.5) * 92, py = ty - 8 - f * 138
      c.globalAlpha = light * Math.sin(pi * f)
      c.fillStyle = i % 3 ? '#a8ffcf' : '#fff0ae'
      c.fillRect(px - s, py - s * 0.32, s * 2, s * 0.64)
      c.fillRect(px - s * 0.32, py - s, s * 0.64, s * 2)
    }
    c.restore()
  }
  function choreography(a) {
    if (a?.a === 22) return
    if (a && !a.walk && model.s.units[a.id].job === 'bomber') {
      if (a.t < a.release || a.t >= a.hit) return
      const [sx,sy] = coord(a.from), [tx,ty] = coord(a.target)
      const f = (a.t-a.release)/(a.hit-a.release)
      const x = sx+(tx-sx)*f, y = sy-65+(ty-sy+35)*f-100*Math.sin(pi*f)
      c.save()
      glow(x,y,38,'#ff6e16',.76)
      ellipse(x,y,13,13,'#261927','#ffb658',2)
      glow(x+6,y-14,12,'#fff69a',1)
      c.restore()
      return
    }
    if (a?.ultimate) return ultimateLight(a)
    if (!a || a.walk) return
    const { clamp, span, mix } = Motion
    const t = a.t,
      r = clamp(t / a.release),
      v = clamp((t - a.hit) / (1 - a.hit))
    const [sx, sy] = coord(a.from),
      [tx, ty] = coord(a.target)
    if (ignis.owns(a.a)) return ignis.cast(a)
    if (moonsteel.owns(a.a)) return moonsteel.cast(a, model.s.units[a.id])
    if (lance.owns(a)) {
      lance.charge(a)
      return lance.flight(a)
    }
    const col = palette[a.kind]
    const dir = Math.sign(tx - sx) || 1
    const hero = model.s.units[a.id]
    c.save()
    c.globalCompositeOperation = 'lighter'
    if (a.a === 14) fangCross(a,tx,ty,dir)
    else if (a.dash) {
      // Two opposing crescents sweep through the adjacent tiles at contact.
      c.translate(tx, ty - 40)
      c.scale(dir, 0.53)
      for (let blade = 0; blade < 2; blade++) {
        const f = span(t / a.hit, 0.79 + blade * 0.14, 1.49 + blade * 0.14)
        if (!f || f >= 1) continue
        const tint = blade ? '#d7ff54' : '#42ffa4'
        const side = blade ? -1 : 1
        const point = (angle, radius) => [Math.cos(angle) * radius, side * Math.sin(angle) * radius]
        for (let i = 0; i < 36; i++) {
          const q = i / 36
          const angle = blade * pi - 1.4 + f * 5.8 - (1 - q) * 3.7
          const radius = 94 + 42 * f
          const inner = radius - 22 * Math.sin(q * pi)
          c.globalAlpha = Math.sin(f * pi) * (0.2 + q * 0.8)
          poly(
            [
              point(angle, radius),
              point(angle + 0.11, radius),
              point(angle + 0.11, inner),
              point(angle, inner),
            ],
            tint,
          )
          poly([point(angle, radius), point(angle + 0.11, radius)], null, '#fffaff', 4, false)
        }
      }
    } else if (a.melee || a.leap) {
      const swing = clamp((r - 0.72) / 0.285),
        fade = 1 - span(v, 0.1, 0.64)
      const cx = a.leap ? tx : mix(sx, tx, 0.3),
        cy = (a.leap ? ty : mix(sy, ty, 0.62)) - 46
      if (swing > 0 && fade > 0) {
        c.save()
        c.translate(cx, cy)
        c.scale(dir, 1)
        const arc = (angle, R) => [Math.cos(angle) * R, Math.sin(angle) * R * 0.96]
        const end = -2.14 + 2.62 * swing + v * 1.9,
          start = end - (1.7 + 0.44 * swing)
        const radius = hero.k === 5 || (hero.k === 0 && a.a === 1) ? 88 : 59
        for (let j = 0; j < 32; j++) {
          const f = j / 32,
            theta = mix(start, end, f),
            next = mix(start, end, f + 1 / 32)
          const thickness = Math.sin(pi * f) * 18 * f + 1
          c.globalAlpha = f * swing * fade * 0.85
          poly(
            [
              arc(theta, radius),
              arc(next, radius),
              arc(next, radius - thickness),
              arc(theta, radius - thickness),
            ],
            col,
          )
          poly([arc(theta, radius + 1), arc(next, radius + 1)], null, '#fffae7', 3, false)
          poly([arc(theta - 0.1, radius + 8), arc(next - 0.1, radius + 8)], null, col, 1.2, false)
        }
        c.restore()
      }
      if (a.leap && a.done) {
        ellipse(tx, ty, 132 * Math.sqrt(v), 63 * Math.sqrt(v), null, '#ffe7aa', 6 * (1 - v))
      }
    } else if (a.guard) {
      circle(sx, sy, 42 * Math.sin(pi * t), col)
      glow(sx, sy - 40, 60, col, 0.4 * Math.sin(pi * t))
    } else {
      const charge = span(r, 0.05, 0.75) * (1 - span(t, a.release, a.hit + 0.07))
      const px = sx + dir * (10 + 22 * Math.sin(r * pi)),
        py = sy - (66 + 57 * span(r, 0.1, 0.8))
      if (charge > 0) {
        c.globalAlpha = charge
        glow(px, py, 44, col, 0.86)
        circle(sx, sy, 55 * charge, col, 4)
        for (let j = 0; j < 14; j++) {
          const angle = j * 2.4 + r * 5,
            rad = (1 - r) * 62 + 8
          const x = px + Math.cos(angle) * rad,
            y = py + Math.sin(angle) * rad
          ellipse(x, y, 1.8, 2.3, j % 3 === 0 ? '#ffffff' : col)
        }
        c.globalAlpha = 1
      }
      if (a.a === 17) sunRay(a, sx, sy, tx, ty, dir)
      else if (a.a === 18) graceLight(a, tx, ty)
      else if (t >= a.release && v < 0.44) {
        const flight = clamp((t - a.release) / (a.hit - a.release))
        const x0 = sx + dir * 46,
          y0 = sy - 67
        if (a.a === 35) {
          // Spirit breath fans out.
          const reach = span(flight, 0, 1)
          const angle = Math.atan2(ty - 45 - y0, tx - x0)
          const length = Math.hypot(ty - 45 - y0, tx - x0) * reach
          c.save()
          c.translate(x0, y0)
          c.rotate(angle)
          c.globalAlpha = (1 - span(v, 0, 0.4)) * 0.82
          const breadth = 36
          poly(
            [
              [0, -3],
              [length, -breadth],
              [length, breadth],
              [0, 3],
            ],
            col + '66',
          )
          for (let j = -2; j <= 2; j++) {
            const points = Array.from({ length: 18 }, (_, i) => {
              const d = i / 17
              const curl = Math.sin(d * 11 - t * 26 + j) * 12
              return [d * length, (j * breadth * 0.38 + curl) * d]
            })
            poly(points, null, j ? col : '#fffada', j ? 2 : 4, false)
          }
          glow(length, 0, 34, col)
          c.restore()
        } else if (a.a === 27 || a.a === 28 || a.a === 33) {
          // Cracks and roots progress along the ground to the destination.
          const roots = a.a === 33
          c.globalAlpha = 1 - span(v, 0, 0.44)
          for (let j = -1; j <= 1; j++) {
            const trail = [[sx, sy]]
            for (let i = 1; i <= 24 * flight; i++) {
              const d = i / 24,
                spread = Math.sin(pi * d)
              const bend = roots ? Math.sin(d * 13 + j * 2) * 13 : (rand(i + j * 9) - 0.5) * 24
              trail.push([mix(sx, tx, d) + j * spread * 20, mix(sy, ty, d) + bend * spread])
            }
            poly(trail, null, roots ? '#78e646' : '#ffad42', 5, false)
            poly(trail, null, '#fffdcd', 1.4, false)
          }
        } else if (hero.k >= 6 && a.target !== a.from) {
          const rig = rigs[hero.k - 6]
          const tint = a.a === 19 ? '#58c4ff' : rig.tint
          const reach = a.a === 19 ? [165, 30] : rig.reach
          const startX = sx + (dir * (reach[0] - 100) * sizes[hero.k]) / 200
          const startY = sy - ((200 - reach[1]) * sizes[hero.k]) / 200
          const arc = hero.k === 12 ? 54 : hero.k === 9 ? 0 : 28
          c.globalAlpha = 1 - span(v, 0, 0.38)
          for (let i = 12; i >= 0; i--) {
            const q = flight - i * 0.028
            if (q < 0) continue
            const x = mix(startX, tx, q),
              y = mix(startY, ty - 45, q) - arc * Math.sin(q * pi)
            glow(x, y, 18 - i, tint, 0.74)
            if (i === 0) {
              c.save()
              c.translate(x, y)
              c.rotate(Math.atan2(ty - 45 - startY - arc * pi * Math.cos(q * pi), tx - startX))
              const length = hero.k === 9 ? 32 : 16
              poly(
                [
                  [length, 0],
                  [-6, -6],
                  [-length, 0],
                  [-6, 6],
                ],
                '#faffff',
                tint,
                2,
              )
              c.restore()
            }
          }
        } else if (a.a === 4 || a.a === 12) {
          c.globalAlpha = 1 - span(v, 0, 0.44)
          const edge = Math.min(1, flight * 1.35)
          for (let b = 0; b < 3; b++) {
            const pts = Array.from({ length: 18 }, (_, j) => {
              const f = (j / 17) * edge
              return [
                mix(x0, tx, f),
                mix(y0, ty - 45, f) +
                  (rand(j * 47 + b + Math.floor(now / 35)) - 0.5) * (b ? 51 : 25) * Math.sin(f * pi),
              ]
            })
            poly(pts, null, col, b ? 1.4 : 7, false)
            if (!b) poly(pts, null, '#f9fbff', 2.6, false)
          }
        }
      }
    }
    c.restore()
    if (a.special && t <= a.hit) {
      incantation(
        { p: a.target, a: { 40: 3, 42: 10, 48: 6 }[a.a] || a.a, kind: a.kind },
        Math.min(1, a.t / a.hit),
      )
    }
    if (a.a === 6 && a.first != null) {
      const [x, y] = coord(a.first)
      glow(x, y - 35, 65, col, 0.55 * Math.sin(t * pi))
      circle(x, y, 48 * Math.sin(pi * t), col, 6)
    }
  }
  const reactions = new Map()
  const sizes = [115, 110, 111, 106, 118, 139, 113, 126, 132, 120, 116, 121, 124, 108, 115, 118].map((n) =>
    Math.round(n * 0.84),
  )
  // Small folk keep their own height; stretched to a knight's, a crouching fox is all head.
  const stature = (u) => sizes[u.k] * (G.raiders[u.job]?.size || 1)
  function camouflage(x, y, compact = false) {
    c.save()
    const text = compact ? '' : L('Cover', 'พรางตัว')
    c.font = 'bold 18px Lato, Thonburi, sans-serif'
    const width = compact ? 28 : c.measureText(text).width + 37
    c.translate(x, y)
    c.beginPath()
    c.roundRect(-width / 2, -14, width, 27, 12)
    c.fillStyle = '#07291ff5'
    c.fill()
    c.strokeStyle = '#96ed87'
    c.lineWidth = 1.6
    c.stroke()
    c.translate(14 - width / 2, 0)
    c.beginPath()
    c.moveTo(-6, 6)
    c.quadraticCurveTo(-11, -6, 7, -8)
    c.quadraticCurveTo(8, 7, -6, 6)
    c.fillStyle = '#bbff82'
    c.fill()
    c.beginPath()
    c.moveTo(-7, 7)
    c.lineTo(3, -3)
    c.strokeStyle = '#265934'
    c.stroke()
    c.textBaseline = 'middle'
    c.textAlign = 'left'
    c.fillStyle = '#e3ffcf'
    c.fillText(text, 11, 1)
    c.restore()
  }
  const lateBars = []
  // Chance to hit a foe the chosen skill can be aimed at, or null when it is out of reach.
  function aimed(u) {
    if (!u.enemy || model.busy || model.s.deploying || helpful.includes(model.action)) return null
    if (model.first?.includes?.(u.p)) return null
    return model.aims?.[u.id] ?? null
  }
  // Points down at a foe in range, with the chance to hit above it. Larger on small screens.
  function aimArrow(u, x, bottom, chance) {
    const k = scale < 0.6 ? 1.3 : 1,
      chosen = model.pending === u.p,
      ink = chance >= 85 ? '#8dff9a' : chance >= 60 ? '#ffe066' : '#ff9270',
      tip = bottom - (reducedMotion.matches ? 2 : 2 + 2.5 * (1 + Math.sin(now / 210)))
    const at = (list) => list.map(([a, b]) => [x + a * k, tip + b * k])
    poly(at([[0, 0], [-11, -11], [-5, -11], [-5, -19], [5, -19], [5, -11], [11, -11]]), chosen ? '#fff3ad' : '#ff4a3d', '#1a0610', 2.4)
    poly(at([[-3, -17], [3, -17], [3, -10], [-3, -10]]), '#ffffff66')
    label(chance + '%', x, bottom - 7 - 20 * k, ink, 17 * k)
  }
  // A see-through figure for someone who is not on the board: a fallen ally or a coming foe.
  function spectre(u, x, y, filter, alpha, scale = 1) {
    c.save()
    c.globalAlpha = alpha
    c.filter = filter
    drawActor(u, x, y + 10 * scale, stature(u) * scale)
    c.restore()
  }
  // Tiles inside the revive circle currently being aimed.
  function edenReach() {
    const p = model.pending ?? hover
    return model.action === 44 && p != null && model.legal.includes(p) ? G.affected(model.s, 44, p) : []
  }
  // Light effects: the guard dome, the charged aura, light pillars and spell rays.
  // All additive strokes and gradients (no canvas blur, which stutters on iPad).
  const raised = new Map()
  const fxTime = () => (reducedMotion.matches ? 0 : now / 1000)
  function arcStroke(x, y, rx, ry, from, to, color, width) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, from, to)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function bubble(u, x, y, size, front) {
    if (!raised.has(u.id)) raised.set(u.id, now)
    const age = reducedMotion.matches ? 1 : Math.min(1, (now - raised.get(u.id)) / 380)
    const pop = 1 + 0.22 * Math.sin(age * pi) * (1 - age) - 0.35 * (1 - age) ** 2
    const t = fxTime() + u.id
    const rx = size * 0.5 * pop, ry = size * 0.6 * pop, cy = y - size * 0.46
    c.save()
    c.globalAlpha *= age
    c.globalCompositeOperation = 'lighter'
    if (!front) {
      // The middle stays clear so the hero reads; only the shell near the rim is lit.
      c.save()
      c.translate(x, cy)
      c.scale(rx, ry)
      const shell = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      shell.addColorStop(0, '#2a9dff00')
      shell.addColorStop(0.62, '#2a9dff12')
      shell.addColorStop(0.92, '#55d6ff66')
      shell.addColorStop(1, '#c8f7ff08')
      ellipse(0, 0, 1, 1, shell)
      c.restore()
      ellipse(x, y, rx * 1.02, rx * 0.4, '#3fc8ff22', '#7fe6ffaa', 2)
      arcStroke(x, cy, rx * 0.93, ry * 0.93, pi * 1.08, pi * 1.92, '#7fdcff40', 2)
    } else {
      arcStroke(x, cy, rx, ry, 0, tau, '#3fc8ff48', 7)
      arcStroke(x, cy, rx, ry, 0, tau, '#d9fbffcc', 1.6)
      // Two bright arcs travel around the rim.
      for (const [offset, speed, length] of [[0, 1.5, 0.9], [pi, -1.1, 0.5]]) {
        const a = offset + t * speed
        arcStroke(x, cy, rx, ry, a, a + length, '#5fdcff70', 9)
        arcStroke(x, cy, rx, ry, a, a + length, '#ffffffee', 2.6)
      }
      // A few hexagonal plates flicker along the lower sides.
      for (let i = 0; i < 7; i++) {
        const a = [0.15, 0.5, 0.88, 2.25, 2.65, 3.0, 3.38][i]
        const px = x + Math.cos(a) * rx * 0.76, py = cy + Math.sin(a) * ry * 0.76
        const lit = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.2 - i * 0.9))
        const plate = Array.from({ length: 6 }, (_, j) => {
          const q = (j * pi) / 3
          return [px + Math.cos(q) * 8 * (1 - 0.28 * Math.abs(Math.cos(a))), py + Math.sin(q) * 8]
        })
        c.save()
        c.globalAlpha *= lit * 0.6
        poly(plate, '#6fdcff30', '#bff3ff', 1.2)
        c.restore()
      }
      c.save()
      c.translate(x - rx * 0.42, cy - ry * 0.55)
      c.rotate(-0.65)
      ellipse(0, 0, rx * 0.22, ry * 0.07, '#ffffff66')
      c.restore()
    }
    c.restore()
  }
  function chargedAura(u, x, y, size, front) {
    const t = fxTime() + u.id * 0.7
    const beat = 0.5 + 0.5 * Math.sin(t * 4)
    c.save()
    c.globalCompositeOperation = 'lighter'
    if (!front) {
      glow(x, y - 16, 60, '#ffbb35', 0.24 + 0.1 * beat)
      ellipse(x, y, 55, 22, null, '#ffb52e55', 7)
      ellipse(x, y, 55, 22, null, '#ffe9a6dd', 1.8)
      ellipse(x, y, 40, 16, null, '#ffd45f88', 1.2)
      // Rune ticks turn around the ring.
      for (let i = 0; i < 10; i++) {
        const a = t * 0.8 + (i * tau) / 10
        poly([[x + Math.cos(a) * 42, y + Math.sin(a) * 17], [x + Math.cos(a + 0.12) * 53, y + Math.sin(a + 0.12) * 21]], null, '#fff1b8cc', 2.4, false)
      }
    }
    // Streaks of light rise from the ring: tall ones behind, short ones in front.
    for (let i = front ? 1 : 0; i < 12; i += 2) {
      const f = (t * (0.55 + (i % 3) * 0.12) + i / 12) % 1
      const a = (i * tau) / 12 + 0.4
      const px = x + Math.cos(a) * 45, base = y + Math.sin(a) * 18
      const length = (front ? 20 : 46) * (1 - f * 0.4)
      const top = base - f * size * 0.75 - length
      c.globalAlpha = Math.sin(pi * f) * 0.85
      poly([[px - 2.6, top + length], [px, top], [px + 2.6, top + length]], '#ffd45f')
      ellipse(px, top + length * 0.7, 1.4, 3, '#fffbe2')
    }
    c.restore()
  }
  // A column of light that snaps open on the target and thins away.
  function pillar(x, y, color, v) {
    const open = Math.min(1, v / 0.16), fade = (1 - v) ** 1.5, height = 250
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (const [half, tint, strength] of [[30, color, 0.34], [13, color, 0.62], [4, '#ffffff', 0.85]]) {
      const w = half * open * (1 - 0.6 * v)
      const light = c.createLinearGradient(x, y - height, x, y)
      light.addColorStop(0, 'transparent')
      light.addColorStop(0.55, tint)
      light.addColorStop(1, tint)
      c.globalAlpha = fade * strength
      poly([[x - w * 1.25, y - height], [x + w * 1.25, y - height], [x + w, y], [x - w, y]], light)
      ellipse(x, y, w, w * 0.4, tint)
    }
    c.globalAlpha = fade
    ellipse(x, y, 30 + v * 48, 12 + v * 19, null, '#ffffff', 2.4 * (1 - v))
    c.restore()
  }
  // A ray from the caster's hands to the target.
  function spellRay(e, v) {
    const [sx, sy] = coord(e.from), [tx, ty] = coord(e.p)
    const color = palette[e.kind] || palette.arc
    const dir = tx < sx ? -1 : 1
    const x0 = sx + dir * 34, y0 = sy - 68, x1 = tx, y1 = ty - 44
    const reach = Math.min(1, v / 0.2), fade = 1 - Motion.span(v, 0.35, 1)
    const hx = x0 + (x1 - x0) * reach, hy = y0 + (y1 - y0) * reach
    const length = Math.hypot(hx - x0, hy - y0)
    if (!length || !fade) return
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.lineCap = 'round'
    c.globalAlpha = fade
    for (const [width, tint] of [[26, color + '30'], [13, color + '78'], [6, color], [1.8, '#ffffffdd']])
      poly([[x0, y0], [hx, hy]], null, tint, width * (0.35 + 0.65 * fade), false)
    // Two thin strands twist around the core.
    const nx = -(hy - y0) / length, ny = (hx - x0) / length
    for (const side of [1, -1]) {
      const strand = Array.from({ length: 25 }, (_, i) => {
        const f = i / 24
        const sway = side * Math.sin(f * length * 0.05 - fxTime() * 22) * 12 * Math.sin(f * pi)
        return [x0 + (hx - x0) * f + nx * sway, y0 + (hy - y0) * f + ny * sway]
      })
      poly(strand, null, color, 1.6, false)
    }
    glow(x0, y0, 30, color, fade)
    glow(x0, y0, 11, '#ffffff', fade)
    glow(hx, hy, 40, color, fade)
    glow(hx, hy, 15, '#ffffff', fade)
    c.restore()
  }
  function drawUnit(u) {
    const [x, y, lift] = unitPoint(u),
      active = !model.overview && model.id === u.id,
      color = u.enemy ? '#ff504e' : '#50dcff'
    const step = Math.sin(now / 480 + u.id * 2.4),
      size = stature(u) * (model.s.deploying && !u.enemy ? 0.82 : 1)
    // The shadow shrinks as she climbs.
    shadow(x + 3, y + 4, anim?.id === u.id && anim.walk && Motion.winged(u) ? 68 - lift * 0.45 : 68)
    ellipse(
      x,
      y + 1,
      44,
      16,
      u.enemy ? '#ce162438' : '#0085ff38',
      active ? '#fff1aa' : color,
      active ? 4 : 2.4,
    )
    if (active) {
      glow(x, y, 75, '#ffcc42', 0.46)
      circle(x, y, 53, '#fff2a4')
    }
    const bottom = y + 10 - lift + (u.k === 4 ? (held(u) ? 0 : step * 4) - 9 : 0)
    c.save()
    if (hover === u.p || model.focus === u.id) {
      c.shadowColor = '#ffffc0'
      c.shadowBlur = 11
    }
    if (u.acted && u.moved && !u.enemy && anim?.id !== u.id) c.globalAlpha = 0.77
    if (hover != null && hover !== u.p) {
      const [hx, hy] = coord(hover)
      if (Math.abs(hx - x) < 41 && hy < y && hy > y - size) c.globalAlpha = 0.32
    }
    if (u.hidden) c.globalAlpha = 0.48
    if (u.k === 13)
      c.filter = 'hue-rotate(' + ({ fire: 190, ice: 40, brush: -60, peak: 230 }[u.element] || 0) + 'deg)'
    if (u.briar) briar(u.p, x, bottom - 7, true)
    if (u.wings) wings(x, bottom - size * 0.53, u)
    if (u.frost) frostShell(u, x, bottom, size, true)
    const charged = u.gauge === 100 && !model.s.deploying && !G.cooldown(model.s, u, u.actions[3])
    if (charged) chargedAura(u, x, bottom, size, false)
    if (u.guard) bubble(u, x, bottom, size, false)
    else raised.delete(u.id)
    c.save()
    if (u.job === 'sentinel') tint('hue-rotate(195deg) saturate(.6) brightness(1.45)')
    if (u.job === 'siphon') tint('hue-rotate(-105deg) brightness(1.3)')
    if (G.raiders[u.job]?.tint) tint(G.raiders[u.job].tint)
    if (u.job === 'rime') tint('hue-rotate(195deg) saturate(.75) brightness(1.5)')
    if (u.job === 'gale') tint('hue-rotate(235deg) saturate(1.2) brightness(1.2)')
    if (u.job === 'eater') tint('hue-rotate(55deg) brightness(1.35)')
    if (anim?.id !== u.id) impactPose(u,x,bottom,size)
    // His fire circles him while he stands, thins out while he casts and trails off when he runs.
    const ember = u.k !== 14 || held(u) ? 0 : anim?.id !== u.id ? 1 : anim.walk ? 0 : 0.55
    if (ember) ignis.coil(x, bottom, size, false, ember, u.id)
    const steel = u.k === 15 && anim?.id !== u.id
    if (steel) moonsteel.aura(u, x, bottom, size, false)
    if (u.burning) ignis.blaze(x, bottom, size, false)
    drawActor(u, x, bottom, size)
    if (ember) ignis.coil(x, bottom, size, true, ember, u.id)
    if (anim?.flame && anim.id === u.id) {
      const at = (t) => {
        const q = Motion.sample({ ...anim, t }, u, coord)
        return [q.x, q.y + 10 - q.lift]
      }
      ignis.dash(anim.t, at, size)
    }
    if (steel) moonsteel.aura(u, x, bottom, size, true)
    if (u.burning) ignis.blaze(x, bottom, size, true)
    else if (u.brand >= model.s.turn) ignis.brand(x, bottom, size, true)
    c.restore()
    if (Motion.condition(u)==='stun') dazed(u,x,bottom,size)
    if (charged) chargedAura(u, x, bottom, size, true)
    if (u.guard) bubble(u, x, bottom, size, true)
    if (u.frost) frostShell(u, x, bottom, size, false)
    if (u.briar) briar(u.p, x, bottom - 7, true, true)
    c.restore()
    const covered =
      !u.briar &&
      model.s.board[u.p].ground === 'brush' &&
      Math.hypot(x - coord(u.p)[0], y - coord(u.p)[1]) < 6 &&
      lift < 10
    if (covered) shrub(u.p, x, y, true)
    if (u.poison) {
      for (let j = 0; j < 5; j++) {
        const t = (now / 960 + j / 5) % 1
        glow(x + Math.sin(j * 4 + t) * 34, y - 65 * t, 9, palette.venom, Math.sin(pi * t))
      }
    }
    if (u.bound && !u.frost && !u.briar) circle(x, y - 8, 45, '#b5ff67')
    // Briefly put the sprites in front of combat UI for a readable silhouette.
    if (anim && !anim.walk && (u.id === anim.id || u.p === anim.target)) return
    if (model.s.deploying && !u.enemy) return
    const by = y - size - 8 - lift
    const overhead = () => {
      // Green over blue for heroes, like the hero panel and the life and mana runes.
      health(x, by, u.hp / u.max, u.enemy ? color : '#4fdc9c')
      if (!u.enemy && u.maxMp > 0) manaBar(x, by + 5, u)
      if (u.enemy) {
        c.fillStyle = '#120f21'
        c.fillRect(x - 23.5, by + 5, 47, 4)
        c.fillStyle = u.broken ? '#fffbc8' : '#ffb444'
        c.fillRect(x - 22, by + 5.5, (44 * u.strain) / u.limit, 2.5)
        const tag = u.k === 5 ? ['','Ⅰ','Ⅱ','Ⅲ'][G.phase(u)] : u.job === 'sniper' ? '◎' : u.job === 'reaver' ? '⚔' : ''
        if (tag) label(tag, x + 33, by + 8, '#ffe09c', 15)
      }
      const gem = (r) => [[x - 28, by + 3 - r], [x - 28 + r, by + 3], [x - 28, by + 3 + r], [x - 28 - r, by + 3]]
      poly(gem(5.5), '#0b172b', active ? '#ffe89b' : color, 1.3)
      poly(gem(2.6), active ? '#ffd76b' : color)
      // Icons grow on small screens, where a stage unit covers fewer pixels.
      const row = Status.paint(c, Status.list(u, model.s, covered), x, by - 4, scale < 0.6 ? 27 : 22)
      const chance = aimed(u)
      // The forecast damage sits just above the bars, so the arrow moves up to clear it.
      if (chance != null) aimArrow(u, x, by - Math.max(6 + row, model.forecast?.[u.p] ? 34 : 0), chance)
      if (active) {
        const yy = by - 10 - row + Math.sin(now * 0.004) * 4
        poly([[x - 11, yy - 9], [x, yy - 5], [x + 11, yy - 9], [x, yy + 3]], '#ffda61', '#714517', 2)
        poly([[x - 8, yy - 8], [x, yy - 4], [x + 8, yy - 8]], null, '#fffacc', 1.6, false)
      }
    }
    // Always above the head. Drawn after every sprite, so nobody in front can hide it.
    if (!anim || anim.walk) lateBars.push(overhead)
    else overhead()
  }
  function ambient() {
    const theme = G.theme(model.s.level), still = reducedMotion.matches
    const gale = G.gusty(model.s) && !model.s.deploying
    if (theme === 3) {
      const blow = gale ? 0.34 : 0.03
      for (let i = 0; i < (gale ? 170 : 110); i++) {
        const near = rand(i + 5), t = still ? 0 : now
        const x = ((((rand(i) * 2100 + t * (blow + near * 0.03)) % 2100) + 2100) % 2100) - 250
        const y = ((rand(i * 9) * 1300 + t * (0.03 + near * 0.06)) % 1300) - 200
        ellipse(x + (still ? 0 : Math.sin(now / 900 + i) * 14), y, gale ? 6 + near * 10 : 1.4 + near * 2.8, 1.3 + near * 1.9, 'rgba(255,255,255,' + (0.35 + near * 0.5) + ')')
      }
      return
    }
    if (theme === 4) {
      c.save()
      c.lineCap = 'round'
      for (const far of [0, 1]) {
        c.beginPath()
        for (let i = 0; i < 90; i++) {
          const v = far ? 0.75 : 1.15, t = still ? 0 : now
          const y = ((rand(i * 9 + far) * 1400 + t * v) % 1400) - 250
          const x = rand(i + far * 200) * 2100 - 200 - (y + 250) * (gale ? 0.5 : 0.18), len = far ? 20 : 34
          c.moveTo(x, y)
          c.lineTo(x - len * (gale ? 0.5 : 0.18), y + len)
        }
        c.strokeStyle = far ? 'rgba(170,205,235,.26)' : 'rgba(210,235,255,.4)'
        c.lineWidth = far ? 1.2 : 1.8
        c.stroke()
      }
      // A soft, slow glow far behind the clouds. Never a hard flash.
      const beat = (now % 9000) / 9000
      if (!still && beat < 0.09) {
        c.fillStyle = 'rgba(190,190,255,' + 0.1 * Math.sin((pi * beat) / 0.09) + ')'
        c.fillRect(-500, -500, 2700, 1900)
      }
      c.restore()
      return
    }
    for (let i = 0; i < 70; i++) {
      const x = ((rand(i) * 2100 + now * (0.013 + rand(i * 6) * 0.021)) % 2100) - 250
      const y =
        ((rand(i * 9) * 1500 + now * (0.011 + rand(i * 4) * 0.012)) % 1500) -
        300 +
        Math.cos(now * 0.002 + i) * 19
      if (i % 3 === 0) {
        c.save()
        c.translate(x, y)
        c.rotate(now / 780 + i)
        ellipse(
          0,
          0,
          3 + rand(i + 1) * 6,
          2 + Math.sin(now / 300 + i) * 1.5,
          ['#ffbaceea', '#d2acffdb', '#ffc268dc'][theme],
        )
        c.restore()
      } else glow(x, y, rand(i) * 5 + 2, '#ffee8c', 0.5 + 0.45 * Math.sin(now * 0.002 + i))
    }
  }
  // Special casts use screen-space portrait cut-ins and a separate world-space incantation.
  function incantation(e, v) {
    const [x, y] = coord(e.p),
      col = palette[e.kind],
      f = Math.sin(pi * v)
    c.save()
    c.fillStyle = 'rgba(5,9,29,' + 0.36 * f + ')'
    c.fillRect(-500, -500, 2600, 1900)
    c.globalCompositeOperation = 'lighter'
    glow(x, y, 180, col, 0.45 * f)
    circle(x, y, 110 * f + 8, col, -3)
    circle(x, y, 80 * f + 5, '#fff7ce', 5)
    const beam = c.createLinearGradient(x, y - 440, x, y)
    beam.addColorStop(0, 'transparent')
    beam.addColorStop(1, col)
    c.globalAlpha = 0.42 * f
    for (let j = 0; j < 12; j++) {
      const dx = 90 * Math.sin(j * 2.4 + v * 2)
      c.fillStyle = beam
      c.fillRect(x + dx, y - 440, 3 + rand(j) * 8, 440)
    }
    c.globalAlpha = f
    if (e.a === 3) {
      const yy = y - 420 * (1 - v ** 3)
      c.translate(x, yy)
      c.shadowColor = col
      c.shadowBlur = 25
      poly(
        [
          [0, 0],
          [-16, -45],
          [-10, -172],
          [0, -202],
          [10, -172],
          [16, -45],
        ],
        '#fffac7',
        col,
        4,
      )
      poly(
        [
          [-65, -197],
          [0, -169],
          [65, -197],
          [46, -163],
          [0, -152],
          [-46, -163],
        ],
        col,
        '#fff8de',
        4,
      )
      poly(
        [
          [0, -238],
          [8, -209],
          [0, -169],
          [-8, -209],
        ],
        '#ffec87',
      )
    } else if (e.a === 10) {
      for (let i = 0; i < 10; i++) {
        const k = (v * 1.6 + i * 0.29) % 1,
          dx = x + Math.sin(i * 8) * 95 + (1 - k) * 210,
          dy = y - (1 - k) * 380
        const g = c.createLinearGradient(dx, dy, dx + 92, dy - 160)
        g.addColorStop(0, '#ffab30')
        g.addColorStop(1, 'transparent')
        poly(
          [
            [dx - 8, dy - 5],
            [dx + 92, dy - 160],
            [dx + 8, dy + 5],
          ],
          g,
        )
        glow(dx, dy, 32, col)
        ellipse(dx, dy, 7, 7, '#fffde0')
      }
    } else if (e.a === 6) {
      c.translate(x, y - 96)
      c.rotate(v * pi)
      for (const r of [78, 92, 98]) ellipse(0, 0, r, r, null, col, 2)
      for (let j = 0; j < 12; j++) {
        c.rotate(pi / 6)
        poly(
          [
            [0, -89],
            [0, -79],
          ],
          null,
          '#fff5ac',
          3,
          false,
        )
      }
      poly(
        [
          [-36, -48],
          [36, -48],
          [-36, 48],
          [36, 48],
          [-36, -48],
        ],
        '#febb5c52',
        '#ffe89d',
        4,
      )
      poly(
        [
          [-26, -41],
          [26, -41],
          [0, -3],
        ],
        '#ffe097',
      )
    } else {
      for (let j = 0; j < 9; j++) {
        const pts = []
        for (let k = 0; k < 40; k++) {
          const a = v * 7 + k * 0.035 + j * 0.71,
            r = 45 + v * 90
          pts.push([x + r * Math.cos(a), y + r * 0.45 * Math.sin(a) - k * 2.4])
        }
        poly(pts, null, j % 3 ? col : '#edfaff', 3, false)
      }
    }
    c.restore()
  }
  function cutin(e, v) {
    const side = coord(anim.from)[0] < 800 ? -1 : 1
    const f = Math.min(1, v * 5, (1 - v) * 5)
    c.save()
    c.translate(side === 1 ? -480 * (1 - f) : 1600 + 480 * (1 - f), 0)
    c.scale(side, 1)
    c.globalAlpha = f
    const col = palette[e.kind]
    const g = c.createLinearGradient(0, 0, 520, 0)
    g.addColorStop(0, '#05102a')
    g.addColorStop(0.65, '#111936fa')
    g.addColorStop(1, '#1020432b')
    poly(
      [
        [-400, 234],
        [565, 174],
        [436, 462],
        [-400, 530],
      ],
      g,
      col,
      3,
    )
    c.save()
    c.clip()
    for (let j = 0; j < 44; j++) {
      const yy = 190 + rand(j) * 320,
        xx = ((v * 950 + rand(j * 32) * 740) % 730) - 90
      poly(
        [
          [xx, yy],
          [xx + rand(j) * 220, yy - 13],
        ],
        null,
        col + '73',
        rand(j) * 3,
        false,
      )
    }
    if (anim.ultimate)
      Ultimate.draw(c, art['ultimate' + e.a], e.a, Ultimate.frame(anim), 202, 485, 292, e.a === 50)
    else
      sprite(
        art[(e.hero >= 6 ? 'attack' : 'bust') + e.hero],
        171 + 20 * v,
        e.hero >= 6 ? 557 : 665,
        e.hero >= 6 ? 390 : 545,
      )
    c.restore()
    c.translate(353, 400)
    c.scale(side, 1)
    c.font = 'bold 37px Cinzel, Thonburi, sans-serif'
    c.textAlign = 'center'
    c.shadowColor = '#02040a'
    c.shadowBlur = 8
    c.lineWidth = 5
    c.strokeStyle = '#0c1128'
    const txt = e.a === 50 ? Ultimate.eclipseName() : tr(G.skills[e.a].name)
    c.strokeText(txt, 0, 0)
    c.fillStyle = '#fff0bd'
    c.fillText(txt, 0, 0)
    c.restore()
  }
  // Local light, expanding wavefront, and an elemental silhouette tied to contact.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const accents = [
    '#ffba42',
    '#38cfff',
    '#ff632b',
    '#ff9273',
    '#bc66ff',
    '#ff316f',
    '#85ff67',
    '#ffdf72',
    '#ff3826',
    '#65efff',
    '#ff9836',
    '#809aff',
    '#58ffac',
    '#38ffde',
    '#ff7a2a',
  ]
  // The initial flare breaks into streaks, then falling embers. Seed by tile to
  // avoid identical patterns when one spell hits several units.
  function contact(e, v) {
    const [x, y] = coord(e.p),
      col = accents[e.actor] || palette[e.kind]
    const fade = (1 - v) ** 2,
      travel = 1 - (1 - v) ** 3
    const size = (e.secondary ? 0.63 : e.big ? 1.38 : 1) * (reducedMotion.matches ? 0.65 : 1)
    c.save()
    c.translate(x, y - 42)
    c.scale(e.dir * size, size)
    c.globalCompositeOperation = 'lighter'
    glow(0, 0, e.twin ? 98 : 204, col, (e.twin ? .2 : .5) * fade)
    c.globalAlpha = 0.78 * fade
    const shard = (r, length, w, color) =>
      poly(
        [
          [r - length, 0],
          [r, -w],
          [r + w * 2, 0],
          [r, w],
        ],
        color,
      )
    c.save()
    c.rotate(e.angle)
    for (let j = 0; j < (e.secondary ? 12 : e.big ? 40 : 25); j++) {
      const seed = e.p + j * 31
      const angle = rand(seed + 2) * 2 * pi
      const d = (64 + rand(seed + 4) * 165) * travel
      c.save()
      c.translate(Math.cos(angle) * d + travel * 30, Math.sin(angle) * d * 0.78 + v * v * 113)
      c.rotate(angle + v * 0.38)
      const w = (1 + rand(seed + 7) * 3) * (1 - v)
      shard(0, Math.min(d, (13 + rand(seed + 3) * 62) * fade), w, col)
      shard(0, 9 * fade, w * 0.46, '#fffbdc')
      c.restore()
    }
    c.restore()
    if (!e.secondary && !e.twin) {
      if (e.melee || e.actor === 6) {
        // Hayate cuts once: a second, crossing stroke would read as Nyx's mark.
        for (let j = 0; j < (e.actor === 6 || (e.big && e.actor !== 15) ? 2 : 1); j++) {
          const t = (v - (j * 85) / e.ms) * 2.3
          if (t < 0 || t >= 1) continue
          c.save()
          c.rotate(e.overhead ? 1.22 - e.angle : j ? 0.65 : -0.65)
          c.globalAlpha = (1 - t) ** 2
          const l = 145 + 90 * t
          poly(
            [
              [-l, 0],
              [16, -10],
              [l, 0],
              [16, 10],
            ],
            j ? (e.kind === 'venom' ? '#deff65' : '#55daff') : col,
          )
          poly(
            [
              [-l, 0],
              [16, -3],
              [l, 0],
              [16, 3],
            ],
            '#fff',
          )
          c.restore()
        }
      } else {
        const n = e.actor === 11 ? 12 : e.actor === 9 ? 6 : 8
        c.rotate(e.actor === 11 ? -travel * 1.5 : travel * 0.44)
        for (let i = 0; i < n; i++) {
          c.rotate((2 * pi) / n)
          const r = 32 + travel * 92
          shard(r, e.actor === 11 ? 16 : r * 0.62, e.actor === 9 ? 10 : 5, col)
          shard(r, 14, 2, '#fff')
        }
        if (e.actor === 11) ellipse(0, 0, 32 + travel * 92, 32 + travel * 92, null, col, 3)
      }
    }
    c.restore()
  }
  function burst(e, v) {
    const [x, y] = coord(e.p),
      col = palette[e.kind],
      fade = (1 - v) ** 1.55
    const radius = (e.big ? 181 : 110) * Math.sqrt(v)
    c.save()
    c.translate(x, y)
    c.globalCompositeOperation = 'lighter'
    glow(0, -34, e.big ? 240 : 154, col, 0.32 * fade)
    c.globalAlpha = fade
    c.save()
    c.scale(1, 0.48)
    c.rotate(v * 1.75)
    ellipse(0, 0, radius * 1.28, radius * 1.28, null, col, 4 * fade)
    for (let j = 0; j < 12; j++) {
      c.rotate(pi / 6)
      const r = radius * 1.14
      poly(
        [
          [r * 0.72, 0],
          [r, -5],
          [r * 1.12, 0],
          [r, 5],
        ],
        col,
      )
    }
    c.restore()
    c.translate(0, -44)
    c.save()
    c.rotate(e.kind === 'gold' ? -0.42 : 0.04)
    const w = (e.big ? 220 : 145) * (1 - v)
    const light = c.createLinearGradient(-w, 0, w, 0)
    light.addColorStop(0, 'transparent')
    light.addColorStop(0.5, '#ffffed')
    light.addColorStop(1, 'transparent')
    poly(
      [
        [-w, 0],
        [-12, -4],
        [0, -40],
        [10, -4],
        [w, 0],
        [12, 5],
        [0, 42],
        [-10, 5],
      ],
      light,
    )
    c.restore()
    if (e.kind === 'venom') {
      for (let i = 0; i < 18; i++) {
        const x = Math.cos(i * 2.4) * radius * 0.75
        const y = 32 - v * (55 + rand(i) * 150)
        glow(x, y, 25, col, 0.4)
        ellipse(x, y, 3 + (i % 5), 3 + (i % 5), '#51d15155', '#cbff6b', 1.6)
      }
    } else if ([23, 24, 25, 46].includes(e.skill)) {
      for (let j = 0; j < 9; j++) {
        const x = radius * Math.cos(j * 2.4) * 0.77
        const y = 32 + radius * Math.sin(j * 2.4) * 0.4
        const tip = [x * 1.35, y - (60 + rand(j + 5) * 120) * Math.sin(pi * Math.sqrt(v))]
        poly([[x - 10, y], tip, [x + 11, y]], '#3baaff88', '#adffff', 2)
        poly([[x, y], tip, [x + 9, y - 4]], '#d9ffffcc')
      }
    } else if (e.kind === 'time') {
      c.rotate(-v * 4)
      ellipse(0, 0, radius, radius, null, col, 3)
      for (let j = 0; j < 12; j++) {
        c.rotate(pi / 6)
        poly(
          [
            [0, radius],
            [0, radius * 0.82],
          ],
          null,
          '#fff4bd',
          3,
          false,
        )
      }
      poly(
        [
          [0, -radius * 0.7],
          [0, 0],
          [radius * 0.48, 0],
        ],
        null,
        '#fff6a7',
        4,
        false,
      )
    } else if (e.kind === 'arc') {
      for (let i = 0; i < 4; i++) {
        const path = [[0, 0]]
        for (let j = 1; j <= 12; j++) {
          const t = j / 12
          const dx = (i - 1.5) * 112 * t + (rand(i * 79 + j * 23 + Math.floor(now / 53)) - 0.5) * 49
          path.push([dx, -t * (i === 2 ? 340 : 160)])
        }
        poly(path, null, col, i === 2 ? 9 : 4, false)
        poly(path, null, '#ecffff', i === 2 ? 3 : 1.6, false)
      }
    } else if (e.kind === 'fire') {
      for (let j = 0; j < 14; j++) {
        const r = radius * (rand(j + 9) + 0.35),
          dx = Math.cos(j * 2.4) * r,
          dy = Math.sin(j * 2.4) * r * 0.5 + 24
        const h = (30 + rand(j + 2) * 103) * (1 - v)
        c.globalAlpha = fade * 0.76
        poly(
          [
            [dx - 8, dy],
            [dx + 10, dy - h * 0.55],
            [dx - 6, dy - h],
            [dx + 19, dy - h * 0.51],
            [dx + 7, dy],
          ],
          j % 2 ? '#ff9a24' : '#ff4017',
        )
      }
    } else if (e.kind === 'gold') {
      for (let j = 0; j < 16; j++) {
        const a = 2.4 * j,
          r = radius * (0.64 + rand(j + 3) * 1.2),
          width = 2 + 5 * rand(j)
        c.save()
        c.rotate(a)
        poly(
          [
            [r * 0.3, 0],
            [r, -width],
            [r + 44 * fade, 0],
            [r, width],
          ],
          j % 2 ? col : '#fff5c2',
        )
        c.restore()
      }
    } else {
      for (let j = 0; j < 26; j++) {
        const angle = j * 2.4 + v * 4,
          dx = radius * Math.cos(angle),
          dy = radius * 0.46 * Math.sin(angle) + 28 - v * (90 + rand(j) * 190)
        const r = 5 + 6 * rand(j + 18)
        poly(
          [
            [dx, dy - r * 2],
            [dx + r * 0.6, dy],
            [dx, dy + r],
            [dx - r * 0.6, dy],
          ],
          j % 2 ? col : '#ddffda',
        )
      }
    }
    c.restore()
  }
  function runeFlow(e, v) {
    const u = model.s.units[e.id]
    if (!u || !u.hp) return
    const [x, y] = coord(e.p),
      scale = (project(e.p, 1)[0] - x) / 60
    const [tx, ty, lift] = unitPoint(u),
      heart = ty - lift - stature(u) * 0.48
    const blue = e.resource === 'mana',
      color = blue ? '#36adff' : '#42ff91',
      core = blue ? '#d7faff' : '#fff9ba'
    c.save()
    c.lineCap = 'round'
    if (!reducedMotion.matches) {
      for (const front of [false, true])
        for (const i of [0, 2, 4, 5, 6, 8, 10]) {
          if (!front && (i === 0 || i === 10)) continue
          const { a, b, h, seed } = runeCrystal(e.p, i, front)
          const sx = x + (a + Math.sign(a) * h * 0.22) * scale,
            sy = y + (b + 3 - h) * scale
          const t = (v - rand(seed) * 0.17) / 0.54
          if (t < 0.22) glow(sx, sy, 18, color, Math.min(1, v * 14) * Math.min(1, (0.22 - t) * 5))
          if (t <= 0 || t >= 1) continue
          const path = []
          for (let j = 0; j <= 10; j++) {
            const k = Math.max(0, t - (10 - j) * 0.032),
              arc = Math.sin(pi * k)
            path.push([
              Motion.mix(sx, tx, k * k) + arc * (blue ? (front ? 18 : -18) : a * 0.28),
              Motion.mix(sy, heart, k) - arc * (blue ? 38 : 20) * scale,
            ])
          }
          const [px, py] = path[10]
          c.globalAlpha = Math.min(1, t * 9, (1 - t) * 8)
          poly(path, null, color + '88', 3, false)
          poly(path.slice(4), null, core, 1.2, false)
          glow(px, py, 10, color, 0.95)
          if (blue)
            poly(
              [
                [px, py - 4],
                [px + 2.4, py],
                [px, py + 4],
                [px - 2.4, py],
              ],
              core,
            )
          else ellipse(px, py, 2.5, 2.5, core)
          c.globalAlpha = 1
        }
    }
    const bloom = Math.sin(pi * Motion.span(v, 0.39, 1))
    glow(tx, heart, 51, color, bloom * 0.78)
    glow(tx, heart, 20, core, bloom * 0.8)
    if (!reducedMotion.matches && bloom > 0) {
      c.globalAlpha = bloom
      const r = 6 + 32 * Motion.span(v, 0.49, 1)
      ellipse(tx, heart, r, r * 0.48, null, color, 1.6)
      for (let n = 0; n < 7; n++) {
        const a = (n * tau) / 7 + v,
          px = tx + Math.cos(a) * r,
          py = heart + Math.sin(a) * r
        poly(
          [
            [px, py - 5],
            [px + 1, py - 1],
            [px + 4, py],
            [px + 1, py + 1],
            [px, py + 5],
            [px - 1, py + 1],
            [px - 4, py],
            [px - 1, py - 1],
          ],
          core,
        )
      }
    }
    c.restore()
  }
  function steamVeil(p, x, y) {
    c.save()
    c.translate(x, y)
    c.scale(1, 0.6)
    for (let j = 0; j < 10; j++) {
      const t = (rand(p + j * 7) + (reducedMotion.matches ? 0 : now / 2300)) % 1
      const drift = pi * 2 * t + j
      glow(
        85 * (rand(p * 11 + j) - 0.5) + 9 * Math.cos(drift),
        4 - 88 * t,
        24 + t * 18,
        '#dcfaff',
        0.42 * Math.sin(pi * t),
      )
    }
    c.restore()
  }
  // Seed trajectories per tile so hit-stop freezes the exact same facets.
  function iceBreak(e, v) {
    const [x, y] = coord(e.p)
    const fade = 1 - v,
      flash = Math.max(0, 1 - v * 4)
    c.save()
    c.translate(x, y - 46)
    glow(0, 0, 96 + v * 70, '#67dfff', flash * 0.96)
    glow(0, 0, 64, '#f4ffff', flash)
    if (v < 0.42) {
      const r = 18 + 125 * (1 - (1 - v / 0.42) ** 3)
      c.globalAlpha = (1 - v / 0.42) ** 2
      ellipse(0, 32, r, r * 0.36, null, '#baffff', 6 * fade)
      ellipse(0, 32, r * 0.84, r * 0.3, null, '#60dfff', 2)
      for (let j = 0; j < 12; j++) {
        c.rotate(pi / 6)
        const l = r * (0.52 + rand(j + e.p) * 0.66)
        poly(
          [
            [0, 0],
            [l * 0.35, -3],
            [l, 0],
            [l * 0.4, 3],
          ],
          '#d6ffff',
        )
      }
    }
    // Each fragment flies outwards, falls and skips once on the ground plane.
    for (let i = 0; i < (e.secondary ? 24 : 56); i++) {
      const seed = e.p * 101 + i * 7
      const a = i * 2.4 + rand(seed) * 0.45
      const t = Math.min(1, v / (0.48 + rand(seed + 1) * 0.52))
      if (t >= 1) continue
      const d = (72 + rand(seed + 2) * 145) * (1 - (1 - t) ** 3)
      const flight = Math.min(1, t / 0.72),
        bounce = Math.max(0, (t - 0.72) / 0.28)
      const height =
        46 * (1 - flight) +
        (18 + rand(seed + 3) * 92) * 4 * flight * (1 - flight) +
        48 * bounce * (1 - bounce)
      const dx = d * Math.cos(a),
        dy = 46 + d * 0.38 * Math.sin(a) - height
      c.globalAlpha = Math.min(1, (1 - t) * 4)
      if (i >= 24) {
        frostSpark(dx, dy, 1 + rand(seed + 4) * 3)
        continue
      }
      const length = (i % 3 === 0 ? 32 + rand(seed + 4) * 14 : 12 + rand(seed + 4) * 20) * (1 - 0.36 * t)
      c.save()
      c.translate(dx, dy)
      c.rotate(a + pi * 0.5 + (i % 2 ? 1 : -1) * t * (3 + rand(seed + 5) * 7))
      c.scale(length * (0.31 + 0.14 * Math.cos(13 * t + i)), length)
      const tip = [0, -1],
        left = [-1, 0.13],
        right = [0.84, 0.25],
        bottom = [-0.25, 0.67],
        mid = [0.16, 0.04]
      poly([tip, left, bottom, right], '#398bdb', '#baf7ff', 1.5 / length)
      poly([tip, left, mid], '#f1ffff')
      poly([tip, mid, right], '#89ecff')
      poly([mid, right, bottom], '#38b7ff')
      c.restore()
    }
    c.globalAlpha = Math.min(1, fade * 4)
    if (e.caption) label('✦ ' + Locale.element('shatter'), 0, -19 - v * 30, '#85f6ff', 23)
    c.restore()
  }
  // The flood front reaches a tile this many milliseconds after the dam gives way.
  const surgeDelay = (e, p) => 90 + G.dist(p, e.p) * 105
  // Until the front arrives, a tile keeps the ground it had before the dam broke.
  function dryAhead(wide, tall) {
    const e = effects.find((e) => e.before && now - e.start < 1500)
    if (!e || e.before.width !== cache.width || e.before.height !== cache.height) return
    const ahead = e.path.filter((p) => now - e.start < surgeDelay(e, p))
    if (!ahead.length) return
    c.save()
    c.beginPath()
    for (const p of ahead) diamond(p, 1.4).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.clip()
    c.drawImage(e.before, -left / scale, -top / scale, wide, tall)
    c.restore()
  }
  // The dam throws its stones, then a crest of foam rolls over every tile it drowns.
  function surge(e) {
    const t = now - e.start, [x, y] = coord(e.p), still = reducedMotion.matches
    c.save()
    if (!still)
      for (const [i, p] of e.path.entries()) {
        const v = (t - surgeDelay(e, p)) / 620
        if (v < -0.12 || v >= 1) continue
        const [a, b] = coord(p), f = Math.max(0, v), up = Math.sin(pi * Math.min(1, (f + 0.12) / 0.75))
        c.globalAlpha = Math.min(1, (1 - f) * 1.7)
        // Soft spray first, then a broken line of foam along the crest and a few flying drops.
        glow(a, b - 14 * up, 62, '#3fc4e0', 0.5 * up)
        glow(a, b - 24 * up, 34, '#dffaff', 0.5 * up)
        for (let j = 0; j < 3; j++) {
          const r = 30 + 9 * j, sx = a + (rand(i * 5 + j) - 0.5) * 40, sy = b + 9 - j * 8 - 17 * up
          c.beginPath()
          c.ellipse(sx, sy, r, r * 0.34, 0, pi * (1.08 + 0.2 * rand(i + j)), pi * (1.7 + 0.22 * rand(i * 3 + j)))
          c.strokeStyle = j % 2 ? '#a9eefb' : '#ffffff'
          c.lineWidth = 1.5 + 2.6 * up
          c.lineCap = 'round'
          c.stroke()
        }
        for (let j = 0; j < 6; j++)
          ellipse(a + (rand(i * 7 + j) - 0.5) * 104, b + (rand(i * 3 + j) - 0.5) * 26 - up * (18 + rand(i + j * 3) * 40), 1.6 + rand(j + i) * 2.6, 1.6 + rand(j * 5 + i) * 2.2, '#f4feffe0')
      }
    const v = Math.min(1, t / 900)
    if (!still && v < 1) {
      c.globalAlpha = Math.min(1, (1 - v) * 2)
      glow(x, y - 34, 130, '#8df3ff', 0.75 * (1 - v))
      for (let j = 0; j < 15; j++) {
        const out = (rand(j + 2) - 0.5) * 300 * v, yy = y - 38 + (30 + rand(j) * 95) * v - Math.sin(pi * v) * (50 + rand(j + 9) * 80), z = 6 + rand(j + 4) * 11
        c.save()
        c.translate(x + out, yy)
        c.rotate(v * (rand(j) - 0.5) * 12)
        poly([[-z, -z * 0.6], [z * 0.8, -z * 0.7], [z, z * 0.5], [-z * 0.7, z * 0.7]], j % 2 ? '#8296a3' : '#5d7180', '#1c2a35', 1.6)
        c.restore()
      }
    }
    if (e.caption) {
      const f = Math.min(1, t / 1800)
      c.globalAlpha = Math.min(1, (1 - f) * 4)
      label('✦ ' + Locale.element('surge'), Math.max(260, Math.min(1340, x)), y + 62 - f * 14, '#baf6ff', 28)
    }
    c.restore()
  }
  // Weather strikes: a bolt, a boulder, an avalanche sweeping its lane, a gust across the field.
  function nature(e, v) {
    const [x, y] = coord(e.p), fade = 1 - v, still = reducedMotion.matches
    c.save()
    if (e.element === 'bolt') {
      c.globalAlpha = Math.min(1, fade * 2.2)
      c.globalCompositeOperation = 'lighter'
      glow(x, y - 10, 120 * (1 - v * 0.4), '#a98bff', 0.8 * fade)
      if (v < 0.4) {
        const pts = Array.from({ length: 10 }, (_, i) => [x + (i === 9 ? 0 : (rand(e.p + i * 13) - 0.5) * 62), y - 560 + i * 62])
        poly(pts, null, '#8f6bff', 13, false)
        poly(pts, null, '#f7f1ff', 4.5, false)
        poly([pts[5], [pts[5][0] + 46, pts[5][1] + 52], [pts[5][0] + 60, pts[5][1] + 104]], null, '#cdbcff', 3, false)
      }
      ellipse(x, y, 30 + v * 70, 14 + v * 33, null, '#d9ccff', 3 * fade)
    } else if (e.element === 'rock') {
      const land = still ? 1 : Math.min(1, v / 0.22), yy = y - 430 * (1 - land ** 2)
      if (land < 1) poly([[x - 26, yy], [x - 18, yy - 30], [x + 9, yy - 36], [x + 28, yy - 9], [x + 17, yy + 12], [x - 13, yy + 14]], '#8d7158', '#33211a', 3)
      else {
        c.globalAlpha = fade
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4, d = 16 + (v - 0.22) * (60 + rand(i) * 70), up = Math.sin(pi * Math.min(1, (v - 0.22) / 0.6)) * (20 + rand(i + 3) * 50)
          const px = x + d * Math.cos(a), py = y + d * Math.sin(a) * 0.5 - up, z = 4 + rand(i) * 7
          poly([[px - z, py], [px, py - z], [px + z, py + 1], [px, py + z]], i % 2 ? '#a88b6c' : '#6f5642', '#33211a', 1)
        }
        glow(x, y, 80, '#cdb08a', 0.5 * fade)
      }
    } else if (e.element === 'slide') {
      const reach = still ? 5 : Math.min(1, v / 0.55) * 6
      for (const [i, p] of [e.p, ...e.path].entries()) {
        const step = G.dist(p, e.p), [a, b] = coord(p), t = (reach - step * 0.8) / 2
        if (t <= 0) continue
        c.globalAlpha = Math.min(1, t * 2) * Math.min(1, fade * 2.4)
        for (let j = 0; j < 7; j++) {
          const dx = (rand(i * 9 + j) - 0.5) * 118, lift = Math.sin(pi * Math.min(1, t)) * (26 + rand(j + i) * 60)
          ellipse(a + dx, b + (rand(i + j * 5) - 0.5) * 38 - lift, 17 + rand(j + i * 3) * 20, 12 + rand(j) * 15, j % 3 ? '#ffffffd8' : '#bcd8f0c8')
        }
      }
    } else {
      // The wind crosses the whole screen in long curls.
      c.globalAlpha = Math.sin(pi * v) * 0.85
      const flat = [e.dir[0] - e.dir[1], (e.dir[0] + e.dir[1]) * 0.5], n = Math.hypot(...flat)
      for (let i = 0; i < 22; i++) {
        const go = (still ? 0.5 : v) * 1100 - 500 + rand(i) * 260, side = (rand(i + 60) - 0.5) * 1250
        const px = 800 + (flat[0] * go - flat[1] * side) / n, py = 450 + (flat[1] * go + flat[0] * side) / n
        const len = 90 + rand(i + 9) * 150
        poly(Array.from({ length: 7 }, (_, k) => [px - (flat[0] / n) * len * (k / 6), py - (flat[1] / n) * len * (k / 6) + Math.sin(k * 0.9 + i) * 9]), null, '#f2fbff', 2 + rand(i) * 2.4, false)
      }
    }
    if (e.caption && e.element !== 'gust') label('✦ ' + Locale.element(e.element), x, y - 88 - v * 24, e.element === 'rock' ? '#ffd29a' : '#e9f4ff', 22)
    c.restore()
  }
  // Lightning jumps from the broken crystal to every side, then runs through each tile of the water it touched.
  function stormBurst(e, v) {
    const [x, y] = coord(e.p), fade = 1 - v, still = reducedMotion.matches
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(x, y - 26, 190 * (1 - 0.4 * v), '#ffe667', 0.95 * fade)
    ellipse(x, y, 40 + v * 150, 20 + v * 74, null, '#fff3a8', 5 * fade)
    const beat = still ? 0 : Math.floor(now / 55)
    for (const q of e.path) {
      const far = G.dist(q, e.p), t = Math.max(0, Math.min(1, (v * 950 - far * 45) / 520))
      if (!t || t === 1) continue
      const [a, b] = coord(q), power = Math.sin(pi * t)
      c.globalAlpha = power
      poly(diamond(q, 0.96), '#39c9ff66', '#c9f8ff', 2.5)
      glow(a, b - 8, 74, '#4fd6ff', 0.75)
      for (let k = 0; k < 3; k++) {
        const n = beat + q * 3 + k * 11
        const points = Array.from({ length: 6 }, (_, i) => [a - 52 + i * 21 + (rand(n + i) - 0.5) * 12, b - 5 + (rand(n + i * 7) - 0.5) * 34])
        poly(points, null, '#35c8ff', 6, false)
        poly(points, null, '#ffffff', 2, false)
      }
      const t2 = G.at(model.s, q)
      if (t2) {
        const bolt = Array.from({ length: 6 }, (_, i) => [a + (rand(beat + q + i * 5) - 0.5) * 46, b - 8 - i * 19])
        poly(bolt, null, '#ffe667', 6, false)
        poly(bolt, null, '#ffffff', 2.2, false)
      }
    }
    if (v < 0.5 && !still)
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4, d = v * (150 + rand(i) * 120), z = 5 + rand(i + 4) * 9
        c.globalAlpha = 1 - v * 2
        poly([[x + d * Math.cos(a), y - 30 + d * Math.sin(a) * 0.6 - z], [x + d * Math.cos(a) + z * 0.6, y - 30 + d * Math.sin(a) * 0.6], [x + d * Math.cos(a), y - 30 + d * Math.sin(a) * 0.6 + z]], '#ffe88a')
      }
    c.restore()
    if (e.caption) label('⚡ ' + Locale.element('burst'), x, y - 104 - v * 22, '#fff1a0', 26)
  }
  // The boulder travels its lane, bouncing a little, and breaks where it stops.
  function rollingStone(e, v) {
    const lane = [e.p, ...e.path].map(coord), still = reducedMotion.matches
    const go = (still ? 1 : Math.min(1, v / 0.68)) * (lane.length - 1), i = Math.min(lane.length - 2, Math.floor(go)), f = go - i
    const [x, y] = lane.length < 2 ? lane[0] : lane[i].map((n, j) => n + (lane[i + 1][j] - n) * f)
    c.save()
    if (v < 0.68 && !still) {
      const img = art.prop9, size = 84, hop = Math.abs(Math.sin(go * pi)) * 13
      for (let k = 0; k < 7; k++) {
        const back = Math.max(0, go - 0.25 - k * 0.16), j = Math.min(lane.length - 2, Math.floor(back))
        const [a, b] = lane.length < 2 ? lane[0] : lane[j].map((n, z) => n + (lane[j + 1][z] - n) * (back - j))
        ellipse(a + (rand(k) - 0.5) * 40, b + 6 - rand(k + 3) * 14, 15 - k, 9 - k * 0.6, 'rgba(205,184,150,' + (0.5 - k * 0.06) + ')')
      }
      ellipse(x, y + 8, 34, 14, '#0008')
      c.translate(x, y - 32 - hop)
      c.rotate((lane.at(-1)[0] < lane[0][0] ? -1 : 1) * go * 2.4)
      // The wedge stays behind: only the round part of the picture rolls.
      c.beginPath()
      c.arc(0, 0, size * 0.46, 0, tau)
      c.clip()
      c.drawImage(img, 0, 0, img.width * 0.97, img.height * 0.9, -size / 2, -size / 2, size, size)
    } else {
      const f2 = still ? v : (v - 0.68) / 0.32
      c.globalAlpha = 1 - f2
      for (let k = 0; k < 13; k++) {
        const a = k * 2.4, d = f2 * (46 + rand(k) * 58), z = 5 + rand(k + 7) * 9, up = Math.sin(pi * f2) * (18 + rand(k + 2) * 34)
        const px = x + d * Math.cos(a), py = y - 10 + d * Math.sin(a) * 0.5 - up
        poly([[px - z, py], [px - z * 0.2, py - z], [px + z, py - z * 0.2], [px + z * 0.3, py + z]], k % 2 ? '#a39c90' : '#77706a', '#2c2723', 1.2)
      }
    }
    c.restore()
    if (e.caption) label('✦ ' + Locale.element('roll'), ...lane[0].map((n, j) => n - (j ? 96 + v * 20 : 0)), '#ffd9a8', 24)
  }
  // Somebody was thrown against a mountain.
  function slam(e, v) {
    const [x, y] = coord(e.p), [a, b] = coord(e.wall), mx = (x + a) / 2, my = (y + b) / 2 - 34, fade = 1 - v
    c.save()
    c.globalAlpha = Math.min(1, fade * 2)
    glow(mx, my, 100 * (1 - 0.3 * v), '#ffd9a0', 0.8 * fade)
    for (let i = 0; i < 9; i++) {
      const t = i * 0.7, d = 16 + v * 78
      poly([[mx + Math.cos(t) * d * 0.45, my + Math.sin(t) * d * 0.4], [mx + Math.cos(t) * d, my + Math.sin(t) * d * 0.85]], null, '#fff3d2', 4 * fade, false)
    }
    if (!reducedMotion.matches)
      for (let i = 0; i < 10; i++) {
        const t = i * 2.4, d = v * (30 + rand(i) * 60), z = 4 + rand(i + 5) * 7, px = mx + d * Math.cos(t), py = my + d * Math.sin(t) * 0.5 + v * v * 60
        poly([[px - z, py], [px, py - z], [px + z, py]], i % 2 ? '#a88b6c' : '#6f5642', '#33211a', 1)
      }
    c.restore()
    if (e.caption) label('✦ ' + Locale.element('slam'), mx, my - 74 - v * 20, '#ffe0b0', 24)
  }
  function elementalBurst(e, v) {
    if (e.element === 'shatter' && !reducedMotion.matches) return iceBreak(e, v)
    if (e.element === 'surge') return surge(e)
    if (['bolt', 'rock', 'slide', 'gust'].includes(e.element)) return nature(e, v)
    if (e.element === 'burst') return stormBurst(e, v)
    if (e.element === 'roll') return rollingStone(e, v)
    if (e.element === 'slam') return slam(e, v)
    const [x, y] = coord(e.p)
    const tint = palette[e.kind]
    const f = 1 - v
    c.save()
    c.translate(x, y - 24)
    c.globalAlpha = Math.min(1, f * 3)
    glow(0, 0, 68, tint, 0.7 * f)
    if (!reducedMotion.matches) {
      for (let j = 0; j < 14; j++) {
        const a = j * 2.4
        const d = Math.sqrt(v) * (28 + rand(j + 4) * 52)
        const dx = d * Math.cos(a),
          dy = d * Math.sin(a) * 0.68 - 95 * v * f
        if (e.element === 'shatter' || e.element === 'frost') {
          poly(
            [
              [dx, dy - 13 * f],
              [dx + 4 * f, dy + 6 * f],
              [dx - 5 * f, dy + 2 * f],
            ],
            '#8eeaff',
            '#fff',
            f,
          )
        } else if (['brand', 'kindle', 'blast'].includes(e.element)) {
          glow(dx, dy, (e.element === 'brand' ? 9 : 20) * f, j % 2 ? '#ffd060' : '#ff5a18', f)
        } else if (e.element === 'combust') {
          glow(dx, dy, 21 * f, j % 2 ? '#b3ff4f' : '#ff8321', f)
        } else frostSpark(dx, dy, 4 * f)
      }
    }
    if (e.caption) label('✦ ' + Locale.element(e.element), 0, -42 - v * 24, tint, 21)
    c.restore()
  }
  // The entire crest follows one impulse, with a short rebound before settling.
  function criticalCrest(e, v) {
    const [x, y] = coord(e.p)
    const reduced = reducedMotion.matches
    const pop = Motion.span(v, 0, .09)
    const settle = Motion.span(v, .09, .21)
    const rebound = Motion.span(v, .21, .29) - Motion.span(v, .29, .4)
    const scale = reduced ? 1 : .36 + 1.14 * pop - .5 * settle + .13 * rebound
    const lift = reduced ? 135 : 62 + 93 * pop - 24 * settle + 9 * rebound + 25 * v
    const digits = e.num.replace(/^−/, '')
    c.save()
    c.globalAlpha *= 1 - Motion.span(v, .73, 1)
    c.translate(x + (e.offset || 0) + (e.spread || 0), y - lift + (e.riseOffset || 0))
    const zoom = scale * (e.compact ? .72 : 1)
    c.scale(zoom, zoom)
    c.rotate(-.095)
    c.font = 'bold 48px Lato, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    const w = Math.max(43, c.measureText(digits).width / 2 + 14)
    const gradient = (colors) => {
      const g = c.createLinearGradient(0, -29, 0, 29)
      colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color))
      return g
    }
    const gold = gradient(['#fffde0','#ffbc36','#fff6b3','#d4600c','#ffdf70'])
    glow(0, 0, w+56, '#ff6012', .76 * (1-settle))
    if (!reduced && v < .32) {
      c.save()
      c.globalAlpha *= 1 - Motion.span(v,.09,.32)
      for (let i=0;i<16;i++) {
        c.rotate(pi/8)
        const r = 34 + v * 175 + rand(i)*25
        poly([[r,-2],[r+18+rand(i+27)*32,0],[r,2]], i%2?'#fff9bc':'#ffac28')
      }
      c.restore()
    }
    for (const side of [-1,1]) {
      c.save()
      c.scale(side,1)
      c.translate(w,0)
      poly([[-16,-22],[33,-33],[17,-13],[43,-17],[9,8],[19,9],[-9,24]],
        gold,'#501422',3)
      poly([[0,-10],[24,-24],[5,-5],[25,-10],[0,5]],'#ae2716')
      c.restore()
    }
    const rim = [[-w-10,0],[-w+3,-25],[-10,-28],[0,-35],[10,-28],[w-3,-25],
      [w+10,0],[w-3,25],[10,28],[0,35],[-10,28],[-w+3,25]]
    poly(rim,'#33121b','#250e1e',9)
    poly(rim,gradient(['#ff5933','#991020','#49091d','#b32614']),gold,4)
    c.transform(1,0,-.09,1,0,0)
    c.lineWidth = 6
    c.strokeStyle = '#490818'
    c.strokeText(digits,0,3)
    c.fillStyle = gradient(['#ffffff','#fffff0','#fff6b5','#ffbc32','#ff7920'])
    c.fillText(digits,0,2)
    c.restore()
  }
  function spell(e, v) {
    if (e.danceCut) return danceCut(e,v)
    if (e.critical && e.num) return criticalCrest(e,v)
    if (e.element) return elementalBurst(e, v)
    if (e.resource && !e.num) return runeFlow(e, v)
    if (e.plunge) {
      const [x, y] = coord(e.p),
        [sx, sy] = coord(e.from)
      const jump = Motion.span(v, 0, 0.53),
        drop = Motion.span(v, 0.46, 1)
      const size = stature(e.actor) * (1 - drop * 0.82)
      c.save()
      if (drop > 0.04 && abyss) c.clip(abyss.outline)
      c.globalAlpha = 1 - drop * drop
      c.translate(Motion.mix(sx, x, jump), Motion.mix(sy, y, jump) - Math.sin(jump * pi) * 32 + drop * 46)
      c.rotate((x > sx ? 1 : -1) * (0.36 * jump + drop * 0.7))
      if (G.raiders[e.actor?.job]) drawRaider(e.actor,0,0,size,null)
      else poseSprite(e.actor,'idle',0,0,0,size,x<sx)
      c.restore()
      return
    }
    if (e.contact) return contact(e, v)
    if (e.burst) return burst(e, v)
    if (e.lance) return lance.impact(e, v)
    if (e.ray) return spellRay(e, v)
    if (e.chain != null) {
      const [x, y] = coord(e.p),
        [xx, yy] = coord(e.chain)
      c.save()
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha = 1 - v
      const pts = Array.from({ length: 9 }, (_, j) => [
        x + ((xx - x) * j) / 8,
        y + ((yy - y) * j) / 8 - 4 - (j % 2 ? rand(j * 19 + e.p + Math.floor(now / 58)) * 28 : 0),
      ])
      poly(pts, null, '#6474ff', 8, false)
      poly(pts, null, '#efffff', 2.5, false)
      c.restore()
      return
    }
    if (e.ground) return footstep(e, v)
    const [x, y] = coord(e.p),
      color = palette[e.kind] || palette.gold
    if (e.slash) {
      c.save()
      c.globalCompositeOperation = 'lighter'
      const f = 1 - v
      glow(x, y - 53, 42, color, 0.55 * f)
      c.globalAlpha = f
      for (let i = 0; i < 21; i++) {
        const a = rand(i + 4) * 6.28,
          len = (18 + rand(i + 33) * 68) * Math.sqrt(v)
        const dx = Math.cos(a),
          dy = Math.sin(a)
        poly(
          [
            [x + dx * len, y - 53 + dy * len + 32 * v * v],
            [x + dx * (len + f * 22), y - 53 + dy * (len + f * 22) + 32 * v * v],
          ],
          null,
          i % 2 ? color : '#ffecad',
          2.4 * f,
          false,
        )
      }
      c.restore()
      return
    }
    c.save()
    c.globalAlpha = Math.min(1, (1 - v) * 3)
    if (e.num) {
      const damage = e.num.startsWith('−') ? Number(e.num.slice(1)) : 0
      const punch = reducedMotion.matches ? 0 : Math.sin(pi * Math.min(1, v / 0.21))
      label(
        e.num,
        x + (e.offset || 0),
        y - 96 - Math.sqrt(v) * 65,
        e.mana
          ? '#72dfff'
          : e.kind === 'venom'
            ? '#c4ff81'
            : e.kind === 'heal'
              ? '#75ffc2'
              : damage >= 40
                ? '#ffcf65'
                : '#fff4ce',
        29 + Math.min(1, damage / 55) * (5 + 10 * punch),
      )
    } else if (e.dead) {
      c.globalAlpha = 1 - v
      const kick = reducedMotion.matches ? 0 : Motion.span(v,0,.72)
      c.translate(x+e.dir*kick*34,y+8-26*Math.sin(kick*pi))
      c.rotate(e.dir*kick*.82)
      if (G.raiders[e.actor?.job]) drawRaider(e.actor,0,0,stature(e.actor),null)
      else poseSprite(e.actor,'idle',0,0,0,sizes[e.unit],e.actor.flip)
    } else {
      c.globalCompositeOperation = 'lighter'
      {
        if (['arc', 'gold', 'fire', 'heal'].includes(e.kind)) pillar(x, y, color, v)
        glow(x, y - 34, 86, color, (1 - v) * 0.67)
        ellipse(x, y, 22 + v * 56, 10 + v * 29, null, color, 4 * (1 - v))
        for (let j = 0; j < 22; j++) {
          const a = j * 2.4,
            r = (20 + rand(j) * 83) * v
          const xx = x + Math.cos(a) * r,
            yy = y - 32 + Math.sin(a) * r * 0.75 - v * (1 - v) * 185
          ellipse(xx, yy, 2.6 * (1 - v), 5 * (1 - v), color)
        }
      }
    }
    c.restore()
  }
  function frame(time) {
    time -= heldTime
    if (time >= freezeAt) {
      const held = Math.min(freezeFor, time - freezeAt)
      heldTime += held
      freezeFor -= held
      time -= held
      if (!freezeFor) freezeAt = Infinity
    }
    now = time
    if (!model) return
    advance(time)
    clock = time
    if (!cache) ground()
    c.resetTransform()
    c.imageSmoothingQuality = 'medium'
    c.setTransform(scale * dpr, 0, 0, scale * dpr, left * dpr, top * dpr)
    c.save()
    applyNavigation()
    camera()
    const pulse = (now - sealShock) / 190
    if (pulse >= 0 && pulse < 1 && !reducedMotion.matches)
      c.translate(4 * Math.sin(20 * pulse) * (1 - pulse), 6 * Math.sin(30 * pulse) * (1 - pulse))
    const wide = innerWidth / scale, tall = innerHeight / scale
    c.drawImage(cache, -left / scale, -top / scale, wide, tall)
    painted = cache
    // Past the painted edge the ground continues as its own reflection.
    if (panY)
      for (const edge of [-top / scale, tall - top / scale]) {
        c.save()
        c.translate(0, 2 * edge)
        c.scale(1, -1)
        c.beginPath()
        c.rect(-left / scale, edge === -top / scale ? edge : edge - 420, wide, 420)
        c.clip()
        c.drawImage(cache, -left / scale, -top / scale, wide, tall)
        c.restore()
      }
    overlay()
    const outlining = model.action === 0 && !model.s.deploying && !model.busy && model.legal.length > 0
    if (outlining) movementTint(model.s, model.legal)
    for (const p of G.cells)
      if (model.s.board[p].rune) {
        floorRune(p)
        if (outlining && !G.at(model.s, p)) floorRune(p, true)
      }
    if (outlining) movementOutline(model.s, model.legal)
    const reach = model.busy || model.s.deploying ? [] : model.reach || []
    if (reach.length) {
      const ink = reachInk(model.action)
      reachTint(model.plan || model.s, reach, ink)
      movementOutline(model.plan || model.s, reach, ink)
    }
    if (anim && !anim.walk) {
      const [x, y] = coord(anim.target)
      const weight = Motion.span(anim.t, 0, anim.hit) * (1 - Motion.span(anim.t, anim.hit, 1))
      const light = c.createRadialGradient(x, y, 50, x, y, 690)
      light.addColorStop(0, 'transparent')
      light.addColorStop(1, 'rgba(4,9,35,' + 0.36 * weight + ')')
      c.fillStyle = light
      c.fillRect(-400, -400, 2400, 1700)
      if (anim.ultimate) {
        const [sx, sy] = coord(anim.from)
        const f = Motion.span(anim.t, 0, anim.release) * (1 - Motion.span(anim.t, anim.release, anim.hit))
        glow(sx, sy - 42 - Ultimate.lift(anim), 178, Ultimate.profile(anim.a).color, f * 0.69)
      }
      glow(x, y, 130, palette[anim.kind], weight * 0.45)
    }
    if (anim?.a === 44) edenTree(anim)
    if (Spectacle.has(anim)) setPiece.back(anim)
    const isolate = anim?.a === 50 && anim.t < anim.hit
    const risingTide = anim?.a === 41 && anim.t < anim.release
    const objects = []
    for (const p of G.cells) {
      const o = G.obj(model.s, p)
      if (model.s.board[p].thornsUntil && !G.at(model.s, p)?.briar) {
        const [x, y] = coord(p)
        objects.push([y - 2, () => briar(p, x, y, false)])
      }
      if (model.s.board[p].mist) {
        const [x, y] = coord(p)
        objects.push([y + 5, () => steamVeil(p, x, y)])
      }
      if (model.s.board[p].flame) {
        const [x, y] = coord(p)
        objects.push([y - 1, () => blaze.ground(p, x, y, model.s.board[p].flame, false)])
        objects.push([y + 1, () => blaze.ground(p, x, y, model.s.board[p].flame, true)])
      }
      if (model.s.board[p].rune && (!outlining || G.at(model.s, p)))
        objects.push([coord(p)[1] + 18, () => floorRune(p, true)])
      if (o) objects.push([coord(p)[1], () => prop(p, o)])
      if (G.rock(model.s, p)) objects.push([coord(p)[1], () => mountain(p)])
    }
    // A starting number goes behind any hero standing in front of it, but over runes and scenery.
    if (model.s.deploying)
      model.legal.forEach((p, i) => {
        const [x, y] = coord(p),
          occupied = G.at(model.s, p)
        const behind = G.alive(model.s, false).some((u) => {
          const [a, b] = coord(u.p)
          return b > y + 5 && Math.abs(a - x) < 48 && y + slotOffset + 10 > b - stature(u)
        })
        objects.push([behind ? y + 20 : 1e6, () => {
          const color = occupied?.id === model.id ? '#ffdd81' : occupied ? '#cfe9f5' : '#e9cf94'
          const cy = y + slotOffset
          poly([[x, cy - 10], [x + 10, cy], [x, cy + 10], [x - 10, cy]], '#0b1a30e8', color, 1.3)
          c.save()
          c.font = '700 12px Cinzel, Georgia, serif'
          c.textAlign = 'center'
          c.fillStyle = color
          c.fillText(String(i + 1), x, cy + 4.3)
          c.restore()
        }])
      })
    // Drawn in depth order, just in front of any rune on the same tile.
    if (!model.s.deploying) {
      for (const { unit, p, free } of G.fallen(model.s)) {
        const [x, y] = coord(p)
        if (free) objects.push([y + 19, () => spectre(unit, x, y, 'grayscale(1) brightness(1.6)', edenReach().includes(p) ? 0.85 : 0.5, 0.42)])
      }
      // A thread of light ties each calling crystal to the foe it is bringing.
      for (const { rift } of model.s.spawn || []) {
        const foe = G.reinforcements(model.s).filter((u) => u.riftborn).sort((a, b) => G.dist(a.p, rift) - G.dist(b.p, rift))[0]
        if (!foe || G.obj(model.s, rift)?.kind !== 4) continue
        const [ax, ay] = coord(rift), [bx, by] = coord(foe.p)
        objects.push([Math.max(ay, by) + 1, () => {
          c.save()
          c.setLineDash([7, 8])
          c.lineDashOffset = reducedMotion.matches ? 0 : -now / 45
          poly([[ax, ay - 34], [(ax + bx) / 2, Math.min(ay, by) - 62], [bx, by - 8]], null, '#e7a6ff', 4, false)
          c.restore()
          glow(ax, ay - 40, 74, '#d04bff', 0.45 + (reducedMotion.matches ? 0 : 0.25 * Math.sin(now / 220)))
        }])
      }
      for (const u of G.reinforcements(model.s)) {
        const [x, y] = coord(u.p)
        objects.push([y + 19, () => omen(x, y, u.id)])
      }
    }
    // The colossus stands among the units, behind its caster and its tile.
    if (anim?.a === 49)
      objects.push([Math.min(coord(anim.target)[1], coord(anim.from)[1]) - 1, () => setPiece.colossus(anim)])
    for (const u of model.s.units)
      if (
        !(heldHero?.active && heldHero.unit === u) &&
        u.hp > 0 &&
        !((isolate || risingTide) && u.id === anim.id) &&
        !(anim?.a === 49 && u.k === 13 && u.p === anim.target && !setPiece.arrived(anim))
      )
        objects.push([unitPoint(u)[1], () => {
          const vortex = anim?.a === 22 && anim.id === u.id
          if (vortex) whirlwind(anim, false)
          if (anim?.a === 48) echoes(u)
          drawUnit(u)
          c.filter = 'none'
          if (vortex) whirlwind(anim, true)
        }])
    if (model.draft != null) {
      const [x, y] = coord(model.draft),
        u = model.s.units[model.id]
      objects.push([
        y,
        () => {
          c.save()
          circle(x, y, 49, '#a4ffff', -1)
          glow(x, y - 40, 80, '#52e7ff', 0.55)
          c.globalAlpha = 0.74 + 0.11 * Math.cos(now / 240)
          c.filter = 'brightness(1.35) saturate(.7)'
          if (u.k === 0) {
            const frame = reducedMotion.matches ? 0 : IdleFrames.frame(u.k, now, u.id)
            poseSprite(u, 'idle', frame, x, y + 10, stature(u), u.flip)
          } else sprite(art['unit' + u.k], x, y + 10, stature(u), u.flip)
          c.restore()
          if (model.s.board[model.draft].ground === 'brush') {
            shrub(model.draft, x, y, true)
            camouflage(x, y - stature(u) - 20)
          }
          label('PLAN', x, y + 32, '#adffff', 16)
        },
      ])
    }
    objects.sort((a, b) => a[0] - b[0]).forEach((o) => o[1]())
    if (isolate) {
      const [x, y] = coord(anim.from)
      const w = Motion.span(anim.t, 0, anim.release) * (1 - Motion.span(anim.t, anim.release, anim.hit))
      c.save()
      c.globalAlpha = w * (reducedMotion.matches ? 0.46 : 1)
      c.fillStyle = '#10021cde'
      c.fillRect(-600, -600, 2800, 2200)
      c.translate(x, y - 83 - Ultimate.lift(anim))
      const r = 48 + 67 * w
      glow(0, 0, r * 1.85, '#fe321b', 0.97)
      for (let i = 0; i < 72; i++) {
        c.rotate(tau / 72)
        const h = r + 12 + rand(i) * 46
        poly(
          [
            [r - 5, -4],
            [h, i % 6 ? 3 : 0],
            [r - 5, 4],
          ],
          i % 6 ? '#ff652aaf' : '#fff3ab',
        )
      }
      ellipse(0, 0, r, r, '#0d0316', '#ffdb84', 4)
      ellipse(0, 0, r + 9, r + 9, null, '#ff9b4b', 1)
      for (let i = 0; i < 8; i++) {
        c.rotate(pi / 4)
        for (let j = 0; j < 12; j++) ellipse(r + 14 + j * 17, 0, 12, j % 2 ? 2 : 6, '#260820', '#ff9858', 1.5)
      }
      c.restore()
    }
    for (const bars of lateBars.splice(0)) bars()
    if (!anim) weatherIcons(model.s)
    if (risingTide) tidalWave(anim)
    if (isolate || risingTide) drawUnit(model.s.units[anim.id])
    if (model.s.deploying) {
      if (heldHero?.active && model.legal.includes(heldHero.target))
        poly(diamond(heldHero.target, 0.96), '#ffe38872', '#fff8be', 4)
    }
    if (heldHero?.active && model.s.deploying) {
      const { unit, x, y } = heldHero
      shadow(x, y + 5, 60)
      glow(x, y - 35, 58, '#ffe199', 0.38)
      drawActor(unit, x, y - 7, stature(unit) * 1.08)
    }
    if (!anim)
      for (const u of G.alive(model.s, true)) {
        const [x, y] = coord(u.p)
        const [dx, dy] = G.facing(u)
        c.save()
        c.translate(x, y + 2)
        const [tx, ty] = project(u.p, dx - dy, dx + dy)
        c.scale(1, h / w)
        c.rotate(Math.atan2(((ty - y) * w) / h, tx - x))
        poly(
          [
            [60, 0],
            [39, -14],
            [44, 0],
            [39, 14],
          ],
          u.replied || u.bound ? '#835568' : '#ff503c',
          '#fff2ce',
          2.4,
        )
        c.restore()
      }
    if (!model.s.deploying)
      for (const p of new Set(model.s.marks.map((m) => m.p))) {
        const [x, y] = coord(p),
          marks = model.s.marks.filter((m) => m.p === p)
        label('✦ ' + marks.map((m) => m.n).join('+'), x, y + 34, '#ffe291', 18)
      }
    if (!model.s.deploying) {
      for (const p of model.s.cracks || []) label('−45', ...coord(p), '#ffd08a', 17)
      const rows = {}
      for (const v of G.fallen(model.s)) {
        const [x, y] = coord(v.p), row = (rows[v.p] = (rows[v.p] ?? -1) + 1)
        const rising = v.free && edenReach().includes(v.p)
        label(
          '✚ ' + tr(v.unit.name) + (rising ? L(' · will rise', ' · จะฟื้น') : v.free ? '' : L(' · blocked', ' · ช่องไม่ว่าง')),
          x, y + 22 + row * 15, rising ? '#a8ffb8' : v.free ? '#cfe4ee' : '#ffb9a0', rising ? 15 : 12,
        )
      }
    }
    if (!model.busy && model.intents) {
      const focused = model.intents.find(v => v.id === model.focus)
      if (focused) {
        const [x, y] = coord(focused.p)
        const [a, b] = coord(model.s.units[focused.id].p)
        c.save()
        c.lineWidth = 3
        c.strokeStyle = '#ffd28d'
        c.setLineDash([6, 6])
        c.beginPath()
        c.moveTo(a, b)
        for (const p of focused.path) c.lineTo(...coord(p))
        c.stroke()
        c.setLineDash([])
        poly(diamond(focused.p, 0.82), null, '#ffd28d', 2)
        for (const v of focused.splash || []) poly(diamond(v.p,.9),null,'#ff8444',4)
        for (const seal of focused.seals) poly(diamond(seal.p, 0.72), null, '#e2a1ff', 3)
        if (focused.target != null) {
          const [tx, ty] = coord(focused.aim)
          c.translate(x, y)
          c.rotate(Math.atan2(ty - y, tx - x))
          const end = Math.hypot(tx - x, ty - y) - 14
          poly([[9, -2], [end-13,-2], [end-13,-8], [end,0], [end-13,8], [end-13,2], [9,2]],
            '#fc4539', '#ffe2ab', 1.5)
        }
        c.restore()
      } else if (!model.overview && !model.preview && model.pending == null) {
        const warnings = new Set(model.intents.filter(v => v.danger).map(v => v.aim))
        for (const v of model.intents) for (const victim of v.splash || []) warnings.add(victim.p)
        for (const p of warnings) {
          const [x,y] = coord(p)
          label(L('! Danger', '! อันตราย'), x, y + 24, '#ff9c79', 16)
        }
      }
    }
    if (!model.busy)
      for (const { from, gap } of model.fallArrows || []) {
        const [x, y] = coord(gap),
          [sx, sy] = coord(from)
        c.save()
        poly(diamond(gap, 0.84), '#ff402d40', '#ffb77f', 2)
        c.translate(x, y)
        c.rotate(Math.atan2(y - sy, x - sx))
        const length = Math.hypot(y - sy, x - sx)
        poly(
          [
            [-length * 0.73, -3],
            [-16, -3],
            [-16, -10],
            [0, 0],
            [-16, 10],
            [-16, 3],
            [-length * 0.73, 3],
          ],
          '#ff4431',
          '#fff4c1',
          1.6,
        )
        c.restore()
        label(L('FALL', 'ตกเหว'), x, y + 21, '#ffb4a4', 17)
      }
    if (!model.busy && model.helps?.length) {
      // One line per foe, from the ally who would help. A pincer is solid and gold, an assist dashed and green.
      const named = new Map()
      for (const h of model.helps) {
        const helper = model.s.units[h.id]
        const ink = h.pincer ? '#ffe08a' : '#83ffdf'
        const [x, y] = coord(helper.p)
        const [tx, ty] = coord(model.s.units[h.target].p)
        const far = Math.hypot(tx - x, ty - y)
        c.save()
        poly(diamond(helper.p, 0.85), null, ink, 3)
        c.translate(x, y)
        c.rotate(Math.atan2(ty - y, tx - x))
        for (const [color, width] of [['#06141ccc', 7], [ink, 3.5]]) {
          c.strokeStyle = color
          c.lineWidth = width
          c.setLineDash(h.pincer ? [] : [10, 7])
          c.beginPath()
          c.moveTo(20, 0)
          c.lineTo(far - 26, 0)
          c.stroke()
        }
        c.setLineDash([])
        poly([[far - 27, -8], [far - 12, 0], [far - 27, 8]], ink, '#06141c', 1.5)
        c.restore()
        named.set(h.id, named.get(h.id) || h.pincer)
      }
      for (const [id, pincer] of named) {
        const helper = model.s.units[id]
        const [x, y] = coord(helper.p)
        label('✦ ' + (pincer ? L('PINCER', 'หนีบ') : L('ASSIST', 'ช่วยตี')), x, y - stature(helper) - 24, pincer ? '#ffe08a' : '#91ffe5', 20)
      }
    }
    if (model.forecast)
      for (const [p, num] of Object.entries(model.forecast)) {
        const [x, y] = coord(Number(p))
        const t = G.at(model.s, Number(p))
        label(
          num > 0 ? '+' + num : '−' + Math.abs(num),
          x,
          y - (t ? stature(t) : 72) - 21,
          num > 0 ? '#93ffbd' : '#ffe19e',
          23,
        )
      }
    ambient()
    if (anim?.a === 41 && anim.t >= anim.release) tidalWave(anim)
    choreography(anim)
    if (anim?.a === 44) edenBlessing(anim)
    effects = effects.filter((e) => now - e.start < e.ms)
    // Text always draws above flashes, including multi-hit fire and chain effects.
    for (const layer of [0,1,2])
      for (const e of effects)
        if ((e.critical ? 2 : e.num ? 1 : 0) === layer && now >= e.start) spell(e, (now - e.start) / e.ms)
    c.restore()
    const intro = anim?.ultimate ? 0.31 : 0.46
    if (anim?.special && anim.t < intro && !reducedMotion.matches)
      cutin({ p: anim.target, hero: model.s.units[anim.id].k, kind: anim.kind, a: anim.a }, anim.t / intro)
    if (!anim) unseen.length ? introduce() : blaze.prepare((key) => !!loaded[key])
    if (anim?.arrived) {
      const { resolve } = anim
      anim = null
      document.body.classList.remove('spectacle')
      resolve()
    }
    requestAnimationFrame(frame)
  }
  function point(e) {
    return [(e.clientX - left) / scale, (e.clientY - top) / scale]
  }
  function pick(e) {
    const [sx, sy] = point(e),
      x = 800 + (sx - 800 - panX) / zoom,
      y = 450 + (sy - 450 - panY) / zoom,
      s = model.plan || model.s
    let hit,
      closest = 1.02
    for (const p of G.cells) {
      // Undo the same projection at this tile's elevation before hit testing.
      const vertical = y - centerY + rise(model.s.board[p].h)
      const row = vertical / (h + perspective * vertical)
      const column = ((x - 800) * (1 - perspective * row)) / w
      const d = Math.abs(column - (G.X(p) - G.Y(p))) + Math.abs(row - (G.X(p) + G.Y(p) - 9))
      if (d <= closest) {
        hit = p
        closest = d
      }
    }
    if (model.s.deploying) {
      for (const p of model.legal) {
        const [a, b] = coord(p)
        if (Math.hypot(x - a, y - b) <= 18) return p
        if (Math.hypot(x - a, y - b - slotOffset) <= 11 && !heroUnderPointer(x, y)) return p
      }
      if (model.legal.includes(hit)) return hit
    }
    if (model.legal.includes(hit) && closest < 0.35) return hit
    // Let a deliberate torso tap switch heroes. Preserve the center of aimed
    // skill tiles and allow Shift to pick the underlying terrain.
    if (!model.s.deploying && !e.shiftKey && (model.action <= 0 || !model.legal.includes(hit))) {
      const front = s.units.filter((u) => u.hp).sort((a, b) => coord(b.p)[1] - coord(a.p)[1])
      for (const u of front) {
        if (!u.enemy && model.legal.includes(hit) && closest < 0.62) continue
        const [cx, cy] = coord(u.p)
        const size = stature(u)
        if (Math.abs(x - cx) < size * 0.22 && y < cy - size * 0.45 && y > cy - size * 0.78) return u.p
      }
    }
    // Wings and other sprite edges never steal highlighted tiles.
    if (model.legal.includes(hit)) return hit
    if (e.shiftKey || G.at(s, hit) || G.obj(s, hit) || G.mark(s, hit)) return hit
    const sorted = s.units.filter((u) => u.hp).sort((a, b) => coord(b.p)[1] - coord(a.p)[1])
    for (const u of sorted) {
      const [a, b] = coord(u.p)
      if (Math.abs(x - a) < 37 && y < b && y > b - stature(u) - 10) return u.p
    }
    return hit
  }
  // Plain spells leave a ray. Blades, bows, ultimates and skills with their own light do not.
  const beamed = (a, p) => !!a && !a.melee && !a.bow && !a.leap && !a.dash && !a.guard && !a.special && !a.ultimate && !Spectacle.has(a) && ![17, 18, 27, 28, 33, 35, 38, 39, 52].includes(a.a) && a.from !== p
  function fx(list, previous) {
    registerImpacts(list,previous)
    // One accent per impact, even when an area attack crits on several units.
    const crests = list.filter(e => e.critical)
    const critical = crests[0]
    const spread = new Map()
    // Fan close pairs apart along the same diagonal as their tiles.
    for (const e of crests) {
      const [x,y] = coord(e.p)
      let dx = 0, dy = 0, compact = false
      for (const other of crests) {
        if (other.p === e.p) continue
        const [ox,oy] = coord(other.p)
        if (Math.abs(x-ox) >= 195 || Math.abs(y-oy) >= 100) continue
        compact = true
        dx += Math.sign(x-ox) * Math.max(0, (156-Math.abs(x-ox))/2)
        dy += Math.sign(y-oy) * Math.max(0, (86-Math.abs(y-oy))/2)
      }
      spread.set(e,{compact, spread:Math.max(-60,Math.min(60,dx)), riseOffset:Math.max(-36,Math.min(36,dy))})
    }
    if (critical) {
      AudioScene.critical(Math.max(-1, Math.min(1, (coord(critical.p)[0]-800)/800)), anim?.a === 43)
      if (!anim?.fast) hitStop(60)
    }
    const sounded = new Set()
    for (const e of list)
      if (e.resource) {
        if (!sounded.has(e.resource)) AudioScene.rune(e.resource)
        sounded.add(e.resource)
        effects.push({ p: e.p, id: e.id, resource: e.resource, start: now, ms: 980 })
        effects.push({ ...e, start: now + 540, ms: 880 })
      }
    if (sounded.size) list = list.filter((e) => !e.resource)
    let counts = {}
    if (!anim && list.some((e) => !e.drift && !e.shift)) {
      const kind = list.find((f) => f.num?.startsWith('−'))?.kind || list[0].kind || 'arc'
      if (list.some((e) => e.num?.startsWith('−'))) {
        sealShock = now
        hitStop(65)
      }
      AudioScene.impact(kind, 0, true)
      for (const p of new Set(list.filter((e) => e.num?.startsWith('−')).map((e) => e.p)))
        effects.push({
          burst: true,
          p,
          kind: list.find((e) => e.p === p && e.num)?.kind || kind,
          big: true,
          ms: 805,
          start: now,
        })
    }
    for (const e of list) {
      if (e.iceBreak || e.element === 'shatter') {
        const secondary = sounded.has('shatter')
        if (!secondary) {
          AudioScene.play('shatter')
          if (!anim?.fast) hitStop(72)
          sealShock = now
          sounded.add('shatter')
        }
        effects.push({
          p: e.p,
          kind: 'guard',
          element: 'shatter',
          caption: !secondary,
          secondary,
          start: now,
          ms: anim?.fast ? 720 : 1100,
        })
        continue
      }
      if (e.element) {
        const caption = !sounded.has(e.element)
        if (caption) AudioScene.play(e.element)
        sounded.add(e.element)
        effects.push({ ...e, caption, start: now + 80, ms: e.element === 'surge' ? 2000 : e.element === 'slide' ? 1300 : e.element === 'gust' ? 1200 : e.element === 'burst' ? 1250 : e.element === 'roll' ? 500 + 110 * e.path.length : 950, ...(e.element === 'surge' && { start: now, before: painted }) })
        continue
      }
      const start = now
      if (e.drift || e.shift) continue
      if (e.fall) {
        if (!reducedMotion.matches)
          effects.push({ p: e.p, from: e.from, unit: e.unit, actor: model.s.units[e.id], plunge: true, start, ms: 660 })
        effects.push({ p: e.p, kind: 'fire', num: L('FALL', 'ตกเหว'), start, ms: 970 })
        continue
      }
      if (e.energy) effects.push({ p: e.p, kind: 'gold', num: '✦ +' + e.energy, offset: 42, start: now + 190, ms: 1050 })
      if (e.dead && e.unit != null) {
        const actor = model.s.units[e.id]
        const dir = (anim && Math.sign(coord(e.p)[0]-coord(anim.from)[0])) || (actor.enemy ? 1 : -1)
        effects.push({ p:e.p, unit:e.unit, actor, dir, dead:true, ms:490, start })
      }
      if (e.num) {
        counts[e.p] = (counts[e.p] || 0) + 1
        const shattered = counts[e.p] > 1 && list.some((f) => f.p === e.p && f.element === 'shatter')
        effects.push({
          ...e,
          ...spread.get(e),
          offset: shattered ? 54 : e.offset,
          ms: 1060,
          start: start + 210 * (counts[e.p] - 1),
        })
      }
      if (anim?.a !== 14 && e.kind !== 'miss' && (!e.num || counts[e.p] === 1))
        if (anim && lance.owns(anim)) {
          effects.push({ p: e.p, from: anim.from, kind: anim.kind, lance: true, ms: anim.fast ? 620 : 900, start })
          if (e.num && !anim.fast) hitStop(45)
        } else {
          effects.push({ p: e.p, kind: e.kind, slash: !!anim?.melee, ms: anim?.melee ? 380 : 560, start })
          if (e.num?.startsWith('−') && beamed(anim, e.p)) effects.push({ p: e.p, from: anim.from, kind: anim.kind, ray: true, ms: 430, start })
        }
    }
  }
  // Load only what the current battle draws. Anything else waits until it is needed.
  const pending = {}
  function fetchArt(k) {
    return (pending[k] ??= new Promise((res, rej) => {
      const image = new Image()
      image.onload = () => {
        loaded[k] = /^(unit|prop|attack)/.test(k) ? shrink(image, k) : image
        // Unpack it now, away from the frame that first needs it.
        settle(k).then(res)
      }
      // Ride out a shaky connection: three more tries, each after a longer wait.
      let tries = 0
      image.onerror = () => {
        if (tries++ < 3) return setTimeout(() => (image.src = 'art/' + k + '.webp?retry=' + tries), 500 * tries)
        delete pending[k]
        rej(Error(k))
      }
      image.src = 'art/' + k + '.webp'
    }))
  }
  // A pose sheet stays packed until it is first drawn, which stalls the blow it belongs to.
  // A bitmap is unpacked in the background and stays that way. Keep only this battle's.
  const sheets = new Map()
  // Sheets the graphics card has not met yet. A quiet frame shows it one, as a single faint pixel.
  const unseen = []
  function introduce() {
    const k = unseen.shift()
    if (!sheets.has(k)) return
    c.save()
    c.resetTransform()
    c.globalAlpha = 0.004
    c.drawImage(loaded[k], 0, 0, 1, 1)
    c.restore()
  }
  // Seren's are repainted with her armor and blade, from the picture itself.
  const posed = (k) => /^(frames|idle|ultimate|nyx|twin|raiders)/.test(k) && !['frames0', 'idle0', 'ultimate40'].includes(k)
  async function settle(k) {
    if (!posed(k) || !window.createImageBitmap || sheets.has(k)) return
    const image = loaded[k]
    try {
      const bitmap = await createImageBitmap(image)
      if (sheets.has(k)) return bitmap.close()
      bitmap.src = image.src
      sheets.set(k, image)
      loaded[k] = bitmap
      unseen.push(k)
    } catch {}
  }
  function release(keep) {
    for (const [k, image] of sheets)
      if (!keep.has(k)) {
        loaded[k].close?.()
        loaded[k] = image
        sheets.delete(k)
      }
  }
  function shrink(img, key) {
    const small = document.createElement('canvas')
    small.height = key.startsWith('prop') ? 179 : 230
    small.width = Math.round((small.height * img.width) / img.height)
    const g = small.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, 0, 0, small.width, small.height)
    return small
  }
  const ultimateKey = (k) => 'ultimate' + (k === 5 ? 50 : k === 14 ? 51 : k === 15 ? 56 : G.heroes.includes(k) ? 40 + G.heroes.indexOf(k) : 0)
  const foesOf = (list = []) => list.map(([k, , job]) => ({ k, job }))
  function needs(level, party, foes = foesOf([...G.maps[level].foes, ...G.maps[level].extra.slice(0, Math.max(0, party.length - 3)), ...G.maps[level].waves.flatMap((w) => w.foes)])) {
    const list = new Set([G.maps[level].art, 'prop1', 'prop4', 'flame', 'blast'])
    if (G.maps[level].tiles.some(([, t]) => t.obj?.kind === 6)) list.add('prop6')
    if (G.maps[level].dam) list.add('prop7')
    for (const [kind, ground, key] of [[8, 0, 'prop8'], [9, 0, 'prop9'], [0, 'rock', 'mountains']])
      if (G.maps[level].tiles.some(([, t]) => (kind ? t.obj?.kind === kind : t.ground === ground))) list.add(key)
    // Rift crystals can call either basic foe.
    const called = G.maps[level].objective === 'crystals' ? [{ k: 3 }, { k: 4 }] : []
    const cast = [...party.map((k) => ({ k })), ...foes, ...called]
    if (party.includes(12)) cast.push({ k: 13 })
    for (const { k, job } of cast) {
      if (G.raiders[job]) list.add(raiderArt(job))
      list.add('unit' + k).add('idle' + k).add(CombatFrames.key(k))
      if (k < 3) list.add('bust' + k)
      if (k >= 6) list.add('attack' + k)
      if (k === 6) list.add('twin-frames')
      if (k === 7) list.add('eden')
      if (k === 14) list.add('flame-dragon').add('phoenix-fly')
    }
    return [...list]
  }
  const needsOf = (s) => needs(s.level, s.units.filter((u) => !u.enemy && u.k !== 13).map((u) => u.k), [...s.units.filter((u) => u.enemy), ...foesOf((s.waves || []).flatMap((w) => w.foes))])
  const ready = (keys) => keys.every((k) => loaded[k])
  async function load(keys, progress) {
    let done = 0
    await Promise.all(keys.map((k) => fetchArt(k).then(() => settle(k)).then(() => progress?.(++done / keys.length))))
  }
  // Finishers are large. Fetch them behind the battle, and let play() wait if one is early.
  function warm(s) {
    const keys = s.units.map((u) => ultimateKey(u.k)).filter((k) => k !== 'ultimate0')
    if (s.units.some((u) => u.k === 10)) keys.push('pillar')
    if (s.units.some((u) => u.k === 2)) keys.push('sun')
    release(new Set([...needsOf(s), ...keys]))
    load([...new Set(keys)]).catch(() => {})
  }
  async function init(m, progress) {
    await load(needsOf(m.s), progress)
    warm(m.s)
    model = m
    bindNavigation()
    resize()
    frameParty()
    window.addEventListener('resize', resize)
    requestAnimationFrame(frame)
  }
  return {
    init,
    coord: screenCoord,
    pick,
    point,
    fx,
    needs,
    needsOf,
    ready,
    load,
    warm,
    reset() {
      cancelHero()
      cache = null
      hover = null
      freezeAt = Infinity
      freezeFor = 0
      sealShock = -Infinity
      anim = null
      effects = []
      reactions.clear()
      frameParty()
    },
    dirty() {
      cache = null
    },
    hover(p) {
      hover = p
    },
    play,
  }
})()
