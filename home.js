// Each starting chapter has its own journey. The first keeps the original campaign key.
const journeyKey = (n) => (n === 1 ? 'aetherfall.campaign.2' : 'aetherfall.journey.' + n)
function homeScreen() {
  $('game').hidden = true
  const root = document.createElement('main')
  root.id = 'home'
  document.body.append(root)
  const crest = document
    .querySelector('.crest')
    .outerHTML.replace(/<defs>[\s\S]*?<\/defs>/, '')
    .replaceAll('url(#gold)', '#f8dc9a')
  let campaign = location.hash === '#campaign'
  // Open the map on the first stage that is not cleared yet.
  // The active player's first stage still to be cleared.
  const frontier = () => Math.max(0, Game.maps.findIndex((_, j) => read('aetherfall.heroes.1.clear.' + j) !== true))
  let selected = frontier()
  function render() {
    document.documentElement.lang = Locale.code
    document.title = L('Aetherfall • The Stolen Sky', 'เอเธอร์ฟอลล์ • ท้องฟ้าที่ถูกขโมย')
    Soundtrack.scene(campaign ? 'chapter' + (Math.floor(selected / Game.CHAPTER) + 1) : 'home')
    const slots = Game.maps.map((_,i) => read(journeyKey(i+1))?.s)
    const last = read('aetherfall.last')
    const latest = slots[last - 1] ? last : slots.findIndex(Boolean) + 1
    const climb = read(journeyKey('tower'))?.s
    const status = (s) =>
      tr(Game.maps[s.level].name) +
      ' · ' +
      (s.result
        ? L('Result', 'ผลการต่อสู้')
        : s.deploying
          ? L('Deployment', 'จัดทีม')
          : L('Turn ', 'เทิร์น ') + s.turn)
    const homeButton = (id, title, detail) =>
      `<button id="${id}"><span>${title}</span><small>${detail}</small></button>`
    const hero = /^#hero-(\d+)$/.exec(location.hash)
    const players = location.hash === '#players'
    const install = location.hash === '#install'
    const updates = location.hash === '#updates'
    const shop = location.hash === '#shop'
    const stock=Heroes.bag()
    const pending=Game.heroes.filter(k=>Mastery.state(stock,k).free>0)
    const calendar=Mastery.calendar(stock)
    const hall = hero && Game.heroes.includes(Number(hero[1]))
    root.innerHTML =
      '<div class="homeSky"></div><div class="homeTools">' + Offline.chip() + Offline.fullButton() + '<button id="homeMusic">' +
      L('♫ Music', '♫ เพลง') +
      '</button><button id="homeLang">' +
      L('ไทย', 'EN') +
      '</button></div>' +
      (hall || players || install || updates || shop
        ? ''
        : campaign
          ? Story.render(selected, slots, status)
          : '<img class="homeHero" src="art/bust0.webp" alt=""><section class="homeMenu">' +
            crest +
            '<h1>Aetherfall</h1><div class="skyTitle">' +
            L('The Stolen Sky', 'ท้องฟ้าที่ถูกขโมย') +
            '</div>' +
            Profiles.chip() +
            '<div class="homeLinks">' +
            // One obvious way in: straight to the first stage for a new player, back to the battle for everyone else.
            (latest
              ? homeButton('resumeGame', L('Continue', 'เล่นต่อ'), status(slots[latest - 1]))
              : homeButton('startGame', L('Play', 'เริ่มเล่น'), L('Chapter ', 'บท ') + (Math.floor(frontier() / Game.CHAPTER) + 1) +
                  L(' · Stage ', ' · ด่าน ') + ((frontier() % Game.CHAPTER) + 1) + ' · ' + tr(Game.maps[frontier()].name))) +
            homeButton('campaignGame', L('Campaign', 'แคมเปญ'), calendar.done ? L('✓ Weekly wins ','✓ ชนะสัปดาห์นี้ ')+Math.min(calendar.days.length,3)+'/3'+L(' days',' วัน') : L('First win today +20 XP','ชนะครั้งแรกวันนี้ +20 XP')) +
            homeButton('towerGame', L('Endless Tower', 'หอคอยไร้ยอด'), climb && climb.result !== 'lost'
              ? L('Continue · Floor ', 'ปีนต่อ · ชั้น ') + climb.tower.floor
              : Heroes.towerBest() ? L('Best · Floor ', 'สถิติ · ชั้น ') + Heroes.towerBest() : L('Random floors · One life', 'สุ่มด่าน · พลาดแล้วเริ่มใหม่')) +
            homeButton('heroGame', L('Heroes', 'ฮีโร่'), pending.length ? '✦ '+L('Mastery ready · ','มีแต้มฝึกฝน · ')+pending.length+L(' heroes',' คน') : Heroes.spare(slots[latest - 1]?.party || [0, 1, 2]) ? '<img src="art/point.webp" alt="">' + Heroes.gem('weapon', 0) + ' ' + L('Rewards ready to spend', 'มีรางวัลรออัปสเตตัส') : L('Equipment & attributes', 'อุปกรณ์และค่าสถานะ')) +
            homeButton('shopGame', L('Shop', 'ร้านค้า'), Heroes.coin() + Heroes.bag().coins.toLocaleString() + L(' coins', ' เหรียญ')) +
            homeButton(
              'practiceGame',
              L('Practice', 'สนามทดลอง'),
              L('Unlimited MP · No cooldowns', 'มานาไม่จำกัด · ไม่มีคูลดาวน์'),
            ) +
            '</div>' + Changelog.button() + '</section>')
    if (!hall && !players && !install && !updates && !shop && !campaign && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const sky = root.querySelector('.homeSky')
      // Seed the field consistently across language switches.
      for (let i = 0; i < 46; i++) {
        const mote = document.createElement('i')
        mote.style.cssText = `left:${(i * 37) % 101}%;top:${(i * 67) % 103}%;animation-duration:${6 + (i % 9)}s;animation-delay:-${i * 1.71}s`
        sky.append(mote)
      }
    }
    $('homeLang').onclick = () => {
      Locale.toggle()
      render()
    }
    if ($('homeApp')) $('homeApp').onclick = () => (location.hash = 'install')
    if ($('homeFull')) $('homeFull').onclick = Offline.toggleFull
    $('homeMusic').onclick = () => $('music').click()
    const resume = (n) => {
      if (n !== 'tower') store('aetherfall.last', n)
      location.href = 'index.html?play=' + n
    }
    if (hall) return Heroes.render(root, Number(hero[1]), render)
    Heroes.clearTrial()
    if (players) return Profiles.render(root, render)
    if (install) return Offline.render(root)
    if (shop) return Shop.render(root, render)
    if (updates) return Changelog.render(root)
    if (!campaign) {
      $('homeVersion').onclick = () => (location.hash = 'updates')
      $('player').onclick = () => (location.hash = 'players')
      $('heroGame').onclick = () => pending.length ? Heroes.train(pending[0]) : (location.hash = 'hero-0')
      $('shopGame').onclick = () => Shop.open()
      $('campaignGame').onclick = () => {
        selected = frontier()
        location.hash = 'campaign'
      }
      $('practiceGame').onclick = enterLab
      $('towerGame').onclick = () => resume('tower')
      if (latest) $('resumeGame').onclick = () => resume(latest)
      else $('startGame').onclick = () => resume(frontier() + 1)
    } else {
      $('homeBack').onclick = () => {
        location.hash = 'home'
      }
      for (const b of root.querySelectorAll('[data-node]'))
        b.onclick = () => {
          selected = Number(b.dataset.node)-1
          render()
          root.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
        }
      for (const b of root.querySelectorAll('[data-chapter]'))
        b.onclick = () => {
          selected = Number(b.dataset.chapter) * Game.CHAPTER
          render()
          root.querySelector('.acts [aria-pressed="true"]').focus({ preventScroll: true })
        }
      for (const b of root.querySelectorAll('[data-resume]'))
        b.onclick = () => resume(Number(b.dataset.resume))
      for (const b of root.querySelectorAll('[data-stage]'))
        b.onclick = () => {
          const n = Number(b.dataset.stage)
          if (
            slots[n - 1] &&
            !confirm(L('Replace the saved journey that starts at ', 'แทนที่เซฟที่เริ่มจากด่าน ') + tr(Game.maps[n - 1].name) + '?')
          )
            return
          const state = { s: Game.deploy(Game.start(n - 1)), id: 0, history: [] }
          if (!store(journeyKey(n), state) && slots[n - 1]) {
            alert(L('Unable to replace the saved game.', 'ไม่สามารถบันทึกเกมใหม่ได้'))
            return
          }
          resume(n)
        }
    }
  }
  window.addEventListener('hashchange', () => {
    campaign = location.hash === '#campaign'
    render()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) render()
  })
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
    if (e.code === 'KeyL' && !e.repeat && !e.metaKey && !e.ctrlKey) $('homeLang').click()
    if (e.key === 'Escape' && location.hash === '#shop') { if (!document.querySelector('.till')) Shop.leave() }
    else if (e.key === 'Escape' && (campaign || ['#players', '#install', '#updates'].includes(location.hash) || location.hash.startsWith('#hero-'))) location.hash = 'home'
  })
  // With several players, ask who is here once per visit.
  if (!location.hash && Profiles.list().length > 1 && !sessionStorage.getItem('aetherfall.asked')) location.hash = 'players'
  sessionStorage.setItem('aetherfall.asked', '1')
  render()
}
