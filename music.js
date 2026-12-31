// One streaming element for local files and HTTP. Never route file:// audio through a CORS-restricted media node.
// iPhone and iPad ignore an element's volume, so there alone the song passes through a gain node.
const Soundtrack = (() => {
  // Every place in the game has its own song. The player can still pin one song for everywhere.
  const cues = {
    home: 'A_Map_of_the_Stolen_Sky.mp3',
    chapter1: 'Siege_of_the_Azure_Garden.mp3',
    chapter2: 'Iron_Against_The_Frost.mp3',
    chapter3: 'Thunder_Against_the_Flood.mp3',
    tower: 'The_Iron_Gambit.mp3',
    boss: 'Boss Crown_of_the_Broken_Spire.mp3',
    practice: 'Vanguard_at_the_Precipice.mp3',
    won: 'Flags_of_the_High_Valley.mp3',
    lost: 'Where_the_Banners_Fell.mp3',
  }
  const tracks = [
    ...['home', 'chapter1', 'chapter2', 'chapter3'].map((id) => cues[id]),
    'Vanguard_at_the_Precipice.mp3',
    'The_Iron_Gambit.mp3',
    'Against_the_Obsidian_Gate.mp3',
    'Boss Crown_of_the_Broken_Spire.mp3',
  ]
  const key = 'aetherfall.music'
  let prefs = {}
  try {
    prefs = JSON.parse(localStorage.getItem(key)) || {}
  } catch {}
  let selected = tracks.indexOf(prefs.pick),
    cue = 'home',
    ending = '',
    file = '',
    paused = !!prefs.paused,
    muted = false,
    started = false,
    failed = false
  const player = new Audio()
  player.preload = 'none'
  let level = Number.isFinite(prefs.volume) ? Math.max(0, Math.min(1, prefs.volume)) : 0.26
  const deaf =
    location.protocol.startsWith('http') &&
    !!window.AudioContext &&
    (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
  let ctx = null,
    gain = null
  function loud(v) {
    if (gain) gain.gain.value = v
    else player.volume = v
  }
  // Only after a touch, and only once the context really runs: a routed song is silent until then.
  function route() {
    if (!deaf) return
    if (!ctx) {
      try {
        // Keep the song audible with the ring switch off, as a plain element is.
        if (navigator.audioSession) navigator.audioSession.type = 'playback'
      } catch {}
      ctx = new AudioContext()
    }
    const attach = () => {
      if (gain || ctx.state !== 'running') return
      gain = ctx.createGain()
      ctx.createMediaElementSource(player).connect(gain).connect(ctx.destination)
      player.volume = 1
      loud(level)
    }
    if (ctx.state === 'running') attach()
    else ctx.resume().then(attach, () => {})
  }
  loud(level)
  const title = (name) =>
    name
      .replace('.mp3', '')
      .replaceAll('_', ' ')
      .replace(/^Boss /, 'Boss · ')
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify({ pick: tracks[selected] ?? null, paused, volume: level }))
    } catch {}
  }
  const wanted = () => (ending ? cues[ending] : tracks[selected] || cues[cue] || cues.home)
  // Remember the place in the song, so moving between pages does not start it over.
  const spot = 'aetherfall.music.spot'
  function load() {
    failed = false
    file = wanted()
    player.loop = ending !== 'won'
    player.src = 'Music/' + encodeURIComponent(file)
    try {
      const last = JSON.parse(sessionStorage.getItem(spot))
      sessionStorage.removeItem(spot)
      if (last?.file === file) player.addEventListener('loadedmetadata', () => (player.currentTime = last.time), { once: true })
    } catch {}
  }
  let fading = 0
  function change() {
    clearInterval(fading)
    loud(level)
    if (wanted() === file) return
    if (!started || player.paused) return load(), sync()
    // A short fade between songs.
    let step = 6
    fading = setInterval(() => {
      loud((level * --step) / 6)
      if (step) return
      clearInterval(fading)
      load()
      loud(level)
      sync()
      labels()
    }, 70)
  }
  // Called by each screen: where we are, or how the battle ended.
  function scene(name) {
    if (name === 'won' || name === 'lost') ending = name
    else {
      ending = ''
      cue = name
    }
    change()
    labels()
  }
  player.addEventListener('ended', () => {
    // The victory song plays once, then the chapter comes back.
    ending = ''
    load()
    sync()
    labels()
  })
  function sync() {
    if (!started || paused || muted || document.hidden) {
      player.pause()
      return
    }
    // iOS stops the context when the game goes to the background.
    if (ctx && ctx.state !== 'running') route()
    if (player.paused && !failed)
      player.play().catch((e) => {
        if (e.name !== 'AbortError') {
          failed = true
          labels()
        }
      })
  }
  function unlock() {
    started = true
    route()
    if (!player.error) failed = false
    sync()
  }
  function mute(value) {
    muted = value
    sync()
    labels()
  }
  const panel = document.createElement('dialog')
  panel.id = 'jukebox'
  panel.setAttribute('aria-labelledby', 'musicTitle')
  panel.innerHTML =
    '<button id="musicClose">×</button><h2 id="musicTitle"></h2><div id="tracks"></div><p id="musicState" role="status"></p><div class="mix"><button id="musicPause"></button><label for="musicVolume">♫</label><input id="musicVolume" type="range" min="0" max="100"></div>'
  document.body.append(panel)
  const get = (id) => document.getElementById(id)
  // The first button follows the scene; the rest pin one song.
  ;[-1, ...tracks.keys()].forEach((i) => {
    const b = document.createElement('button')
    b.innerHTML = '<span></span><em></em>'
    b.onclick = () => {
      selected = i
      if (failed) load()
      change()
      paused = false
      save()
      unlock()
      labels()
    }
    get('tracks').append(b)
  })
  const slider = get('musicVolume')
  slider.value = Math.round(level * 100)
  slider.oninput = () => volume(Number(slider.value) / 100)
  // Read or set how loud the songs are, 0 to 1. The jukebox and the battle's sound panel share it.
  function volume(v) {
    if (v == null) return level
    level = Math.max(0, Math.min(1, v))
    slider.value = Math.round(level * 100)
    loud(level)
    save()
  }
  get('musicPause').onclick = () => {
    paused = !paused
    save()
    unlock()
    labels()
  }
  get('musicClose').onclick = () => panel.close()
  panel.onclick = (e) => {
    if (e.target !== panel) return
    const r = panel.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close()
  }
  load()
  function labels() {
    const button = get('music')
    const name = L('Music', 'เพลง')
    button.textContent = '♫ ' + name
    button.title = name + ' · ' + title(file) + ' (M)'
    get('musicTitle').textContent = L('Soundtrack', 'เพลงประกอบ')
    get('musicClose').setAttribute('aria-label', L('Close', 'ปิด'))
    slider.setAttribute('aria-label', L('Music volume', 'ระดับเสียงเพลง'))
    get('musicPause').textContent = paused ? L('▶ Play', '▶ เล่นเพลง') : L('Ⅱ Pause', 'Ⅱ พักเพลง')
    get('musicState').textContent = muted
      ? L('Game muted · Enable sound to listen', 'ปิดเสียงเกมอยู่ · เปิดลำโพงในเกมเพื่อฟัง')
      : failed
        ? L('Select a track to retry', 'เลือกเพลงเพื่อลองอีกครั้ง')
        : paused
          ? L('Paused', 'พักเพลงอยู่')
          : L('Now playing · ', 'กำลังเล่น · ') + title(file)
    Array.from(get('tracks').children).forEach((b, at) => {
      const i = at - 1
      b.setAttribute('aria-pressed', i === selected)
      b.firstChild.textContent = i === selected ? '♫' : i < 0 ? '✦' : String(i + 1).padStart(2, '0')
      b.lastChild.textContent = i < 0 ? L('Follow the scene', 'ตามฉาก (อัตโนมัติ)') : title(tracks[i])
    })
  }
  function open() {
    unlock()
    labels()
    panel.showModal()
  }
  get('music').onclick = open
  // A touch click can supply the playback gesture where pointerdown cannot.
  window.addEventListener(
    'click',
    () => {
      if (!started || (player.paused && !paused && !muted) || (ctx && ctx.state !== 'running')) unlock()
    },
    true,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return
      if (e.code === 'KeyM') {
        e.preventDefault()
        if (!e.repeat) {
          unlock()
          panel.open ? panel.close() : open()
        }
      }
      if (panel.open || e.code === 'KeyM') e.stopImmediatePropagation()
    },
    true,
  )
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pagehide', () => {
    try {
      if (!ending && player.currentTime) sessionStorage.setItem(spot, JSON.stringify({ file, time: player.currentTime }))
    } catch {}
    player.pause()
  })
  window.addEventListener('pageshow', sync)
  labels()
  return { unlock, mute, labels, scene, volume }
})()
