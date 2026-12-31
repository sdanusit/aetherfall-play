// Local score, recorded weapons and procedural magic, started only by a player gesture.
const AudioScene = (() => {
  let ctx,
    master,
    texture,
    hall,
    delay,
    enabled = true,
    level = 0.5
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12)
  function tone(f, duration, vol, type = 'sine', when = 0, end = f, attack = 0.016) {
    if (!ctx || !enabled) return
    const t = ctx.currentTime + when,
      o = ctx.createOscillator(),
      g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g)
    g.connect(master)
    g.connect(delay)
    o.start(t)
    o.stop(t + duration + 0.03)
  }
  // Filtered broadband transients give steel, fire and electricity distinct attacks.
  function sweep(from, to, seconds, level, pan = 0, offset = 0, rise = 0.007, q = 0.85) {
    if (!ctx || !enabled) return
    const t = ctx.currentTime + offset,
      src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    const amp = ctx.createGain(),
      position = ctx.createStereoPanner()
    src.buffer = texture
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + seconds)
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.linearRampToValueAtTime(level, t + rise)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    position.pan.value = pan
    src.connect(filter).connect(amp).connect(position)
    position.connect(master)
    position.connect(hall)
    src.start(t, Math.random() * 0.25, seconds)
  }
  // Packed 32 kHz mono PCM avoids fetch restrictions when opening index.html locally.
  const recordings = new Map()
  function sample(name, volume, rate = 1, pan = 0, offset = 0) {
    if (!ctx || !enabled) return
    if (!recordings.has(name)) {
      const bytes = atob(CombatSamples[name])
      const buffer = ctx.createBuffer(1, bytes.length / 2, 32000)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) {
        const word = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8)
        data[i] = ((word << 16) >> 16) / 32768
      }
      recordings.set(name, buffer)
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      position = ctx.createStereoPanner()
    source.buffer = recordings.get(name)
    source.playbackRate.value = rate
    gain.gain.value = volume
    position.pan.value = pan
    source.connect(gain).connect(position)
    position.connect(master)
    source.start(ctx.currentTime + offset)
  }
  let shot = 0,
    slice = 0
  function bowSnap(at, pitch, pan, power = 1) {
    sample(['bow1', 'bow2', 'bow3'][shot++ % 3], power, pitch, pan, at)
  }
  function critical(pan, eclipse = false) {
    sample('crack', 0.85, 1.32, pan)
    sample('boom', 0.78, 0.84, pan * 0.35, 0.015)
    if (eclipse) return
    sample('clash2', 0.67, 1.48, pan, 0.045)
    sample('clash1', 0.31, 1.86, -pan, 0.115)
  }
  function twinSwing(fast) {
    sample('swing1', .82, 1.28, -.54)
    sample('swing2', .82, 1.48, .54, fast ? .025 : .05)
  }
  function blade(heavy = false) {
    sample(++slice % 2 ? 'swing1' : 'swing2', 0.96, heavy ? 0.77 : 1.04, -0.19)
  }
  function explosion(pan, big) {
    sample('blast', big ? 1.02 : 0.72, big ? 0.88 : 1.14, pan)
    if (big) {
      sample('boom', 1.03, 0.63, pan * 0.6, 0.033)
      sample('crack', 0.55, 0.82, -pan, 0.115)
    }
  }
  function fracture(pan, heavy) {
    for (let j = 0; j < (heavy ? 12 : 6); j++) {
      const t = j ** 1.5 * 0.011,
        f = 1150 + ((j * 1373) % 3300)
      tone(f, 0.32 + j * 0.017, 0.145 / (1 + j * 0.3), 'sine', t, f * 0.93, 0.001)
      sweep(f * 1.5, 820, 0.096, 0.38, pan * 0.5 + 0.46 * Math.sin(j * 5), t, 0.002, 2)
    }
  }
  function stone(pan, heavy) {
    tone(178, 0.32, 0.39, 'triangle', 0, 51, 0.002)
    tone(88, heavy ? 1.2 : 0.68, 0.33, 'sine', 0.025, 33, 0.012)
    for (let i = 0; i < (heavy ? 12 : 6); i++) {
      const t = 0.012 + i ** 1.45 * 0.021 + Math.random() * 0.047
      sweep(
        830 + Math.random() * 2300,
        330,
        0.26,
        0.57 / (1 + 0.11 * i),
        pan * 0.5 + 0.48 * Math.cos(i * 7),
        t,
        0.003,
        1.4,
      )
      tone(77 + Math.random() * 92, 0.16, 0.125, 'triangle', t, 64, 0.002)
    }
  }
  function prepare(id, kind, fast) {
    if (id === 22) {
      const rate = fast ? 0.55 : 1
      sweep(110, 1450, 1.34 * rate, 0.57, 0, 0, 0.77 * rate)
      for (let j = 0; j < 4; j++) {
        const pan = j % 2 ? 0.65 : -0.65
        const at = [0, 0.34, 0.61, 0.82][j] * rate
        sample(j % 2 ? 'swing1' : 'swing2', 0.53, 0.71 + j * 0.13, pan, at)
        sweep(1400, 120, 0.44 * rate, 0.33, pan, at, 0.08)
      }
      return
    }
    if (id === 54) {
      for (const [i, n] of [69, 76, 81, 88].entries()) tone(hz(n), 1.1, 0.06, 'sine', i * 0.12, hz(n), 0.01)
      sweep(1800, 8200, 0.6, 0.2, 0.2, 0.1, 0.4, 4)
    } else if (id === 53 || id === 55) {
      sample('clash2', 0.26, 1.75, -0.1)
      sweep(2400, 6800, 0.24, 0.14, -0.1, 0.06, 0.15, 4)
    } else if ([23, 24, 25].includes(id)) {
      sweep(800, 7200, 0.55, 0.24, 0.26, 0, 0.35, 3)
      for (const [i, f] of [1050, 1581, 2100].entries())
        tone(f, 0.35, 0.05, 'sine', 0.09 * i, f * 1.021, 0.055)
    } else if (kind === 'time') {
      for (let j = 0; j < 4; j++) sweep(3200, 720, 0.07, 0.41, j % 2 ? 0.54 : -0.54, j * 0.115, 0.001, 4)
    } else if (kind === 'heal' || kind === 'leaf') {
      for (const [i, n] of [62, 69, 76].entries()) tone(hz(n), 0.63, 0.067, 'sine', i * 0.11, hz(n), 0.056)
    } else if (kind === 'venom') {
      sweep(6300, 260, 0.43, 0.41, -0.36, 0, 0.14, 2)
    } else if (kind === 'arc') {
      sweep(290, 4900, 0.56, 0.43, 0.23, 0, 0.38, 3)
      tone(86, 0.55, 0.064, 'sawtooth', 0, 538, 0.36)
    } else play('gather')
  }
  // Short contact sounds sit in front of the longer elemental tails.
  function contact(actor, pan, big, bow) {
    const weight = big ? 1 : 0.73
    sweep(2850, 150, 0.105, 0.48 * weight, pan, 0, 0.002)
    tone(225, 0.19, 0.19 * weight, 'triangle', 0, 49, 0.002)
    if (bow) {
      tone(630, 0.21, 0.105, 'triangle', 0.012, 140, 0.003)
      sweep(4900, 640, 0.19, 0.35, pan, 0.022)
    } else if (actor === 6) {
      for (const i of [0, 1]) {
        sweep(8500, 900, 0.21, 0.46, pan * 0.6 + (i ? -0.38 : 0.38), i * 0.085, 0.003, 2)
        tone(i ? 1480 : 1108, 0.45, 0.065, 'sine', i * 0.085, 920, 0.002)
      }
    } else if ([3, 5, 8, 10, 13].includes(actor)) {
      for (let i = 0; i < 5; i++) sweep(1500 + i * 450, 115, 0.32, 0.31, pan, i * 0.045, 0.004, 1.6)
      tone(106, 0.62, 0.145, 'triangle', 0.055, 32)
    } else if ([1, 4, 7, 9, 11, 12].includes(actor)) {
      const root = hz([0, 76, 0, 68, 63, 0, 0, 81, 0, 88, 0, 74, 79][actor])
      for (const [i, r] of [1, 1.5, 2.01, 3].entries())
        tone(root * r, 0.68, 0.068 / r, 'sine', i * (actor === 11 ? 0.105 : 0.028), root * r * 0.99, 0.003)
    } else sweep(8800, 1500, 0.33, 0.36, pan, 0, 0.003, 3)
    if (big) sweep(1200, 65, 0.66, 0.48, pan, 0.114, 0.025)
  }
  // What each fighter hits with. Every weapon has its own bite, its own ring and its own weight.
  const arms = { 0: 'sword', 2: 'arrow', 3: 'cleaver', 5: 'greatsword', 6: 'daggers', 8: 'axe', 10: 'hammer', 13: 'claws', 15: 'katana' }
  // The shared body of a blow: a fast drop you feel, then a dull slap that small speakers can still carry.
  function thud(weight, pan, at = 0) {
    tone(150 - 34 * weight, 0.2 + 0.24 * weight, 0.24 + 0.22 * weight, 'sine', at, 38, 0.002)
    tone(310 - 90 * weight, 0.09 + 0.05 * weight, 0.2 + 0.1 * weight, 'triangle', at, 74, 0.001)
    sweep(1500 - 500 * weight, 110, 0.09 + 0.1 * weight, 0.4 + 0.25 * weight, pan, at, 0.001, 0.8)
  }
  function strike(arm, pan, big) {
    const more = big ? 1.18 : 1
    // Never play the same blow twice in exactly the same pitch.
    const vary = 0.96 + Math.random() * 0.08
    if (arm === 'sword') {
      thud(0.45, pan)
      sample(slice % 2 ? 'clash1' : 'clash2', 0.66 * more, 1.08 * vary, pan)
      sweep(9000, 1900, 0.2, 0.34, pan, 0, 0.002, 2.4)
      for (const [i, f] of [2350, 3560].entries()) tone(f * vary, 0.5, 0.032 / (i + 1), 'sine', 0.01, f * 0.99, 0.002)
    } else if (arm === 'katana') {
      // Almost no weight: a thin hiss, one clean ring, and the cut a breath behind it.
      sweep(11000, 2600, 0.13, 0.5, pan, 0, 0.001, 3.2)
      sample('eclipseCut', 0.62 * more, 1.32 * vary, pan, 0.012)
      thud(0.28, pan, 0.03)
      for (const [i, f] of [3150, 4720, 6290].entries()) tone(f * vary, 0.8, 0.034 / (i + 1), 'sine', 0.016, f * 0.995, 0.001)
      // Then the guard clicks home.
      sample('clash2', 0.2, 2.1, -pan * 0.5, 0.3)
    } else if (arm === 'greatsword' || arm === 'cleaver') {
      const huge = arm === 'greatsword'
      thud(huge ? 1 : 0.6, pan)
      sample('clash1', 0.7 * more, (huge ? 0.6 : 0.8) * vary, pan)
      sample('crack', huge ? 0.62 : 0.4, huge ? 0.55 : 0.86, pan, 0.012)
      if (huge) sample('boom', 0.5, 0.74, 0, 0.018)
    } else if (arm === 'axe') {
      // Bite first, then the split.
      thud(0.95, pan)
      sample('crack', 0.8 * more, 0.6 * vary, pan)
      sample('clash1', 0.36, 0.56, pan, 0.008)
      sample('boom', 0.42, 0.82, 0, 0.02)
      for (let i = 0; i < 4; i++) sweep(760 - i * 90, 120, 0.12, 0.36 / (1 + i * 0.4), pan, 0.05 + i * 0.034, 0.002, 1.5)
    } else if (arm === 'hammer') {
      // All mass: a floor-shaking drop with an anvil ring on top.
      thud(1.15, pan)
      sample('boom', 0.72 * more, 0.6 * vary, 0)
      for (const [i, f] of [412, 733, 1126, 1871].entries()) tone(f * vary, 0.62 - i * 0.09, 0.085 / (1 + i * 0.7), 'triangle', 0.004, f * 0.985, 0.001)
      for (let i = 0; i < 5; i++) sweep(900 + Math.random() * 1300, 260, 0.14, 0.26, pan * 0.5 + 0.4 * Math.cos(i * 5), 0.07 + i * 0.036, 0.003, 1.4)
    } else if (arm === 'daggers') {
      // Light and doubled, with almost no weight.
      for (const i of [0, 1]) {
        const at = i * 0.078
        sweep(9800, 1500, 0.11, 0.52, pan * 0.6 + (i ? -0.34 : 0.34), at, 0.001, 2.2)
        sample('clash2', 0.3, (1.5 + i * 0.22) * vary, i ? -pan : pan, at + 0.004)
        thud(0.12, pan, at)
      }
    } else if (arm === 'arrow') {
      // A whistle that stops dead in wood and leather.
      sweep(5400, 2600, 0.06, 0.3, pan, 0, 0.001, 4)
      thud(0.3, pan, 0.012)
      tone(520 * vary, 0.11, 0.2, 'triangle', 0.012, 170, 0.001)
      for (let i = 0; i < 4; i++) tone((196 - i * 7) * vary, 0.05, 0.075 / (1 + i * 0.5), 'square', 0.05 + i * 0.03, 184, 0.002)
    } else if (arm === 'claws') {
      thud(0.8, pan)
      for (let i = 0; i < 3; i++) sweep(5200 - i * 900, 420, 0.15, 0.44, pan + (i - 1) * 0.25, i * 0.034, 0.002, 1.7)
      tone(128 * vary, 0.42, 0.12, 'sawtooth', 0.03, 52, 0.02)
    }
  }
  function impact(kind, pan = 0, big = false, actor = null, bow = false, id = 0, collapse = false) {
    if (!ctx || !enabled) return
    if (id === 43) {
      sample('eclipseCut', 1.05, .84, pan)
      sample('eclipseAir', .94, .78, -pan, .018)
      sample('boom', .8, .92, 0, .028)
      return
    }
    if (collapse || [26, 27, 28, 38, 47].includes(id)) {
      stone(pan, big || collapse)
      if (actor === 10 && id === 26) strike('hammer', pan, big)
      if (collapse) fracture(pan, true)
      return
    }
    if ([23, 24, 25, 46].includes(id)) {
      fracture(pan, big)
      sweep(1740, 360, 0.61, 0.74, pan, 0.02, 0.015)
      tone(197, 0.4, big ? 0.34 : 0.19, 'triangle', 0, 47, 0.003)
      return
    }
    if (id === 40) return // The ultimate owns its contact mix.
    const arm = bow ? 'arrow' : (id < 40 || (id > 51 && id < 56)) && !collapse ? arms[actor] : null
    if (arm) strike(arm, pan, big)
    const steel = [1, 2, 3, 13, 14, 16, 20, 21, 22, 45, 50, 53, 55].includes(id)
    if (steel) {
      const heavy = [5, 8].includes(actor) || big
      if (!arm) sample(slice % 2 ? 'clash1' : 'clash2', 0.84, heavy ? 0.68 : 1.02, pan)
      if (!arm) sample('crack', heavy ? 0.73 : 0.44, heavy ? 0.52 : 0.79, pan, 0.012)
      if ([14, 16].includes(id)) sample('clash2', 0.65, 1.22, -pan, 0.094)
      if (!big || kind !== 'fire') return
    }
    if (kind === 'fire') {
      explosion(pan, big)
      if (id === 42)
        for (let j = 0; j < 6; j++)
          sample('crack', 0.48 - j * 0.042, 0.82 + j * 0.079, Math.cos(j * 4) * 0.72, 0.042 + j * 0.063)
      return
    }
    if (kind === 'heal' || kind === 'guard') {
      const notes = kind === 'heal' ? [62, 69, 74, 78] : [55, 62, 67]
      notes.forEach((n, i) => tone(hz(n), 1.06, 0.095, 'sine', i * 0.076))
      sweep(580, 3800, 0.88, 0.12, pan, 0, 0.21, 2)
      return
    }
    if (actor != null && !arm) contact(actor, pan, big, bow)
    const bright = ['heal', 'leaf', 'guard'].includes(kind)
    const bass = big ? 0.39 : bright ? 0.1 : 0.25
    tone(big ? 165 : 124, big ? 0.88 : 0.52, bass, 'sine', 0, 35, 0.004)
    sweep(430, 61, big ? 1.3 : 0.6, big ? 0.86 : 0.47, pan)
    if (big && !arm) {
      // Short, audible mid-bass punch even on small speakers.
      tone(335, 0.14, 0.275, 'triangle', 0, 78, 0.001)
      tone(123, 0.38, 0.245, 'sine', 0.028, 57, 0.006)
      sweep(2300, 140, 0.14, 0.72, pan, 0, 0.001)
    }
    if (kind === 'gold') {
      sweep(7000, 1250, 0.28, 0.44, pan)
      for (const r of [1, 1.51, 2.21, 3.08]) tone(884 * r, 0.88, 0.052 / r, 'sine', 0, 835 * r, 0.002)
      if (big) tone(196, 1.2, 0.12, 'triangle', 0.04, 147)
    } else if (kind === 'venom') {
      sweep(6400, 620, 0.53, 0.34, pan, 0.035, 0.06)
      for (let i = 0; i < 4; i++) tone(320 + i * 65, 0.12, 0.055, 'sine', 0.09 + i * 0.061, 790 + i * 90)
    } else if (kind === 'time') {
      for (const t of [0, 0.16, 0.32]) tone(1550, 0.23, 0.09, 'triangle', t, 610, 0.002)
    } else if (kind === 'arc') {
      for (let i = 0; i < 6; i++)
        sweep(7800 - i * 840, 270, 0.15, 0.43 / (1 + i * 0.26), i % 2 ? pan : -pan, i * i * 0.012, 0.002)
      tone(940, 0.4, 0.093, 'sawtooth', 0, 75, 0.003)
      tone(72, 1.1, 0.17, 'triangle', 0.055, 48)
    } else {
      sweep(540, 4800, 0.76, 0.26, pan, 0, 0.13)
      const root = kind === 'leaf' ? 74 : kind === 'guard' ? 69 : 77
      for (const [i, n] of [0, 7, 12, 16, 19, 24].entries())
        tone(hz(root + n), 1.06, 0.067 / (1 + i * 0.2), 'sine', i * 0.06)
    }
  }
  function unlock() {
    if (!enabled) return
    if (typeof Soundtrack !== 'undefined') Soundtrack.unlock()
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = level
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -13
      limiter.ratio.value = 5
      limiter.attack.value = 0.006
      limiter.release.value = 0.21
      master.connect(limiter).connect(ctx.destination)
      texture = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = texture.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.45), ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const d = impulse.getChannelData(ch)
        for (let i = Math.floor(0.022 * ctx.sampleRate); i < d.length; i++)
          d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
      }
      hall = ctx.createConvolver()
      hall.buffer = impulse
      const wet = ctx.createGain()
      wet.gain.value = 0.24
      hall.connect(wet).connect(master)
      delay = ctx.createDelay()
      delay.delayTime.value = 0.31
      const echo = ctx.createGain()
      echo.gain.value = 0.095
      delay.connect(echo)
      echo.connect(delay)
      echo.connect(master)
    }
    if (ctx.state === 'suspended') ctx.resume()
  }
  function play(k) {
    if (!ctx || !enabled) return
    if (k === 'kindle') {
      sample('blast', 0.42, 1.5, 0, 0.05)
      return
    }
    if (k === 'brand') {
      sweep(420, 1500, 0.2, 0.1)
      return
    }
    if (k === 'blast') {
      sample('blast', 0.9, 0.86, 0, 0.05)
      sample('crack', 0.4, 0.8, 0.1, 0.1)
      return
    }
    if (k === 'combust') {
      sample('blast', 0.8, 1.06, 0, 0.06)
      sample('crack', 0.52, 1.35, 0.35, 0.18)
      return
    }
    if (k === 'ray') {
      // A bright, steady hum that swells and burns out with the beam.
      sweep(900, 5200, 0.62, 0.3, 0, 0, 0.05, 1.6)
      for (const [f, v] of [[220, 0.12], [440, 0.09], [659, 0.06], [880, 0.05]]) tone(f, 0.66, v, 'triangle', 0, f * 1.02, 0.03)
      return
    }
    if (k === 'shatter') {
      sample('crack', 0.84, 1.32)
      sample('boom', 0.52, 0.91, 0, 0.024)
      sample('clash2', 0.29, 1.74, -0.6, 0.09)
      sample('clash1', 0.22, 1.92, 0.58, 0.17)
      return fracture(0, true)
    }
    if (k === 'frost') return fracture(0, false)
    if (k === 'mist' || k === 'melt') return sweep(5400, 830, 0.76, 0.28, 0, 0.04, 0.12)
    if (k === 'shock' || k === 'wildfire') return
    if (k === 'bolt') {
      // A sharp crack, then thunder rolling away.
      sample('crack', 0.95, 1.18)
      sweep(8200, 420, 0.22, 0.7, 0, 0, 0.001, 1.2)
      sample('boom', 1.05, 0.62, 0, 0.05)
      for (let i = 0; i < 5; i++) sweep(260 - i * 30, 60, 0.7, 0.55 / (1 + i * 0.4), i % 2 ? 0.5 : -0.5, 0.18 + i * 0.21, 0.08)
      return
    }
    if (k === 'rock' || k === 'slam') return stone(0, true)
    if (k === 'burst') {
      // Glass breaks, then the charge runs away through the water.
      fracture(0, false)
      sample('crack', 0.9, 1.3)
      sample('boom', 0.8, 0.85, 0, 0.04)
      for (let i = 0; i < 7; i++) sweep(5200 - i * 420, 380, 0.24, 0.42, i % 2 ? 0.55 : -0.55, 0.05 + i * 0.075, 0.01, 2)
      return
    }
    if (k === 'roll') {
      stone(0, false)
      tone(62, 0.9, 0.3, 'sine', 0.04, 44, 0.2)
      for (let i = 0; i < 6; i++) sweep(330 + (i % 2) * 120, 110, 0.2, 0.5, i * 0.12 - 0.3, i * 0.13, 0.03)
      return sample('boom', 0.6, 0.8, 0, 0.75)
    }
    if (k === 'slide') {
      sample('crack', 0.7, 0.7)
      tone(58, 1.7, 0.3, 'sine', 0.05, 36, 0.3)
      for (let i = 0; i < 7; i++) sweep(420 + i * 190, 130, 0.85, 0.5, Math.sin(i * 3) * 0.5, i * 0.13, 0.12)
      return
    }
    if (k === 'crack') {
      stone(0, false)
      return sweep(5200, 700, 0.6, 0.22, 0, 0.08, 0.05)
    }
    if (k === 'surge') {
      // Stone gives way, then a long roar of water rolls across the field.
      sample('crack', 0.8, 0.62)
      sample('boom', 0.95, 0.7, 0, 0.04)
      tone(52, 1.9, 0.26, 'sine', 0.05, 34, 0.25)
      for (let i = 0; i < 8; i++) sweep(1500 - i * 110, 240, 0.95, 0.42, Math.sin(i * 2.4) * 0.6, 0.06 + i * 0.13, 0.14)
      return
    }
    if (k === 'gust') {
      for (const [at, pan] of [[0, -0.6], [0.28, 0.5]]) sweep(320, 1500, 0.75, 0.42, pan, at, 0.36, 2.2)
      return sweep(1500, 260, 0.8, 0.3, 0, 0.62, 0.1, 2)
    }
    if (k === 'miss') {
      sweep(1800, 420, 0.37, 0.24, -0.4)
      return
    }
    if (k === 'shadowDash') {
      blade()
      sweep(1800, 95, 0.24, 0.56, 0, 0, 0.025)
      tone(185, 0.19, 0.13, 'triangle', 0, 48, 0.012)
      return
    }
    if (k === 'swing') {
      blade()
    } else if (k === 'fire') {
      explosion(0, false)
    } else if (k === 'gather') {
      sweep(240, 4800, 0.59, 0.29, 0.18, 0, 0.41, 2)
      tone(62, 0.63, 0.094, 'triangle', 0, 143, 0.45)
      for (let i = 0; i < 3; i++) tone(173 * (i + 1), 0.54, 0.049, 'sine', i * 0.04, 388 * (i + 1), 0.29)
    } else if (k === 'draw') sample('draw', 0.61)
    else if (k === 'loose') {
      bowSnap(0, 1, 0.16)
      sample('pass', 0.38, 1, -0.24, 0.052)
    } else if (k === 'splash') {
      sweep(1800, 520, 0.27, 0.18)
      tone(410, 0.15, 0.06, 'sine', 0, 118)
      tone(310, 0.15, 0.043, 'sine', 0.04, 650)
    } else if (k === 'flare') {
      // He catches light and tears away.
      sample('blast', 0.34, 1.7)
      sweep(300, 5200, 0.34, 0.3, 0, 0.02, 0.05, 1.6)
    } else if (k === 'flareEnd') {
      // A thump, then boots grinding to a halt.
      sample('boom', 0.4, 1.35)
      sweep(2600, 300, 0.32, 0.26, 0.15, 0.03, 0.004, 0.9)
    } else if (k === 'flap') {
      // One soft beat of large feathered wings.
      sweep(620, 170, 0.27, 0.3, 0, 0, 0.07, 0.7)
      sweep(2600, 1100, 0.16, 0.05, 0, 0.03, 0.05)
    } else if (k === 'step') {
      sweep(520, 120, 0.13, 0.25)
      tone(112, 0.14, 0.11, 'triangle', 0, 49)
    } else if (k === 'alarm') {
      // Two low horn calls.
      for (const at of [0, 0.34]) {
        tone(hz(50), 0.3, 0.16, 'sawtooth', at, hz(50), 0.03)
        tone(hz(57), 0.3, 0.12, 'triangle', at, hz(57), 0.03)
      }
    } else if (k === 'confirm') {
      // A crisp click, then two rising bell notes: brighter and longer than a plain tap.
      sweep(3600, 1500, 0.05, 0.3, 0, 0, 0.002, 2)
      tone(196, 0.13, 0.17, 'triangle', 0, 98, 0.002)
      tone(hz(74), 0.2, 0.15, 'triangle', 0.012, hz(74), 0.003)
      tone(hz(81), 0.42, 0.15, 'triangle', 0.085, hz(81), 0.003)
      tone(hz(93), 0.3, 0.04, 'sine', 0.085, hz(93), 0.003)
    } else if (k === 'tap') {
      tone(650, 0.18, 0.065)
      tone(970, 0.21, 0.03, 'sine', 0.045)
    } else if (k === 'hit') {
      tone(154, 0.36, 0.23, 'triangle', 0, 36)
      tone(340, 0.2, 0.056, 'sawtooth', 0, 42)
    } else if (k === 'lost') [57, 53, 50, 45].forEach((n, i) => tone(hz(n), 2, 0.13, 'triangle', i * 0.2))
    else if (k === 'won')
      [62, 69, 74, 78, 81, 86].forEach((n, i) => tone(hz(n), 2, 0.12, 'triangle', i * 0.12))
    else if (k === 'enemyPhase' || k === 'playerPhase') {
      const hostile = k === 'enemyPhase'
      sweep(hostile ? 3200 : 380, hostile ? 160 : 3200, 0.48, 0.14)
      const notes = hostile ? [50, 45, 38] : [62, 69, 78]
      notes.forEach((n, i) => tone(hz(n), 0.76, 0.1, 'triangle', i * 0.085))
    }
    else if (k === 'enemy') tone(172, 0.74, 0.13, 'triangle', 0, 60)
    else {
      const f = { arc: 330, heal: 520, leaf: 390, fire: 135, gold: 440, guard: 260 }[k] || 330
      tone(f * 0.36, 0.48, 0.1, 'triangle', 0, f)
      for (let i = 0; i < 5; i++) tone(f * [1, 1.5, 2, 2.5, 3][i], 0.72, 0.054, 'sine', i * 0.052)
    }
  }
  // Distinct musical signatures, cued by the same clock as the sprite poses.
  const motifs = [
    [50, 57, 62, 69],
    [45, 52, 59, 64],
    [55, 62, 67, 74],
    [54, 61, 57, 73],
    [60, 67, 72, 76],
    [38, 45, 41, 38],
    [64, 71, 78, 83],
    [36, 43, 36, 48],
    [76, 71, 64, 59],
    [52, 59, 66, 71],
    [50, 57, 62, 69],
    [53, 60, 65, 72],
  ]
  // Extra layers timed to the large set pieces drawn in spectacle.js.
  function setPieceSound(id, phase, s, pan) {
    if (![42, 43, 45, 47, 48, 49, 51].includes(id)) return
    const flight = (Ultimate.profile(id).flight * s) / 1000
    if (id === 42) {
      if (phase === 'charge') sweep(70, 520, 1.2 * s, 0.34, 0, 0, 0.95 * s, 0.9)
      else if (phase === 'launch') {
        // The rain starts as single whistles and ends as one long hiss.
        for (let i = 0; i < 16; i++)
          sweep(6200 - i * 130, 900, 0.16 * s, 0.17 + i * 0.008, Math.sin(i * 2.1) * 0.7, flight * (Ultimate.suns.burst + 0.04 + 0.34 * (i / 16) ** 0.75), 0.01, 2.4)
        // It draws a breath, then bursts.
        sweep(180, 2400, 0.12 * flight, 0.4, 0, flight * Ultimate.suns.collapse, 0.1 * flight, 1.2)
        sample('boom', 0.85, 0.62, 0, flight * Ultimate.suns.burst)
        sample('blast', 0.6, 0.7, 0, flight * Ultimate.suns.burst + 0.03)
      } else {
        for (let i = 0; i < 3; i++) sample('blast', 0.72 - i * 0.07, 0.62, (i - 1) * 0.55, i * 0.075 * s)
        sample('boom', 0.95, 0.5, 0, 0.03)
        sweep(420, 60, 1.3 * s, 0.4, 0, 0.1 * s, 0.05, 0.8)
      }
    } else if (id === 43) {
      if (phase === 'charge') tone(98, 1.1 * s, 0.13, 'sine', 0, 49, 0.4 * s)
      else if (phase === 'impact') {
        for (const side of [-1, 1]) sweep(9200, 700, 0.3 * s, 0.6, side * 0.7, side > 0 ? 0.055 * s : 0, 0.003, 1.6)
        sample('crack', 1.25, 0.6, 0, 0.05 * s)
        sample('boom', 0.8, 0.48, 0, 0.08 * s)
        for (const [i, r] of [1, 1.5, 2.67].entries()) tone(330 * r, 1.3 * s, 0.05 / (i + 1), 'sine', 0.1 * s, 322 * r, 0.004)
      }
    } else if (id === 47) {
      if (phase === 'charge') sweep(40, 150, 1.15 * s, 0.42, 0, 0, 0.9 * s, 1.1)
      else if (phase === 'launch') {
        // Two pillars land before the skill resolves. The third lands with it.
        for (let i = 0; i < 2; i++) {
          const at = flight * (0.5 + (0.5 * (i + 1)) / 3)
          sweep(1500, 90, 0.2 * s, 0.32, i ? 0.4 : -0.4, at - 0.2 * s, 0.17 * s, 1.2)
          sample('boom', 0.9 - i * 0.08, 0.6, i ? 0.4 : -0.4, at)
          sample('crack', 0.6, 0.42, i ? 0.4 : -0.4, at + 0.02)
        }
      } else {
        sample('boom', 0.68, 0.72, 0)
        sample('crack', 0.5, 0.62, 0.2, 0.03)
        sweep(260, 34, 1.5 * s, 0.5, 0, 0.05, 0.02, 0.9)
      }
    } else if (id === 51) {
      if (phase === 'charge') {
        const at = ((Ultimate.profile(id).wind * s) / 1000) * 0.55
        sweep(60, 620, at, 0.34, 0, 0, at * 0.85, 0.9)
        // It bursts from the knot of fire and screams.
        sample('blast', 0.6, 0.9, 0, at)
        tone(1250, 0.55 * s, 0.14, 'sawtooth', at * 1.55, 2100, 0.05)
        tone(1870, 0.5 * s, 0.07, 'triangle', at * 1.55, 2900, 0.05)
      } else if (phase === 'launch') {
        // Heavy wing beats while it climbs, then the long whistle of the fall.
        for (let i = 0; i < 3; i++) sweep(900, 140, 0.24 * s, 0.34, pan, flight * (0.03 + i * 0.17), 0.08 * s, 0.9)
        sweep(5600, 420, flight * 0.45, 0.34, pan, flight * 0.55, flight * 0.38, 1.5)
      } else {
        sample('boom', 1.05, 0.55, 0)
        for (let i = 0; i < 3; i++) sample('blast', 0.75 - i * 0.07, 0.68, (i - 1) * 0.55, i * 0.085 * s)
        sweep(380, 60, 1.4 * s, 0.4, 0, 0.1 * s, 0.05, 0.8)
        tone(1650, 0.8 * s, 0.07, 'triangle', 0.42 * s, 2500, 0.2)
      }
    } else if (id === 45) {
      if (phase === 'charge') sweep(48, 190, 1.2 * s, 0.4, 0, 0, 0.9 * s, 1.2)
      else if (phase === 'launch') {
        sample('swing2', 1, 0.5, -0.4, flight * 0.45)
        sweep(240, 2600, flight * 0.9, 0.42, -0.3, flight * 0.1, flight * 0.75)
      } else {
        sample('boom', 1.1, 0.58, 0)
        sample('crack', 0.8, 0.7, -0.5, 0.05 * s)
        sample('blast', 0.75, 0.66, 0.5, 0.17 * s)
        sample('crack', 0.5, 0.95, 0.55, 0.3 * s)
      }
    } else if (id === 48) {
      if (phase === 'launch') {
        // Silence for a breath, then ticks that crowd together as the hands race back.
        for (let i = 0; i < 14; i++) {
          const at = flight * (0.24 + 0.74 * (i / 14) ** 0.6)
          sweep(5200, 1300, 0.05, 0.3, i % 2 ? 0.5 : -0.5, at, 0.002, 4)
        }
        tone(1320, flight * 0.8, 0.05, 'sine', flight * 0.2, 220, flight * 0.5)
      } else if (phase === 'impact')
        for (const [i, r] of [1, 2.04, 3.13, 5.42].entries()) tone(196 * r, 1.9 * s, 0.13 / (i + 1), 'sine', 0, 196 * r, 0.004)
    } else if (phase === 'charge') sweep(60, 260, 1.15 * s, 0.34, 0, 0, 0.9 * s, 1.3)
    else if (phase === 'launch') {
      sample('boom', 0.6, 0.62, 0, flight * 0.1)
      // The roar: a falling growl under rough breath.
      const at = flight * 0.58
      tone(150, 0.72 * s, 0.24, 'sawtooth', at, 58, 0.05)
      tone(97, 0.8 * s, 0.22, 'triangle', at, 41, 0.05)
      sweep(1900, 210, 0.75 * s, 0.6, pan, at, 0.09, 1.1)
    }
  }
  function ultimate(id, phase, fast, pan = 0) {
    if (!ctx || !enabled) return
    if (id === 40) {
      const speed = fast ? 0.55 : 1
      const { wind, flight } = Ultimate.profile(id)
      if (phase === 'charge') {
        const lift = (wind * speed) / 1000
        sample('clash2', 0.52, 0.78, -0.18)
        sample('boom', 0.43, 0.85, 0)
        sample('clash1', 0.33, 1.25, 0.31, lift * 0.42)
        sweep(105, 3200, lift * 0.93, 0.43, 0, 0, lift * 0.79, 1.4)
        for (const [i, n] of motifs[0].entries())
          tone(hz(n), lift * 0.44, 0.085, 'triangle', lift * i * 0.15, hz(n), 0.035)
      } else if (phase === 'launch') {
        sample('swing2', 1.04, fast ? 1 : 0.67, -0.41)
        sample('swing1', 0.72, 0.88, 0.36, flight * speed * 0.00034)
      } else if (phase === 'impact') {
        // Steel cuts through small speakers. Center the low end, spread the aftershocks.
        sample('clash1', 0.88, 0.71, pan * 0.65)
        sample('sunburst', 1.18, fast ? 1.15 : 0.93, pan * 0.23)
        sample('boom', 1.04, 0.68, 0, 0.034)
        sample('crack', 0.63, 0.82, -0.58, 0.112 * speed)
        sample('blast', 0.69, 0.76, 0.51, 0.235 * speed)
        sample('clash2', 0.25, 1.3, -0.35, 0.35 * speed)
      }
      return
    }
    if (id === 42) {
      const duration = (Ultimate.profile(id).flight * (fast ? 0.55 : 1)) / 1000
      if (phase === 'launch') {
        Ultimate.volley.forEach((f, i) =>
          bowSnap(
            f * duration,
            [0.83, 1.07, 0.94, 1.16, 1.03, 1.21, 0.78][i],
            (i - 3) * 0.18,
            i === 6 ? 1.2 : 1,
          ),
        )
        for (let j = 0; j < 6; j++)
          sample('pass', 0.34, 1 + j * 0.068, Math.sin(j * 4) * 0.8, (0.64 + j * 0.055) * duration)
        return
      }
      if (phase === 'charge') sample('draw', 0.72, 0.72)
      if (phase === 'impact') return // The hit callback owns the blast.
    }
    if (id === 43 && phase === 'impact') return // Dedicated finisher in impact().
    if (id === 43 && phase === 'launch') {
      const duration = Ultimate.profile(id).flight * (fast ? .55 : 1) / 1000
      const pitches = [1.19, 1.43, 1.27, 1.55, 1.34, 1.62, 1.48]
      Ultimate.cuts.forEach((beat, i) => {
        const pan = i % 2 ? -.46 : .46
        const at = duration * beat
        const speed = pitches[i] * (fast ? 1.33 : 1)
        // Align the blade's leading edge and the short cutting transient.
        sample('eclipseAir', .92, speed, -pan, at - .063 / speed)
        sample('eclipseCut', .79, speed * 1.1, pan, at - .018 / speed)
      })
      sample('swing2', .65, .89, 0, duration * .91)
      return
    }
    if (phase === 'launch' && [45, 50].includes(id)) blade(true)
    if (id === 50) {
      const speed = fast ? 0.55 : 1
      if (phase === 'charge') {
        // Cathedral fifths, bronze partials, then a breath before the blade drops.
        for (const [i, n] of [26, 33, 38, 41, 45].entries())
          tone(hz(n), 1.63 * speed, 0.125, 'triangle', i * 0.052 * speed, hz(n) * 0.97, 0.23 * speed)
        for (const t of [0, 0.67, 1.2])
          for (const ratio of [1, 2.04, 3.13, 5.42])
            tone(146.83 * ratio, 0.95 * speed, 0.085 / ratio, 'sine', t * speed)
        sweep(65, 3500, 1.78 * speed, 0.43, 0, 0, 1.48 * speed, 2)
      } else if (phase === 'launch') {
        for (const p of [-1, 1]) sweep(6800, 75, 0.48 * speed, 0.8, p * 0.85, 0, 0.06, 1.5)
        tone(660, 0.46 * speed, 0.17, 'triangle', 0, 49)
      } else {
        tone(172, 1.65 * speed, 0.45, 'sine', 0, 32, 0.004)
        tone(74, 1.9 * speed, 0.21, 'triangle', 0.06, 46)
        sweep(2000, 48, 1.4 * speed, 0.88, pan)
        for (let j = 0; j < 9; j++)
          sweep(4900 - j * 420, 92, 0.51 * speed, 0.46, Math.cos(j * 3) * 0.87, j * 0.081 * speed)
        for (const n of [38, 45, 50, 53]) tone(hz(n), 1.6 * speed, 0.09, 'triangle', 0.22 * speed)
      }
      return
    }
    if (id === 56) {
      const s = fast ? 0.55 : 1, { wind, flight } = Ultimate.profile(id)
      if (phase === 'charge') {
        // A bell over still water, then the blade leaving its scabbard a finger at a time.
        for (const [i, n] of [45, 52, 57, 64].entries()) tone(hz(n), 1.5 * s, 0.09, 'sine', i * 0.24 * s, hz(n), 0.02)
        for (const [i, r] of [1, 2.76, 5.4].entries()) tone(440 * r, 1.4 * s, 0.05 / (i + 1), 'sine', 0.05, 440 * r, 0.003)
        sweep(2600, 7400, 0.8 * s, 0.16, -0.2, (wind / 1000 - 0.85) * s, 0.5 * s, 4)
      } else if (phase === 'launch') {
        sample('eclipseAir', 0.95, 1.1, -0.3)
        sweep(12000, 1600, (flight / 1000) * 1.3 * s, 0.6, 0.3, 0, 0.004, 2.6)
      } else {
        sample('eclipseCut', 1.05, 0.72, pan * 0.4)
        sample('boom', 0.95, 0.56, 0, 0.05)
        for (let i = 0; i < 3; i++) sample('eclipseCut', 0.5, 1.2 + i * 0.16, i % 2 ? 0.5 : -0.5, (0.11 + i * 0.15) * s)
        for (const [i, r] of [1, 1.5, 2.25, 3.37].entries()) tone(523 * r, 1.9 * s, 0.06 / (i + 1), 'sine', 0.06, 521 * r, 0.003)
        sample('clash2', 0.36, 1.9, 0, 0.95 * s)
      }
      return
    }
    const notes = motifs[id - 40],
      s = fast ? 0.55 : 1
    setPieceSound(id, phase, s, pan)
    if (phase === 'charge') {
      const duration = (Ultimate.profile(id).wind * s) / 1000
      sweep(180, 3600, duration, 0.26, pan, 0, duration * 0.7, 2)
      notes.forEach((n, i) => tone(hz(n), 0.84 * s, 0.105, 'triangle', i * duration * 0.19, hz(n), 0.025))
      if (id === 48)
        for (let i = 0; i < 7; i++)
          sweep(5800, 1100, 0.064, 0.32, i % 2 ? 0.45 : -0.45, i * 0.15 * s, 0.002, 4)
    } else if (phase === 'launch') {
      if (id === 41) {
        sweep(260, 2300, 0.91 * s, 0.56, -0.38, 0, 0.53 * s, 0.55)
        sweep(1100, 115, 1.17 * s, 0.52, 0.42, 0.32 * s, 0.29 * s, 0.62)
      }
      const f = hz(notes[3])
      tone(f, 0.44 * s, 0.095, 'triangle', 0, f * (id === 48 ? 0.25 : 1.5), 0.018)
      sweep(4200, 115, 0.4 * s, 0.45, -pan, 0, 0.025)
    } else {
      if (id === 45 || id === 47) {
        for (let i = 0; i < 5; i++) sweep(1150, 48, 0.54, 0.42, Math.sin(i * 3) * 0.7, i * 0.069 * s, 0.004)
        tone(118, 1.15, 0.24, 'sine', 0, 33, 0.006)
      } else if (id === 41 || id === 49) {
        sweep(2800, 120, 1.35, 0.57, pan, 0, 0.11, 1.7)
        tone(170, 0.95, 0.16, 'triangle', 0, 59, 0.045)
      } else {
        notes.forEach((n, i) => tone(hz(n + 12), 1.42 * s, 0.076, 'sine', i * 0.055 * s, hz(n + 12), 0.004))
      }
    }
  }
  function rune(resource) {
    if (!enabled || !ctx) return
    if (resource === 'life') {
      // Warm rising triad, settling into a soft low pulse on contact.
      sweep(340, 1500, 0.62, 0.09, -0.15, 0, 0.32)
      for (const [i, f] of [261.63, 329.63, 392, 523.25].entries())
        tone(f * 0.97, 0.85, 0.115, 'sine', i * 0.16, f, 0.078)
      tone(130.81, 0.72, 0.2, 'sine', 0.54, 196, 0.046)
    } else {
      // Short glass partials converge into a high bell.
      sweep(4700, 900, 0.54, 0.055, 0.2, 0, 0.21, 2)
      for (const [i, f] of [1174.66, 880, 1318.51, 1760, 1567.98].entries()) {
        tone(f, 0.56, 0.084, 'sine', 0.11 * i, f, 0.006)
        tone(f * 2.71, 0.19, 0.017, 'sine', 0.11 * i, f * 2.7, 0.004)
      }
      tone(587.33, 0.86, 0.13, 'sine', 0.54, 588, 0.012)
    }
  }
  return {
    rune,
    critical,
    twinSwing,
    ultimate,
    prepare,
    impact,
    unlock,
    play,
    toggle(v) {
      enabled = v
      if (typeof Soundtrack !== 'undefined') Soundtrack.mute(!v)
      if (v && ctx) unlock()
      if (ctx) master.gain.value = v ? level : 0
    },
    // How loud the effects are, 0 to 1. The limiter after it keeps the top of the range from clipping.
    volume(v) {
      if (v == null) return level
      level = Math.max(0, Math.min(1, v))
      if (ctx && enabled) master.gain.value = level
    },
  }
})()
