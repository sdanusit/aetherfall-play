// Version number and what changed, newest first. Add an entry at the top before every publish.
const Changelog = (() => {
  // [version, day, [[English, Thai], ...]]
  const releases = [
    ['1.30', '2027-01-02', [
      ['A guarding hero now stands inside a shining dome of light', 'ฮีโร่ที่ตั้งรับมีโดมแสงครอบตัว'],
      ['A turning golden ring shows when an ultimate is ready', 'มีวงแหวนทองหมุนรอบเท้าเมื่อท่าไม้ตายพร้อมใช้'],
      ['Spells fire a ray of light, and magic hits and healing call down a pillar of light', 'ร่ายเวทมีลำแสงพุ่งไปหาเป้า โดนเวทหรือฟื้นพลังมีเสาแสงส่องลงมา'],
    ]],
    ['1.29', '2027-01-01', [
      ['The shop can top up coins. This is a pretend purchase: no real money is charged and no details are asked for', 'ร้านค้าเติมเหรียญได้แล้ว เป็นการจำลองเท่านั้น ไม่มีการตัดเงินจริง และไม่ต้องกรอกข้อมูลใด ๆ'],
    ]],
    ['1.28', '2027-01-01', [
      ['Open Heroes → Mastery to explore three paths for each of 12 heroes. Plan at level 10 or reset points for free.', 'เปิด ฮีโร่ → ฝึกฝน เลือกได้ 3 สายเฉพาะตัวฮีโร่ทั้ง 12 คน ลองจัดที่เลเวล 10 หรือคืนแต้มฟรี'],
      ['Earn hero XP from victories, with daily and weekly bonuses. Swipe through the hero roster on mobile.', 'เก็บ XP จากชัยชนะ พร้อมโบนัสรายวันและรายสัปดาห์ บนมือถือเลื่อนแถบฮีโร่เพื่อเลือกตัวได้'],
    ]],
    ['1.27', '2026-12-31', [
      ['Battles stutter less when the turn changes, when a foe acts, and when a move is first shown', 'กระตุกน้อยลงตอนเปลี่ยนเทิร์น ตอนศัตรูลงมือ และตอนท่าใหม่โผล่ครั้งแรก'],
    ]],
    ['1.26', '2026-12-31', [
      ['Ignis’s Phoenix Storm is remade: the phoenix flies on its own wings, folds into a falling comet, strikes, and soars away', 'พายุฟีนิกซ์ของอิกนิสทำใหม่ ฟีนิกซ์กระพือปีกบินจริง หุบปีกพุ่งลงเป็นดาวหาง ตะครุบเป้า แล้วโผบินจากไป'],
      ['Phoenix Storm now leaves the ground burning for 2 rounds, except under your heroes', 'พายุฟีนิกซ์ทิ้งไฟลุกบนพื้น 2 รอบ ยกเว้นช่องที่ฮีโร่ของคุณยืน'],
      ['Ignis no longer runs: he turns into a fireball and lands in style', 'อิกนิสไม่วิ่งแล้ว แปลงเป็นลูกไฟพุ่งไป แล้วลงจอดแบบเท่ ๆ'],
      ['Aurelia now flies across the board, beating her wings, instead of running', 'ออเรเลียกระพือปีกบินไปบนสนามแทนการวิ่งแล้ว'],
      ['The fox raiders are a little smaller, so they no longer tower over their friends', 'ศัตรูจิ้งจอกตัวเล็กลงหน่อย ไม่ดูหัวโตกว่าเพื่อนแล้ว'],
    ]],
    ['1.25', '2026-12-31', [
      ['Set the loudness of effects and music apart during a battle: tap the speaker button, even on the foes’ turn', 'ปรับเสียงเอฟเฟกต์กับเสียงเพลงแยกกันได้ตอนเล่นในด่าน แตะปุ่มลำโพง ปรับได้แม้ในเทิร์นศัตรู'],
      ['Kael’s Thousand Suns is remade: seven arrows light a boiling sun, it caves in, bursts, and falls on the marked foes as burning rain', 'ท่าไม้ตายพันตะวันของเคลทำใหม่ ธนูเจ็ดดอกจุดดวงตะวันที่ผิวเดือดพล่าน ก่อนยุบตัว ระเบิด แล้วตกลงมาเป็นฝนไฟใส่ศัตรูที่เล็งไว้'],
      ['Burning ground now looks like real fire, with embers, smoke and scorched earth', 'ไฟไหม้พื้นดูเป็นไฟจริง มีประกายไฟ ควัน และพื้นไหม้เกรียม'],
      ['The music volume now works on iPad and iPhone', 'แถบปรับเสียงเพลงใช้ได้บน iPad และ iPhone แล้ว'],
    ]],
    ['1.24', '2026-12-31', [
      ['Battles run much more smoothly on iPad, above all on stages with a lot of water', 'เล่นในด่านลื่นขึ้นมากบน iPad โดยเฉพาะด่านที่มีน้ำเยอะ'],
      ['Foes no longer flash back to where they started when they finish walking', 'แก้ศัตรูวาปกลับไปจุดเริ่มต้นแวบหนึ่งตอนเดินถึงที่หมาย'],
    ]],
    ['1.23', '2026-12-31', [
      ['Every win now pays coins, on every stage and tower floor. First wins, bosses, Eclipse and new stars pay more', 'ชนะทุกครั้งได้เหรียญแล้ว ทั้งด่านเนื้อเรื่องและหอคอย ผ่านครั้งแรก ด่านบอส โหมดคราส และดาวใหม่จะได้มากขึ้น'],
      ['A new Shop on the home page sells enhancement stones. Better grades go on sale as you reach their chapter', 'มีร้านค้าที่หน้าแรก ซื้อหินตีบวกได้ หินเกรดสูงจะเริ่มขายเมื่อเล่นถึงบทนั้น'],
      ['Mystery chests: choose a hero, and the chest always holds a piece that hero does not have yet', 'หีบปริศนา เลือกฮีโร่แล้วเปิด จะได้ของที่ตัวนั้นยังไม่มีเสมอ'],
    ]],
    ['1.22', '2026-12-31', [
      ['New hero: Hayate, the Moonblade Ronin. His katana rests in its scabbard and is drawn only to cut', 'ฮีโร่ใหม่ ฮายาเตะ โรนินดาบจันทร์ ดาบอยู่ในฝักแนบตัว ชักออกมาเฉพาะตอนฟัน'],
      ['Prepare first, then strike: Moonlit Edge coats the blade so his next sword skill deals double, and each step of focus adds 25%, up to three', 'เตรียมก่อนแล้วค่อยฟัน เคลือบจันทราทำให้ท่าดาบครั้งต่อไปแรงขึ้นเท่าตัว และสมาธิเพิ่มให้อีกขั้นละ 25% สะสมได้ 3 ขั้น'],
      ['Flash Draw dashes through a line of foes, and his ultimate, Moonfall Severance, cuts the moon in two', 'ชักดาบวาบเดียวพุ่งฟันทุกตัวที่ขวางทาง ส่วนไม้ตายจันทร์ร่วงผ่าฟ้าฟันดวงจันทร์ขาดเป็นสองซีก'],
      ['Ignis has a new look: wild crimson hair, a long red scarf and twin furnace gauntlets', 'อิกนิสโฉมใหม่ ผมแดงเพลิง ผ้าพันคอแดงยาว และปลอกแขนเตาหลอมทั้งสองข้าง'],
    ]],
    ['1.21', '2026-12-30', [
      ['The victory screen has a new look: one framed plate per hero with even columns, the three stars under the title, and rewards in matching tiles', 'หน้าสรุปตอนชนะจัดใหม่ทั้งหน้า ฮีโร่แต่ละคนอยู่ในแผ่นกรอบทอง ช่องกว้างเท่ากัน ดาว 3 ดวงอยู่ใต้ชื่อ และรางวัลเรียงเป็นแผ่นเหมือนกัน'],
      ['Elowen’s Ice Wall now stops every projectile, from either side: arrows, bolts, beams and fireballs. Foes that shoot must walk round it or break it', 'กำแพงน้ำแข็งของเอโลเว่นบังกระสุนได้จริงแล้ว ทั้งธนู สายฟ้า ลำแสง และลูกไฟ ของทั้งสองฝ่าย ศัตรูที่ยิงไกลต้องเดินอ้อมหรือทำลายกำแพงก่อน'],
      ['Ice Wall can be turned with R or the Turn button, and can be raised right on top of foes: they take damage and are shoved one tile', 'หมุนแนวกำแพงได้ด้วยปุ่ม "หมุน" หรือ R และวางทับศัตรูได้ ตัวที่โดนจะเจ็บและถูกดันออก 1 ช่อง'],
      ['Every blow of Seren’s greatsword now shatters the ice on a foe for 30 extra damage, including Repulse, Dawnfall and her assists', 'ดาบใหญ่ของเซเรนฟันโดนน้ำแข็งที่เกาะศัตรูแล้วแตกกระจายทุกท่า ดาเมจเพิ่ม 30 รวมถึงท่าผลัก ดาบอรุณ และตอนช่วยตี'],
    ]],
    ['1.20', '2026-12-30', [
      ['Every pin on the story map shows how many of its three stars you have won', 'หมุดทุกด่านบนแผนที่เนื้อเรื่องบอกแล้วว่าได้กี่ดาวจาก 3 ดาว'],
      ['Thai text uses a new, clearer typeface', 'ตัวหนังสือไทยเปลี่ยนเป็นฟอนต์ใหม่ IBM Plex Sans Thai อ่านง่ายขึ้น'],
      ['Character details no longer cover the battlefield: heroes show at the bottom left and foes at the bottom right, as symbols. Point at a symbol, or tap it, to read more', 'สเตตัสตัวละครไม่บังฉากแล้ว ฮีโร่อยู่มุมซ้ายล่าง ศัตรูอยู่มุมขวาล่าง แสดงเป็นสัญลักษณ์ในกรอบเดียวกับชื่อและเลือด เอาเมาส์ชี้หรือแตะเพื่ออ่านรายละเอียด'],
      ['Stars you have already earned are marked Done beside their mission, both in battle and on the stage page', 'ดาวดวงไหนเคยทำได้แล้ว จะขึ้น "✓ สำเร็จแล้ว" ทางขวาของภารกิจนั้น ทั้งในฉากต่อสู้และหน้าเลือกด่าน'],
      ['Point the mouse at a character in the top bar and its portrait springs up larger', 'เอาเมาส์ชี้ตัวละครในแถบด้านบน รูปของตัวนั้นจะเด้งใหญ่ขึ้นมา'],
    ]],
    ['1.19', '2026-12-29', [
      ['Armor is now worn in pieces: shirt, trousers, gloves and shoes, plus a necklace and a ring. Armor pieces can each be enhanced', 'ชุดเกราะแยกเป็นชิ้นแล้ว มีเสื้อ กางเกง ถุงมือ รองเท้า เพิ่มสร้อยคอกับแหวน และตีบวกเกราะได้ทุกชิ้น'],
      ['The equipment page shows pictures of what you own. Pieces you have not found stay a surprise', 'หน้าอุปกรณ์โชว์รูปของที่มีจริง ชิ้นที่ยังไม่เจอจะไม่บอกว่าคืออะไร'],
      ['Every win now brings a piece of gear, two on the first win of a stage, and one more from a boss', 'ชนะทุกครั้งได้อุปกรณ์ 1 ชิ้น ผ่านด่านครั้งแรกได้ 2 ชิ้น ด่านบอสได้เพิ่มอีก 1'],
      ['What each of the three stars asks for is shown under the mission during battle, with live progress', 'ฉากต่อสู้บอกเงื่อนไข 3 ดาวใต้ภารกิจแล้ว พร้อมนับความคืบหน้าให้'],
      ['Armor you already had becomes its four pieces, and enhanced levels carry over', 'เกราะที่มีอยู่แล้วกลายเป็นครบทั้ง 4 ชิ้น และขั้นตีบวกยังอยู่'],
    ]],
    ['1.18', '2026-12-29', [
      ['A red arrow now points at every foe you can hit from where you stand, with your chance to hit above it', 'มีลูกศรแดงชี้บนหัวศัตรูทุกตัวที่โจมตีถึงจากจุดที่ยืน พร้อมเปอร์เซ็นต์โอกาสโดน'],
      ['Every attack and healing skill now shows its formula: a fixed amount plus your Attack or Magic attack times a multiplier. Ultimates gain the most, and healing grows with Magic attack', 'สกิลโจมตีและฟื้นเลือดทุกท่าแสดงสูตรแล้ว เป็นค่าคงที่บวกโจมตีกายภาพหรือโจมตีเวทคูณตัวคูณ ท่าไม้ตายได้ตัวคูณมากสุด และท่าฟื้นเลือดแรงขึ้นตามโจมตีเวท'],
      ['Blessings are now only in the Endless Tower. Winning a campaign stage leads straight to the next one', 'พรมีเฉพาะในหอคอยไร้ยอดแล้ว ชนะด่านแคมเปญแล้วไปด่านถัดไปได้เลย'],
    ]],
    ['1.17', '2026-12-29', [
      ['Fire on a foe standing in water now helps you: the steam blinds it for 25% lower hit chance until the turn ends, and no longer shields it', 'ยิงไฟใส่ศัตรูในน้ำมีประโยชน์แล้ว หมอกไอน้ำบังตาให้มันแม่นน้อยลง 25% จนจบเทิร์น และไม่ช่วยกำบังมันอีก'],
    ]],
    ['1.16', '2026-12-29', [
      ['All 18 stages are redrawn on a field a third larger, each with its own shape and its water in a different place', 'จัดสนามใหม่ทั้ง 18 ด่าน ใหญ่ขึ้นหนึ่งในสาม แต่ละด่านหน้าตาไม่ซ้ำกัน น้ำอยู่คนละที่'],
      ['Mountains nobody can enter. Shove a foe into one for heavy damage', 'มีภูเขาที่เดินเข้าไม่ได้ ผลักศัตรูไปกระแทกภูเขาจะเจ็บหนัก'],
      ['Storm crystals: break one and lightning runs through all the water it touches, friends included', 'ผลึกสายฟ้า ตีแตกแล้วไฟฟ้าวิ่งไปทั่วน้ำที่ติดกัน โดนทุกตัวในน้ำรวมทั้งพวกเรา'],
      ['Boulders: strike one and it rolls over everybody in its way', 'หินกลิ้ง ตีแล้วกลิ้งทับทุกคนที่ขวางทาง'],
      ['Two new foes: Stonehorn charges you into water, walls and ravines, and the Mire Shaman heals its friends', 'ศัตรูใหม่ 2 ตัว เขาศิลาพุ่งชนให้ตกน้ำ อัดภูเขา หรือตกเหว และหมอผีบึงรักษาพวกเดียวกัน'],
      ['Foes use crystals and boulders against you, step around danger, and some guard a post until you come close', 'ศัตรูใช้ผลึกกับหินเล่นงานเราได้ หลบจุดอันตราย และบางตัวเฝ้าจุดจนกว่าเราจะเข้าใกล้'],
      ['Kael’s arrows are now lances of light that burst on the target', 'ลูกธนูของเคลเป็นลำแสงพุ่งแรง แล้วระเบิดแสงใส่เป้าหมาย'],
      ['A battle left open on an old field starts again on the new one. Heroes, gear and cleared stages are kept', 'ด่านที่เล่นค้างบนสนามเก่าจะเริ่มใหม่ ส่วนฮีโร่ อุปกรณ์ และด่านที่ผ่านแล้วยังอยู่ครบ'],
    ]],
    ['1.15', '2026-12-29', [
      ['Enhance stones now come in four grades, with separate stones for weapons and armor. Later chapters drop better ones', 'หินตีบวกแบ่งเป็น 4 เกรด แยกหินอาวุธกับหินเกราะ บทหลัง ๆ ดรอปเกรดสูงขึ้น'],
      ['Armor can be enhanced: more HP, and more armor every 3 levels', 'ตีบวกชุดเกราะได้แล้ว เพิ่มพลังชีวิตทุกขั้น และเพิ่มเกราะทุก 3 ขั้น'],
      ['Weapons and armor are found in stages. The map shows what each stage drops and how likely it is', 'อาวุธและเกราะต้องหาจากด่าน หน้าแผนที่บอกว่าด่านไหนดรอปอะไร โอกาสเท่าไร'],
      ['Four wins without gear make the fifth certain, and a repeat breaks into 2 stones', 'ชนะ 4 ครั้งยังไม่ได้อุปกรณ์ ครั้งที่ 5 ได้แน่นอน ของซ้ำแยกเป็นหิน 2 ก้อน'],
      ['Three stones of a grade fuse into one of the next', 'รวมหิน 3 ก้อนเป็นเกรดถัดไป 1 ก้อนได้'],
      ['High attribute ranks cost more points, and heroes who fight earn more than those who rest', 'ค่าสถานะขั้นสูงใช้แต้มมากขึ้น และฮีโร่ที่ลงสนามได้แต้มมากกว่าตัวที่พัก'],
      ['Everything you own stays: gear and levels are kept, spare stones become star shards, and points are returned', 'ของเดิมอยู่ครบ อาวุธ เกราะ และขั้นตีบวกไม่หาย หินที่เหลือเป็นเศษดาว แต้มคืนให้อัปใหม่'],
    ]],
    ['1.14', '2026-12-29', [
      ['Home page: one big Play button takes a new player straight to the first stage, and becomes Continue later', 'หน้าแรกมีปุ่มใหญ่ “เริ่มเล่น” พาเข้าด่านแรกทันที ถ้าเคยเล่นแล้วจะเป็น “เล่นต่อ”'],
      ['Chapter 1, stage 3: one of the boss’s guards is now an ordinary Hollow', 'บท 1 ด่าน 3 ง่ายลง ลูกน้องบอสตัวหนึ่งเปลี่ยนเป็นฮอลโลว์ธรรมดา'],
      ['The upgrade button after a victory stands out while you have points to spend', 'หลังชนะ ปุ่มอัปสเตตัสจะเป็นสีทองจนกว่าจะใช้แต้มกับหินหมด'],
      ['Each player keeps their own tower record', 'สถิติหอคอยแยกของแต่ละผู้เล่นแล้ว'],
    ]],
    ['1.13', '2026-12-26', [
      ['Allies assist from any side: hit a foe with a first skill, and a hero who can also reach it strikes too', 'ช่วยตีง่ายขึ้น ใช้สกิลแรกตีศัตรูที่เพื่อนตีถึง เพื่อนจะตีซ้ำให้ ไม่ต้องยืนตรงข้ามกันแล้ว'],
      ['Standing on opposite sides is now a Pincer: a stronger hit with a bonus effect', 'ยืนฝั่งตรงข้ามกันเรียกว่า “หนีบ” ตีแรงกว่าและมีผลพิเศษ'],
      ['Lines on the field show who will help before you move or attack', 'มีเส้นบนสนามบอกว่าใครจะช่วยตี เห็นได้ตั้งแต่ตอนเลือกช่องเดิน'],
    ]],
    ['1.12', '2026-12-26', [
      ['A cracked dam in chapter 3, stages 2 to 6: two hero attacks flood the field', 'บทที่ 3 ด่าน 2-6 มีเขื่อนร้าว ฮีโร่โจมตีครบ 2 ครั้ง น้ำจะทะลักท่วมสนาม'],
      ['The tiles that will flood are outlined before the last blow', 'ก่อนตีครั้งสุดท้าย เกมแสดงให้เห็นว่าช่องไหนจะถูกน้ำท่วม'],
    ]],
    ['1.11', '2026-12-25', [
      ['Skill pictures of Seren, Lyra and Kael show on the hero page again', 'ไอคอนสกิลของเซเรน ไลรา และเคลในหน้าฮีโร่แสดงครบแล้ว'],
    ]],
    ['1.10', '2026-12-25', [
      ['Seren · Heaven’s Judgment deals 90 instead of 120', 'เซเรน · ท่าไม้ตายดาบสวรรค์ลดจาก 120 เหลือ 90'],
      ['New songs for the home page, all three chapters, victory and defeat', 'เพลงใหม่ทั้งหน้าแรก ทั้งสามบท ตอนชนะ และตอนแพ้'],
      ['Seren · Dawnfall leaps up to 3 tiles instead of 4', 'เซเรน · ท่ากระโดดไปได้ไกลสุด 3 ช่อง จากเดิม 4'],
    ]],
    ['1.9', '2026-12-25', [
      ['Six attributes replace the thirteen stats · Each point raises several values at once', 'ค่าสถานะใหม่ 6 ค่า แทน 13 ค่าเดิม แต้มเดียวเพิ่มหลายอย่างพร้อมกัน'],
      ['Every point you had spent is back to spend again', 'แต้มที่เคยอัปไปแล้วคืนให้ครบทุกตัว เลือกอัปใหม่ได้เลย'],
    ]],
    ['1.8', '2026-12-25', [
      ['New hero: Ignis, a fire mage wrapped in living flame · his skills set each other off', 'ฮีโร่ใหม่ อิกนิส จอมเวทไฟ มีเปลวไฟวนรอบตัว สกิลของเขาต่อคอมโบกันเองได้'],
      ['Every chapter, the home page, victory and defeat have their own song', 'แต่ละบท หน้าแรก ตอนชนะ และตอนแพ้ มีเพลงของตัวเอง'],
      ['A defeat scene', 'มีฉากพ่ายแพ้'],
      ['Upgrade stones are now one pool shared by all heroes · Levels you already forged stay', 'หินตีบวกเป็นกองกลางใช้ร่วมกันทุกตัว ระดับที่ตีบวกไปแล้วยังอยู่ครบ'],
      ['Hero page: read every skill and try the hero in practice · Fits an iPad without scrolling', 'หน้าฮีโร่ดูสกิลได้ครบและกดทดลองฮีโร่ได้ พอดีจอ iPad ไม่ต้องเลื่อน'],
      ['Bigger confirm and cancel buttons · New sign for arriving enemies', 'ปุ่มยืนยันกับยกเลิกใหญ่ขึ้น และเปลี่ยนสัญลักษณ์ศัตรูที่กำลังจะมา'],
      ['Frozen enemies stand completely still', 'ศัตรูที่โดนแช่แข็งหยุดนิ่งสนิท'],
    ]],
    ['1.7', '2026-12-25', [
      ['Version number on the home page, with a check against the newest version online', 'มีเลขเวอร์ชันที่หน้าแรก และบอกว่าเป็นตัวล่าสุดหรือยัง'],
      ['This list of updates', 'มีหน้าประวัติการอัปเดตหน้านี้'],
      ['The installed game also looks for updates when you switch back to it', 'เกมที่ติดตั้งไว้ตรวจหาอัปเดตเมื่อสลับกลับมาที่เกมด้วย ไม่ต้องปิดให้สนิทก่อน'],
    ]],
    ['1.6', '2026-12-25', [
      ['Magnus · Genesis deals 60 around three pillars and stuns foes directly under them', 'แมกนัส · ปฐมกาล เสา 3 ต้นทำดาเมจ 60 และสตันศัตรูที่โดนตรงตัว'],
      ['Magnus · Rampart can lift an ally or himself', 'แมกนัส · ยกพื้น ใช้ใต้เพื่อนหรือตัวเองได้'],
      ['Magnus · Fault deals 50 and only ever sinks the ground', 'แมกนัส · ธรณีพลิก พลัง 50 และไม่ยกศัตรูขึ้นที่สูงอีก'],
    ]],
    ['1.5', '2026-12-25', [
      ['Install to the home screen and play offline', 'ติดตั้งบนหน้าจอโฮมและเล่นออฟไลน์ได้'],
      ['Full-screen button on iPad and computers', 'ปุ่มเต็มจอบน iPad และคอมพิวเตอร์'],
      ['Move saves between devices with a code', 'ย้ายเซฟข้ามเครื่องด้วยรหัส'],
    ]],
    ['1.4', '2026-12-25', [
      ['Battle report after every stage and tower floor', 'สรุปผลการต่อสู้หลังจบด่านและหอคอยทุกชั้น'],
      ['Skills show their full reach', 'สกิลแสดงระยะทั้งหมดที่ไปถึง'],
      ['Passives in the skill bar · Hold to read', 'พาสซีฟอยู่ในแถบสกิล กดค้างเพื่ออ่าน'],
      ['Slide the map with one finger · Tap a tile to learn about it', 'เลื่อนแผนที่ด้วยนิ้วเดียว แตะช่องเพื่อดูรายละเอียด'],
      ['Aurelia can heal every turn', 'ออเรเลียฟื้นฟูได้ทุกเทิร์น'],
    ]],
    ['1.3', '2026-12-25', [
      ['Snow and storm chapters, and the Endless Tower', 'บทหิมะ บทพายุ และหอคอยไร้ยอด'],
      ['New campaign map', 'แผนที่แคมเปญแบบใหม่'],
      ['Status icons above every fighter', 'ไอคอนสถานะเหนือหัวตัวละคร'],
    ]],
    ['1.2', '2026-12-24', [
      ['A passive for every hero', 'ฮีโร่ทุกตัวมีพาสซีฟ'],
      ['New hero page and painted icons', 'หน้าฮีโร่และไอคอนแบบใหม่'],
      ['Critical hits fill the Break bar faster', 'คริติคอลทำให้เกจเสียหลักขึ้นเร็วขึ้น'],
    ]],
    ['1.1', '2026-12-23', [
      ['Separate players and manual saves', 'แยกผู้เล่นและบันทึกเซฟเองได้'],
      ['Warnings before reinforcements arrive', 'เตือนก่อนศัตรูเสริมมาถึง'],
      ['Mana bars above heroes', 'แถบมานาเหนือหัวฮีโร่'],
    ]],
    ['1.0', '2026-12-23', [
      ['Reworked campaign with waves, objectives, blessings and stars', 'แคมเปญปรับใหม่ มีคลื่นศัตรู ภารกิจ พร และดาว'],
      ['Full-screen finishers', 'ท่าไม้ตายเต็มจอ'],
    ]],
  ]
  const version = releases[0][0]
  const seenKey = 'changelog.seen'
  const seen = () => {
    try {
      return localStorage.getItem(seenKey)
    } catch {
      return version
    }
  }
  const button = () =>
    `<button id="homeVersion">${L('Version ', 'เวอร์ชัน ') + version}${seen() === version ? '' : `<b>${L('What’s new', 'มีอะไรใหม่')}</b>`}</button>`
  async function compare() {
    let latest
    try {
      const reply = await fetch('offline.json', { cache: 'no-store' })
      latest = reply.ok && (await reply.json()).version
    } catch {}
    const note = $('versionNote')
    if (!note) return
    note.className = !latest ? '' : latest === version ? 'same' : 'newer'
    note.textContent = !latest
      ? L('Connect to the internet to check for a newer version', 'ต่อเน็ตเพื่อตรวจว่ามีเวอร์ชันใหม่หรือไม่')
      : latest === version
        ? L('✓ This is the newest version', '✓ เป็นเวอร์ชันล่าสุดแล้ว')
        : L('Version ' + latest + ' is out · ', 'มีเวอร์ชัน ' + latest + ' แล้ว · ') + Offline.updateTip()
    $('versionGo').hidden = !latest || latest === version || Offline.state() === 'loading'
  }
  function render(root) {
    const day = (d) => new Date(d + 'T12:00').toLocaleDateString(L('en-GB', 'th-TH'), { day: 'numeric', month: 'short', year: 'numeric' })
    root.insertAdjacentHTML(
      'beforeend',
      `<section class="players install"><button id="homeBack">‹ ${L('Home', 'หน้าหลัก')}</button><h1>${L('Version ', 'เวอร์ชัน ') + version}</h1>
      <p id="versionNote" role="status">${L('Checking for a newer version…', 'กำลังตรวจหาเวอร์ชันใหม่…')}</p>
      <div class="cardTools"><button id="versionGo" class="go" hidden>${L('Restart', 'เปิดใหม่')}</button></div>
      <div class="releases">${releases
        .map(([v, d, notes]) => `<h2>${v} <small>${day(d)}</small></h2><ul>${notes.map((n) => `<li>${L(...n)}</li>`).join('')}</ul>`)
        .join('')}</div></section>`,
    )
    $('homeBack').onclick = () => (location.hash = 'home')
    $('versionGo').onclick = () => location.reload()
    try {
      localStorage.setItem(seenKey, version)
    } catch {}
    compare()
  }
  Offline.listen(() => $('versionNote') && ['updated', 'ready', 'failed'].includes(Offline.state()) && compare())
  return { version, releases, button, render }
})()
