// Short dialogue before and after each chapter, plus one-time talks between pairs in the party.
const Scenes = (() => {
  // [speaker, English, Thai]. Speakers use the cast index; 'veyron' shares Azhar's portrait.
  const intro = [
    [
      [1, 'The river is climbing into the sky. Water does not do that unless something is pulling.', 'แม่น้ำกำลังไหลขึ้นฟ้า น้ำไม่ทำแบบนี้ ถ้าไม่มีอะไรดึงมันอยู่'],
      [2, 'And three of us just happened to hear it calling. I hate coincidences.', 'แล้วเราสามคนก็บังเอิญได้ยินมันเรียกพร้อมกัน ฉันเกลียดเรื่องบังเอิญ'],
      [0, 'Those guards are standing in the current. Lyra, can you use that?', 'ทหารพวกนั้นยืนอยู่ในลำน้ำ ไลรา เธอใช้ประโยชน์จากมันได้ไหม'],
      [1, 'One spark is enough. Push the rest over the edge.', 'ประกายเดียวก็พอ ที่เหลือก็ผลักลงเหวไปเลย'],
    ],
    [
      [1, 'That is my sea up there. I learned to swim in it.', 'นั่นทะเลบ้านฉัน ฉันหัดว่ายน้ำที่นั่น'],
      [0, 'Then we bring it home. Two crystals hold it. We break both.', 'งั้นเราจะพามันกลับบ้าน ผลึกสองก้อนตรึงมันไว้ ทำลายให้หมด'],
      [2, 'More of them are coming up the road. We should not linger.', 'พวกมันกำลังตามมาอีก อย่าอยู่นานดีกว่า'],
    ],
    [
      [5, 'You carried my voice up all these stairs. Did you never wonder whose it was?', 'พวกเจ้าพาเสียงของข้าเดินขึ้นบันไดมาจนถึงนี่ ไม่เคยสงสัยเลยหรือว่าเป็นเสียงใคร'],
      [0, '“Give me back my sky.” It was you.', '“คืนท้องฟ้าให้ข้า” ที่แท้ก็คือเจ้า'],
      [5, 'It was promised to me. A king without a crown still keeps his promises.', 'มันถูกสัญญาไว้กับข้า ราชาไร้มงกุฎก็ยังรักษาสัญญา'],
    ],
    [
      [2, 'There are families in the pass. Old people, carts, a goat.', 'ในช่องเขามีครอบครัวอยู่ คนแก่ เกวียน แล้วก็แพะตัวหนึ่ง'],
      [0, 'How long do they need?', 'พวกเขาต้องใช้เวลาเท่าไร'],
      [2, 'Longer than we have. Six rounds, if the goat cooperates.', 'นานกว่าที่เรามี หกเทิร์น ถ้าแพะยอมให้ความร่วมมือ'],
      [0, 'Then nobody gets past us for six.', 'งั้นหกเทิร์นนี้ จะไม่มีใครผ่านเราไปได้'],
    ],
    [
      [1, 'Listen. The bells are breathing. The tide will rise, then drain, then rise again.', 'ฟังสิ ระฆังกำลังหายใจ น้ำจะขึ้น แล้วลด แล้วก็ขึ้นอีก'],
      [2, 'So stay dry, or make sure they are the ones standing in it.', 'ถ้าอย่างนั้นก็อย่าเปียก หรือไม่ก็ทำให้พวกมันเป็นฝ่ายยืนในน้ำ'],
      [1, 'Now you are thinking like a sailor.', 'เริ่มคิดเหมือนคนเรือแล้วนะ'],
    ],
    [
      ['veyron', 'Azhar was only the hand. I am the hunger that moved it.', 'อาซาร์เป็นแค่มือ ข้าคือความหิวที่ขยับมือนั้น'],
      [2, 'The floor is cracking under us.', 'พื้นใต้เท้าเรากำลังร้าว'],
      ['veyron', 'The citadel feeds me too. Stand still, and it will feed me you.', 'ป้อมนี้ก็เป็นอาหารของข้า ยืนนิ่ง ๆ สิ แล้วมันจะป้อนพวกเจ้าให้ข้า'],
      [0, 'Keep moving. Break his guard, and end this night.', 'อย่าหยุดเดิน ทำให้มันเสียหลัก แล้วจบคืนนี้กัน'],
    ],
  ]
  const outro = [
    [
      [2, 'One of them said a name before he fell. Azhar.', 'มีคนหนึ่งพูดชื่อออกมาก่อนล้ม อาซาร์'],
      [0, 'Then that is where the water is going.', 'งั้นสายน้ำก็กำลังไหลไปที่นั่น'],
    ],
    [
      [1, 'Did you hear that? Waves. Real ones.', 'ได้ยินไหม เสียงคลื่น คลื่นจริง ๆ'],
      [0, 'Go and look. We will wait for you.', 'ไปดูเถอะ พวกเราจะรอ'],
    ],
    [
      [5, 'You think the throne was empty. It was only... being kept warm.', 'พวกเจ้าคิดว่าบัลลังก์ว่างเปล่า มันแค่... มีคนให้ข้าอุ่นรอไว้'],
      [2, 'His crown is missing a link. Someone took it.', 'มงกุฎของเขาขาดไปข้อหนึ่ง มีคนเอามันไป'],
    ],
    [
      [2, 'Everyone is through. Even the goat.', 'ผ่านไปได้ครบทุกคน แม้แต่แพะ'],
      [0, 'You counted.', 'นายนับด้วยเหรอ'],
      [2, 'I always count.', 'ฉันนับเสมอ'],
    ],
    [
      [1, 'The bells stopped. I can feel my own magic again.', 'ระฆังหยุดแล้ว ฉันรู้สึกถึงเวทของตัวเองอีกครั้ง'],
      [0, 'Rest tonight. Tomorrow we walk into the sun.', 'คืนนี้พักก่อน พรุ่งนี้เราจะเดินเข้าไปในดวงอาทิตย์'],
    ],
    [
      ['veyron', 'Without me... it will only be weather.', 'ถ้าไม่มีข้า... มันก็เป็นแค่ลมฟ้าอากาศ'],
      [1, 'Yes. That is all we ever wanted.', 'ใช่ เราต้องการแค่นั้นมาตลอด'],
      [2, 'It is raining. Downward.', 'ฝนตกแล้ว ตกลงพื้นด้วย'],
      [0, 'Then the sky is nobody’s. Let us go home.', 'งั้นท้องฟ้าก็ไม่ใช่ของใครอีกแล้ว กลับบ้านกันเถอะ'],
    ],
  ]
  const bonds = [
    [0, 8, [
      [8, 'You swing that sword like you are apologizing to it.', 'เธอเหวี่ยงดาบเหมือนกำลังขอโทษมันอยู่'],
      [0, 'And you swing that axe like it owes you money.', 'ส่วนนายเหวี่ยงขวานเหมือนมันติดเงินนายอยู่'],
      [8, 'Ha! It does.', 'ฮ่า! มันติดจริง ๆ'],
    ]],
    [1, 9, [
      [9, 'Your water, my winter. Shall we?', 'น้ำของเธอ ฤดูหนาวของฉัน ลองกันไหม'],
      [1, 'Leave me a little unfrozen this time.', 'คราวนี้เหลือที่ไม่แข็งไว้ให้ฉันบ้างนะ'],
    ]],
    [2, 6, [
      [6, 'I poison them. You light them. Simple.', 'ฉันวางพิษ นายจุดไฟ ง่าย ๆ'],
      [2, 'Tell me before you step out of the smoke, at least.', 'อย่างน้อยก็บอกกันก่อนจะโผล่ออกมาจากควัน'],
      [6, 'Where is the fun in that?', 'แบบนั้นจะสนุกตรงไหน'],
    ]],
    [7, 8, [
      [7, 'You are bleeding again.', 'เธอเลือดออกอีกแล้ว'],
      [8, 'I fight better this way.', 'แบบนี้ฉันสู้ได้ดีกว่า'],
      [7, 'Then fight slightly worse. For me.', 'งั้นสู้แย่ลงนิดหนึ่ง เพื่อฉัน'],
    ]],
    [10, 11, [
      [11, 'In an hour that bridge falls.', 'อีกหนึ่งชั่วโมงสะพานนั่นจะถล่ม'],
      [10, 'I built that bridge.', 'ฉันเป็นคนสร้างสะพานนั่น'],
      [11, 'Yes. I was trying to be kind.', 'ใช่ ฉันกำลังพยายามพูดให้นุ่มนวล'],
    ]],
    [7, 12, [
      [12, 'The spirits like you. They rarely like anyone.', 'พวกวิญญาณชอบเธอ พวกเขาแทบไม่ชอบใครเลย'],
      [7, 'I leave out honey for them.', 'ฉันวางน้ำผึ้งไว้ให้พวกเขา'],
      [12, '...So that is where the honey went.', '...ที่แท้น้ำผึ้งหายไปตรงนี้เอง'],
    ]],
    [0, 1, [
      [1, 'Do you ever get tired of standing in front?', 'เธอเคยเหนื่อยกับการยืนข้างหน้าบ้างไหม'],
      [0, 'Not while I know who is behind me.', 'ไม่เหนื่อย ตราบที่รู้ว่าใครอยู่ข้างหลัง'],
    ]],
  ]
  const bondKey = 'aetherfall.bonds'
  function bond(party) {
    const seen = read(bondKey) || []
    const i = bonds.findIndex(([a, b], i) => !seen.includes(i) && party.includes(a) && party.includes(b))
    if (i < 0) return null
    store(bondKey, [...seen, i])
    return bonds[i][2]
  }
  let current
  function draw() {
    if (!current) return
    const [who, en, th] = current.lines[current.i]
    const k = who === 'veyron' ? 5 : who
    current.box.innerHTML =
      '<img alt="" class="' + (k < 3 ? 'bust' : who === 'veyron' ? 'eater' : '') + (G.heroes.includes(k) ? '' : ' foe') +
      '" src="art/' + (k < 3 ? 'bust' : 'unit') + k + '.webp"><div class="speech"><strong>' +
      tr(who === 'veyron' ? 'Veyron' : G.cast[k][0]) + '</strong><p>' + L(en, th) + '</p><small>' +
      L('Tap or Space', 'แตะหรือกด Space') + ' · ' + (current.i + 1) + '/' + current.lines.length +
      '</small></div><button class="skipScene">' + L('Skip', 'ข้าม') + ' ›</button>'
    current.box.querySelector('.skipScene').onclick = (e) => {
      e.stopPropagation()
      close()
    }
  }
  function close() {
    if (!current) return
    const { box, resolve } = current
    current = null
    window.removeEventListener('keydown', keys, true)
    box.remove()
    resolve()
  }
  function advance() {
    if (++current.i >= current.lines.length) return close()
    AudioScene.play('tap')
    draw()
  }
  function keys(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.repeat) return
    if (e.key === 'Escape') close()
    else if (e.code === 'Space' || e.key === 'Enter') advance()
    else if (e.code === 'KeyL') {
      changeLanguage()
      draw()
    }
  }
  function play(lines) {
    if (!lines?.length || current || read('skyScenes') === false) return Promise.resolve()
    return new Promise((resolve) => {
      const box = document.createElement('div')
      box.id = 'scene'
      current = { lines, i: 0, box, resolve }
      box.onclick = advance
      window.addEventListener('keydown', keys, true)
      $('overlay').after(box)
      draw()
    })
  }
  return { play, intro, outro, bonds, bond }
})()
