// One streaming element for local files and HTTP. Never route file:// audio through a CORS-restricted media node.
const Soundtrack = (() => {
  const tracks = [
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
  let selected = Math.max(0, tracks.indexOf(prefs.file)),
    paused = !!prefs.paused,
    muted = false,
    started = false,
    failed = false
  const player = new Audio()
  player.loop = true
  player.preload = 'none'
  player.volume = Number.isFinite(prefs.volume) ? Math.max(0, Math.min(1, prefs.volume)) : 0.26
  const title = (i) =>
    tracks[i]
      .replace('.mp3', '')
      .replaceAll('_', ' ')
      .replace(/^Boss /, 'Boss · ')
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify({ file: tracks[selected], paused, volume: player.volume }))
    } catch {}
  }
  function load() {
    failed = false
    player.src = 'Music/' + encodeURIComponent(tracks[selected])
  }
  load()
  function sync() {
    if (!started || paused || muted || document.hidden) {
      player.pause()
      return
    }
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
  tracks.forEach((file, i) => {
    const b = document.createElement('button')
    b.innerHTML = '<span></span>' + title(i)
    b.onclick = () => {
      if (selected !== i || failed) {
        selected = i
        load()
      }
      paused = false
      save()
      unlock()
      labels()
    }
    get('tracks').append(b)
  })
  const slider = get('musicVolume')
  slider.value = Math.round(player.volume * 100)
  slider.oninput = () => {
    player.volume = Number(slider.value) / 100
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
  function labels() {
    const button = get('music')
    const name = L('Music', 'เพลง')
    button.textContent = '♫ ' + name
    button.title = name + ' · ' + title(selected) + ' (M)'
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
          : L('Repeat selected track', 'เล่นวนเพลงที่เลือก')
    Array.from(get('tracks').children).forEach((b, i) => {
      b.setAttribute('aria-pressed', i === selected)
      b.firstChild.textContent = i === selected ? '♫' : '0' + (i + 1)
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
      if (!started || (player.paused && !paused && !muted)) unlock()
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
  window.addEventListener('pagehide', () => player.pause())
  window.addEventListener('pageshow', sync)
  labels()
  return { unlock, mute, labels }
})()
