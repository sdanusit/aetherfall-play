// Keep rule identifiers and saves language-neutral. Translate only when presenting a value.
const Locale = (() => {
  const key = 'aetherfall.language'
  let code = 'th'
  try {
    if (localStorage.getItem(key) === 'en') code = 'en'
  } catch {}
  const choose = (en, th) => (code === 'th' ? th : en)
  function toggle() {
    code = choose('th', 'en')
    try {
      localStorage.setItem(key, code)
    } catch {}
  }
  const names = new Map([
    ['Aetherfall', 'เอเธอร์ฟอลล์'],
    ['Rift Sniper', 'พลซุ่มยิงรอยแยก'],
    ['Duskfang','เขี้ยวสนธยา'],
    ['Frostbinder','แม่มดพันธนาการ'],
    ['Cinder Goblin','ก็อบลินเพลิง'],
    ['Pack Hunter','นักล่าฝูงหมาป่า'],
    ['Ice Witch','แม่มดน้ำแข็ง'],
    ['Bombardier','นักระเบิด'],
    ['Iron Sentinel', 'ผู้พิทักษ์เหล็ก'],
    ['Mana Reaper', 'นักสูบเวท'],
    ['Veyron', 'เวย์รอน'],
    ['Sun Eater', 'ผู้กลืนตะวัน'],
    ['Reaver', 'นักรบคลั่ง'],
    ['Snow Howler', 'นักล่าหิมะ'],
    ['Snow Hunter', 'นักล่าหิมะ'],
    ['Stormcaller', 'แม่มดพายุ'],
    ['Stonehorn', 'เขาศิลา'],
    ['Charging Brute', 'นักพุ่งชน'],
    ['Mire Shaman', 'หมอผีบึง'],
    ['Swamp Healer', 'ผู้รักษา'],
    ['Storm Witch', 'แม่มดพายุ'],
    ['Hrimgar', 'ฮริมการ์'],
    ['Winter King', 'ราชาเหมันต์'],
    ['Vorath', 'วอราธ'],
    ['Tempest King', 'ราชาวายุ'],
    ['BREAK', 'เสียหลัก'],
    ['Poison', 'พิษ'],
    ['ABLAZE', 'ไฟลุก'],
  ])
  function group(keys, th) {
    const values = th.split('|')
    if (keys.length !== values.length) throw Error('Missing translation for ' + keys[values.length])
    keys.forEach((key, i) => names.set(key, values[i]))
  }
  group(
    Game.cast.map((v) => v[0]),
    'เซเรน|ไลรา|เคล|ฮอลโลว์|เวสเปอร์|อาซาร์|นิกซ์|ออเรเลีย|แร็กนาร์|เอโลเวน|แมกนัส|เซลีน|โอไรออน|ไวร์ม|อิกนิส|ฮายาเตะ',
  )
  group(
    Game.cast.map((v) => v[1]),
    'อัศวินรุ่งอรุณ|จอมเวทวารี|พลธนูเพลิง|องครักษ์เถ้าถ่าน|แม่มดรอยแยก|ราชาไร้มงกุฎ|นักฆ่าเงา|นักบวชแห่งฟ้า|นักรบคลั่งโลหิต|แม่มดเหมันต์|สถาปนิกปฐพี|จอมเวทกาลเวลา|ผู้อัญเชิญวิญญาณ|วิญญาณโบราณ|จอมเวทเปลวเพลิง|โรนินดาบจันทร์',
  )
  group(['Phoenix', 'Leviathan', 'Fenrir', 'Titan', 'Sylvan'], 'ฟีนิกซ์|เลวีอาธาน|เฟนริร์|ไททัน|ซิลแวน')
  group(
    ['Bound', 'Guard', 'STOP', 'SILENCE', 'EXPOSED', 'Miss', 'Blocked', 'PLAN', 'Rift seal'],
    'ถูกตรึง|ตั้งรับ|หยุดเวลา|ปิดผนึก|เปิดช่อง|พลาด|ถูกขวาง|จุดทดลอง|ตรารอยแยก',
  )
  group(
    Game.skills.filter(Boolean).map((v) => v.name),
    'เดิน|ฟันดาบ|ผลัก|ดาบอรุณ|สายฟ้า|น้ำขึ้น|พับมิติ|ฟื้นฟู|ธนูไฟ|หนามพันธนาการ|ดาวตก|ตั้งรับ|เขี้ยวคู่|หายตัว|ก้าวเงา|แสงสุริยัน|พรเยียวยา|มอบมานา|ผ่าศึก|สัญญาเลือด|พายุหมุน|หอกน้ำแข็ง|ตรึงเหมันต์|กำแพงน้ำแข็ง|ทุบ|ยกพื้น|ธรณีพลิก|ศรกาลเวลา|หยุดเวลา|เล่นซ้ำ|แสงภูต|รากพันธนาการ|บ่อวิญญาณ|ลมหายใจ|ยามานา|ปีกสวรรค์|ลูกไฟ|มังกรเพลิง|พิพากษาสวรรค์|พิโรธสมุทร|พันตะวัน|ระบำคราส|ปาฏิหาริย์เอเดน|แร็กนาร็อก|เหมันต์นิรันดร์|ปฐมกาล|วินาทีที่สาบสูญ|ปลุกอสูรโบราณ|พายุฟีนิกซ์|จุดระเบิด|อิไอฟันฉับ|เคลือบจันทรา|ชักดาบวาบเดียว|จันทร์ร่วงผ่าฟ้า',
  )
  group(
    Game.props.filter(Boolean).map((v) => v[0]),
    'รูนชีวิต|พุ่มไม้|ผลึกรอยแยก|กำแพงน้ำแข็ง|ชะง่อนหิมะ|เขื่อนร้าว|ผลึกสายฟ้า|หินกลิ้ง',
  )
  group(
    Game.props.filter(Boolean).map((v) => v[2]),
    'ทั้งสองฝ่ายฟื้นพลังชีวิต 18 เมื่อยืนที่นี่ตอนเริ่มเทิร์น|ลดความเสียหายระยะไกลครึ่งหนึ่ง ธนูไฟและดาวตกทำให้ไฟลามได้แม้มีเพื่อนอยู่ในพุ่ม|ผลึกแต่ละก้อนลดความเสียหายตรงที่อาซาร์ได้รับครึ่งหนึ่ง ตราเวทและพื้นสนามทะลุเกราะนี้ได้|ขวางทางเดินและบังกระสุนทุกชนิดของทั้งสองฝ่าย ทำลายเพื่อเปิดทาง|โจมตีเพื่อให้หิมะถล่ม ทุกคนในแนวเสียอย่างน้อย 45 แล้วถูกดันไป 1 ช่อง|ฮีโร่โจมตีครบ 2 ครั้งแล้วเขื่อนจะแตก แรงแค่ไหนก็นับเป็น 1 ครั้ง น้ำจะท่วมที่ต่ำทั่วสนามและไม่ลดลง|โจมตีแล้วสายฟ้าระเบิดออก ทุกคนที่ยืนติดกันและทุกคนในน้ำที่ผลึกแตะอยู่เสียอย่างน้อย 45 พวกเราก็โดนด้วย|โจมตีแล้วหินจะกลิ้งตรงออกจากตัวผู้ตี ทุกคนในแนวเสียอย่างน้อย 45 ภูเขาและเนินหยุดหินได้ ถ้าเจอเหวหินจะถมเหวให้เดินผ่านได้',
  )
  group(
    Game.perks.map((v) => v[0]),
    'ย่างก้าววายุ|แสงค้างฟ้า|ไฟป่า|บ่อดวงดาว|ผลักดาวตก|ประสานใจ|กระแสใต้น้ำ|ดวงตานักฆ่า|เก็บเกี่ยววิญญาณ|อรุณครั้งที่สอง|บทโหมโรง|ป้อมปราการ|พิษช้า|บุตรแห่งฟ้า|ปรอทไว|ทลายเกราะ',
  )
  group(
    Game.perks.map((v) => v[1]),
    'เดินเพิ่ม 1 ช่องและข้ามน้ำโดยไม่เสียค่าเดินเพิ่ม|ตราเวททุกดวงจะฟื้นชีวิตให้ฝ่ายเรา|ไฟลามทำดาเมจ 48 แก่ศัตรูและไม่ทำร้ายฝ่ายเรา|ทุกคนฟื้นมานา 10 เมื่อต้นเทิร์น|ศัตรูที่ถูกผลักไปชนจะติดไฟ พื้นช่องนั้นเผา 22 นานสองเทิร์น|ฮีโร่ที่เข้ามาช่วยตีหรือหนีบตีแรงขึ้นสองเท่า|ศัตรูที่ยืนในน้ำรับดาเมจจากการโจมตีตรงเพิ่ม 10|โจมตีจากด้านหลังแรงขึ้น 12|ฮีโร่ที่ล้มศัตรูได้ฟื้นชีวิต 15 และมานา 15|ฮีโร่คนแรกที่ล้มในแต่ละด่านลุกขึ้นทันทีพร้อมชีวิตหนึ่งในสี่|ทุกคนเริ่มด่านด้วยเกจท่าไม้ตาย 40|ตั้งรับแล้วฟื้นชีวิต 20 ด้วย|พิษทำดาเมจ 14 ต่อเทิร์นแทน 6|โจมตีจากที่สูงแรงขึ้นอีก 10|สกิลพิเศษพร้อมใช้เร็วขึ้น 1 เทิร์น ไม่รวมท่าไม้ตาย|โจมตีเติมเกจเสียหลักของศัตรูเร็วขึ้น 50%',
  )
  group(
    Game.maps.map((v) => v.name),
    'ซากวิหารเสียดฟ้า|ทางน้ำแสงจันทร์|มงกุฎเถ้าถ่าน|ช่องเขาหนาม|วิหารวารีกระจก|ป้อมตะวันสุดท้าย|ประตูหิมะโปรย|ผาลมหอน|ช่องเขาหิมะถล่ม|ทะเลสาบกระจกน้ำแข็ง|โถงฤดูกาลที่หายไป|บัลลังก์ราชาเหมันต์|ทุ่งนาจมน้ำ|เขื่อนแตก|ทางข้ามสายฟ้า|ระฆังใต้น้ำ|ดวงตาพายุ|ป้อมวายุ',
  )
  group(
    Game.maps.map((v) => v.goal),
    'กำจัดศัตรูทั้งหมด|ทำลายผลึกรอยแยกทั้งสองก้อน|โค่นอาซาร์ ราชาไร้มงกุฎ|ยันไว้ให้ครบ 6 เทิร์น|ทำลายผลึกรอยแยกทั้งสองก้อน|โค่นเวย์รอน ผู้กลืนตะวัน|กำจัดศัตรูทั้งหมด|กำจัดศัตรูทั้งหมด|ยันไว้ให้ครบ 6 เทิร์น|ทำลายผลึกรอยแยกทั้งสองก้อน|กำจัดศัตรูทั้งหมด|โค่นฮริมการ์ ราชาเหมันต์|กำจัดศัตรูทั้งหมด|กำจัดศัตรูทั้งหมด|ยันไว้ให้ครบ 6 เทิร์น|ทำลายผลึกรอยแยกทั้งสองก้อน|กำจัดศัตรูทั้งหมด|โค่นวอราธ ราชาวายุ',
  )
  group(
    Game.maps.map((v) => v.story),
    'สายน้ำเริ่มไหลขึ้นฟ้า ณ ประตูพังทลายของวิหารเสียดฟ้า คนแปลกหน้าสามคนได้ยินเสียงเดียวกันจากสายน้ำ “คืนท้องฟ้าให้ข้า”|ผืนทะเลที่ถูกขโมยลอยอยู่เหนือทางส่งน้ำโบราณ ผลึกรอยแยกสองก้อนตรึงมันไว้ ทำลายผลึกแล้วสายน้ำจะพาเจ้าไปถึงบัลลังก์|อาซาร์กำลังล่ามดวงอาทิตย์ไว้กับบัลลังก์ว่างเปล่า ผลึกรอยแยกแต่ละก้อนลดความเสียหายตรงที่เขาได้รับครึ่งหนึ่ง จงทำลายผลึกหรือพลิกเวทของเขากลับไปโจมตี|โซ่ที่ขาดจากมงกุฎอาซาร์ทอดเข้าสู่หุบเหวสีเขียว ชาวบ้านกำลังหนีผ่านช่องเขาด้านหลังเรา ยันผู้พิทักษ์เหล็กไว้จนกว่าทุกคนจะผ่านไปได้|ระฆังผลึกสองใบเรียกทะเลกลับสู่ท้องฟ้า จงดับเสียงระฆังก่อนที่คลื่นจะกลืนเวทมนตร์จนหมด|ในเงาคราส เวย์รอนดูดพลังจากทุกบาดแผลเพื่อพันธนาการท้องฟ้า จงทำลายการป้องกันของเขาและยุติค่ำคืนอันยาวนาน|ท้องฟ้ากลับบ้านแล้ว แต่ฤดูกาลไม่ได้กลับมาด้วย หิมะตกที่ประตูทิศเหนือมาหนึ่งร้อยวัน และมีบางอย่างกำลังหอนอยู่ในนั้น|ทางเลียบผาเปิดโล่งรับลมเต็มที่ ทุกไม่กี่อึดใจ ลมจะพยายามเหวี่ยงทั้งโลกให้ตกขอบ|เลื่อนหิมะชุดสุดท้ายกำลังออกจากหุบเขา เหนือช่องเขามีหิมะสะสมมาร้อยปี รอเสียงดังเพียงครั้งเดียว|ผลึกสองก้อนหลับอยู่บนทะเลสาบและแช่มันให้แข็ง ใต้แผ่นน้ำแข็งนั้น ฤดูใบไม้ผลิกำลังเคาะเรียก|ฤดูใบไม้ผลิ ฤดูร้อน และฤดูใบไม้ร่วง ถูกแขวนไว้ในกระจกน้ำแข็ง องครักษ์ของราชาเหมันต์ยืนขวางประตูอยู่|ฮริมการ์ไม่ได้ขโมยฤดูหนาว เขาแค่อยู่ในนั้นคนเดียวนานเกินไปจนมันกลายเป็นอาณาจักร และตอนนี้เขาไม่ยอมให้มันจบ|หิมะร้อยฤดูหนาวละลายในคืนเดียว ไร่นากลายเป็นทะเลสาบ และก้อนเมฆกำลังเลือกเป้าหมาย|เขื่อนเก่าเคยกั้นแม่น้ำไว้ ตอนนี้มันกำลังกั้นมหาสมุทร และกำลังจะแพ้|เรือข้ามฟากออกได้เฉพาะช่วงที่ฟ้าไม่ร้อง ยันทางข้ามไว้ระหว่างที่ชาวบ้านขึ้นเรือ|ระฆังผลึกสองใบดังอยู่ใต้น้ำ ทุกครั้งที่ดัง น้ำก็สูงขึ้น ไปให้ถึงก่อนที่จะไม่มีพื้นให้ยืน|บันไดสู่ป้อมแขวนอยู่กลางอากาศ ด้านหนึ่งคือลม อีกด้านคือสายฟ้า และตรงกลางคือยอดฝีมือของวอราธ|วอราธจำได้ว่าครั้งหนึ่งผู้คนเคยบูชาพายุ เขาตั้งใจจะให้โลกจำเขาอีกครั้ง โดยใครก็ตามที่ยังเหลืออยู่เหนือน้ำ',
  )
  const routes = [
    'Smash the storm crystal while foes wade in the pond and the whole pond is shocked.',
    'One crystal hides behind the mountains, the other across the canal. Lure foes into the water, then smash a storm crystal.',
    'Two ways lead to the throne: the upper ridge and the lower pass. Send a boulder rolling down a line of foes.',
    'The mountains leave one way in. Plug the gap and send the boulders rolling back out.',
    'The crystals stand on islands. A Stormcaller shocks anyone who wades, so deal with her before you cross.',
    'The floor falls away behind you, so keep moving. Kill the shaman first or it will mend Veyron.',
    'The mountain wall has two gates. Let foes crowd into one, then bring the cornice down on them.',
    'Every third turn the wind blows toward the ravine. Shelter behind a mountain or an ally and keep foes at the edge.',
    'Foes come from both sides. Four cornices watch the two roads, so save them for a crowd.',
    'Shoves slide four tiles on ice. Aim foes at the holes, and mind the Stonehorn who will do the same to you.',
    'Four rooms, four seasons: brush that burns, water that shocks, ice that slides. Choose where to draw them in.',
    'A mountain bars the throne, so go round one side. Use the cornices before the boss reaches his third phase.',
    'Small ponds dot the fields. Lightning seeks the highest unit on each side, so step away and shock foes in the ponds.',
    'Two hits on the cracked dam flood the whole plain. Wait until the foes are out in the open.',
    'You fight on a causeway in the sea. Shove foes into the water and shock it all, but on even turns lightning seeks you too.',
    'The two bells stand at either end of a curved lake. The water rises every second turn, so choose which comes first.',
    'A mountain ringed by a ravine fills the middle: go above or below it. Every third turn the wind blows, so stay off the edge.',
    'A moat guards the stairs. Never wade while the Stormcaller lives. The lower road is longer but dry.',
  ]
  const tips = {
    0: 'เลือกช่องสีฟ้า เดินก่อนหรือหลังใช้สกิลก็ได้',
    1: 'ฟันเป้าหมายติดกัน {d} ฟื้นมานา 10',
    2: 'โจมตี {d} และผลัก 2 ช่อง ชนกันเสียเพิ่มคนละ 30 · ตกเหวล้มทันที',
    3: 'กระโดดลงช่องว่าง ทำดาเมจ {d} แก่ศัตรูและสิ่งของรอบจุดลง จากนั้นยกพื้นให้สูงขึ้น',
    4: 'โจมตี {d} ช็อตศัตรูอื่นในน้ำที่เชื่อมถึงกันอีกตัวละ {d} ฟื้นมานา 10',
    5: 'ท่วมพื้นที่รูปกากบาท ฟื้นชีวิตฝ่ายเรา {h} เชื่อมแอ่งน้ำเพื่อขยายระยะสายฟ้า',
    6: 'ย้ายตราเวทได้ 6 ช่อง หรือสลับตัวละครสองตัว เลือกตราหรือตัวละครก่อน',
    7: '',
    8: 'ยิง {d} ไฟลามในพุ่มและหนามที่เชื่อมกันทำดาเมจเพิ่ม 24 ต่อทุกคน ฟื้นมานา 10',
    9: 'กิ่งหนามรูปกากบาททำดาเมจ {d} ตรึงศัตรูและปิดการพรางตัว 1 เทิร์น เผาหนามได้ถึงเทิร์นถัดไป',
    10: 'วางตรารูปกากบาทที่โจมตีทุกฝ่าย {d} เมื่อจบเทิร์น จุดไฟในพุ่มไม้ได้ ใช้พับมิติย้ายตราได้',
    11: 'ลดความเสียหายที่ได้รับครึ่งหนึ่งจนถึงเทิร์นหน้า ฟื้นมานา 15% เลือกตัวเองเพื่อยืนยัน',
    14: 'Deal {d}. Gain another 22 damage on a rear strike.',
    15: 'Hide until next turn. Enemies cannot target you directly.',
    16: 'Dash to an empty tile and slash nearby foes for {d}. Rise one level, or fly higher.',
    17: 'Deal {d} with a beam of sunlight.',
    18: 'Heal {h} HP and cleanse negative effects.',
    19: 'Give an ally 30 MP and Guard.',
    20: 'Deal {d} plus 1 for every 4 HP lost.',
    21: 'Deal {d} and heal for the HP drained, up to 35.',
    22: 'Strike in a radius of 2 for {d}.',
    23: 'Deal {d} with a lance of ice.',
    24: 'Deal {d}, freeze water and bind foes around the target.',
    25: 'Raise three ice walls in a row you can turn. They stop every projectile, from either side. A foe in the way takes {d} and is shoved 1 tile.',
    26: 'Deal {d}.',
    27: 'Raise low ground, even under yourself or an ally, or bridge a ravine.',
    28: 'Deal {d} to a foe and sink high ground beneath the target by one level.',
    29: 'Deal {d} plus up to 10 MP drained. Silence enemy seals for one round.',
    30: 'Stop a foe for one round. Prevent movement, attacks and counters.',
    31: 'Restore movement and action to another ally who has already acted.',
    32: 'A forest spirit deals {d}.',
    33: 'Bind nearby foes and drain {d}. Heal 15 per foe.',
    34: 'Create a life rune. Either side restores 18 HP here at the start of each turn.',
    35: 'Breathe elemental magic. The effect depends on your spirit.',
    36: 'Recover 30% MP. Costs an action, once per hero per battle.',
    37: 'Give an ally two turns of flight. Cross gaps, obstacles and enemies. Ignore climb surcharges and fall damage.',
    38: 'Deal {d}. 12 more to a foe already ablaze.',
    39: 'A dragon of fire pierces every foe on 4 tiles in a straight line for {d}. Allies are safe. 12 more to foes already ablaze.',
    51: 'Deal {d} to foes within 2 tiles and set them ablaze at once, brand or not. The ground burns for 2 rounds, except under friends.',
    52: 'Needs a branded or burning foe. Branded: {d} and sets it ablaze. Ablaze: 20 more, puts the fire out and brands again. Sparks deal {b} to adjacent foes.',
    53: 'Draw, cut for {d} and sheathe again. Spends moonlight and all Focus for more damage.',
    54: 'Coat the sheathed blade in moonlight: the next sword skill deals 100% more. Lasts until a cut lands.',
    55: 'Dash 2–4 tiles in a straight line to an empty tile and cut every foe on the way for {d}. Spends moonlight and all Focus.',
    56: 'One draw splits a strip 4 tiles long and 3 wide for {d}. Spends moonlight and all Focus.',
    40: 'Strike a cross for {d}. Push foes out and raise the center.',
    41: 'Push foes within 2 tiles one step away from Lyra. Shock connected water for {d} and heal allies for {h}.',
    42: 'Choose 3 tiles. Deal {d} each, +10 per height level. Burn the ground for 2 rounds.',
    43: 'Pick a landing tile. Backstab up to 5 nearby enemies for {d} each without counters.',
    44: 'Revive at 50% HP or heal {h}. Cleanse and heal the area for 2 rounds.',
    45: 'Deal {d} plus missing HP. Smash obstacles and open a ravine. Take 50% more damage for one round.',
    46: 'Freeze all water. Stop foes in water for a round, deal {d} within 2 tiles and raise ice walls.',
    47: 'Pick 3 tiles. Pillars deal {d} to foes on and next to them, once each. Foes directly under a pillar are stunned for a turn.',
    48: 'Restore HP, positions and terrain within 2 tiles to the start of this turn. MP and actions stay spent.',
    49: 'Choose an empty tile. Summon a spirit for 3 rounds that strikes for {d}, a Phoenix for 20 more, based on the terrain or fire.',
  }
  names.set('Wings', 'ติดปีก')
  function term(value) {
    if (code === 'en') return value
    if (typeof value === 'string' && value.startsWith('Spirit · ')) return 'วิญญาณ · ' + term(value.slice(9))
    return names.get(value) ?? value
  }
  function element(id) {
    return {
      shatter: choose('Shatter', 'น้ำแข็งแตก'),
      combust: choose('Venom burst', 'พิษระเบิด'),
      mist: choose('Steam veil', 'หมอกไอน้ำ'),
      melt: choose('Melt', 'ละลาย'),
      frost: choose('Flash frost', 'เยือกแข็ง'),
      brand: choose('Flame brand', 'ตราเพลิง'),
      kindle: choose('Ablaze', 'ไฟลุก'),
      coat: choose('Moonlit blade', 'ดาบเคลือบจันทรา'),
      focus: choose('Focus', 'สมาธิ'),
      unsheathe: choose('Prepared draw', 'ชักดาบเต็มพลัง'),
      blast: choose('Detonate', 'จุดระเบิด'),
      shock: choose('Conduction', 'นำไฟฟ้า'),
      wildfire: choose('Wildfire', 'ไฟลาม'),
      bolt: choose('Lightning strike', 'ฟ้าผ่า'),
      rock: choose('Rockfall', 'หินถล่ม'),
      slide: choose('Avalanche', 'หิมะถล่ม'),
      burst: choose('Storm crystal bursts!', 'ผลึกสายฟ้าระเบิด!'),
      roll: choose('Rolling boulder!', 'หินกลิ้ง!'),
      slam: choose('Slammed into the mountain!', 'กระแทกภูเขา!'),
      gust: choose('Gale', 'ลมกระโชก'),
      crack: choose('The dam cracks · one more hit', 'เขื่อนร้าว · ตีอีกครั้งเดียวพัง'),
      surge: choose('The dam bursts!', 'เขื่อนแตก น้ำทะลัก!'),
    }[id]
  }
  // Whoever owns a skill, as they are before any upgrade.
  const owner = (i) => ({ k: Game.heroes.find((k) => Game.cast[k][4].includes(i)) ?? 7 })
  // Numbers in a tip come from the hero who would cast it.
  const fill = (text, i, u = owner(i)) => text.replace(/\{([dbh])\}/g, (_, part) => Game.formula(u, i, part).total)
  // How each number is made: a fixed amount plus a share of an attack attribute.
  function recipe(i, u = owner(i)) {
    const parts = Game.formulas[i] || {}
    return ['d', 'b', 'h'].filter((part) => parts[part]).map((part) => {
      const f = Game.formula(u, i, part)
      const name = { d: choose('Damage', 'ดาเมจ'), b: choose('Sparks', 'สะเก็ดไฟ'), h: choose('Healing', 'ฟื้นเลือด') }[part]
      const stat = f.stat === 'matk' ? choose('Magic attack', 'โจมตีเวท') : choose('Attack', 'โจมตีกายภาพ')
      // What the ronin has prepared multiplies the whole of his next draw.
      const more = Game.draws.includes(+i) ? Game.edge(u) : 0
      const sum = (f.fixed ? f.fixed + ' + ' : '') + stat + ' ' + f.value + ' × ' + f.times
      return { name, part, total: f.total + Math.round(f.total * more), text: more ? '(' + sum + ') × ' + (1 + more) : sum }
    })
  }
  const recipeHtml = (i, u) => recipe(i, u).map((r) =>
    '<div class="recipe ' + (r.part === 'h' ? 'mend' : '') + '"><span>' + r.name + '</span> ' + r.text + ' <em>= <b>' + r.total + '</b></em></div>').join('')
  function skillTip(i, u) {
    const hint = {
      1: choose('Ice shell: +30', 'เกราะน้ำแข็งแตก +30'),
      8: choose('Ignites poison, melts ice, steams water', 'จุดพิษ ละลายน้ำแข็ง สร้างหมอกบนน้ำ'),
      5: choose('Extinguishes fire into steam', 'ดับไฟเป็นหมอก'),
      23: choose('On water: ice + bind', 'ศัตรูในน้ำ: พื้นแข็ง + ตรึง'),
    }[i]
    return fill(baseTip(i), i, u) + (hint ? ' · ' + hint : '')
  }
  function baseTip(i) {
    const original = Game.skills[i].tip
    if ([14, 16, 43].includes(i))
      return (
        choose(tips[i], original) +
        choose(' · Poison: 6 damage at turn end ×2. Refreshes.', ' · พิษ 6 สิ้นเทิร์น ×2 รีเฟรชเวลา')
      )
    if (i < 14) return choose(original, tips[i])
    return choose(tips[i], original.replaceAll('HP', 'พลังชีวิต').replaceAll('MP', 'มานา'))
  }
  // Older campaigns also store the canonical English battle events.
  function event(line) {
    if (code === 'en') return line
    if (line === 'A seal will burst at the end of your turn.') return 'ตราเวทจะระเบิดเมื่อจบเทิร์นของคุณ'
    const formats = [
      [/^(.+) joined the battle\.$/, (who) => who + ' เข้าร่วมการต่อสู้'],
      [/^(.+) fell into the abyss\.$/, (who) => who + ' ตกเหว'],
      [/^Turn (\d+) began\.$/, (n) => 'เริ่มเทิร์นที่ ' + n],
      [/^(.+) appeared for three rounds\.$/, (who) => who + ' ปรากฏตัว 3 รอบ'],
      [/^(.+) recovered (\d+) HP\.$/, (who, n) => who + ' ฟื้นพลังชีวิต ' + n],
      [
        /^(.+) took (\d+) damage( and fell)?\.$/,
        (who, n, dead) => who + ' ได้รับความเสียหาย ' + n + (dead ? ' และล้มลง' : ''),
      ],
      [/^(.+) countered (.+)\.$/, (who, to) => who + ' สวนกลับ ' + to],
      [/^(.+) used (.+)\.$/, (who, what) => who + ' ใช้ ' + what],
      [/^(.+) attacked (.+)\.$/, (who, to) => who + ' โจมตี ' + to],
      [/^(.+) missed\.$/, (who) => who + ' โจมตีพลาด'],
      [/^(.+) erupted\.$/, (what) => what + ' ระเบิด'],
    ]
    for (const [pattern, format] of formats) {
      const match = pattern.exec(line)
      if (match) return format(...match.slice(1).map(term))
    }
    return term(line)
  }
  function elevation(h) {
    if (h === 2) return choose('Summit · Range +2 · Bow accuracy +20', 'ยอดเขา · ระยะยิง +2 · แม่นธนู +20')
    if (h === 1) return choose('Hill · Range +1 · Bow accuracy +10', 'เนินเขา · ระยะยิง +1 · แม่นธนู +10')
    return choose('Low ground', 'พื้นต่ำ')
  }
  return {
    elevation,
    choose,
    term,
    element,
    skillTip,
    recipe,
    recipeHtml,
    toggle,
    event,
    get code() {
      return code
    },
    route: (i) => choose(routes[i], Game.maps[i].tactic),
  }
})()
const L = Locale.choose,
  tr = Locale.term
