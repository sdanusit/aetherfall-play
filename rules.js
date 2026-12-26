// Preserve the decimal tile IDs of saved campaigns; the outer wings occupy a separate range.
const Game = (() => {
  const tileId = (x, y) => (x >= 0 && x < 10 && y >= 0 && y < 10 ? x * 10 + y : 100 + (x + 2) * 14 + y + 2)
  const X = (p) => (p >= 100 ? Math.floor((p - 100) / 14) - 2 : Math.floor(p / 10))
  const Y = (p) => (p >= 100 ? ((p - 100) % 14) - 2 : p % 10)
  const dist = (p, q) => Math.abs(X(p) - X(q)) + Math.abs(Y(p) - Y(q))
  const cells = []
  for (let x = -2; x <= 11; x++)
    for (let y = -2; y <= 11; y++) {
      if (x + y >= 3 && x + y <= 16 && Math.abs(x - y) <= 10) cells.push(tileId(x, y))
    }
  cells.sort((p, q) => X(p) + Y(p) - X(q) - Y(q))
  const valid = new Set(cells)
  function offset(p, dx, dy) {
    const x = X(p) + dx,
      y = Y(p) + dy
    if (x < -2 || x > 11 || y < -2 || y > 11) return
    const q = tileId(x, y)
    return valid.has(q) ? q : undefined
  }
  const area = (p, r = 1) => cells.filter((q) => dist(p, q) <= r)
  const neighbors = new Map(
    cells.map((p) => [
      p,
      [offset(p, 0, -1), offset(p, 0, 1), offset(p, -1, 0), offset(p, 1, 0)].filter((q) => q != null),
    ]),
  )
  const near = (p) => neighbors.get(p) || []
  const cast = [
    // name, class, health, steps, attacks
    ['Seren', 'Dawn Knight', 125, 4, [1, 2, 3]],
    ['Lyra', 'Tide Weaver', 80, 4, [4, 5, 6]],
    ['Kael', 'Ember Ranger', 90, 5, [8, 9, 10]],
    ['Hollow', 'Ash Guard', 77, 3, []],
    ['Vesper', 'Rift Witch', 64, 3, []],
    ['Azhar', 'The Uncrowned', 260, 3, []],
  ]
  const skills = [
    ['Move', 0, 0, 'Choose a blue tile. You can move before or after acting.'],
    ['Slash', 0, 1, 'Deal 38 damage to an adjacent target. Gain 10 MP.'],
    ['Repulse', 1, 2, 'Hit for 26 and push 2 tiles. Collision: 30 to both. A fall defeats the target.'],
    [
      'Dawnfall',
      3,
      3,
      'Leap to a free tile. Deal 48 to adjacent foes and objects, then raise the landing into high ground.',
    ],
    ['Arc Bolt', 0, 4, 'Deal 30. Electrify all connected water for 30 to other foes. Gain 10 MP.'],
    [
      'High Tide',
      2,
      4,
      'Flood a cross. Heal allies there for 34. Join pools to extend the reach of Arc Bolt.',
    ],
    [
      'Time Fold',
      1,
      6,
      'Move a spell seal up to 6 tiles, or exchange two units. Choose a seal or unit first.',
    ],
    ['Renew', 0, 0, ''],
    ['Firebow', 0, 5, 'Deal 32. Ignite connected brush or thorns for 24 extra to anyone inside. Gain 10 MP.'],
    [
      'Briar',
      1,
      5,
      'Thorns deal 16 in a cross and bind foes without cover for one turn. Ignite the thorns through next turn.',
    ],
    [
      'Starfall',
      3,
      6,
      'Mark a cross for 55 damage to all at turn end. Ignites brush. Time Fold can move the seal.',
    ],
    ['Guard', 0, 0, 'Halve incoming damage until next turn and recover 15% MP. Select yourself to confirm.'],
  ].map(([name, cost, range, tip]) => ({ name, cost, range, tip }))
  const heroes = [0, 1, 2, 6, 7, 8, 9, 10, 11, 12, 14]
  const mana = [
    [100, 10],
    [160, 20],
    [100, 12],
    [90, 12],
    [180, 20],
    [80, 8],
    [150, 18],
    [140, 15],
    [160, 15],
    [180, 18],
    [150, 16],
  ]
  cast.push(
    ['Nyx', 'Shadow Assassin', 76, 6, [14, 15, 16]],
    ['Aurelia', 'Celestial Priestess', 84, 4, [17, 18, 19]],
    ['Ragnar', 'Blood Berserker', 148, 4, [20, 21, 22]],
    ['Elowen', 'Frost Witch', 85, 4, [23, 24, 25]],
    ['Magnus', 'Earth Architect', 132, 3, [26, 27, 28]],
    ['Selene', 'Chronomancer', 78, 4, [29, 30, 31]],
    ['Orion', 'Spirit Summoner', 96, 4, [32, 33, 34]],
    ['Wyrm', 'Ancient Spirit', 78, 5, [35]],
    ['Ignis', 'Flame Mage', 80, 4, [38, 39, 52]],
  )
  function define(id, name, cost, range, kind, tip, base = 0) {
    skills[id] = { name, cost, range, kind, tip, base, ultimate: id >= 40 && id !== 52 }
  }
  define(14, 'Twin Fang', 0, 1, 'arc', 'ฟัน 34 · ได้โบนัสเพิ่ม 22 เมื่อตีหลัง', 34)
  define(15, 'Vanish', 20, 0, 'arc', 'หายตัวจนถึงเทิร์นหน้า ศัตรูจะไม่เล็งโจมตีโดยตรง')
  define(16, 'Shadowstep', 30, 5, 'arc', 'พุ่งไปช่องว่าง ฟันรอบตัว 32 · ขึ้นได้ 1 ระดับ ยกเว้นตอนบิน')
  define(17, 'Sun Ray', 0, 4, 'gold', 'ลำแสง 25', 25)
  define(18, 'Grace', 20, 5, 'heal', 'ฟื้น 52 HP และล้างสถานะเสีย')
  define(19, 'Mana Gift', 30, 4, 'heal', 'ส่ง 30 MP ให้เพื่อนและตั้งรับให้เป้าหมาย')
  define(20, 'Cleave', 0, 1, 'fire', 'โจมตี 36 บวก 1 ต่อ HP ที่เสียไป 4 หน่วย', 36)
  define(21, 'Blood Pact', 15, 1, 'fire', 'ฟัน 45 ฟื้น HP ตามเลือดที่ดูดได้ สูงสุด 35', 45)
  define(22, 'Whirlwind', 30, 0, 'gold', 'หมุนโจมตีทุกด้านระยะ 2 ทำดาเมจ 54')
  define(23, 'Ice Lance', 0, 4, 'guard', 'หอกน้ำแข็ง 30', 30)
  define(24, 'Frost Lock', 20, 4, 'guard', 'โจมตี 32 · แช่แข็งน้ำและตรึงศัตรูรอบจุดร่าย')
  define(25, 'Ice Wall', 35, 4, 'guard', 'สร้างกำแพงน้ำแข็ง 3 ช่อง พังได้')
  define(26, 'Maul', 0, 1, 'gold', 'ทุบเป้าหมาย 40', 40)
  define(27, 'Rampart', 20, 4, 'gold', 'ยกพื้นต่ำเป็นที่สูง ใช้ใต้ตัวเองหรือเพื่อนได้ หรือสร้างสะพานข้ามเหว')
  define(28, 'Fault', 35, 4, 'gold', 'โจมตีศัตรู 50 และทำให้ที่สูงใต้เป้าหมายยุบลงหนึ่งระดับ')
  define(29, 'Clockbolt', 0, 4, 'arc', 'โจมตี 26 บวก MP ที่ดูดได้สูงสุด 10 · ปิดผนึกเวทวางตรา 1 รอบ', 26)
  define(30, 'Stasis', 30, 4, 'arc', 'หยุดเวลาเป้าหมาย ข้ามการเดิน โจมตีและสวน 1 รอบ')
  define(31, 'Encore', 40, 4, 'arc', 'คืนสิทธิ์เดินและออกท่าให้เพื่อนที่ใช้แอ็กชันแล้ว ยกเว้นตัวเอง')
  define(32, 'Wisp', 0, 4, 'leaf', 'วิญญาณป่า 28', 28)
  define(33, 'Wild Roots', 20, 4, 'leaf', 'ตรึงศัตรูและดูดพลัง 28 รอบจุดร่าย ฟื้น 15 ต่อศัตรู')
  define(34, 'Spirit Well', 35, 4, 'heal', 'สร้างรูนชีวิต ผู้ยืนอยู่ทั้งสองฝ่ายฟื้นพลังชีวิต 18 ตอนเริ่มแต่ละเทิร์น')
  define(35, 'Breath', 0, 3, 'arc', 'ลมหายใจอสูร · ผลตามธาตุของอสูร', 40)
  define(36, 'Potion', 0, 0, 'heal', 'ฟื้น 30% MP ใช้แอ็กชัน · คนละครั้งต่อด่าน')
  define(37, 'Sky Wings', 25, 4, 'heal', 'ติดปีกให้เพื่อน 2 เทิร์น บินข้ามเหว สิ่งกีดขวางและศัตรู ปีนฟรีและไม่เจ็บเมื่อตก')
  define(40, 'Heaven’s Judgment', 0, 4, 'gold', 'ดาบสวรรค์ 90 รูปกากบาท ผลักออกและยกจุดกลาง')
  define(
    41,
    'Wrath of the Ocean',
    0,
    5,
    'arc',
    'คลื่นรัศมี 2 ผลักศัตรูออกจากไลรา 1 ช่อง ช็อตน้ำที่เชื่อมถึงกัน 75 ฟื้นฝ่ายเรา 45',
  )
  define(42, 'Thousand Suns', 0, 6, 'fire', 'เลือก 3 ช่อง ยิงจุดละ 65 ที่สูง +10 ต่อระดับ เผาพื้น 2 รอบ')
  define(
    43,
    'Dance of the Eclipse',
    0,
    5,
    'arc',
    'เลือกจุดจบกระบวนท่า ฟันหลังศัตรูใกล้จุดนั้นสูงสุด 5 ตัว ตัวละ 68 ไม่โดนสวน',
  )
  define(44, 'Miracle of Eden', 0, 5, 'heal', 'ชุบชีวิต 50% หรือฟื้น 80 HP ล้างสถานะและรักษา 2 รอบ')
  define(
    45,
    'Ragnarok',
    0,
    2,
    'fire',
    'โจมตี 80 บวก HP ที่เสียไป ทำลายสิ่งกีดขวาง เปิดเหวที่จุดกลาง รับความเสียหายเพิ่ม 50% หนึ่งรอบ',
  )
  define(
    46,
    'Eternal Winter',
    0,
    6,
    'guard',
    'แช่แข็งน้ำทั่วสนาม ศัตรูในน้ำหยุด 1 รอบ โจมตีระยะ 2 ทำดาเมจ 65 สร้างกำแพงรอบนอก',
  )
  define(47, 'Genesis', 0, 6, 'gold', 'เลือก 3 ช่อง เสาหินถล่ม 60 ใส่ศัตรูในช่องและช่องติดกัน ศัตรูที่โดนเสาตรงตัวสตัน 1 เทิร์น')
  define(48, 'The Lost Second', 0, 6, 'arc', 'ย้อน HP ตำแหน่งและพื้นในระยะ 2 กลับต้นเทิร์น ไม่คืน MP หรือสิทธิ์ใช้สกิล')
  define(49, 'Awakening', 0, 5, 'leaf', 'เลือกที่ว่าง อัญเชิญอสูร 3 รอบตามพื้น น้ำ ไฟ พุ่มไม้ น้ำแข็ง ที่สูง หรือหิน')
  // Skill 50 belongs to Azhar, so Ignis uses 51 for his finisher and 52 for his third skill.
  define(38, 'Fireball', 0, 4, 'fire', 'ลูกไฟ 28 · แรงขึ้น 12 เมื่อเป้าหมายไฟลุกอยู่', 28)
  define(39, 'Flame Dragon', 25, 4, 'fire', 'มังกรไฟพุ่งเป็นเส้นตรง 4 ช่อง ทะลุศัตรูทุกตัว 30 ไม่โดนเพื่อน · แรงขึ้น 12 เมื่อเป้าหมายไฟลุกอยู่')
  define(51, 'Phoenix Storm', 0, 5, 'fire', 'พายุฟีนิกซ์รัศมี 2 โจมตีศัตรู 80 และทำให้ไฟลุกทันทีโดยไม่ต้องมีตราก่อน')
  define(52, 'Detonate', 35, 4, 'fire', 'ใช้กับศัตรูที่มีตราเพลิงหรือไฟลุก · มีตรา 40 และไฟลุก · ไฟลุกอยู่ 60 ไฟดับแล้วติดตราใหม่ · สะเก็ดไฟ 25 โดนศัตรูที่ติดกัน')
  heroes.forEach((k, i) => cast[k][4].push(k === 14 ? 51 : 40 + i))
  ;[0, 0, 15, 35, 0, 20, 20, 0, 0, 15, 35, 0].forEach((n, i) => (skills[i].cost = n))
  // Cooldown counts full player turns skipped after casting. Absolute turns
  // survive saves, undo, previews and extra actions without double ticking.
  const recovery = {
    2: 1,
    3: 2,
    5: 1,
    6: 1,
    9: 1,
    10: 2,
    15: 2,
    16: 2,
    19: 2,
    21: 1,
    22: 2,
    24: 2,
    25: 1,
    27: 1,
    28: 2,
    30: 2,
    31: 3,
    33: 1,
    34: 2,
    37: 2,
    39: 1,
    52: 2,
  }
  skills.forEach((skill, id) => {
    if (skill) skill.cooldown = skill.ultimate ? 4 : recovery[id] || 0
  })
  // One always-on trait per hero: [English name, Thai name, English text, Thai text].
  const passives = {
    0: ['Oathshield', 'คำสัตย์แห่งโล่', 'Allies next to Seren take 15% less damage.', 'เพื่อนที่ยืนติดเซเรนรับดาเมจลดลง 15%'],
    1: ['Tidal Flow', 'กระแสธาร', 'Start a turn on or next to water: gain 12 extra MP.', 'เริ่มเทิร์นบนน้ำหรือติดน้ำ ได้มานาเพิ่ม 12'],
    2: ['Hawk Eye', 'เนตรเหยี่ยว', 'Aimed shots deal 6 more damage from 3 or more tiles away.', 'ยิงเป้าหมายที่ห่างตั้งแต่ 3 ช่อง ดาเมจเพิ่ม 6'],
    6: ['Silent Kill', 'สังหารไร้เงา', 'Defeating an enemy grants 15 MP and hides Nyx until next turn.', 'เมื่อปลิดชีพศัตรู ได้มานา 15 และหายตัวจนถึงเทิร์นหน้า'],
    7: ['Gentle Halo', 'รัศมีอ่อนโยน', 'At the start of a turn, heal Aurelia and adjacent allies for 8.', 'เริ่มเทิร์น ฟื้นพลังชีวิต 8 ให้ตัวเองและเพื่อนที่ยืนติดกัน'],
    8: ['Undying Rage', 'โทสะไม่ยอมตาย', 'At half HP or less, take 20% less damage.', 'เมื่อเลือดเหลือไม่เกินครึ่ง รับดาเมจลดลง 20%'],
    9: ['Shatterpoint', 'จุดเปราะ', 'Aimed attacks deal 8 more damage to bound or frozen enemies.', 'โจมตีศัตรูที่ถูกตรึงหรือแช่แข็ง ดาเมจเพิ่ม 8'],
    10: ['Bedrock', 'รากศิลา', 'Take 20% less damage on turns Magnus does not move.', 'เทิร์นที่ไม่เดิน รับดาเมจลดลง 20%'],
    11: ['Rewind', 'ทวนกระแสเวลา', 'Recover a quarter of the MP spent on each skill.', 'ใช้สกิลแล้วได้มานาคืนหนึ่งในสี่ของที่จ่าย'],
    12: ['Wild Kinship', 'สายใยพงไพร', 'Start a turn on or next to brush, or with a spirit alive: heal 10.', 'เริ่มเทิร์นติดพุ่มไม้ หรือมีอสูรอยู่ในสนาม ฟื้นพลังชีวิต 10'],
    14: ['Flame Brand', 'ตราเพลิง', 'Every hit by Ignis brands a foe for 2 turns. Any fire on a branded foe sets it ablaze: 10 damage a turn for 3 turns.', 'ทุกท่าของอิกนิสติดตราเพลิง 2 เทิร์น ศัตรูที่มีตราเมื่อโดนไฟอีกครั้งจากใครก็ได้ จะไฟลุก เสียเลือด 10 ต่อเทิร์น 3 เทิร์น'],
  }
  const beside = (s, p, ground) => [p, ...near(p)].some((q) => s.board[q]?.ground === ground)
  // Share of damage a hero still takes after class traits.
  function toughness(s, t) {
    if (t.enemy) return 1
    let share = 1
    if (t.k === 8 && t.hp * 2 <= t.max) share *= 0.8
    if (t.k === 10 && !t.moved) share *= 0.8
    if (t.k !== 0 && alive(s, false).some((v) => v.k === 0 && dist(v.p, t.p) === 1)) share *= 0.85
    return share
  }
  // Traits that answer the start of a player turn.
  function dawnTraits(s, fx) {
    for (const u of alive(s, false)) {
      if (u.k === 1 && beside(s, u.p, 'water')) {
        const amount = Math.min(12, u.maxMp - u.mp)
        gain(u, amount)
        if (amount) fx.push({ p: u.p, num: '+' + amount, kind: 'guard', id: u.id, name: u.name })
      }
      if (u.k === 7) for (const v of alive(s, false)) if (dist(u.p, v.p) <= 1) credited(u, () => heal(s, v, 8, fx))
      if (u.k === 12 && (beside(s, u.p, 'brush') || alive(s, false).some((v) => v.k === 13 && v.owner === u.id)))
        credited(u, () => heal(s, u, 10, fx))
    }
  }
  const cooldown = (s, u, a) => Math.max(0, (u.readyOn?.[a] || 0) - s.turn)
  const feat = (s, id, n = 1) => { if (s.feats) s.feats[id] = (s.feats[id] || 0) + n }
  for (const id of [14, 15, 16, 43]) skills[id].kind = 'venom'
  for (const id of [29, 30, 31, 48]) skills[id].kind = 'time'
  skills[35].kind = 'spirit'
  skills[6].kind = 'time'
  const multi = (a) => a === 42 || a === 47
  const cleanse = (t) => {
    delete t.frost
    delete t.briar
    t.bound = t.stopped = t.exposed = false
  }
  // The ground decides which ancient answers Orion's call.
  function spiritOf(b) {
    if (b.flame) return 'fire'
    if (b.ground === 'snow') return 'ice'
    if (['ice', 'water', 'brush'].includes(b.ground)) return b.ground
    return b.h ? 'peak' : 'stone'
  }
  function rememberTurn(s) {
    s.dawn = structuredClone({ board: s.board, units: s.units.map(({ p, hp }) => ({ p, hp })) })
    return s
  }
  const ranged = [4, 8, 17, 23, 29, 32, 35, 38]
  const bonus = (s, u, a) => (ranged.includes(a) ? height(s, u.p) : 0)
  const allowed = (u, a) =>
    u.actions.includes(a) || a === 11 || (a === 36 && u.k !== 13) || (a === 37 && u.k === 7)
  function extraTarget(s, u, a, p) {
    const t = at(s, p),
      o = obj(s, p)
    if (a === 37) return t && !t.enemy && t !== u
    if (skills[a].base) return t?.enemy || o
    if (a === 39) return dragonPath(u.p, p).some((q) => at(s, q)?.enemy || obj(s, q))
    if (a === 52) return t?.enemy && (s.practice || t.burning || t.brand >= s.turn)
    if (a === 16) return open(s, p) && (u.wings || height(s, p) <= height(s, u.p) + 1)
    if (a === 34) return open(s, p) && !s.board[p].rune
    if ([25, 43, 49].includes(a)) return open(s, p)
    if (a === 27) return !t?.enemy && !o && !height(s, p)
    if (a === 28) return t ? t.enemy : o || height(s, p) > 0
    if (a === 18) return t && !t.enemy
    if (a === 19 || a === 31) return t && !t.enemy && t !== u && (s.practice || a === 19 || t.acted)
    if (a === 30) return t?.enemy
    if (a === 45) return !t && ![4, 7].includes(o?.kind)
    if (a === 36) return !!s.practice || (!u.potion && u.mp < u.maxMp)
    return true
  }
  // Four tiles straight ahead, over gaps and high ground alike.
  function dragonPath(from, p) {
    const dx = Math.sign(X(p) - X(from)), dy = Math.sign(Y(p) - Y(from))
    if (!!dx === !!dy) return []
    return [1, 2, 3, 4].map((n) => offset(from, dx * n, dy * n)).filter((q) => q != null)
  }
  function footprint(s, a, p) {
    if (a === 43)
      return [
        p,
        ...alive(s, true)
          .sort((l, r) => dist(l.p, p) - dist(r.p, p))
          .filter((t) => dist(t.p, p) <= 5)
          .slice(0, 5)
          .map((t) => t.p),
      ]
    if (a === 25) return [p, ...near(p).filter((q) => X(q) === X(p) && open(s, q))]
    const radius = [22, 40, 41, 44, 45, 46, 48, 51].includes(a) ? 2 : [16, 24, 33, 52].includes(a) ? 1 : 0
    return area(p, radius).filter(
      (q) =>
        (a === 48 || a === 27 || floor(s, q)) && (a !== 40 || X(q) === X(p) || Y(q) === Y(p)),
    )
  }
  function special(s, u, a, p, choices, fx) {
    const t = at(s, p),
      kind = skills[a].kind
    const list = footprint(s, a, p)
    const damage = (q, n) => {
      spellDamage(s,u,q,n,fx,kind,[24,28,33,39,40,41,46,51,52].includes(a) ? true : undefined)
    }
    const wall = (q, k) => {
      if (open(s, q)) s.board[q].obj = { kind: k, hp: props[k][1], max: props[k][1] }
    }
    const clearGround = (q) => {
      delete s.board[q].mist
      s.board[q].ground = 'ice'
      delete s.board[q].flame
    }
    if (skills[a].base) {
      let n = skills[a].base
      if (a === 20) n += Math.floor((u.max - u.hp) / 4)
      if (a === 14 && t && strike(s, u, t, n).side === 'rear') n += 22
      if (a === 35) n = u.damage
      if (a === 38 && t?.burning) n += 12
      if (a === 29 && t) n += Math.min(10, t.mp)
      const before = t?.hp
      hit(s, p, n, fx, kind, u)
      if (a === 38) flashFire(s, p, fx, t)
      if (a === 23 && t?.enemy && s.board[p].ground === 'water') {
        clearGround(p)
        if (t?.hp) {
          t.bound = true
          t.frost ??= 'bind'
        }
        fx.push({ p, kind: 'guard', element: 'frost' })
      }
      if (a === 21 && t) heal(s, u, Math.min(35, before - t.hp), fx)
      if ([20, 21, 26].includes(a)) shatter(s, t, fx)
      if (a === 29 && t) {
        const amount = Math.min(10, t.mp)
        gain(u, amount)
        t.mp -= amount
        t.silent = true
      }
      if (a === 35 && t && u.element === 'ice') t.bound = true
      if (a === 35 && u.element === 'brush') heal(s, s.units[u.owner], 20, fx)
      if (a === 35 && u.element === 'water')
        for (const v of alive(s, true)) if (dist(v.p, p) === 1) damage(v.p, 18)
      if (a === 35 && u.element === 'fire') burn(s, p, fx)
      return
    }
    switch (a) {
      case 15:
        u.hidden = true
        break
      case 16:
        u.p = p
        for (const q of list) if (at(s, q)?.enemy) damage(q, 32)
        break
      case 18:
        cleanse(t)
        heal(s, t, 52, fx)
        break
      case 19:
        gain(t, 30)
        t.guard = true
        break
      case 22:
        for (const q of list) damage(q, 54)
        break
      case 24:
      case 33:
        for (const q of list) {
          const v = at(s, q)
          if (a === 24 && ['water', 'snow'].includes(s.board[q].ground)) {
            clearGround(q)
            fx.push({ p: q, kind: 'guard', element: 'frost' })
          }
          if (v?.enemy) {
            v.bound = true
            if (a === 24 && !v.frost) v.frost = 'bind'
            damage(q, a === 24 ? 32 : 28)
            if (a === 33) heal(s, u, 15, fx)
          }
        }
        break
      case 25:
        list.forEach((q) => wall(q, 5))
        break
      case 27:
        if (floor(s, p)) s.board[p].h = 1
        else s.board[p].ground = 'bridge'
        break
      case 28:
        s.board[p].h = Math.max(0, height(s, p) - 1)
        damage(p, 50)
        break
      case 30:
        t.stopped = t.bound = true
        break
      case 31:
        t.acted = t.moved = false
        break
      case 34:
        s.board[p].rune = true
        fx.push({ p, kind: 'heal', num: '✦' })
        break
      case 37:
        t.wings = 2
        t.wingDelay = t.moved
        fx.push({ p, kind: 'heal', num: 'Wings' })
        break
      case 36:
        gain(u, Math.ceil(0.3 * u.maxMp))
        u.potion = !s.practice
        break
      case 40: {
        const victims = alive(s, true).filter((v) => list.includes(v.p))
        list.forEach((q) => damage(q, 90))
        victims.forEach((v) => shatter(s, v, fx))
        victims
          .filter((v) => v.hp)
          .sort((a, b) => dist(b.p, p) - dist(a.p, p))
          .forEach((v) => sweep(s, v, v.p === p ? u.p : p, fx))
        s.board[p].h = Math.max(1, height(s, p))
        break
      }
      case 41: {
        for (const q of list) if (!obj(s, q)) floodTile(s, q, fx)
        const water = new Set(list.flatMap((q) => flood(s, q, 'water')))
        const swept = []
        for (const v of s.units.filter((v) => v.hp && water.has(v.p))) {
          if (v.enemy) {
            damage(v.p, 75)
            if (v.hp && list.includes(v.p)) swept.push(v)
          } else heal(s, v, 45, fx)
        }
        // Resolve the outer rank first. Prefer the axis pointing away from Lyra.
        for (const v of swept.sort((a, b) => dist(b.p, u.p) - dist(a.p, u.p))) {
          sweep(s, v, u.p, fx)
        }
        break
      }
      case 42:
        for (const q of [...choices, p]) {
          const victim = at(s, q)
          damage(q, 65 + 10 * height(s, u.p))
          ignite(s, q, fx, victim)
          delete s.board[q].mist
          burn(s, q, fx)
          s.board[q].flame = 2
          fx.push({ p: q, kind })
        }
        break
      case 43:
        u.p = p
        for (const q of list.slice(1)) damage(q, 68)
        break
      case 44:
        for (const q of list) s.board[q].eden = 2
        for (const v of s.units.filter((v) => !v.enemy && v.k !== 13 && list.includes(v.p))) {
          cleanse(v)
          if (v.hp) heal(s, v, 80, fx)
          else if (open(s, v.p)) {
            v.hp = Math.ceil(v.max / 2)
            count(s, u, 'healed', v.hp)
            v.acted = v.moved = !s.practice
            fx.push({ p: v.p, id: v.id, name: v.name, num: '+' + v.hp, kind })
          }
        }
        break
      case 45:
        for (const q of list) damage(q, 80 + u.max - u.hp)
        if (!obj(s, p)) s.board[p] = { h: 0, ground: 'gap' }
        u.exposed = true
        break
      case 46:
        for (const q of cells)
          if (s.board[q].ground === 'water') {
            const v = at(s, q)
            if (v?.enemy) {
              v.stopped = v.bound = true
              v.frost = 'freeze'
            }
            clearGround(q)
          }
        list.forEach((q) => damage(q, 65))
        for (const q of [offset(p, 0, 2), offset(p, 0, -2)])
          if (list.includes(q) && dist(q, p) === 2) wall(q, 5)
        break
      case 47: {
        const marks = [...choices, p]
        for (const q of new Set(marks.flatMap((q) => area(q))))
          if (at(s, q)?.enemy || marks.includes(q)) damage(q, 60)
        for (const q of marks) {
          stagger(s, at(s, q), fx)
          fx.push({ p: q, kind })
        }
        break
      }
      case 39:
        for (const q of dragonPath(u.p, p)) {
          const v = at(s, q)
          fx.push({ p: q, kind })
          if (v && !v.enemy) continue
          damage(q, 30 + (v?.burning ? 12 : 0))
          ignite(s, q, fx, v)
        }
        break
      case 51:
        for (const q of list) {
          const v = at(s, q)
          fx.push({ p: q, kind })
          if (v && !v.enemy) continue
          // The storm needs no brand: it lights everyone it touches.
          if (v && !v.burning) Object.assign(v, { brand: s.turn, brandBy: u.id })
          damage(q, 80)
          ignite(s, q, fx, v)
        }
        break
      case 52: {
        const ablaze = !!t.burning
        delete t.burning
        damage(p, ablaze ? 60 : 40)
        ignite(s, p, fx, t)
        for (const q of near(p)) if (at(s, q)?.enemy) damage(q, 25)
        fx.push({ p, kind, element: 'blast' })
        break
      }
      case 48: {
        const restore = new Set(
          s.units
            .filter((v) => s.dawn.units[v.id] && (list.includes(v.p) || list.includes(s.dawn.units[v.id].p)))
            .map((v) => v.id),
        )
        for (const id of restore) {
          const block = at(s, s.dawn.units[id].p)
          if (block && s.dawn.units[block.id]) restore.add(block.id)
        }
        // Reject a rewind that would overlap a new summon or obstruct a returning unit.
        for (const id of restore) {
          const old = s.dawn.units[id],
            occupant = at(s, old.p)
          if (
            old.hp &&
            ((occupant && !restore.has(occupant.id)) ||
              (!list.includes(old.p) && (!floor(s, old.p) || obj(s, old.p))))
          ) {
            fx.push({ p, kind, num: 'Blocked' })
            if (!s.practice) {
              u.gauge = 100
              delete u.readyOn[a]
            }
            u.acted = false
            return
          }
        }
        for (const q of list)
          if (!at(s, q) || restore.has(at(s, q).id)) s.board[q] = structuredClone(s.dawn.board[q])
        for (const id of restore) {
          const v = s.units[id],
            old = s.dawn.units[id]
          if (!old.hp || (v.k === 13 && !v.life)) continue
          const occupant = at(s, old.p)
          if (!floor(s, old.p) || obj(s, old.p) || (occupant && !restore.has(occupant.id))) continue
          const delta = old.hp - v.hp
          v.hp = old.hp
          v.p = old.p
          if (delta > 0 && !v.enemy) count(s, u, 'healed', delta)
          if (delta)
            fx.push({ p: v.p, id, name: v.name, num: (delta > 0 ? '+' : '−') + Math.abs(delta), kind })
        }
        break
      }
      case 49: {
        const element = spiritOf(s.board[p])
        const name = {
          fire: 'Phoenix',
          water: 'Leviathan',
          ice: 'Fenrir',
          peak: 'Titan',
          brush: 'Sylvan',
          stone: 'Wyrm',
        }[element]
        const hp = element === 'peak' ? 155 : 85
        s.units.push({
          k: 13,
          id: s.units.length,
          enemy: false,
          name,
          element,
          role: 'Spirit · ' + name,
          damage: element === 'fire' ? 65 : 45,
          owner: u.id,
          hp,
          max: hp,
          steps: 5,
          mp: 0,
          maxMp: 0,
          regen: 0,
          actions: [35],
          p,
          life: 3,
        })
        note(s, name + ' appeared for three rounds.')
        break
      }
    }
    fx.push({ p, kind })
  }
  // New enemy jobs share the melee/caster rules but have their own sprite rows.
  const raiders = {
    fang: {name:'Duskfang', row:0, steps:5, range:1, power:18, stats:[22,8,2,2,0,108,14,24,155]},
    winter: {name:'Frostbinder', row:1, steps:2, range:4, power:13, stats:[10,17,1,6,0,102,4,10,145]},
    bomber: {name:'Cinder Goblin', row:2, steps:3, range:4, power:20, stats:[24,9,1,3,1,100,6,12,155]},
    howler: {name:'Snow Howler', row:0, steps:5, range:1, power:17, stats:[22,8,2,3,0,106,12,20,150], tint:'hue-rotate(150deg) saturate(.45) brightness(1.75)'},
    stormer: {name:'Stormcaller', row:1, steps:3, range:4, power:14, stats:[10,18,1,5,0,102,6,14,150], tint:'hue-rotate(205deg) saturate(1.5) brightness(1.1)'},
  }
  const maps = [
    {
      name: 'Skyreach Ruins',
      art: 'court',
      peaks: [24, 71],
      goal: 'Defeat all enemies',
      story:
        'The tide has started flowing upward. At the broken gate of Skyreach, three strangers hear the same voice from the water. “Give me back my sky.”',
      heroes: [27, 14, 48],
      foes: [
        [3, 63],
        [4, 71],
        [3, 54],
      ],
      extra: [[3, 85], [3, 65]],
      waves: [{ turn: 3, foes: [[3, 85], [3, 74, 'fang']] }],
      quest: { kind: 'fall', n: 1 },
      gaps: [50, 51, 52, 56, 58, 59],
      tactic: 'ซ่อนตัวในพุ่มไม้บนสันเขา หรือช็อตศัตรูในลำน้ำ',
      high: [46, 72, 3, 4, 13, 14, 23, 24, 57, 58, 67, 68, 60, 61, 70, 71, 80, 81],
      water: [31, 41, 42, 43, 53, 54, 55, 65, 66, 76, 77, 87],
      props: [
        [33, 1],
        [7, 2],
        [38, 2],
        [57, 2],
        [94, 2],
      ],
    },
    {
      name: 'Moonlit Aqueduct',
      art: 'moon',
      peaks: [15, 31, 76],
      objective: 'crystals', goal: 'Break both rift crystals',
      story:
        'The stolen sea hangs above the old aqueduct. Two rift crystals keep it suspended. Break them, and the current will carry you to the throne.',
      heroes: [16, 36, 58],
      foes: [
        [3, 34],
        [4, 51],
        [3, 64, 'reaver'],
        [4, 93, 'sniper'],
      ],
      extra: [[3, 74, 'fang'], [3, 82]],
      waves: [{ turn: 3, foes: [[3, 65], [4, 52]] }, { turn: 5, foes: [[3, 74, 'reaver']] }],
      quest: { kind: 'shock', n: 4 },
      flow: [0, 1],
      gaps: [40, 41, 43, 44, 47, 48, 49, 53, 77, 87, 97],
      tactic: 'ข้ามท่อส่งน้ำทางเหนือ หรือบุกผ่านลำน้ำกลางแผนที่ไปทำลายคริสตัล',
      high: [22, 67, 4, 5, 14, 15, 20, 21, 30, 31, 65, 66, 75, 76, 84, 85, 94, 95],
      water: [12, 13, 23, 24, 33, 34, 44, 45, 46, 54, 55, 56, 63, 64, 73, 74, 83, 93],
      props: [
        [21, 4],
        [85, 4],
        [68, 1],
        [26, 2],
        [62, 2],
        [82, 2],
        [37, 2],
        [5, 2],
      ],
    },
    {
      name: 'Crown of Cinders',
      art: 'dusk',
      peaks: [47, 71, 82],
      objective: 'boss', goal: 'Slay Azhar, the Uncrowned',
      story:
        'Azhar is chaining the sun to his empty throne. Every living rift crystal halves the damage he takes. Shatter the crystals or turn his own magic against him.',
      heroes: [28, 5, 47],
      foes: [
        [5, 72],
        [3, 43],
        [3, 75, 'reaver'],
        [4, 40],
      ],
      extra: [[3, 53], [4, 81]],
      waves: [{ turn: 4, foes: [[3, 45, 'fang']] }, { turn: 6, foes: [[4, 60, 'bomber']] }],
      quest: { kind: 'turns', n: 5 },
      gaps: [50, 54, 57, 59, 64, 74, 84, 94, 88, 89],
      tactic: 'บุกช่องแคบสู่บัลลังก์ หรือข้ามเหวทางใต้เพื่อโจมตีคริสตัล',
      high: [53, 68, 60, 61, 62, 70, 71, 72, 80, 81, 82, 83, 91, 92, 93, 36, 37, 46, 47],
      water: [3, 13, 23, 33, 43, 44, 54, 55, 56, 66, 76, 86, 96],
      props: [
        [31, 4],
        [95, 4],
        [4, 2],
        [35, 2],
        [45, 2],
        [65, 2],
        [74, 2],
        [58, 1],
        [12, 1],
      ],
    },
    {
      name: 'Thornwake Pass', art: 'court', objective: 'survive', turns: 6, goal: 'Hold out for 6 turns',
      story: 'A broken link from Azhar’s crown leads into the green ravine. Villagers are fleeing through the pass behind you. Hold the iron sentinels here until everyone is through.',
      tactic: 'ยึดทางแคบและยืนบนที่สูง ผลักผู้พิทักษ์ตกเหวแทนการแลกหมัด',
      heroes: [15,16,17], peaks: [32,68,82],
      foes: [[3,44,'sentinel'],[3,57,'sentinel'],[4,82,'sniper'],[3,73,'fang'],[4,68]],
      extra: [[3,72,'fang'],[4,83,'bomber']],
      waves: [{turn:2,foes:[[3,57]]},{turn:3,foes:[[3,72,'reaver'],[4,82,'winter']]},{turn:4,foes:[[3,57,'fang'],[4,68]]},{turn:5,foes:[[3,73,'sentinel'],[3,72]]}],
      quest: { kind: 'fall', n: 2 },
      rocks: [[26,36,43,53,66],[25,35,47,67,57],[17,27,54,66,43]],
      gaps: [40,41,42,45,46,48,49,50,51,52,55,56,58,59,64,65,75],
      high: [22,23,31,32,33,37,38,67,68,69,72,81,82,83,91,92],
      water: [12,13,14,24,34,44,54,53,63,73,74,84,85,86,96],
      props: [[35,1],[61,1],[36,2],[43,2],[47,2],[66,2],[71,2],[93,2]],
    },
    {
      name: 'Mirrorwater Shrine', art: 'moon', objective: 'crystals', goal: 'Break both rift crystals',
      story: 'Two crystal bells call the sea back into the sky. Silence them before the tide drinks the last of your magic.',
      tactic: 'แบ่งทีมไปทำลายผลึกสองฝั่ง ยึดรูนมานาไว้รับมือนักสูบเวท',
      heroes: [15,16,17], peaks: [31,78,92],
      foes: [[4,43,'siphon'],[4,66,'winter'],[3,32,'sentinel'],[3,77,'sentinel'],[4,92,'sniper']],
      tide: true,
      extra: [[3,72,'reaver'],[4,68,'bomber']],
      waves: [{turn:3,foes:[[3,72,'fang']]},{turn:5,foes:[[4,79],[3,52]]}],
      quest: { kind: 'chain', n: 3 },
      gaps: [40,41,48,49,54,55,64,65,74,75,84,85,94,95],
      high: [20,21,30,31,32,37,38,67,68,77,78,82,83,91,92,93],
      water: [13,23,33,43,53,63,73,83,93,34,35,36,46,56,66,76,86,96,44,45],
      props: [[61,4],[87,4],[24,1],[62,1],[22,2],[47,2],[52,2],[57,2],[81,2]],
    },
    {
      name: 'Citadel of the Last Sun', art: 'dusk', objective: 'boss', goal: 'Defeat Veyron, the Sun Eater',
      story: 'Inside the eclipse, Veyron feeds on every wound to keep the sky chained. Break his guard and end the long night.',
      tactic: 'กำจัดนักสูบเวทก่อน แล้วรุมโจมตีเวย์รอนขณะเสียหลักเพื่อหยุดการฟื้นเลือด',
      heroes: [15,16,17], peaks: [33,68,83],
      foes: [[5,83,'eater'],[3,44,'sentinel'],[4,62,'siphon'],[4,68,'bomber'],[3,76,'fang']],
      bossHp: 150,
      extra: [[3,64,'reaver'],[4,79,'sniper']],
      waves: [{turn:3,foes:[[3,69]]},{turn:5,foes:[[4,72,'winter']]}],
      collapse: [[21,23,34,33,22],[62,53,72,43,74],[52],[79,88,78,76,86],[47,48,28,29,49]],
      quest: { kind: 'turns', n: 6 },
      gaps: [30,31,35,36,38,39,45,46,50,51,58,59,63,66,73,77,87,97],
      high: [22,23,32,33,34,47,57,67,68,72,74,75,81,82,83,84,85,92,93,94],
      water: [12,13,14,24,34,44,54,55,56,65,75,76,86,96],
      props: [[61,1],[85,1],[21,2],[43,2],[48,2],[53,2],[71,2],[78,2]],
    },
  ]
  // Chapters 2 and 3 are drawn as text. Columns run x = -2…11, rows y = -2…11.
  // . stone, ^ hill, A summit, ~ water, # ravine, " brush, s snow, i ice, L life rune, M mana rune,
  // C crystal, D the cracked dam, and v u > < a snow cornice on a hill whose avalanche runs that way.
  const CHAPTER = 6
  const theme = (level) => ({ court: 0, moon: 1, dusk: 2, snow: 3, storm: 4 })[maps[level].art]
  function sketch({ grid, foes, extra, waves, ...rest }) {
    const tiles = [], props = [], peaks = []
    const legend = {
      '.': {}, '^': { h: 1 }, A: { h: 2 }, '~': { ground: 'water' }, '#': { ground: 'gap' }, '"': { ground: 'brush' },
      s: { ground: 'snow' }, i: { ground: 'ice' }, L: { rune: true }, M: { rune: 'mana' }, C: {}, D: { obj: { kind: 7, hp: 2, max: 2 } },
      v: { h: 1, dir: [0, 1] }, u: { h: 1, dir: [0, -1] }, '>': { h: 1, dir: [1, 0] }, '<': { h: 1, dir: [-1, 0] },
    }
    grid.forEach((row, j) => [...row].forEach((mark, i) => {
      if (mark === ' ') return
      const p = tileId(i - 2, j - 2), { dir, ...tile } = legend[mark]
      if (!valid.has(p)) throw Error(rest.name + ' has a tile off the board at ' + (i - 2) + ',' + (j - 2))
      const made = structuredClone({ h: 0, ground: 'stone', ...tile })
      if (mark === 'C') {
        props.push([p, 4])
        made.obj = { kind: 4, hp: rest.crystal || 150, max: rest.crystal || 150 }
      }
      if (dir) made.obj = { kind: 6, hp: 1, max: 1, dir }
      tiles.push([p, made])
    }))
    if (tiles.length !== cells.length) throw Error(rest.name + ' covers ' + tiles.length + ' tiles')
    const place = (list = []) => list.map(([k, x, y, job]) => (job ? [k, tileId(x, y), job] : [k, tileId(x, y)]))
    return {
      heroes: [15, 16, 17], peaks, high: [], water: [], gaps: [], props, tiles,
      foes: place(foes), extra: place(extra), waves: waves.map((w) => ({ turn: w.turn, foes: place(w.foes) })), ...rest,
    }
  }
  maps.push(
    ...[
      {
        name: 'Whitefall Gate', art: 'snow', goal: 'Defeat all enemies',
        story: 'The sky came home, but the seasons did not. Snow has fallen on the northern gate for a hundred days, and something is howling inside it.',
        tactic: 'ยิงชะง่อนหิมะให้ถล่มใส่ศัตรู หรือใช้ธนูไฟละลายหิมะเป็นน้ำแล้วช็อตด้วยสายฟ้า',
        quest: { kind: 'slide', n: 3 },
        foes: [[3, 6, 3], [3, 7, 4, 'howler'], [4, 9, 2], [3, 6, 1, 'howler']],
        extra: [[3, 8, 4], [4, 8, 2]],
        waves: [{ turn: 3, foes: [[3, 8, 6], [3, 8, 3, 'howler']] }],
        grid: [
          '       s.ss',
          '      s^..^s',
          '     .^v^.ss.',
          '    ..^..s.^^.',
          '   s~~..sss.^.',
          '  ^.~~.sss..<^',
          ' s^..~.ss.sL^.',
          's...."~~#ss...',
          'ss...."##M.s.',
          '.s...^^#s..s',
          '..s..^.s.^.',
          ' ..ss..s^.',
          '  ..."...',
          '   .s...',
        ],
      },
      {
        name: 'Howling Ledge', art: 'snow', goal: 'Defeat all enemies', gale: [1, 0],
        story: 'The cliff road is open to the wind. Every few breaths it tries to throw the whole world off the edge.',
        tactic: 'ลมพัดทุก 3 เทิร์น หลบหลังเนินหรือเพื่อน แล้วต้อนศัตรูไปริมเหวให้ลมทำงานแทน',
        quest: { kind: 'fall', n: 3 },
        foes: [[3, 6, 2, 'howler'], [4, 9, 4], [3, 7, 4], [4, 6, 0, 'winter'], [3, 8, 6, 'sentinel']],
        extra: [[3, 5, 2], [4, 9, 6]],
        waves: [{ turn: 3, foes: [[3, 7, 2, 'howler'], [3, 8, 3]] }, { turn: 5, foes: [[4, 9, 4, 'sniper']] }],
        grid: [
          '       ..s.',
          '      .s.^#.',
          '     ..^..s#.',
          '    .s.#.^.##.',
          '   ..M#..s.#.^',
          '  ^...#..sL.#.',
          ' s^..^.s..^.#.',
          '.....s.#..^.#.',
          '.s...^.#".s.#',
          '.....s.#.s^.',
          '..s..^.s.M.',
          ' .^...#s..',
          '  .s..#..',
          '   .....',
        ],
      },
      {
        name: 'Avalanche Pass', art: 'snow', objective: 'survive', turns: 6, goal: 'Hold out for 6 turns',
        story: 'The last sleds are leaving the valley. Above the pass, a century of snow is waiting for one loud noise.',
        tactic: 'รอให้ศัตรูเข้าแนวแล้วค่อยยิงชะง่อนหิมะ หนึ่งก้อนกวาดได้ทั้งแถว',
        quest: { kind: 'slide', n: 5 },
        foes: [[3, 7, 3, 'howler'], [3, 6, 3], [4, 9, 2], [3, 8, 6, 'sentinel'], [4, 9, 5, 'winter']],
        extra: [[3, 8, 1, 'howler'], [4, 10, 5]],
        waves: [
          { turn: 2, foes: [[3, 8, 3]] },
          { turn: 3, foes: [[3, 9, 4, 'howler'], [4, 9, 2]] },
          { turn: 4, foes: [[3, 8, 1], [3, 8, 6]] },
          { turn: 5, foes: [[3, 9, 5, 'howler'], [3, 8, 3, 'reaver']] },
        ],
        grid: [
          '       .^v^',
          '      ..s.s.',
          '     ^..ss.^.',
          '    >^.s..s...',
          '   ^..#.s..s.^',
          '  ...^#..ss.^<',
          ' ....M..#ss..s',
          '......^.#.s.s.',
          '......^.#ss..',
          '.....L.s.s..',
          '.s.^.#.s.^u',
          ' ..s.#..s.',
          '  ...s...',
          '   .....',
        ],
      },
      {
        name: 'Frozen Mirror Lake', art: 'snow', objective: 'crystals', goal: 'Break both rift crystals', crystal: 110,
        story: 'Two crystals sleep on the lake and keep it frozen. Under the ice, spring is knocking.',
        tactic: 'บนน้ำแข็งผลักได้ไกล 4 ช่อง ผลักศัตรูให้ไถลลงช่องน้ำแข็งแตก',
        quest: { kind: 'fall', n: 2 },
        foes: [[4, 9, 0, 'winter'], [3, 8, 3, 'howler'], [3, 8, 4], [4, 9, 6]],
        extra: [[3, 9, 2, 'sentinel'], [4, 9, 3]],
        waves: [{ turn: 4, foes: [[3, 7, 5, 'howler']] }, { turn: 7, foes: [[4, 9, 3]] }],
        grid: [
          '       .s..',
          '      .s..s.',
          '     .siiii^.',
          '    s.iii^C^..',
          '   ..ii#iii.^.',
          '  .^.iiiiii.s.',
          ' s.^.ii#iiiM.s',
          '.....siiii#i..',
          's....iiiiiis.',
          '.....^i#ii^.',
          '.s.L..iiC^.',
          ' ..s..i.^.',
          '  .s.....',
          '   .....',
        ],
      },
      {
        name: 'Hall of Lost Seasons', art: 'snow', goal: 'Defeat all enemies', gale: [0, 1],
        story: 'Spring, summer and autumn hang here in frozen glass. The Winter King’s guard stands between you and the doors.',
        tactic: 'ลมพัดทุก 3 เทิร์นและมีชะง่อนหิมะ 2 ก้อน เลือกจังหวะให้ดีแล้วใช้ทั้งสองอย่างพร้อมกัน',
        quest: { kind: 'chain', n: 4 },
        foes: [[3, 6, 1, 'sentinel'], [4, 10, 1, 'sniper'], [3, 7, 3, 'howler'], [3, 5, 1, 'howler'], [4, 9, 4, 'siphon']],
        extra: [[4, 8, 3, 'bomber'], [3, 9, 5]],
        waves: [{ turn: 3, foes: [[3, 9, 6], [4, 10, 3, 'winter']] }, { turn: 5, foes: [[3, 7, 2, 'howler'], [3, 8, 1, 'reaver']] }],
        grid: [
          '       .ss.',
          '      s.^.s.',
          '     .>^..s^.',
          '    s...s...^.',
          '   ..#..ss.M.s',
          '  .s##...s..^.',
          ' ..^.~~.^#..s.',
          '....."~~##.s..',
          '.s...^.~.#s..',
          '.....s.~.s^<',
          '..s.^.s.L.^',
          ' ..#..s...',
          '  .s.#...',
          '   .....',
        ],
      },
      {
        name: 'Throne of the Winter King', art: 'snow', objective: 'boss', goal: 'Defeat Hrimgar, the Winter King', gale: [0, 1], bossHp: 80,
        story: 'Hrimgar did not steal winter. He stayed in it, alone, until it became a kingdom. Now he will not let it end.',
        tactic: 'เก็บชะง่อนหิมะไว้ใช้ก่อนบอสเข้าช่วงที่ 3 เพราะเขาจะถล่มทุกก้อนที่เหลือใส่เรา',
        quest: { kind: 'turns', n: 7 },
        foes: [[5, 9, 2, 'rime'], [3, 7, 3, 'howler'], [3, 6, 1, 'sentinel'], [4, 10, 3, 'winter'], [3, 8, 5, 'howler']],
        extra: [[3, 7, 1, 'reaver'], [4, 9, 5]],
        waves: [{ turn: 3, foes: [[3, 6, 4]] }, { turn: 5, foes: [[4, 10, 4, 'winter']] }],
        grid: [
          '       ^A^.',
          '      .^.^s.',
          '     s.v.sss.',
          '    ..s.s.s^^.',
          '   s...ss.^A^.',
          '  .^.#.s.s^^s.',
          ' s.^.##~~.s.L.',
          '......#~~.s..s',
          '.s...^M~.s.^<',
          '.....s.~.s..',
          '.s.^..s~.^.',
          ' ..#.s.s..',
          '  .s.....',
          '   .....',
        ],
      },
      {
        name: 'Drowned Fields', art: 'storm', goal: 'Defeat all enemies', rain: true, bolts: 1,
        story: 'A hundred winters melted in one night. The farms are lakes now, and the clouds are choosing targets.',
        tactic: 'ฟ้าผ่าคนที่ยืนสูงที่สุดของแต่ละฝ่าย หลบออกจากวง แล้วสาดน้ำให้ศัตรูโดนพร้อมกัน',
        quest: { kind: 'storm', n: 4 },
        foes: [[3, 6, 3], [4, 9, 0, 'stormer'], [3, 8, 4], [3, 6, 1], [3, 7, 6]],
        extra: [[4, 8, 2, 'stormer'], [3, 7, 4, 'fang']],
        waves: [{ turn: 3, foes: [[3, 9, 4], [3, 7, 2, 'fang']] }],
        grid: [
          '       ....',
          '      ."..^.',
          '     ..~~.^^.',
          '    .~~..~.^..',
          '   ."~..~~..M.',
          '  ^..~~~..~..^',
          ' .^..~..".~.^.',
          '.....~..^.~~..',
          '......~~..#~.',
          '.....^L~..##',
          '....".~~."#',
          ' ..^..~...',
          '  .......',
          '   .....',
        ],
      },
      {
        name: 'The Broken Dam', art: 'storm', goal: 'Defeat all enemies', rain: true, flow: [0, 1],
        story: 'The old dam held back a river. It is holding back an ocean now, and it is losing.',
        tactic: 'โจมตีเขื่อนร้าว 2 ครั้งให้น้ำท่วมที่ราบ ใครจบเทิร์นในน้ำจะถูกพัดไป 1 ช่อง ปล่อยให้น้ำพาศัตรูไปลงเหว',
        quest: { kind: 'fall', n: 3 },
        foes: [[3, 8, 3], [4, 9, 1, 'stormer'], [3, 7, 6, 'sentinel'], [3, 8, 0, 'reaver'], [4, 9, 5]],
        extra: [[3, 7, 1, 'fang'], [4, 8, 7, 'bomber']],
        waves: [{ turn: 3, foes: [[3, 8, 4, 'fang'], [3, 7, 2]] }, { turn: 5, foes: [[4, 9, 1, 'sniper'], [3, 8, 6]] }],
        dam: 10,
        grid: [
          '       ~~..',
          '      D~~.^.',
          '     ..~~.^^.',
          '    .^.~~..^..',
          '   ..".~~...L.',
          '  .^...~~~..".',
          ' ....^.~~~..^.',
          '.......~~~.^..',
          '.....^.~~..M.',
          '.......~~.^.',
          '..^...^##..',
          ' ..."..##.',
          '  .....##',
          '   ....#',
        ],
      },
      {
        name: 'Thunder Causeway', art: 'storm', objective: 'survive', turns: 6, goal: 'Hold out for 6 turns', rain: true, bolts: 2,
        story: 'The ferries can only cross between thunderclaps. Hold the causeway while they load.',
        tactic: 'พังเขื่อนตอนศัตรูรวมกันบนที่ราบ แล้วช็อตทีเดียว แต่เทิร์นคู่ฟ้าผ่าฝั่งเรา 2 คน อย่ายืนในน้ำ',
        quest: { kind: 'storm', n: 5 },
        foes: [[3, 7, 4, 'sentinel'], [3, 6, 3], [4, 9, 4, 'stormer'], [3, 8, 6, 'fang'], [4, 10, 3]],
        extra: [[3, 8, 1, 'reaver'], [4, 9, 6, 'bomber']],
        waves: [
          { turn: 2, foes: [[3, 8, 5]] },
          { turn: 3, foes: [[4, 9, 1, 'stormer'], [3, 8, 3, 'reaver']] },
          { turn: 4, foes: [[3, 8, 7], [3, 9, 5, 'fang']] },
          { turn: 5, foes: [[3, 8, 4, 'sentinel'], [4, 9, 4]] },
        ],
        dam: 9,
        grid: [
          '       ....',
          '      D~~...',
          '     .~~.^...',
          '    .~~..^....',
          '   .~..~~..~..',
          '  ..^.~.~~~..^',
          ' ...^...~..^..',
          '.......^......',
          '.......M~..^.',
          '.....^~~~...',
          '...~.~.~L..',
          ' ..~~.....',
          '  ..~....',
          '   .....',
        ],
      },
      {
        name: 'Sunken Bells', art: 'storm', objective: 'crystals', goal: 'Break both rift crystals', rain: true, flood: 3,
        story: 'Two crystal bells ring under the water, and with every note the water climbs. Reach them while there is still ground to stand on.',
        tactic: 'น้ำเพิ่มขึ้นทุก 2 เทิร์น หรือโจมตีเขื่อน 2 ครั้งให้ท่วมทันที แล้วใช้สายฟ้าช็อตทั้งผืนน้ำ',
        quest: { kind: 'shock', n: 6 },
        foes: [[4, 6, 0, 'stormer'], [3, 5, 1], [4, 8, 8, 'winter'], [3, 6, 6], [4, 9, 4, 'siphon']],
        extra: [[3, 8, 5, 'reaver'], [4, 7, 1]],
        waves: [{ turn: 3, foes: [[3, 8, 2, 'fang']] }, { turn: 5, foes: [[3, 8, 6], [4, 9, 3]] }],
        dam: 10,
        grid: [
          '       ....',
          '      ..^^..',
          '     D^C^....',
          '    ..^...~...',
          '   .....~~..^.',
          '  .^..M~..^^^.',
          ' ....^.~~.^A^.',
          '.......~~.^...',
          '.....^.~..".L',
          '.......~~...',
          '..^..".~^C^',
          ' .....~~^.',
          '  ..^....',
          '   .....',
        ],
      },
      {
        name: 'Eye of the Storm', art: 'storm', goal: 'Defeat all enemies', rain: true, bolts: 1, gale: [0, 1],
        story: 'The stairs to the citadel hang in the open air. Wind on one side, lightning on the other, and Vorath’s best in between.',
        tactic: 'เทิร์นคู่มีฟ้าผ่า ทุก 3 เทิร์นมีลม พังเขื่อนตอนศัตรูยืนที่ต่ำ และพาพวกเราขึ้นเนินก่อน',
        quest: { kind: 'chain', n: 5 },
        foes: [[3, 6, 3, 'sentinel'], [4, 9, 0, 'stormer'], [3, 8, 3, 'fang'], [4, 8, 6], [3, 5, 0, 'reaver']],
        extra: [[4, 10, 3], [3, 7, 4]],
        waves: [{ turn: 3, foes: [[3, 8, 1, 'fang']] }, { turn: 5, foes: [[3, 9, 4], [4, 9, 1, 'siphon']] }],
        dam: 10,
        grid: [
          '       .#..',
          '      ..#.^.',
          '     D^..#.^.',
          '    ..~..#....',
          '   .~~.^.#..^.',
          '  ..~~...#..^.',
          ' ...~~.^..#...',
          '......~~..".#.',
          '.....^.~~.^.M',
          '......".#~..',
          '..#..^.L#~.',
          ' ...#..".#',
          '  ....#..',
          '   .....',
        ],
      },
      {
        name: 'The Storm Citadel', art: 'storm', objective: 'boss', goal: 'Defeat Vorath, the Tempest King', rain: true, bolts: 1, bossHp: 40,
        story: 'Vorath remembers when the storm was worshipped. He means to be remembered again, by whoever is still above the water.',
        tactic: 'ช่วงที่ 2 ฟ้าผ่าทุกเทิร์น ช่วงที่ 3 น้ำเพิ่มอีก เก็บเขื่อนไว้พังตอนองครักษ์ลงมาที่ต่ำ',
        quest: { kind: 'turns', n: 7 },
        foes: [[5, 9, 2, 'gale'], [4, 9, 0, 'stormer'], [3, 8, 4, 'sentinel'], [3, 9, 5]],
        extra: [[4, 9, 4, 'siphon'], [4, 10, 4, 'bomber']],
        waves: [{ turn: 4, foes: [[3, 10, 5, 'fang']] }, { turn: 6, foes: [[4, 10, 3]] }],
        dam: 11,
        grid: [
          '       ^^..',
          '      D^^...',
          '     .~.^^^..',
          '    .~~..^^A^.',
          '   ..~~..^AA^.',
          '  ...~~...^^^.',
          ' .^..~..~..^..',
          '......~~~~....',
          '......^~#~.".',
          '.....M~##~L.',
          '..^...~#~..',
          ' ....."~..',
          '  ..^....',
          '   .....',
        ],
      },
    ].map(sketch),
  )
  // Flanking routes have different cover and choke points on each battlefield.
  const flanks = [
    {
      ridges: [
        [-1, 5],
        [-1, 6],
        [0, 10],
        [1, 10],
        [6, -1],
        [7, -1],
        [10, 3],
        [10, 4],
      ],
      cover: [
        [-2, 7],
        [3, 11],
        [8, -2],
        [11, 2],
      ],
      gaps: [
        [5, -1],
        [5, 10],
      ],
    },
    {
      ridges: [
        [-2, 6],
        [-1, 6],
        [2, 10],
        [3, 10],
        [9, -1],
        [10, 0],
        [10, 1],
        [10, 5],
      ],
      cover: [
        [-1, 8],
        [1, 11],
        [7, -1],
        [11, 4],
      ],
      gaps: [
        [4, -1],
        [4, 10],
        [10, 2],
      ],
    },
    {
      ridges: [
        [-1, 7],
        [-1, 8],
        [0, 9],
        [4, 10],
        [5, 10],
        [8, -1],
        [10, 2],
        [10, 3],
      ],
      cover: [
        [-2, 5],
        [1, 10],
        [6, -1],
        [11, 5],
      ],
      gaps: [
        [5, -1],
        [8, -2],
        [10, 4],
        [2, 11],
      ],
    },
  ]
  for (const [i, f] of flanks.entries()) {
    maps[i].high.push(...f.ridges.map(([x, y]) => tileId(x, y)))
    maps[i].gaps.push(...f.gaps.map(([x, y]) => tileId(x, y)))
    maps[i].props.push(...f.cover.map(([x, y]) => [tileId(x, y), 2]))
  }
  const props = [
    null, // Retired prop ID kept for save compatibility.
    ['Life rune', 0, 'Either side restores 18 HP here at the start of each turn.'],
    ['Brush', 0, 'Halves ranged hits. Firebow and Starfall ignite connected brush, even under allies.'],
    null, // Retired prop ID kept for save compatibility.
    ['Rift crystal', 90, 'Each crystal halves direct damage to Azhar. Seals and terrain bypass his ward.'],
    ['Ice Wall', 32, 'Blocks movement. Shatter it to reopen the route.'],
    ['Snow cornice', 1, 'Hit it to start an avalanche: 45 damage to everyone in its path, then a one-tile shove.'],
    ['Cracked dam', 2, 'Two hero attacks of any strength break it. The water then floods low ground across the field for good.'],
  ]
  const perks = [
    ['Windstride', 'Heroes gain one extra step and cross water without penalty.', 0],
    ['Afterglow', 'Every seal heals heroes instead of hurting them.', 6],
    ['Wildfire', 'Burning brush deals 48 damage to enemies and spares your heroes.', 8],
    ['Well of Stars', 'All heroes regain 10 MP at the start of each turn.', 5],
    ['Meteor Shove', 'Enemies slammed by Repulse are set ablaze: the tile burns for 22 over two turns.', 2],
    ['Perfect Unison', 'Heroes who assist or pincer strike twice as hard.', 1],
    ['Undertow', 'Enemies standing in water take 10 more from direct hits.', 4],
    ['Assassin’s Eye', 'Rear strikes deal 12 more damage.', 1],
    ['Soul Harvest', 'Defeating an enemy restores 15 HP and 15 MP to the hero who struck.', 3],
    ['Second Dawn', 'The first hero to fall in each battle rises at once with a quarter of their HP.', 3],
    ['Overture', 'Heroes begin each battle with 40 ultimate charge.', 10],
    ['Bastion', 'Guard also restores 20 HP.', 11],
    ['Slow Venom', 'Poison deals 14 each turn instead of 6.', 9],
    ['Skyborn', 'Strikes from higher ground deal 10 more damage.', 0],
    ['Quicksilver', 'Special skills recover one turn sooner. Ultimates are unchanged.', 6],
    ['Sunder', 'Hits fill the enemy Break bar 50% faster.', 2],
  ]
  const alive = (s, enemy) => s.units.filter((u) => u.hp > 0 && u.enemy === enemy)
  const at = (s, p) => s.units.find((u) => u.hp > 0 && u.p === p)
  const obj = (s, p) => s.board[p]?.obj
  const floor = (s, p) => !!s.board[p] && s.board[p].ground !== 'gap'
  const open = (s, p) => floor(s, p) && !obj(s, p) && !at(s, p)
  const rifts = (s) => cells.filter((p) => obj(s, p)?.kind === 4).length
  const height = (s, p) => s.board[p].h
  const mark = (s, p) => s.marks.find((m) => m.p === p)
  // Snake numbering keeps every successive pair adjacent.
  function deploymentTiles(level) {
    const left = level === 1 ? 16 : 15
    return [2, 1, 0, 10, 11, 12].map((d) => left + d)
  }
  function deploy(s) {
    s.deploying = true
    arrange(s, deploymentTiles(s.level).slice(0, s.party.length))
    return s
  }
  // Only a fresh, uncommitted battle can change its opening positions.
  function arrange(s, positions) {
    const tiles = deploymentTiles(s.level)
    if (
      !s.deploying ||
      s.turn !== 1 ||
      positions.length !== s.party.length ||
      new Set(positions).size !== positions.length ||
      positions.some((p) => !tiles.includes(p) || !floor(s, p) || obj(s, p) || at(s, p)?.enemy)
    )
      throw Error('Invalid deployment')
    positions.forEach((p, i) => {
      s.units[i].p = p
    })
    s.marks = s.hard ? positions.map((p) => ({ p, n: 30 })) : []
    rememberTurn(s)
  }
  // Keep old campaign saves, undo snapshots and Time Fold on the same terrain rules.
  const manaSites = [
    [35, 62],
    [32, 66],
    [32, 63],
    [34, 76], [33, 72], [32, 82],
  ]
  const extraLifeSites = [[74], [71], [], [], [], []]
  function addLifeSites(board, level) {
    for (const p of extraLifeSites[level] || []) {
      const tile = board[p]
      if (tile && !tile.rune && tile.ground !== 'gap' && !tile.obj) tile.rune = true
    }
  }
  const manaBonus = 20
  function placeMana(board, level) {
    for (const p of manaSites[level] || []) {
      const t = board[p]
      if (t && !t.rune && t.ground !== 'gap' && !t.obj) t.rune = 'mana'
    }
  }
  // Stance an enemy can lose before Break. Saves from before this raise also move up.
  const stance = (k) => (k === 5 ? 120 : 80)
  function migrateTerrain(s) {
    for (const snapshot of [s, s.dawn]) {
      for (const u of snapshot?.units || []) {
        if (!u.enemy) {
          if (u.k !== 13) u.gauge ??= 0
          continue
        }
        u.strain ??= 0
        u.limit = stance(u.k)
      }
    }
    if (cells.some((p) => !s.board[p] || (s.dawn?.board && !s.dawn.board[p]))) {
      const fresh = start(s.level).board
      for (const board of [s.board, s.dawn?.board])
        if (board) for (const p of cells) board[p] ??= structuredClone(fresh[p])
    }
    for (const board of [s.board, s.dawn?.board])
      for (const tile of Object.values(board || {}))
        if (tile.obj?.kind === 1) {
          delete tile.obj
          tile.rune = true
        }
    if (!s.manaMap) {
      placeMana(s.board, s.level)
      if (s.dawn?.board) placeMana(s.dawn.board, s.level)
      s.manaMap = true
    }
    if (!s.lifeMap) {
      addLifeSites(s.board, s.level)
      if (s.dawn?.board) addLifeSites(s.dawn.board, s.level)
      s.lifeMap = true
    }
    if (s.deploying && s.party.some((_, i) => !deploymentTiles(s.level).includes(s.units[i].p))) deploy(s)
    if (s.mountainMap) return
    for (const board of [s.board, s.dawn?.board]) {
      for (const tile of Object.values(board || {})) {
        if (tile.h === 2) tile.h = 0
        if ([0, 3].includes(tile.obj?.kind)) delete tile.obj
      }
      for (const p of maps[s.level].peaks) if (board?.[p]?.h === 1) board[p].h = 2
    }
    s.mountainMap = true
    delete s.spireMap
  }
  // Later chapters lean on terrain and new foes, so health climbs more gently there.
  const growth = (level) => (level < 6 ? level * 7 : 24 + (level - 6) * 2)
  function makeUnit([k, p, job], i, level, hard, tower) {
    const invaders = { sentinel: 'Iron Sentinel', siphon: 'Mana Reaper', eater: 'Veyron', rime: 'Hrimgar', gale: 'Vorath' }

      const [name, role, base, steps, actions] = cast[k],
        enemy = !heroes.includes(k),
        [maxMp, regen] = mana[heroes.indexOf(k)] || [60, 0]
      const max = base + (!enemy ? 0 : tower ? Math.round((tower.floor - 1) * 5 + (tower.floor ** 2 * (tower.size - 2)) / 5) + (k === 5 ? tower.floor * 4 : 0) : growth(level) + (hard ? 18 : 0) + (k === 5 ? maps[level].bossHp || 0 : 0))
      return {
        id: i,
        k,
        name: raiders[job]?.name || invaders[job] || name,
        role: job === 'fang' ? 'Pack Hunter' : job === 'winter' ? 'Ice Witch' : job === 'bomber' ? 'Bombardier' : job === 'eater' ? 'Sun Eater' : job === 'howler' ? 'Snow Hunter' : job === 'stormer' ? 'Storm Witch' : job === 'rime' ? 'Winter King' : job === 'gale' ? 'Tempest King' : invaders[job] || (job === 'sniper' ? 'Rift Sniper' : job === 'reaver' ? 'Reaver' : role),
        ...(enemy ? { job, strain: 0, limit: stance(k) } : { gauge: 0 }),
        enemy,
        p,
        hp: max,
        max,
        maxMp,
        regen,
        mp: Math.ceil(maxMp * 0.6),
        steps: raiders[job]?.steps || (job === 'sentinel' ? 2 : job === 'reaver' ? 4 : job === 'sniper' ? 2 : steps),
        actions,
        guard: false,
        bound: false,
        acted: false,
        moved: false,
      }
  }
  // The Endless Tower. Floor and seed decide the field, the foes and their places, so a saved climb never changes.
  const BOSS_EVERY = 5
  function dice(seed) {
    let n = seed >>> 0
    return (size) => {
      n = (n + 0x6d2b79f5) >>> 0
      let t = Math.imul(n ^ (n >>> 15), 1 | n)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * size)
    }
  }
  function towerLevel({ floor, seed }) {
    const boss = floor % BOSS_EVERY === 0
    const pool = [...maps.keys()].filter((i) => (maps[i].objective === 'boss') === boss)
    if (boss) return pool[(floor / BOSS_EVERY - 1) % pool.length]
    // Walk a shuffled deck, so every field appears once before any returns.
    const nth = floor - 1 - Math.floor(floor / BOSS_EVERY), deck = [], roll = dice(seed + Math.floor(nth / pool.length) * 977)
    while (pool.length) deck.push(pool.splice(roll(pool.length), 1)[0])
    return deck[nth % deck.length]
  }
  function towerFoes(map, { floor, seed }, size, board) {
    if (map.objective === 'boss') return null
    const roll = dice(seed ^ Math.imul(floor, 2654435761))
    const kinds = [[3], [4], [3], [3, 'fang'], [3, 'howler'], [4, 'bomber'], [4, 'stormer'],
      ...(floor > 2 ? [[4, 'winter'], [3, 'reaver'], [3, 'sentinel']] : []), ...(floor > 4 ? [[4, 'sniper'], [4, 'siphon']] : [])]
    const spots = [...new Set([...map.foes, ...(map.extra || []), ...(map.waves || []).flatMap((w) => w.foes)].map(([, p]) => p))]
      .filter((p) => board[p].ground !== 'gap' && !board[p].obj)
    const n = Math.min(spots.length, 6, 3 + Math.floor(floor / 4) + size - 3)
    return Array.from({ length: n }, () => {
      const [k, job] = kinds[roll(kinds.length)]
      return [k, spots.splice(roll(spots.length), 1)[0], job]
    })
  }
  // Between floors everyone recovers a third of their health, and the fallen stand up again, barely.
  const rested = (s) => s.party.map((_, i) => (s.units[i].hp > 0 ? Math.min(1, s.units[i].hp / s.units[i].max + 1 / 3) : 1 / 3))
  function climb(tower, perks = [], party = [0, 1, 2]) {
    return start(towerLevel(tower), perks, false, party, { ...tower, size: party.length })
  }
  function carry(s) {
    if (s.tower?.health && s.deploying)
      s.party.forEach((_, i) => (s.units[i].hp = Math.max(1, Math.ceil(s.units[i].max * (s.tower.health[i] ?? 1)))))
    return s
  }
  function start(level = 0, perks = [], hard = false, party = [0, 1, 2], tower = null) {
    const map = maps[level],
      board = {}
    for (const p of cells)
      board[p] = {
        h: map.peaks.includes(p) ? 2 : +map.high.includes(p),
        ground: map.water.includes(p) ? 'water' : 'stone',
      }
    for (const [p, k] of map.props) {
      if (k === 2) board[p].ground = 'brush'
      else if (k === 1) board[p].rune = true
      else {
        const hp = k === 4 && map.objective === 'crystals' ? 150 : props[k][1]
        board[p].obj = { kind: k, hp, max: hp }
      }
    }
    for (const p of map.gaps) board[p] = { h: 0, ground: 'gap' }
    for (const [p, tile] of map.tiles || []) board[p] = structuredClone(tile)
    if (
      party.length < 3 ||
      party.length > 5 ||
      new Set(party).size !== party.length ||
      party.some((k) => !heroes.includes(k))
    )
      throw Error('Invalid party')
    placeMana(board, level)
    addLifeSites(board, level)
    const spawn = [
      ...map.heroes,
      ...([[7, 25], [7, 38], [17, 26]][level] || [25, 26]),
    ]
    const roster = (tower && towerFoes(map, tower, party.length, board)) || [...map.foes, ...(map.extra || []).slice(0, party.length - 3)]
    const units = [...party.map((k, i) => [k, spawn[i]]), ...roster].map((v, i) => makeUnit(v, i, level, hard, tower))
    if (perks.includes(10)) for (const u of units) if (!u.enemy) u.gauge = 40
    return rememberTurn({
      mountainMap: true,
      manaMap: true,
      lifeMap: true,
      party,
      board,
      units,
      level,
      perks,
      hard,
      ...(tower ? { tower } : {}),
      turn: 1,
      critSeed: Math.floor(Math.random() * 4294967296),
      seed: Math.floor(Math.random() * 4294967296),
      // Tower floors are short: only a stage that must be held keeps its reinforcements.
      waves: tower && !['survive', 'boss'].includes(map.objective) ? [] : structuredClone(map.waves || []),
      cracks: [],
      feats: { shock: 0, fall: 0, assist: 0, chain: 0, slide: 0, storm: 0 },
      strikes: [],
      marks: hard ? units.slice(0, party.length).map((u) => ({ p: u.p, n: 30 })) : [],
      log: [map.story],
      result: null,
    })
  }
  function check(s) {
    if (s.practice) return null
    if (!alive(s, false).some((v) => v.k !== 13)) s.result = 'lost'
    else {
      const objective = maps[s.level].objective
      const cleared = objective === 'crystals' ? !rifts(s)
        : objective === 'boss' ? !alive(s, true).some(u => u.k === 5)
        : objective === 'survive' ? s.turn > maps[s.level].turns || (!s.waves?.length && !alive(s, true).length)
        : !s.waves?.length && !alive(s, true).length
      if (cleared) s.result = 'won'
    }
    return s.result
  }
  // Weighted shortest paths. Friendly units can be crossed but never share a destination.
  function paths(s, u, budget = u.bound ? 0 : u.steps + Number(!u.enemy && s.perks.includes(0))) {
    const out = { [u.p]: { cost: 0, path: [] } },
      queue = [u.p]
    while (queue.length) {
      const p = queue.shift()
      for (const q of near(p)) {
        const other = at(s, q)
        if (!u.wings && (!floor(s, q) || obj(s, q) || (other && other.enemy !== u.enemy))) continue
        const cost =
          out[p].cost +
          1 +
          (u.wings
            ? 0
            : Math.max(0, height(s, q) - height(s, p)) +
              Number(s.board[q].ground === 'water' && (u.enemy || !s.perks.includes(0))) +
              Number(s.board[q].ground === 'snow' && u.job !== 'howler' && u.job !== 'rime' && (u.enemy || !s.perks.includes(0))))
        if (cost <= budget && (!out[q] || out[q].cost > cost)) {
          out[q] = { cost, path: [...out[p].path, q] }
          queue.push(q)
        }
      }
    }
    for (const p of Object.keys(out)) if (!open(s, +p)) delete out[p]
    return out
  }
  const range = (s, u, a) => skills[a].range + bonus(s, u, a)
  function targets(s, u, a, first = null) {
    if (a === 0) return u.moved ? [] : Object.keys(paths(s, u)).map(Number)
    if (!allowed(u, a)) return []
    if (!s.practice && (u.acted || cooldown(s, u, a) || u.mp < skills[a].cost || (skills[a].ultimate && u.gauge < 100))) return []
    if (a >= 14)
      return area(u.p, range(s, u, a)).filter(
        (p) => (floor(s, p) || [27, 48].includes(a)) && extraTarget(s, u, a, p),
      )
    if (a === 11) return [u.p]
    if (a === 6 && first !== null) {
      return area(first, 6).filter(
        (p) => floor(s, p) && p !== first && (mark(s, first) ? !mark(s, p) : !!at(s, p)),
      )
    }
    return area(u.p, range(s, u, a)).filter((p) => {
      const t = at(s, p),
        o = obj(s, p),
        ground = s.board[p].ground
      if (!floor(s, p)) return false
      if (a === 6) return mark(s, p) || t
      if (a === 2) return (t?.enemy || o) && (X(p) === X(u.p) || Y(p) === Y(u.p))
      if (a === 3) return open(s, p)
      if ([5, 9, 10].includes(a)) return true
      return !!(
        t?.enemy ||
        o ||
        (a === 4 && ground === 'water') ||
        (a === 8 && (flammable(s.board[p]) || ['ice', 'water', 'snow'].includes(ground)))
      )
    })
  }
  // Every tile a skill can reach from here, whether or not a target stands on it.
  function coverage(s, u, a, first = null) {
    if (a <= 0 || !skills[a]?.range) return []
    if (a === 6 && first !== null) return area(first, 6).filter((p) => floor(s, p))
    return area(u.p, range(s, u, a)).filter(
      (p) => (floor(s, p) || [27, 48].includes(a)) && (a !== 2 || X(p) === X(u.p) || Y(p) === Y(u.p)),
    )
  }
  // Thorn trails carry fire, never camouflage. Water underneath still conducts.
  function flammable(tile) {
    return tile.ground === 'brush' || !!tile.thornsUntil
  }
  function flood(s, p, ground) {
    const matches = (tile) => (ground === 'brush' ? flammable(tile) : tile.ground === ground)
    if (!matches(s.board[p])) return []
    const set = new Set([p])
    for (const a of set) for (const b of near(a)) if (matches(s.board[b])) set.add(b)
    return [...set]
  }
  // What a player is shown. The last blow to the dam also marks everything it would drown.
  function affected(s, a, p, from) {
    const list = struck(s, a, p, from)
    return obj(s, p)?.kind === 7 && obj(s, p).hp === 1 ? [...new Set([...list, ...floodPath(s, p)])] : list
  }
  function struck(s, a, p, from) {
    if (a === 39) return dragonPath(from, p)
    if (obj(s, p)?.kind === 6 && !at(s, p)) return [p, ...slidePath(s, p)]
    if (a >= 14) return footprint(s, a, p)
    if (a === 4 && s.board[p].ground === 'water') return flood(s, p, 'water')
    if (a === 8 && flammable(s.board[p])) return flood(s, p, 'brush')
    return [3, 5, 9, 10].includes(a) ? area(p).filter((q) => floor(s, q)) : [p]
  }
  function note(s, line) {
    s.log.push(line)
    if (s.log.length > 60) s.log.splice(1, 1)
  }
  const gain = (u, n) => (u.mp = Math.min(u.maxMp, u.mp + n))
  // Battle report. Whoever is acting is credited with everything their action sets off.
  let author = null
  // One action opens at most one crack in the dam, however many times it lands.
  let cracked = false
  function credited(u, run) {
    const last = author, before = cracked
    author = u
    cracked = false
    try {
      return run()
    } finally {
      author = last
      cracked = before
    }
  }
  // Spirits count for the hero who called them.
  const heroOf = (s, u) => (!u || u.enemy ? null : u.k === 13 ? (s.units[u.owner] ?? null) : u)
  function count(s, u, key, n = 1) {
    const hero = heroOf(s, u)
    if (s.practice || !hero || !(n > 0)) return
    s.tally ??= {}
    const row = (s.tally[hero.id] ??= { dealt: 0, healed: 0, taken: 0, kills: 0, crits: 0, breaks: 0, best: 0 })
    row[key] = key === 'best' ? Math.max(row.best, n) : row[key] + n
  }
  function wound(s, t, n, critical, by = author) {
    if (!t.enemy) return t.k === 13 ? undefined : count(s, t, 'taken', n)
    const hero = heroOf(s, by)
    if (!hero) {
      if (!s.practice && n > 0) s.wild = (s.wild || 0) + n
      return
    }
    count(s, hero, 'dealt', n)
    count(s, hero, 'best', n)
    if (critical) count(s, hero, 'crits')
    if (!t.hp) count(s, hero, 'kills')
  }
  // One row per hero of the party, the most valuable first in `mvp`. Saves from before the report have none.
  function report(s) {
    if (!s.tally) return null
    const rows = s.party.map((k, id) => ({ id, k, fallen: !s.units[id].hp, dealt: 0, healed: 0, taken: 0, kills: 0, crits: 0, breaks: 0, best: 0, ...s.tally[id] }))
    const worth = (r) => r.dealt + r.healed + r.taken * 0.3 + r.kills * 15 + r.breaks * 10
    const mvp = rows.reduce((a, b) => (worth(b) > worth(a) ? b : a))
    return { rows, mvp: worth(mvp) > 0 ? mvp.id : null, wild: s.wild || 0 }
  }
  function heal(s, u, n, fx) {
    const amount = Math.min(n, u.max - u.hp)
    if (amount > 0 && u.hp > 0) {
      u.hp += amount
      if (!u.enemy) count(s, author, 'healed', amount)
      fx.push({ p: u.p, num: '+' + amount, kind: 'heal', id: u.id, name: u.name })
      note(s, u.name + ' recovered ' + amount + ' HP.')
    }
  }
  // Facing is in board coordinates. A rotated or displaced enemy keeps its last attack direction.
  const facing = (t) => t.facing || [-1, 1]
  function hasCover(s, u, p = u.p) {
    return !u.briar && (s.board[p].ground === 'brush' || !!s.board[p].mist)
  }
  // Base ATK, MATK, DEF, MDEF, armor, accuracy, evade, crit chance and critical multiplier.
  const profiles = [
    [42,28,3,4,1,105,4,20,155], // Seren
    [15,34,4,7,0,103,6,16,145],
    [36,26,3,4,1,100,9,25,165],
    [28,12,2,4,2,100,0,16,145],
    [15,16,2,7,0,104,0,17,150],
    [38,39,3,4,1,110,0,20,160],
    [38,27,2,4,0,110,18,32,180],
    [14,29,3,8,0,106,5,14,145],
    [40,20,4,2,2,100,3,22,175],
    [16,34,2,7,0,105,7,20,155],
    [44,30,5,3,3,100,2,16,165],
    [14,30,3,6,0,108,10,18,150],
    [19,32,3,5,1,103,8,18,150],
    [34,49,4,4,1,105,4,20,150],
    [16,36,2,5,0,105,7,20,160], // Ignis
  ]
  function profile(u) {
    if (raiders[u.job]) return raiders[u.job].stats
    if (u.job === 'sentinel') return [28,10,6,1,10,100,0,12,150]
    if (u.job === 'siphon') return [12,20,2,8,0,105,6,14,150]
    if (['eater', 'rime', 'gale'].includes(u.job)) return [40,39,5,6,2,108,5,22,165]
    if (u.job === 'sniper') return [25,16,2,4,0,112,14,28,175]
    if (u.job === 'reaver') return [28,12,3,2,1,100,5,24,165]
    return profiles[u.k]
  }
  function attributes(u, s) {
    const [atk,matk,def,mdef,armor,aim,evade,crit,mult] = profile(u)
    const spell = u.job !== 'bomber' && u.job !== 'sniper' && [1,4,5,7,9,11,12,13,14].includes(u.k)
    const boost = u.power || 0
    const extra = u.enemy && s ? power(s,u) - (spell ? matk : atk) + 4 : 0
    return {
      spell, atk: atk + boost + (u.atk || 0) + (spell ? 0 : extra),
      matk: matk + boost + (u.matk || 0) + (spell ? extra : 0),
      def: def + (u.def || 0), mdef: mdef + (u.mdef || 0), armor: armor + (u.armor || 0),
      aim: aim + (u.aim || 0), evade: evade + (u.evade || 0),
      crit: Math.min(100,crit + (u.crit || 0)), mult: mult + (u.mult || 0),
    }
  }
  // Existing skill powers are calibrated against four points of resistance.
  function contest(u,t,base,spell) {
    const a = attributes(u), b = attributes(t)
    const magic = spell ?? a.spell
    const attack = magic ? a.matk : a.atk
    const skill = base + 4 - profile(u)[magic ? 1 : 0]
    const defense = magic ? b.mdef : b.def
    const armor = magic ? 0 : b.armor
    return { magic, attack, skill, defense, armor, net: attack + skill - defense - armor }
  }
  function spellDamage(s,u,p,n,fx,kind,magic) {
    const t = at(s,p)
    if (t?.enemy) hit(s,p,Math.max(1,contest(u,t,n,magic).net),fx,kind,null,false,false,false,u)
    else if (obj(s,p)) hit(s,p,n,fx,kind)
  }
  function strike(s, u, t, base, from = u.p, aimed = true) {
    const d = dist(from, t.p)
    const cover = d > 1 && hasCover(s, t)
    const ward = t.k === 5 ? 2 ** rifts(s) : 1
    const blessed = (n) => !u.enemy && s.perks.includes(n)
    const high = height(s, from) > height(s, t.p) ? (blessed(13) ? 20 : 10) : 0
    const [fx, fy] = facing(t)
    const dx = X(from) - X(t.p),
      dy = Y(from) - Y(t.p)
    const dot = fx * dx + fy * dy,
      cross = Math.abs(fx * dy - fy * dx)
    const side = !aimed || !t.enemy ? null : Math.abs(dot) < cross ? 'flank' : dot < 0 ? 'rear' : 'front'
    const angle = side === 'rear' ? (blessed(7) ? 24 : 12) : side === 'flank' ? 5 : 0
    const stats = attributes(u), target = attributes(t)
    const contestInfo = contest(u,t,base)
    const wet = blessed(6) && s.board[t.p].ground === 'water' ? 10 : 0
    const trait = !t.enemy || !aimed ? 0 : u.k === 2 && d >= 3 ? 6 : u.k === 9 && (t.bound || t.frost) ? 8 : 0
    const raw = Math.max(1,contestInfo.net + high + angle + wet + trait)
    const beforeCrit = Math.max(1,Math.ceil(raw / (cover ? 2 : 1) / ward))
    const bow = aimed && u.k === 2 && t.enemy
    const far = bow && d === range(s, u, 8)
    const aimBonus = high ? height(s, from) * 10 : 0
    const accuracy = !aimed || t.bound ? 100 : Math.max(5,Math.min(100,
      stats.aim - target.evade - (bow && cover ? 20 : 0) - (far ? 15 : 0) +
      aimBonus + (side === 'rear' ? 10 : 0)))
    return { ...contestInfo, base: raw-high-angle, high, angle, side, cover, ward, damage: beforeCrit, accuracy, far,
      aimBonus, crit: stats.crit, multiplier: stats.mult }
  }
  function phase(u) {
    if (u.k !== 5) return 0
    const stage = u.hp * 3 <= u.max ? 3 : u.hp * 3 <= 2 * u.max ? 2 : 1
    return Math.max(stage, u.stage || 1)
  }
  function charge(u, amount) {
    if (!u || u.enemy || u.k === 13 || !u.hp) return 0
    const old = u.gauge ?? 0
    u.gauge = Math.min(100, old + amount)
    return u.gauge - old
  }
  function damageCharge(u, loss) {
    if (!loss || loss >= u.hp || u.k === 13) return 0
    const amount = 5 + Math.ceil(50 * loss / u.max) + (u.k === 8 ? 5 : 0)
    return Math.min(amount, 30 - (u.hurtCharge || 0), 100 - u.gauge)
  }
  function actionCharge(s, u, a, fx, info) {
    const hits = fx.filter(e => e.num?.startsWith('−') && s.units[e.id]?.enemy)
    if (u.k === 13) {
      if (hits.length) charge(s.units[u.owner], 5)
      return
    }
    const broken = fx.some(e => e.num === 'BREAK')
    const affinity = {
      0: broken,
      1: hits.length > 1 && fx.some(e => e.element === 'shock'),
      2: hits.length && height(s, u.p) > 0,
      6: info?.side === 'rear' || hits.some(e => s.units[e.id].poison),
      7: fx.some(e => e.kind === 'heal' && e.id != null && s.units[e.id].hp - Number(e.num) <= s.units[e.id].max * 0.4),
      9: hits.some(e => s.units[e.id].frost),
      14: fx.some(e => e.element === 'kindle'),
      10: a === 27 || a === 28,
      11: a === 30 || a === 31,
    }[u.k]
    const bonus = (broken ? 15 : 0) + (hits.some(e => e.dead) ? 10 : 0) +
      (hits.some(e => e.fall) ? 15 : 0) + (fx.some(e => e.element) ? 10 : 0) + (affinity ? 5 : 0)
    charge(u, 20 + Math.min(30, bonus))
  }
  // Previews always resolve normal hits. Never draw or inspect the next roll in a forecast.
  const forecasting = new WeakSet()
  function roll(s, key, chance) {
    s[key] = (Math.imul(s[key] ?? s.seed ?? 5489,1664525) + 1013904223) >>> 0
    return s[key] / 4294967296 * 100 < chance
  }
  function mitigate(s,t,n) {
    if (t?.exposed) n = Math.ceil(n * 1.5)
    if (t?.guard) n = Math.ceil(n / 2)
    if (t?.broken) n = Math.ceil(n * 1.25)
    if (t) n = Math.ceil(n * toughness(s,t) - 1e-9)
    return n
  }
  function outcomes(s,t,shot) {
    return { damage:mitigate(s,t,shot.damage), crit:shot.crit,
      critDamage:mitigate(s,t,Math.ceil(shot.damage * shot.multiplier / 100)) }
  }
  function hit(s, p, n, fx, kind = 'hit', source = null, aimed = true, fall = false, seal = false, areaSource = null) {
    const t = at(s, p),
      o = obj(s, p),
      victim = t || o
    if (!victim) return
    if (!t && o.kind === 7) return crackDam(s, p, o, fx)
    const detail = source && t ? strike(s, source, t, n, source.p, aimed) : null
    const before = t && phase(t)
    const shot = detail || (areaSource && t && {damage:n,crit:attributes(areaSource).crit,multiplier:attributes(areaSource).mult})
    const odds = shot ? outcomes(s,t,shot) : null
    const critical = !!odds && !forecasting.has(s) && roll(s,'critSeed',odds.crit)
    if (odds) n = critical ? odds.critDamage : odds.damage
    else if (!fall) n = mitigate(s,t,n)
    const name = t ? t.name : props[o.kind][0]
    const energy = !s.practice && t && !t.enemy && (source?.enemy || seal)
      ? damageCharge(t, n) : 0
    const lost = Math.min(n, victim.hp)
    victim.hp -= lost
    if (t) wound(s, t, lost, critical, source || areaSource || author)
    else if (o.kind === 4) count(s, source || areaSource || author, 'dealt', lost)
    const risen = t && !t.enemy && t.k !== 13 && !t.hp && s.perks.includes(9) && !s.practice && !s.risen
    if (risen) {
      s.risen = true
      t.hp = Math.ceil(t.max / 4)
    }
    const entry = { p, num: '−' + n, kind, dead: !victim.hp, unit: t?.k, id: t?.id, name, detail, odds, critical }
    fx.push(entry)
    if (risen) fx.push({ p, num: '+' + t.hp, kind: 'heal', id: t.id, name: t.name })
    const slayer = source || areaSource
    if (t?.enemy && !t.hp && slayer?.hp && !slayer.enemy && s.perks.includes(8)) {
      heal(s, slayer, 15, fx)
      gain(slayer, 15)
    }
    if (t?.enemy && !t.hp && slayer?.k === 6 && slayer.hp && !s.practice) {
      const amount = Math.min(15, slayer.maxMp - slayer.mp)
      gain(slayer, amount)
      slayer.hidden = true
      if (amount) fx.push({ p: slayer.p, num: '+' + amount, kind: 'guard', id: slayer.id, name: slayer.name })
    }
    if (energy) {
      t.hurtCharge = (t.hurtCharge || 0) + charge(t, energy)
      entry.energy = energy
    }
    // A critical wears the stance faster, by the damage it really deals. A foe back on its feet holds firm for one turn.
    if (t?.enemy && t.hp && !t.broken && !fall && !(t.steady >= s.turn)) {
      t.strain = Math.min(t.limit, t.strain + Math.ceil(n * (detail?.ward || 1) * (s.perks.includes(15) ? 1.5 : 1)))
      if (t.strain >= t.limit) {
        t.broken = t.stopped = t.bound = true
        count(s, source || areaSource || author, 'breaks')
        fx.push({ p, kind: 'gold', num: 'BREAK', offset: 46 })
      }
    }
    // Ragnar's blows share the fire palette but carry no flame.
    if (kind === 'fire' && t?.enemy && t.hp && source?.k !== 8)
      scorch(s, t, fx, (source || areaSource || author)?.k === 14 ? source || areaSource || author : null)
    if (before && t.hp && phase(t) > before) {
      t.stage = phase(t)
      t.eclipseTurn = s.turn
      fx.push({ p, kind: 'arc', num: '◆ ' + phase(t), offset: 76 })
    }
    note(s, name + ' took ' + n + ' damage' + (victim.hp ? '.' : ' and fell.'))
    if (o?.kind === 5 && !o.hp) fx.push({ p, iceBreak: true, kind: 'guard' })
    if (o && !o.hp) {
      delete s.board[p].obj
      if (o.kind === 6) avalanche(s, p, o.dir, fx)
    }
  }
  // The dam only answers to heroes, so the party alone decides when the water comes.
  function crackDam(s, p, o, fx) {
    if (!author || author.enemy || cracked) return
    cracked = true
    o.hp--
    if (o.hp) {
      fx.push({ p, kind: 'guard', element: 'crack' })
      return note(s, 'The dam cracks.')
    }
    const path = floodPath(s, p)
    delete s.board[p].obj
    for (const q of path) if (s.board[q].ground !== 'water') floodTile(s, q, fx)
    fx.push({ p, kind: 'guard', element: 'surge', path })
    note(s, 'The dam bursts.')
  }
  // Low ground the dam would flood, nearest first. Hills, ravines and objects hold the water back.
  function floodPath(s, p) {
    const steps = new Map([[p, 0]])
    for (const [a, n] of steps)
      if (n < (maps[s.level].dam || 0))
        for (const b of near(a)) if (!steps.has(b) && floor(s, b) && !height(s, b) && !obj(s, b)) steps.set(b, n + 1)
    return [...steps.keys()]
  }
  // Snow rushes five tiles from the cornice and widens to three lanes after the first.
  function slidePath(s, p, dir = s.board[p].obj?.dir) {
    if (!dir) return []
    const [dx, dy] = dir, out = []
    for (let i = 1; i <= 5; i++)
      for (const side of i > 1 ? [0, -1, 1] : [0]) {
        const q = offset(p, dx * i + dy * side, dy * i + dx * side)
        if (q != null && height(s, q) < Math.max(1, height(s, p))) out.push(q)
      }
    return out
  }
  function avalanche(s, p, dir, fx) {
    const path = slidePath(s, p, dir)
    fx.push({ p, kind: 'guard', element: 'slide', path, dir })
    const caught = path.map((q) => at(s, q)).filter(Boolean)
    for (const q of path) {
      const tile = s.board[q], t = at(s, q)
      if (t || tile.obj) hit(s, q, 45, fx, 'guard')
      if (t?.enemy) feat(s, 'slide')
      delete tile.flame
      if (tile.ground === 'stone' || tile.ground === 'brush') tile.ground = 'snow'
    }
    // Farthest first, so a line of foes can all be carried along.
    for (const v of caught.reverse()) if (v.hp) shift(s, v, dir, fx)
  }
  // One tile of forced movement by wind, water or snow. Guard, wings and bosses hold their ground.
  function shift(s, v, [dx, dy], fx) {
    if (v.guard || v.wings || v.k === 5) return false
    const q = offset(v.p, dx, dy)
    if (q == null) return false
    if (!floor(s, q)) {
      fall(s, v, q, fx)
      return true
    }
    if (!open(s, q) || height(s, q) > height(s, v.p)) return false
    v.p = q
    fx.push({ p: q, kind: 'guard', drift: true, id: v.id })
    return true
  }
  const downwind = ([dx, dy]) => (a, b) => (X(b.p) - X(a.p)) * dx + (Y(b.p) - Y(a.p)) * dy
  // The current carries whoever ends the turn in the river one tile downstream.
  function current(s, fx) {
    const dir = maps[s.level].flow
    if (!dir) return
    for (const v of s.units.filter((v) => v.hp > 0).sort(downwind(dir))) {
      if (s.board[v.p].ground !== 'water') continue
      const q = offset(v.p, ...dir)
      if (q != null && ['water', 'gap'].includes(s.board[q].ground)) shift(s, v, dir, fx)
    }
  }
  // Gusts come every third turn. A hill, object or ally on the windward side gives shelter.
  const gusty = (s) => !s.practice && !!maps[s.level].gale && s.turn % (s.fury ? 2 : 3) === 0
  function sheltered(s, v) {
    const [dx, dy] = maps[s.level].gale, q = offset(v.p, -dx, -dy)
    return v.guard || v.wings || v.k === 5 || (q != null && (height(s, q) > height(s, v.p) || !!obj(s, q) || !!at(s, q)))
  }
  function gust(s, fx) {
    if (!gusty(s)) return
    const dir = maps[s.level].gale
    fx.push({ p: 55, kind: 'guard', element: 'gust', dir })
    const loose = s.units.filter((v) => v.hp > 0 && !sheltered(s, v)).sort(downwind(dir))
    for (let i = 0; i < 2; i++) for (const v of loose) if (v.hp) shift(s, v, dir, fx)
  }
  // Announced falling rocks and lightning. Lightning runs through every connected pool.
  function strikes(s, fx) {
    const struck = new Set()
    for (const m of s.strikes || []) {
      const wet = m.kind === 'bolt' && s.board[m.p].ground === 'water'
      const list = wet ? flood(s, m.p, 'water') : [m.p]
      fx.push({ p: m.p, kind: m.kind === 'bolt' ? 'arc' : 'gold', element: m.kind })
      for (const q of list) {
        const t = at(s, q)
        if (!t && q !== m.p) continue
        // Two bolts in one pool still hurt each unit once.
        if (t && struck.has(t.id)) continue
        if (t) struck.add(t.id)
        if (m.kind === 'bolt' && t?.enemy) feat(s, 'storm')
        hit(s, q, m.n, fx, m.kind === 'bolt' ? 'arc' : 'gold', null, true, false, !!t && !t.enemy)
      }
    }
    s.strikes = []
  }
  // Lightning seeks whoever stands highest on each side when the turn begins.
  function aimStorm(s) {
    const map = maps[s.level]
    if (!map.bolts || (!s.fury && s.turn % 2)) return
    for (const enemy of [false, true]) {
      const list = alive(s, enemy).sort((a, b) => height(s, b.p) - height(s, a.p) || a.hp - b.hp || a.id - b.id)
      for (const t of list.slice(0, enemy ? 1 : map.bolts)) s.strikes.push({ p: t.p, kind: 'bolt', n: 45 })
    }
  }
  // Each boss reshapes the arena once when a new phase begins, at the start of the next player turn.
  function bossShift(s, fx) {
    for (const u of alive(s, true)) {
      if (u.k !== 5 || s.practice) continue
      while ((u.shown || 1) < phase(u)) {
        u.shown = (u.shown || 1) + 1
        const second = u.shown === 2
        fx.push({ p: u.p, kind: 'arc', shift: u.job || 'azhar', stage: u.shown })
        if (u.job === 'eater') {
          // The black sun drinks the life runes, then drags every hero toward its hunger.
          if (second) for (const p of cells) { if (s.board[p].rune === true) delete s.board[p].rune }
          else
            for (const v of alive(s, false).sort((a, b) => dist(a.p, u.p) - dist(b.p, u.p)))
              for (let i = 0; i < 2; i++) {
                const q = near(v.p).filter((q) => open(s, q) && dist(q, u.p) < dist(v.p, u.p)).sort((a, b) => a - b)[0]
                if (q != null && dist(v.p, u.p) > 1) v.p = q
              }
        } else if (u.job === 'rime') {
          s.fury = true
          if (second) for (const p of cells) { if (s.board[p].ground === 'water') s.board[p].ground = 'ice' }
          else for (const p of cells) { const o = obj(s, p); if (o?.kind === 6) hit(s, p, 1, fx, 'guard') }
        } else if (u.job === 'gale') {
          s.fury = true
          if (!second) rise(s)
        } else if (second) {
          // Azhar's court catches fire under every hero.
          for (const v of alive(s, false)) if (s.board[v.p].ground !== 'water') s.board[v.p].flame = 2
        } else
          s.cracks = [...new Set([...(s.cracks || []), ...cells.filter((p) => dist(p, u.p) === 2 && floor(s, p) && !obj(s, p) && (X(p) + Y(p)) % 4 !== 1)])]
      }
    }
  }
  // Water climbs one ring over low stone.
  function rise(s) {
    const wet = cells.filter((p) => {
      const b = s.board[p]
      return ['stone', 'brush'].includes(b.ground) && !b.h && !b.obj && near(p).some((q) => s.board[q].ground === 'water')
    })
    for (const p of wet) s.board[p].ground = 'water'
    return wet
  }
  // Resolve elements from actual contacts, never from the animation palette.
  function steam(tile, p, fx) {
    delete tile.flame
    tile.mist = true
    fx.push({ p, kind: 'guard', element: 'mist' })
  }
  function floodTile(s, p, fx) {
    const tile = s.board[p]
    if (tile.flame) steam(tile, p, fx)
    tile.ground = 'water'
  }
  function ignite(s, p, fx, t = at(s, p)) {
    if (!t?.enemy || !t.poison) return
    delete t.poison
    fx.push({ p, kind: 'venom', element: 'combust' })
    for (const q of area(p)) {
      if (at(s, q)?.enemy) hit(s, q, q === p ? 30 : 15, fx, 'venom')
    }
  }
  function shatter(s, t, fx) {
    if (!t?.enemy || !t.frost) return
    if (!t.hp) {
      fx.push({ p: t.p, iceBreak: true, kind: 'guard' })
      return
    }
    // Break only the ice shell. The original control duration still applies.
    delete t.frost
    fx.push({ p: t.p, kind: 'guard', element: 'shatter' })
    hit(s, t.p, 30, fx, 'guard')
  }
  // Ignis brands with every hit. Fire from anyone sets a branded foe ablaze, and feeds a blaze that is already lit.
  function scorch(s, t, fx, mage) {
    if (t.burning) t.burning = 3
    else if (t.brand >= s.turn) {
      t.burning = 3
      t.burnBy = t.brandBy
      delete t.brand
      fx.push({ p: t.p, kind: 'fire', num: 'ABLAZE', element: 'kindle', offset: 46 })
    } else if (mage) {
      t.brand = s.turn + 2
      t.brandBy = mage.id
      fx.push({ p: t.p, kind: 'fire', element: 'brand' })
    }
  }
  function flashFire(s, p, fx, t) {
    ignite(s, p, fx, t)
    const tile = s.board[p]
    if (tile.ground === 'ice') {
      tile.ground = 'water'
      fx.push({ p, kind: 'guard', element: 'melt' })
    } else if (tile.ground === 'snow') {
      // Fire turns a drift and the snow around it into one pool.
      for (const q of area(p)) if (s.board[q].ground === 'snow') s.board[q].ground = 'water'
      fx.push({ p, kind: 'guard', element: 'melt' })
    } else if (tile.ground === 'water') steam(tile, p, fx)
    burn(s, p, fx)
  }
  function burn(s, p, fx) {
    const brush = flood(s, p, 'brush')
    if (brush.length) fx.push({ p, kind: 'fire', element: 'wildfire' })
    for (const q of brush) {
      ignite(s, q, fx)
      delete s.board[q].thornsUntil
      if (s.board[q].ground === 'brush') s.board[q].ground = 'stone'
      fx.push({ p: q, kind: 'fire' })
      if (!s.perks.includes(2) || at(s, q)?.enemy) hit(s, q, s.perks.includes(2) ? 48 : 24, fx, 'fire')
    }
  }
  // A fallen unit leaves its last safe position available for resurrection.
  // Stuns outright, whatever is left of the stance. A foe that has just recovered stays on its feet.
  function stagger(s, v, fx, always = false) {
    if (!v?.enemy || !v.hp || v.broken || (!always && v.steady >= s.turn)) return
    v.strain = v.limit
    v.broken = v.stopped = v.bound = true
    count(s, author, 'breaks')
    fx.push({ p: v.p, kind: 'gold', num: 'BREAK', offset: 46 })
  }
  function fall(s, v, gap, fx, from = v.p) {
    if (v.guard || v.wings) return
    // Bosses catch the ledge: a heavy blow and a broken stance instead of an instant kill.
    if (v.k === 5) {
      hit(s, v.p, 70, fx, 'gold')
      stagger(s, v, fx, true)
      return
    }
    fx.push({
      p: gap,
      from,
      fall: true,
      dead: true,
      unit: v.k,
      id: v.id,
      name: v.name,
      kind: 'gold',
      num: '−' + v.hp,
    })
    const lost = v.hp
    v.hp = 0
    wound(s, v, lost)
    if (v.enemy) feat(s, 'fall')
    note(s, v.name + ' fell into the abyss.')
  }
  function sweep(s, v, origin, fx) {
    const dx = X(v.p) - X(origin),
      dy = Y(v.p) - Y(origin)
    const alignment = (q) => (X(q) - X(v.p)) * dx + (Y(q) - Y(v.p)) * dy
    const dest = near(v.p)
      .filter((q) => alignment(q) > 0 && (open(s, q) || !floor(s, q)) && height(s, q) <= height(s, v.p))
      .sort((a, b) => alignment(b) - alignment(a) || Number(floor(s, b)) - Number(floor(s, a)))[0]
    if (dest == null) return
    if (!floor(s, dest)) fall(s, v, dest, fx)
    else v.p = dest
  }
  function shoveGap(s, u, from, t, target = t.p) {
    if (![3, 5].includes(u.k) || u.stopped || t.guard || t.wings || t.hidden || dist(from, target) !== 1)
      return
    const gap = offset(target, X(target) - X(from), Y(target) - Y(from))
    if (s.board[gap]?.ground === 'gap') return gap
  }
  function fallRisk(s, t, p) {
    if (s.practice || t.guard || t.wings || t.hidden || !near(p).some((q) => !floor(s, q))) return
    const trial = { ...s, units: s.units.map((v) => (v.id === t.id ? { ...v, p } : v)) }
    for (const u of alive(trial, true)) {
      if (u.k === 4 || u.stopped) continue
      const routes = paths(trial, u)
      for (const from of [u.p, ...Object.keys(routes).map(Number)]) {
        const gap = shoveGap(trial, u, from, t, p)
        if (gap != null) return { gap, from, enemy: u.name }
      }
    }
  }
  function repel(s, u, p, fx) {
    const dx = Math.sign(X(p) - X(u.p)),
      dy = Math.sign(Y(p) - Y(u.p))
    const t = at(s, p)
    hit(s, p, 26, fx, 'gold', u)
    if (!t?.hp) return
    let slide = 2
    for (let i = 0; i < slide; i++) {
      const q = t.p,
        next = offset(q, dx, dy)
      const adjacent = next != null
      if (adjacent && s.board[next].ground === 'gap') {
        fall(s, t, next, fx, p)
        break
      }
      if (!adjacent || !open(s, next) || height(s, next) > height(s, q)) {
        if (adjacent && floor(s, next)) hit(s, next, 30, fx, 'gold')
        hit(s, q, 30, fx, 'gold')
        if (s.perks.includes(4) && s.board[q].ground !== 'water') {
          s.board[q].flame = 2
          fx.push({ p: q, kind: 'fire' })
        }
        break
      }
      t.p = next
      if (s.board[next].ground === 'ice') slide = 4
      fx.push({ p: next, kind: 'gold' })
    }
  }
  function move(s, u, p) {
    if (!u.hp || s.result) return false
    const path = paths(s, u)[p]
    if (!path || u.moved) return false
    u.p = p
    u.moved = !s.practice
    return path.path
  }
  // All effects, including conditional reactions, share this path with the forecast.
  // Pincer: a free ally straight across the target, at half power with a bonus effect. Both sides can do it.
  // Assist: failing that, any free hero whose first skill reaches the target, at a third of its power,
  // without the flank, rear or trained-aim bonus.
  function chainPlan(s, u, t, from = u.p) {
    const pincer = pincerPlan(s, u, t, from)
    if (pincer.id != null || u.enemy || !t?.hp) return pincer
    let best = null, idle = null
    for (const v of alive(s, false)) {
      if (v === u || dist(v.p, t.p) > range(s, v, v.actions[0])) continue
      const reason = v.stopped || v.bound ? 'bound' : v.chainTurn === s.turn ? 'spent' : null
      if (reason) idle ||= { reason, helper: v.id }
      else {
        const c = helping(s, u, v, t, v.actions[0], 3)
        if (!best || c.damage > best.damage) best = c
      }
    }
    return best || idle || { reason: 'reach' }
  }
  function helping(s, u, v, t, action, share) {
    const base = v.enemy
      ? power(s, v)
      : ({ 1: 38, 4: 30, 8: 32, 35: v.damage }[action] ?? skills[action].base)
    const amount = Math.ceil((base * (!v.enemy && s.perks.includes(5) ? 2 : 1)) / share)
    return { id: v.id, target: t.id, leader: u.id, action, amount, pincer: share === 2, ...outcomes(s, t, strike(s, v, t, amount, v.p, share === 2)) }
  }
  // Who would help against each foe the first skill can hit from a tile, for the lines on the board.
  function helps(s, u, from = u.p) {
    const trial = { ...s, units: s.units.map((v) => (v.id === u.id ? { ...v, p: from } : v)) }
    const me = trial.units[u.id], a = me.actions[0]
    return targets(trial, me, a)
      .filter((p) => at(trial, p)?.enemy)
      .map((p) => predict(trial, me, a, p)?.chain)
      .filter((c) => c?.id != null)
  }
  function pincerPlan(s, u, t, from) {
    if (!t?.hp) return { reason: 'dead' }
    const dx = Math.sign(X(t.p) - X(from)),
      dy = Math.sign(Y(t.p) - Y(from))
    if (dx && dy) return { reason: 'line' }
    for (let d = 1; d <= 3; d++) {
      const p = offset(t.p, dx * d, dy * d)
      if (p == null || obj(s, p)) break
      const v = at(s, p)
      if (!v || v === u) continue
      if (v.enemy !== u.enemy) break
      const action = v.enemy ? (v.k === 4 ? 12 : 13) : v.actions[0]
      const range = v.enemy ? (v.k === 4 ? 3 : 1) : [1, 14, 20, 26].includes(action) ? 1 : 3
      if (d > range) return { reason: 'range', helper: v.id }
      if (v.stopped || v.bound) return { reason: 'bound', helper: v.id }
      if (v.chainTurn === s.turn) return { reason: 'spent', helper: v.id }
      return {
        ...helping(s, u, v, t, action, 2),
        effect: { 6: 'poison', 7: 'guard', 9: 'bind', 11: 'mana' }[v.k],
      }
    }
    return { reason: 'position' }
  }
  function assist(s, chain) {
    return credited(s.units[chain.id], () => assistNow(s, chain))
  }
  function assistNow(s, chain) {
    const fx = [],
      v = s.units[chain.id],
      t = s.units[chain.target],
      leader = s.units[chain.leader]
    if (!v?.hp || !t?.hp || v.chainTurn === s.turn || s.result) return fx
    v.chainTurn = s.turn
    if (!v.enemy) {
      feat(s, 'assist')
      if (chain.pincer) feat(s, 'chain')
    }
    if (!s.practice && !v.enemy) {
      charge(leader, 10)
      charge(v, 10)
    }
    const kind =
      skills[chain.action]?.kind || { 4: 'arc', 8: 'fire', 12: 'arc', 13: 'fire' }[chain.action] || 'gold'
    hit(s, t.p, chain.amount, fx, kind, v, chain.pincer)
    if (chain.effect === 'poison' && t.hp) {
      t.poison = 2
      t.poisonBy = v.id
    }
    if (chain.effect === 'bind' && t.hp) t.bound = true
    if (chain.effect === 'guard') leader.guard = true
    if (chain.effect === 'mana') gain(leader, 10)
    check(s)
    return fx
  }
  function reaction(s, u, t, info) {
    if (s.practice) return { reason: 'practice' }
    if (!info) return { reason: 'indirect' }
    if (!t.hp) return { reason: 'dead' }
    if (s.result || !u.hp) return { reason: 'over' }
    if (t.bound) return { reason: 'bound' }
    if (info.side === 'rear') return { reason: 'rear' }
    if (t.replied) return { reason: 'spent' }
    if (dist(t.p, u.p) > reach(t, s)) return { reason: 'range', reach: reach(t, s) }
    const counter = strike(s,t,u,Math.ceil(power(s,t)/2))
    return { id: t.id, target: u.id, ...outcomes(s,u,counter) }
  }
  function respond(s, r) {
    return credited(s.units[r.id], () => respondNow(s, r))
  }
  function respondNow(s, r) {
    const t = s.units[r.id],
      u = s.units[r.target],
      fx = []
    t.replied = true
    note(s, t.name + ' countered ' + u.name + '.')
    hit(s, u.p, Math.ceil(power(s, t) / 2), fx, t.k === 4 ? 'arc' : 'fire', t)
    check(s)
    return fx
  }
  // Run once per successful sword action, before counterattacks and in predictions too.
  function swordEffect(s, u, fx) {
    const hits = new Set(fx.filter((e) => e.num?.startsWith('−') && s.units[e.id]?.enemy).map((e) => e.id))
    if (!hits.size) return
    const targets = [...hits].map((id) => s.units[id])
    if (!s.practice) {
      if (u.blade == null || u.bladeUsed) return
      u.bladeUsed = true
    }
    switch (s.practice ? s.practice.sword : u.blade) {
      case 0:
        u.guard = true
        fx.push({ p: u.p, kind: 'guard', num: 'Guard' })
        break
      case 1:
        for (const v of targets) {
          ignite(s, v.p, fx, v)
          delete s.board[v.p].mist
          s.board[v.p].flame = 2
          fx.push({ p: v.p, kind: 'fire' })
        }
        break
      case 2:
        for (const v of targets)
          if (v.hp) {
            v.bound = v.stopped = true
            v.frost = 'freeze'
            fx.push({ p: v.p, kind: 'guard', num: '❄' })
          }
        break
      case 3: {
        const water = new Set(targets.flatMap((v) => flood(s, v.p, 'water')))
        for (const v of alive(s, true)) if (water.has(v.p)) hit(s, v.p, 24, fx, 'arc')
        break
      }
      case 4:
        heal(s, u, 18 * hits.size, fx)
        for (const v of targets)
          if (!mark(s, v.p)) {
            s.marks.push({ p: v.p, n: 24, friendly: true, by: u.id })
            fx.push({ p: v.p, kind: 'arc' })
          }
    }
  }
  function act(s, u, a, p, first = null, options = {}) {
    return credited(u, () => actNow(s, u, a, p, first, options))
  }
  function actNow(s, u, a, p, first, options) {
    if (!u.hp || u.enemy || s.result || !a || !targets(s, u, a, first).includes(p)) return false
    if (a === 6 && (first === null || !targets(s, u, a).includes(first))) return false

    if (
      multi(a) &&
      (!Array.isArray(first) ||
        first.length !== 2 ||
        new Set([...first, p]).size !== 3 ||
        !first.every((q) => targets(s, u, a).includes(q)))
    )
      return false
    const fx = [],
      list = struck(s, a, p, u.p)
    u.acted = !s.practice
    if (!s.practice && skills[a].cooldown) {
      u.readyOn ??= {}
      u.readyOn[a] = s.turn + skills[a].cooldown + 1 - Number(!skills[a].ultimate && s.perks.includes(14))
    }
    if (!s.practice) {
      u.mp -= skills[a].cost
      if (skills[a].ultimate) u.gauge = 0
      if (u.k === 11) gain(u, Math.floor(skills[a].cost / 4))
    }
    note(s, u.name + ' used ' + skills[a].name + '.')
    if ([1, 4, 8, 14, 17, 20, 23, 26, 32, 38].includes(a)) gain(u, 10)
    const t = at(s, p)
    const base = skills[a].base || { 1: 38, 2: 26, 4: 30, 8: 32 }[a]
    let info = t?.enemy && base ? strike(s, u, t, base) : null
    if (info && info.accuracy < 100 && !options.preview) {
      // Undo restores the draw as well as the board. Hovering never consumes it.
      if (!roll(s,'seed',info.accuracy)) {
        note(s, u.name + ' missed.')
        return [{ p, num: 'Miss', kind: 'miss' }]
      }
    }
    switch (a) {
      case 1:
        hit(s, p, 38, fx, 'gold', u)
        shatter(s, t, fx)
        break
      case 2:
        repel(s, u, p, fx)
        break
      case 3:
        u.p = p
        for (const q of near(p)) if (!at(s, q) || at(s, q).enemy) hit(s, q, 48, fx, 'gold', u, false)
        s.board[p].h = Math.max(1, height(s, p))
        break
      case 4:
        if (s.board[p].ground === 'water') fx.push({ p, kind: 'arc', element: 'shock' })
        if (s.board[p].ground === 'water') feat(s, 'shock', list.filter((q) => at(s, q)?.enemy).length)
        for (const q of list)
          if (at(s, q)?.enemy || (q === p && obj(s, q))) hit(s, q, 30, fx, 'arc', q === p ? u : null)
        break
      case 5:
      case 9:
        for (const q of list) {
          if (obj(s, q)) continue
          const t = at(s, q)
          if (a === 5) floodTile(s, q, fx)
          else s.board[q].thornsUntil = s.turn + 1
          if (a === 5 && t && !t.enemy) heal(s, t, 34, fx)
          if (a === 9 && t?.enemy) {
            t.briar = t.bound = true
            spellDamage(s,u,q,16,fx,'leaf',true)
          }
        }
        break
      case 6: {
        const seal = mark(s, first)
        if (seal) {
          seal.p = p
          if (!s.practice) charge(u, 5)
        }
        else {
          const x = at(s, first),
            y = at(s, p)
          x.p = p
          y.p = first
        }
        fx.push({ p: first, kind: 'time' }, { p, kind: 'time' })
        break
      }
      case 8:
        if (!at(s, p) || at(s, p).enemy) hit(s, p, 32, fx, 'fire', u)
        flashFire(s, p, fx, t)
        break
      case 10:
        s.marks.push({ p, n: 55, fire: true, by: u.id })
        break
      case 11:
        u.guard = true
        gain(u, Math.ceil(u.maxMp * 0.15))
        if (s.perks.includes(11)) heal(s, u, 20, fx)
        fx.push({ p, kind: 'guard', num: 'Guard' })
        break
    }
    if (a >= 14) special(s, u, a, p, first, fx)
    if (u.k === 0 && [1, 2, 3, 40].includes(a)) swordEffect(s, u, fx)
    if ([14, 16, 43].includes(a)) {
      for (const e of fx) {
        const victim = s.units[e.id]
        if (victim?.enemy && victim.hp && e.num?.startsWith('−')) {
          victim.poison = 2
          victim.poisonBy = u.id
        }
      }
    }
    if (info) info = fx.find(e => e.id === t.id && e.detail)?.detail || info
    if (!s.practice && !skills[a].ultimate) actionCharge(s, u, a, fx, info)
    check(s)
    const chain = t?.enemy && info && a === u.actions[0] ? chainPlan(s, u, t) : null
    if (options.report) options.report.chain = chain
    if (chain?.id != null) {
      if (options.animateChain && options.report) {
        options.report.info = info
        return fx
      }
      fx.push(...assist(s, chain))
    }
    const reply = reaction(s, u, t, info)
    if (options.report) Object.assign(options.report, { info, reply })
    if (reply.id != null && !options.defer) fx.push(...respond(s, reply))
    return fx
  }
  function predict(s, u, a, p, first = null) {
    const copy = structuredClone(s),
      report = {}
    forecasting.add(copy)
    const fx = act(copy, copy.units[u.id], a, p, first, { report, preview: true, defer: true })
    forecasting.delete(copy)
    if (!fx) return null
    const delayed = a === 10 || (a === 6 && !!mark(s, first))
    if (delayed) fx.push(...resolve(copy))
    const actor = copy.units[u.id]
    const counterGain = report.reply?.damage ? damageCharge(actor, report.reply.damage) : 0
    return { ...report, fx, delayed, after: copy, counterGain }
  }
  function resolve(s) {
    const fx = []
    for (const u of alive(s,false)) {
      if (u.thawTurn <= s.turn) {
        delete u.thawTurn
        delete u.frost
        u.bound = false
      }
    }
    for (const m of s.marks) credited(s.units[m.by] ?? null, () => {
      note(s, (m.fire ? 'Starfall' : 'Rift seal') + ' erupted.')
      for (const p of area(m.p)) {
        const t = at(s, p)
        fx.push({ p, kind: m.fire ? 'fire' : 'arc' })
        if (s.perks.includes(1) && t && !t.enemy) heal(s, t, m.n, fx)
        else hit(s, p, m.n, fx, m.fire ? 'fire' : 'arc', null, true, false, !m.fire && !m.friendly)
        if (m.fire) flashFire(s, p, fx, t)
      }
    })
    for (const p of cells) {
      const b = s.board[p],
        v = at(s, p)
      if (b.flame) {
        ignite(s, p, fx, v)
        if (v && (v.enemy || !s.perks.includes(2))) hit(s, p, 22, fx, 'fire')
        if (b.ground === 'snow') b.ground = 'water'
        // Rain halves the life of every fire.
        b.flame = Math.max(0, b.flame - (maps[s.level].rain ? 2 : 1))
      }
      if (b.eden) {
        if (v && !v.enemy) credited(alive(s, false).find((u) => u.actions.includes(44)) ?? null, () => heal(s, v, 24, fx))
        b.eden--
      }
    }
    for (const v of alive(s, true)) {
      if (!v.poison) continue
      v.poison--
      credited(s.units[v.poisonBy] ?? null, () => hit(s, v.p, s.perks.includes(12) ? 14 : 6, fx, 'venom', null, true, true))
    }
    for (const v of alive(s, true)) {
      if (!v.burning) continue
      v.burning--
      credited(s.units[v.burnBy] ?? null, () => hit(s, v.p, 10, fx, 'burn', null, true, true))
    }
    s.marks = []
    strikes(s, fx)
    crumble(s, fx)
    if (!s.practice) {
      current(s, fx)
      gust(s, fx)
    }
    check(s)
    return fx
  }
  // Marked ground breaks at turn end. Whoever stands there is hurt and thrown to the nearest ledge.
  function crumble(s, fx) {
    const doomed = s.cracks || []
    for (const p of doomed) {
      const t = at(s, p)
      if (t) hit(s, p, 45, fx, 'gold')
      s.board[p] = { h: 0, ground: 'gap' }
      fx.push({ p, kind: 'gold' })
      if (!t?.hp) continue
      const ledge = cells
        .filter((q) => open(s, q) && !doomed.includes(q))
        .sort((a, b) => dist(p, a) - dist(p, b))[0]
      if (ledge != null) t.p = ledge
    }
    s.cracks = []
  }
  // Reinforcements come on their turn, or early once the field is clear. Rift spawns follow them.
  function arrive(s) {
    const fx = []
    const land = ([k, home, job], rift) => {
      const p = landing(s, home)
      if (p == null) return
      const u = makeUnit([k, p, job], s.units.length, s.level, s.hard, s.tower)
      if (rift) weaken(u)
      s.units.push(u)
      fx.push({ p, kind: 'arc', arrival: true })
      note(s, u.name + (rift ? ' stepped out of a rift crystal.' : ' joined the battle.'))
    }
    const empty = !alive(s, true).length
    while (s.waves?.length && (s.waves[0].turn <= s.turn || (empty && !fx.length)))
      for (const foe of s.waves.shift().foes) land(foe)
    for (const foe of spawning(s)) land(foe, true)
    s.spawn = planSpawn(s)
    return fx
  }
  // In crystal chapters each standing crystal calls one weakened foe every second turn, the two taking turns.
  // The choice is fixed a turn ahead, so what is announced is what comes, and breaking the crystal stops it.
  const SPAWN_FROM = 3
  function planSpawn(s) {
    const map = maps[s.level],
      turn = s.turn + 1
    if (s.practice || map.objective !== 'crystals' || turn < SPAWN_FROM) return []
    const due = s.waves?.[0]?.turn <= turn ? s.waves[0].foes.length : 0
    const room = map.foes.length - alive(s, true).length - due
    return map.props
      .filter(([, k]) => k === 4)
      .map(([p], i) => ({ rift: p, k: Math.floor(turn / 2) % 2 ? 3 : 4, due: (turn + i) % 2 === 1 }))
      .filter((v) => v.due && obj(s, v.rift)?.kind === 4)
      .slice(0, Math.max(0, room))
      .map(({ rift, k }) => ({ rift, k }))
  }
  const spawning = (s) => (s.spawn || []).filter((v) => obj(s, v.rift)?.kind === 4).map((v) => [v.k, v.rift])
  function weaken(u) {
    u.hp = u.max = Math.ceil(u.max * 0.6)
    u.riftborn = true
  }
  const landing = (s, home, taken = []) =>
    cells.filter((q) => open(s, q) && !taken.includes(q)).sort((a, b) => dist(home, a) - dist(home, b))[0]
  // Who comes next turn and where they would land now: a blocked gate shifts to the nearest open tile.
  function reinforcements(s) {
    if (s.practice || s.result) return []
    const wave = s.waves?.length && (s.waves[0].turn <= s.turn + 1 || !alive(s, true).length) ? s.waves[0].foes : []
    const taken = [...(s.cracks || [])]
    return [...wave.map((foe) => [foe]), ...spawning(s).map((foe) => [foe, true])].flatMap(([[k, home, job], rift], i) => {
      const p = landing(s, home, taken)
      if (p == null) return []
      taken.push(p)
      const u = makeUnit([k, p, job], s.units.length + i, s.level, s.hard, s.tower)
      if (rift) weaken(u)
      return [u]
    })
  }
  // Heroes waiting for a revive. One rises only on the tile where they fell, and only if it is free.
  const fallen = (s) =>
    s.units
      .filter((u) => !u.enemy && u.k !== 13 && u.hp <= 0)
      .map((unit, i, all) => ({
        unit,
        p: unit.p,
        free: open(s, unit.p) && !all.slice(0, i).some((v) => v.p === unit.p),
      }))
  const incoming = (s) => reinforcements(s).map((u) => u.p)
  function shiftGround(s) {
    s.strikes = []
    const map = maps[s.level]
    if (map.collapse && s.turn % 2 === 0)
      s.cracks = (map.collapse[s.turn / 2 - 1] || []).filter((p) => floor(s, p))
    if (map.rocks && s.turn % 2 === 0)
      for (const p of map.rocks[(s.turn / 2 - 1) % map.rocks.length]) if (floor(s, p)) s.strikes.push({ p, kind: 'rock', n: 40 })
    if (map.flood && s.turn % 2 === 0 && s.turn <= map.flood * 2) rise(s)
    if (!map.tide) return
    if (s.turn % 4 === 3) {
      s.tide = cells.filter((p) => {
        const b = s.board[p]
        return b.ground === 'stone' && !b.h && !b.obj && near(p).some((q) => s.board[q].ground === 'water')
      })
      for (const p of s.tide) s.board[p].ground = 'water'
    } else if (s.turn % 4 === 1 && s.tide) {
      for (const p of s.tide) if (s.board[p].ground === 'water') s.board[p].ground = 'stone'
      delete s.tide
    }
  }
  function questMet(s) {
    const { kind, n } = maps[s.level].quest
    return kind === 'turns' ? s.turn <= n : (s.feats?.[kind] || 0) >= n
  }
  // One star each: victory, nobody fallen, and the chapter's own challenge.
  function stars(s) {
    if (s.result !== 'won') return 0
    const safe = s.units.every((u) => u.enemy || u.k === 13 || u.hp > 0)
    return 1 + 2 * safe + 4 * questMet(s)
  }
  // The same save always offers the same three blessings.
  function offers(s) {
    const pool = perks.map((_, i) => i).filter((i) => !s.perks.includes(i))
    let n = (s.seed ^ Math.imul((s.tower?.floor ?? s.level) + 1, 2654435761)) >>> 0
    const out = []
    while (pool.length && out.length < 3) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0
      out.push(pool.splice(Math.floor((n / 4294967296) * pool.length), 1)[0])
    }
    return out
  }
  function reach(u) {
    if (raiders[u.job]) return raiders[u.job].range
    if (u.job === 'sniper') return 6
    if (u.k === 5) return phase(u) === 3 ? 4 : 2
    return u.k === 4 ? 4 : 1
  }
  function power(s, u) {
    let base = u.k === 4 ? 12 : 24
    if (u.k === 5) base = phase(u) === 3 ? 45 : 35
    if (raiders[u.job]) base = raiders[u.job].power
    if (u.job === 'sniper') base = 21
    if (u.job === 'reaver' && u.hp <= u.max / 2) base += 14
    return base + (s.hard ? 6 : 0) + (s.tower ? Math.floor((s.tower.floor * (s.party.length - 1)) / 4) : 0)
  }
  // Re-evaluate open runes after each ally moves. Only commit a legal endpoint this turn.
  function retreat(s, u, routes) {
    if (!u.hp) return
    const needs = []
    if (u.hp <= u.max * 0.4) needs.push(true)
    if (u.maxMp > 0 && u.mp <= u.maxMp * 0.4) needs.push('mana')
    let all
    for (const rune of needs) {
      const resource = rune === 'mana' ? 'mana' : 'life'
      if (s.board[u.p].rune === rune) return { p: u.p, resource }
      if (u.bound) continue
      all ??= paths(s, u, Infinity)
      const goals = cells
        .filter((p) => s.board[p].rune === rune && all[p])
        .sort((a, b) => all[a].cost - all[b].cost)
      for (const goal of goals) {
        const step = all[goal].path
          .slice()
          .reverse()
          .find((p) => routes[p])
        if (step != null) return { p: step, resource }
      }
    }
  }
  function specialAttack(s,u,t) {
    if (u.silent || !(raiders[u.job] || u.job === 'rime' || u.job === 'gale')) return {}
    if (u.job === 'howler') return {isolated: ['snow', 'ice'].includes(s.board[t.p].ground)}
    if (u.job === 'stormer' || u.job === 'gale') {
      const pool = new Set(flood(s, t.p, 'water'))
      return {splash: alive(s,false).filter(v => v !== t && pool.has(v.p)).map(v => ({id:v.id,p:v.p,damage:mitigate(s,v,16)}))}
    }
    if (u.job === 'winter' || u.job === 'rime') return {bind: !t.guard && !t.wings && s.turn >= (u.bindReady || 1)}
    const nearby = alive(s,false).filter(v => dist(v.p,t.p) === 1)
    if (u.job === 'fang') return {isolated: !nearby.length}
    return {splash: nearby.map(v => ({id:v.id,p:v.p,damage:mitigate(s,v,16)}))}
  }
  function plan(s, u) {
    const routes = paths(s, u)
    let best = { score: -Infinity, p: u.p, path: [], target: null }
    if (u.stopped) return best
    const retreatPlan = retreat(s, u, routes)
    const recovery = retreatPlan?.p
    if (recovery != null)
      best = {
        p: recovery,
        path: routes[recovery]?.path || [],
        target: null,
        score: -Infinity,
        recovering: true,
        resource: retreatPlan.resource,
      }
    for (const p of [u.p, ...Object.keys(routes).map(Number)]) {
      if (recovery != null && p !== recovery) continue
      for (const t of alive(s, false)) {
        if (t.hidden) continue
        const d = dist(p, t.p),
          can = d <= reach(u, s, p)
        const extra = can ? specialAttack(s,u,t) : {}
        const shot = strike(s,u,t,power(s,u) + (extra.isolated ? 18 : 0),p)
        const {damage,crit,critDamage} = outcomes(s,t,shot)
        const gap = can && damage < t.hp ? shoveGap(s, u, p, t) : undefined
        const chain = can && gap == null && damage < t.hp ? chainPlan(s, u, t, p) : null
        const score =
          (chain?.damage || 0) +
          (gap != null ? 200 : 0) +
          (extra.splash?.reduce((n,v)=>n+v.damage,0) || 0) +
          (extra.bind && !t.bound ? 12 : 0) +
          (can ? 100 + damage + (damage >= t.hp ? 60 : 0) : 0) -
          Math.max(0, d - reach(u, s, p)) * 12 -
          t.hp * 0.06 +
          (u.job === 'sniper' ? Math.min(d, 6) * 5 : u.k === 4 ? Math.min(d, 4) * 2 : 0) +
          (hasCover(s, u, p) ? 4 : 0) +
          (s.board[p].rune === 'mana' && u.mp < u.maxMp ? 5 : 0) +
          height(s, p) * 3 -
          (routes[p]?.cost || 0) * 0.1
        if (score > best.score)
          best = {
            score,
            p,
            recovering: recovery != null,
            resource: retreatPlan?.resource,
            target: can ? t.id : null,
            path: routes[p]?.path || [],
            ...extra, damage, crit, critDamage, accuracy: shot.accuracy,
            chain,
            gap,
          }
      }
    }
    return best
  }
  const eclipseReady = (s, u) => u.k === 5 && !u.silent && !u.stopped && s.turn >= (u.eclipseTurn || 1)
  function attack(s, u, target, report) {
    return credited(u, () => attackNow(s, u, target, report))
  }
  function attackNow(s, u, target, report) {
    const fx = [],
      t = s.units[target]
    if (!u.stopped && t && t.hp && dist(t.p, u.p) <= reach(u, s)) {
      const q = t.p
      u.facing = [Math.sign(X(q) - X(u.p)), Math.sign(Y(q) - Y(u.p))]
      note(s, u.name + ' attacked ' + t.name + '.')
      const extra = specialAttack(s,u,t)
      const strength = power(s,u) + (extra.isolated ? 18 : 0)
      const shot = strike(s,u,t,strength)
      if (!forecasting.has(s) && shot.accuracy < 100 && !roll(s,'seed',shot.accuracy)) {
        fx.push({p:q, num:'Miss', kind:'miss'})
      } else {
      hit(s, q, strength, fx, u.job === 'winter' ? 'guard' : u.k === 4 && u.job !== 'bomber' ? 'arc' : 'fire', u)
      if (extra.bind && t.hp) {
        t.bound = true
        t.frost = 'bind'
        t.thawTurn = s.turn + 1
        u.bindReady = s.turn + 2
        fx.push({p:q,kind:'guard',element:'frost'})
      }
      for (const v of extra.splash || []) hit(s,v.p,16,fx,'fire',null,true,false,true)

      if (!u.silent && u.job === 'eater') heal(s, u, 16, fx)
      if (!u.silent && u.job === 'siphon' && t.mp > 0) {
        const drained = Math.min(15, t.mp)
        t.mp -= drained
        gain(u, drained)
        fx.push({p:q, num:'−' + drained + ' MP', kind:'guard', mana:true, id:t.id, name:t.name})
      }
      const gap = shoveGap(s, u, u.p, t)
      if (t.hp && gap != null) fall(s, t, gap, fx)
      if (!raiders[u.job] && u.k !== 3 && u.job !== 'sniper' && u.job !== 'siphon' && !u.silent) {
        if (eclipseReady(s, u)) u.eclipseTurn = s.turn + (phase(u) === 3 ? 2 : 3)
        s.marks.push({ p: q, n: u.k === 5 ? 55 : 40 })
        if (phase(u) >= 2) {
          const extra = alive(s, false).filter(v => !v.hidden && dist(q, v.p) > 2)
            .sort((a,b) => dist(q,b.p) - dist(q,a.p))[0]
          if (extra) s.marks.push({ p: extra.p, n: 35 })
        }
        note(s, 'A seal will burst at the end of your turn.')
      }
    }
    }
    if (t?.hp && fx.length && fx[0].kind !== 'miss') {
      const chain = chainPlan(s, u, t)
      if (chain.id != null) {
        if (report) report.chain = chain
        else fx.push(...assist(s, chain))
      }
    }
    recoverBreak(s, u)
    delete u.frost
    delete u.briar
    u.bound = u.silent = u.stopped = false
    check(s)
    return fx
  }
  // Replay the full enemy phase on a disposable board, including earlier kills and chains.
  function intents(state) {
    if (state.practice || state.result || state.deploying) return []
    const s = structuredClone(state)
    const result = []
    forecasting.add(s)
    resolve(s)
    for (const u of alive(s, true)) {
      if (s.result) break
      const move = plan(s, u)
      const target = s.units[move.target]
      const before = target?.hp
      const gauge = target?.gauge
      const start = s.marks.length
      const ultimate = !!target && eclipseReady(s, u)
      const stopped = u.stopped
      u.p = move.p
      const report = {}
      attack(s, u, move.target, report)
      if (report.chain) assist(s, report.chain)
      const seals = s.marks.slice(start)
      const lethal = !!target && !target.hp
      const damage = (move.damage || 0) + (report.chain?.damage || 0)
      result.push({
        ...move, id: u.id, stopped, ultimate, lethal, seals, chain: report.chain,
        gain: target ? (target.gauge - gauge || 0) : 0,
        aim: target && (move.gap != null ? state.units[target.id].p : target.p),
        danger: !!target && (move.bind || !!move.splash?.length || ultimate || lethal || move.gap != null || damage >= before / 2 || damage >= 35),
      })
    }
    return result
  }
  function recoverBreak(s, u) {
    if (!u.broken) return
    delete u.broken
    u.steady = s.turn + 1
    u.strain = 0
  }
  function next(s) {
    s.turn++
    for (const p of cells) {
      delete s.board[p].mist
      if (s.board[p].thornsUntil < s.turn) delete s.board[p].thornsUntil
    }
    for (const t of alive(s, true)) {
      t.replied = false
      if (t.brand < s.turn) delete t.brand
      // Stationary practice targets skip attack(), where enemy statuses normally expire.
      if (s.practice) {
        recoverBreak(s, t)
        delete t.steady
        delete t.frost
        delete t.briar
        t.bound = t.stopped = t.silent = false
      }
    }
    for (const u of alive(s, false)) {
      if (u.k === 13 && --u.life <= 0) {
        u.hp = 0
        continue
      }
      if (u.wings) {
        if (!u.wingDelay) u.wings--
        u.wingDelay = false
      }
      u.hidden = u.exposed = false
      u.hurtCharge = 0
      if (!s.practice) charge(u, 5)
      gain(u, u.regen)
      if (s.hard) s.marks.push({ p: u.p, n: 30 })
      u.acted = u.moved = u.guard = false
      if (s.perks.includes(3)) gain(u, 10)
    }
    const fx = []
    for (const u of s.units) {
      if (u.hp <= 0) continue
      const rune = s.board[u.p].rune
      if (rune === 'mana') {
        const amount = Math.min(manaBonus, u.maxMp - u.mp)
        if (amount > 0) {
          gain(u, amount)
          fx.push({ p: u.p, num: '+' + amount, kind: 'guard', mana: true, id: u.id, name: u.name })
        }
      } else if (rune) heal(s, u, 18, fx)
    }
    for (const e of fx) e.resource = e.mana ? 'mana' : 'life'
    dawnTraits(s, fx)
    if (!s.practice) {
      fx.push(...arrive(s))
      shiftGround(s)
      aimStorm(s)
      bossShift(s, fx)
    }
    check(s)
    rememberTurn(s)
    note(s, 'Turn ' + s.turn + ' began.')
    return fx
  }
  return {
    CHAPTER,
    BOSS_EVERY,
    climb,
    carry,
    rested,
    theme,
    slidePath,
    floodPath,
    gusty,
    sheltered,
    flood,
    incoming,
    reinforcements,
    fallen,
    questMet,
    stars,
    offers,
    phase,
    attributes,
    hasCover,
    flammable,
    spiritOf,
    manaBonus,
    X,
    Y,
    offset,
    fallRisk,
    dist,
    cells,
    near,
    area,
    cast,
    heroes,
    passives,
    mana,
    multi,
    cooldown,
    skills,
    maps,
    raiders,
    props,
    perks,
    alive,
    at,
    obj,
    floor,
    open,
    rifts,
    mark,
    start,
    deploymentTiles,
    deploy,
    arrange,
    check,
    paths,
    range,
    bonus,
    targets,
    coverage,
    report,
    affected,
    move,
    act,
    predict,
    assist,
    helps,
    reaction,
    respond,
    facing,
    resolve,
    reach,
    power,
    plan,
    intents,
    eclipseReady,
    attack,
    next,
    migrateTerrain,
    rememberTurn,
  }
})()
if (typeof module !== 'undefined') module.exports = Game
