// Short dialogue before and after each chapter, plus one-time talks between pairs in the party.
const Scenes = (() => {
  // Shown once when the party falls: a broken sword in the ruins, ash falling, one line of hope.
  const last = [
    [(L) => L('The sky stays stolen tonight. But someone still remembers its color.', 'คืนนี้ท้องฟ้ายังคงถูกขโมยไป แต่ยังมีคนจำสีของมันได้')],
    [(L) => L('Snow covers their footprints. It cannot cover why they came.', 'หิมะกลบรอยเท้าของพวกเขา แต่กลบเหตุผลที่พวกเขามาไม่ได้')],
    [(L) => L('The water closes over their voices, and the thunder forgets their names. For now.', 'น้ำกลบเสียงของพวกเขา ฟ้าร้องก็ลืมชื่อของพวกเขา แค่ตอนนี้เท่านั้น')],
  ]
  function defeat(s) {
    if (typeof read === 'function' && read('skyScenes') === false) return Promise.resolve()
    return new Promise((done) => {
      const box = document.createElement('div')
      box.id = 'defeat'
      box.setAttribute('role', 'dialog')
      box.setAttribute('aria-label', L('Defeat', 'พ่ายแพ้'))
      box.innerHTML =
        '<div class="field ' + (s.tower ? '' : ['', 'winter', 'flood'][Math.floor(s.level / Game.CHAPTER)]) + '"></div><div class="veil"></div>' +
        '<div class="ash">' + Array.from({ length: 34 }, (_, i) =>
          '<i style="left:' + ((i * 37) % 101) + '%;--size:' + (2 + (i % 4) * 1.4) + 'px;--time:' + (6 + (i % 7)) + 's;--late:-' + ((i * 13) % 11) + 's;--drift:' + ((i % 5) - 2) * 5 + 'vw"></i>').join('') + '</div>' +
        '<section><h1>' + L('Defeat', 'พ่ายแพ้') + '</h1><p>' +
        (s.tower ? L('The tower has no top. Tonight, neither did their luck.', 'หอคอยนี้ไม่มียอด และคืนนี้โชคของพวกเขาก็มาไม่ถึงยอดเช่นกัน') : last[Math.floor(s.level / Game.CHAPTER)][0](L)) +
        '</p><button>' + L('Rise again', 'ลุกขึ้นอีกครั้ง') + '</button></section>'
      document.body.append(box)
      const leave = () => {
        if (box.classList.contains('gone')) return
        box.classList.add('gone')
        setTimeout(() => {
          box.remove()
          done()
        }, 450)
      }
      const button = box.querySelector('button')
      button.onclick = leave
      setTimeout(() => button.isConnected && button.focus({ preventScroll: true }), 2600)
    })
  }
  // [speaker, English, Thai]. Speakers use the cast index; 'veyron' shares Azhar's portrait.
  const bosses = { veyron: ['Veyron', 'eater'], hrimgar: ['Hrimgar', 'rime'], vorath: ['Vorath', 'gale'] }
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
    [
      [0, 'We gave the sky back. So why is it still snowing?', 'เราคืนท้องฟ้าไปแล้ว ทำไมหิมะยังตกอยู่'],
      [1, 'The sky came home. The seasons did not. Something up north is keeping them.', 'ท้องฟ้ากลับบ้านแล้ว แต่ฤดูกาลยังไม่กลับ มีบางอย่างทางเหนือเก็บมันไว้'],
      [2, 'See that shelf of snow over their heads? One arrow.', 'เห็นชะง่อนหิมะเหนือหัวพวกมันไหม ธนูดอกเดียวพอ'],
    ],
    [
      [2, 'When the wind stops, count to three. Then hold on to something.', 'พอลมหยุด ให้นับหนึ่งถึงสาม แล้วเกาะอะไรไว้ให้แน่น'],
      [0, 'Or stand behind me.', 'หรือไม่ก็ยืนหลังฉัน'],
      [1, 'I was going to do that anyway.', 'ฉันตั้งใจจะทำแบบนั้นอยู่แล้ว'],
    ],
    [
      [2, 'Sleds this time. And the goat again. I am sure it is the same goat.', 'คราวนี้เป็นเลื่อนหิมะ แล้วก็แพะตัวเดิม ฉันมั่นใจว่าตัวเดิม'],
      [0, 'Six rounds?', 'หกเทิร์นใช่ไหม'],
      [2, 'Six. And nobody sneeze. The mountain is listening.', 'หกเทิร์น แล้วอย่าให้ใครจาม ภูเขากำลังฟังอยู่'],
    ],
    [
      [1, 'It is asleep down there. The whole lake. I can hear it dreaming of rain.', 'มันหลับอยู่ข้างล่าง ทั้งทะเลสาบเลย ฉันได้ยินมันฝันถึงฝน'],
      [0, 'Two crystals. Same as before.', 'ผลึกสองก้อน เหมือนครั้งก่อน'],
      [1, 'Not the same. This time the floor slides.', 'ไม่เหมือน คราวนี้พื้นลื่นด้วย'],
    ],
    [
      [0, 'Spring, summer, autumn. He hung them on a wall.', 'ฤดูใบไม้ผลิ ฤดูร้อน ฤดูใบไม้ร่วง เขาเอามาแขวนไว้บนกำแพง'],
      [2, 'Some people collect plates.', 'บางคนก็สะสมจานนะ'],
      [1, 'Guards ahead. Wind behind. Snow above. Use all of it.', 'ข้างหน้ามีองครักษ์ ข้างหลังมีลม ข้างบนมีหิมะ ใช้ให้หมดทุกอย่าง'],
    ],
    [
      ['hrimgar', 'Everyone left when the cold came. I stayed. Why should I give it back?', 'พอความหนาวมา ทุกคนก็จากไป มีแต่ข้าที่อยู่ แล้วทำไมข้าต้องคืนมัน'],
      [1, 'Because nothing grows here. Not even you.', 'เพราะที่นี่ไม่มีอะไรเติบโต แม้แต่ตัวท่านเอง'],
      ['hrimgar', 'Then freeze with me, and stay.', 'งั้นก็แข็งไปพร้อมข้า แล้วอยู่ด้วยกันที่นี่'],
    ],
    [
      [1, 'A hundred winters of snow, melted in one night. It has to go somewhere.', 'หิมะร้อยฤดูหนาวละลายในคืนเดียว มันต้องไหลไปที่ไหนสักแห่ง'],
      [2, 'It went here. And the lightning is aiming.', 'มันไหลมาที่นี่ แล้วฟ้าก็กำลังเล็งอยู่ด้วย'],
      [0, 'It picks whoever stands tallest. Remember that.', 'มันเลือกคนที่ยืนสูงที่สุด จำไว้ให้ดี'],
    ],
    [
      [2, 'The dam has a hole in it.', 'เขื่อนมีรูอยู่'],
      [1, 'The hole has a dam in it.', 'ต้องเรียกว่ารูที่มีเขื่อนอยู่มากกว่า'],
      [0, 'Stay out of the river unless you want to see the bottom of the falls.', 'อย่าลงแม่น้ำ ถ้าไม่อยากเห็นก้นน้ำตก'],
    ],
    [
      [0, 'The ferries leave between thunderclaps. We hold until they are gone.', 'เรือออกได้เฉพาะช่วงที่ฟ้าไม่ร้อง เรายันไว้จนกว่าพวกเขาจะไปหมด'],
      [2, 'If I see that goat on a boat, I am retiring.', 'ถ้าฉันเห็นแพะตัวนั้นอยู่บนเรือ ฉันจะเลิกอาชีพนี้'],
      [1, 'Spread out. Water carries lightning to everyone in it.', 'กระจายตัวกัน น้ำพาสายฟ้าไปถึงทุกคนที่อยู่ในนั้น'],
    ],
    [
      [1, 'Bells again. But these ones ring to make the water climb.', 'ระฆังอีกแล้ว แต่คราวนี้มันดังเพื่อให้น้ำสูงขึ้น'],
      [0, 'How long do we have?', 'เรามีเวลาเท่าไร'],
      [1, 'Until the floor is gone.', 'จนกว่าพื้นจะหายไป'],
    ],
    [
      [2, 'Stairs in the sky. Wind on the left, lightning on the right. Who designs these places?', 'บันไดกลางฟ้า ซ้ายมีลม ขวามีสายฟ้า ใครเป็นคนออกแบบที่พวกนี้'],
      [0, 'Someone who does not want visitors.', 'คนที่ไม่อยากมีแขก'],
      [2, 'Then we are going to be terrible guests.', 'งั้นเราจะเป็นแขกที่แย่มาก'],
    ],
    [
      ['vorath', 'They used to kneel when I spoke. Now they carry umbrellas.', 'เมื่อก่อนพอข้าเอ่ยปาก ทุกคนก็คุกเข่า เดี๋ยวนี้พวกมันกางร่ม'],
      [1, 'Rain is not a punishment. You made it one.', 'ฝนไม่ใช่การลงโทษ ท่านต่างหากที่ทำให้มันเป็น'],
      ['vorath', 'Then drown, and be the last to remember my name.', 'งั้นก็จมลงไป แล้วเป็นคนสุดท้ายที่จำชื่อข้าได้'],
      [0, 'Keep off the peaks. Keep off the low ground. Go!', 'อย่าอยู่บนยอด อย่าอยู่ที่ต่ำ ลุยเลย!'],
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
    [
      [2, 'Tracks. All of them come from the north, and none go back.', 'รอยเท้า ทุกรอยมาจากทางเหนือ และไม่มีรอยไหนกลับไป'],
      [0, 'Then north it is.', 'งั้นเราไปทางเหนือ'],
    ],
    [
      [1, 'My hat is gone.', 'หมวกฉันปลิวไปแล้ว'],
      [2, 'Your hat is free now. Let it live.', 'หมวกเธอเป็นอิสระแล้ว ปล่อยมันไปเถอะ'],
    ],
    [
      [2, 'All the sleds are down. The goat was driving one.', 'เลื่อนลงไปครบแล้ว แพะเป็นคนขับคันหนึ่ง'],
      [0, 'It was not.', 'ไม่จริง'],
      [2, 'You were not looking.', 'เธอไม่ได้มองเองต่างหาก'],
    ],
    [
      [1, 'It is waking up. Hear that? The ice is singing.', 'มันกำลังตื่น ได้ยินไหม น้ำแข็งกำลังร้องเพลง'],
      [0, 'Then let us be on the shore before it finishes.', 'งั้นเรารีบขึ้นฝั่งก่อนเพลงจบดีกว่า'],
    ],
    [
      [0, 'The glass is warm. They are still alive in there.', 'กระจกอุ่น ฤดูกาลข้างในยังมีชีวิตอยู่'],
      [1, 'One door left.', 'เหลืออีกประตูเดียว'],
    ],
    [
      ['hrimgar', 'It is... dripping. I had forgotten that sound.', 'มัน... หยดลงมา ข้าลืมเสียงนั้นไปแล้ว'],
      [1, 'You can come and hear the rest of it.', 'ท่านมาฟังต่อด้วยกันก็ได้นะ'],
      [2, 'That is a lot of snow to melt at once. Is anyone else worried?', 'หิมะเยอะขนาดนี้ละลายพร้อมกัน มีใครกังวลเหมือนฉันไหม'],
    ],
    [
      [0, 'This is not only meltwater. Someone is driving the storm.', 'นี่ไม่ใช่แค่น้ำจากหิมะ มีใครบางคนคุมพายุอยู่'],
      [1, 'Upstream, then. As always.', 'งั้นก็ต้องทวนน้ำขึ้นไป เหมือนทุกที'],
    ],
    [
      [2, 'It held. Barely.', 'มันรับไหว แบบเฉียดฉิว'],
      [1, 'Rivers remember. This one will remember us kindly.', 'แม่น้ำมีความทรงจำ สายนี้จะจดจำเราในทางที่ดี'],
    ],
    [
      [0, 'Last ferry is away. Who was on it?', 'เรือลำสุดท้ายออกไปแล้ว มีใครอยู่บนนั้นบ้าง'],
      [2, 'I do not want to talk about it.', 'ฉันไม่อยากพูดถึงมัน'],
      [1, 'It waved.', 'มันโบกให้ด้วย'],
    ],
    [
      [1, 'Quiet. The water has nothing left to climb for.', 'เงียบแล้ว น้ำไม่มีเหตุผลให้ปีนขึ้นมาอีก'],
      [0, 'There is a stair above the clouds.', 'มีบันไดอยู่เหนือเมฆ'],
    ],
    [
      [2, 'I can see everything from here. Even home.', 'จากตรงนี้มองเห็นทุกอย่างเลย แม้แต่บ้าน'],
      [0, 'Then remember what it looks like. One more door.', 'งั้นจำภาพนี้ไว้ เหลืออีกประตูเดียว'],
    ],
    [
      ['vorath', 'Will they... still look up?', 'พวกเขา... จะยังเงยหน้ามองอยู่ไหม'],
      [1, 'Every time it rains.', 'ทุกครั้งที่ฝนตก'],
      [2, 'So. Spring, summer, autumn, winter. In that order?', 'สรุปว่า ใบไม้ผลิ ร้อน ใบไม้ร่วง หนาว เรียงแบบนี้ใช่ไหม'],
      [0, 'In whatever order they like. They are free.', 'เรียงยังไงก็ได้ตามใจพวกมัน พวกมันเป็นอิสระแล้ว'],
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
    const boss = bosses[who], k = boss ? 5 : who
    current.box.innerHTML =
      '<img alt="" class="' + (k < 3 ? 'bust' : boss ? boss[1] : '') + (G.heroes.includes(k) ? '' : ' foe') +
      '" src="art/' + (k < 3 ? 'bust' : 'unit') + k + '.webp"><div class="speech"><strong>' +
      tr(boss ? boss[0] : G.cast[k][0]) + '</strong><p>' + L(en, th) + '</p><small>' +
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
  return { defeat, play, intro, outro, bonds, bond }
})()
