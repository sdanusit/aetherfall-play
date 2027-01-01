// Profile-local progression. Rewards share the bag write and run guard with loot.
const Mastery = (() => {
  const levels = [0,40,100,180,280,400,550,730,940,1200]
  const points = [2,3,5,7,10]
  const stats={
    atk:['Attack','โจมตีกายภาพ'],matk:['Magic','โจมตีเวท'],def:['Defense','กันกายภาพ'],mdef:['Magic def.','กันเวท'],
    max:['HP','ชีวิต'],maxMp:['MP','มานา'],regen:['MP per turn','มานาต่อเทิร์น'],crit:['Crit','โอกาสคริ'],
    aim:['Accuracy','แม่นยำ'],evade:['Evasion','หลบหลีก'],mult:['Crit damage','แรงคริ'],armor:['Armor','เกราะ']
  }
  function stat(en,th,icon,key,n) {
    const amount=' +'+n+(['crit','aim','evade','mult'].includes(key)?'%':'')
    return [en,th,stats[key][0]+amount,stats[key][1]+amount,{[key]:n},icon]
  }
  const talent=(en,th,icon,desc,detail,key,n)=>[en,th,desc,detail,{[key]:n},icon]
  const path=(en,th,color,...nodes)=>[en,th,null,color,nodes]
  // Keys are permanent cast IDs, not roster positions. Each path is ordered from root to capstone.
  const trees={
    0:[
      path('Dawn','ดาบอรุณ','#ffb36a',stat('Sunsteel','คมสุริยัน','s1','atk',3),stat('First light','แสงแรก','t2','crit',4),talent('Sunrise','รุ่งอรุณ','s3','Gauge +4 per turn','เกจ +4 ทุกเทิร์น','fervor',4)),
      path('Vanguard','แนวหน้า','#8adfff',stat('Endure','ยืนหยัด','s11','max',12),stat('Bulwark','ปราการ','s2','def',2),talent('Second wind','ใจนักรบ','a4','Heal 5 each turn below half HP','ชีวิตต่ำกว่าครึ่ง ฟื้น 5 ทุกเทิร์น','renew',5)),
      path('Oath','คำสัตย์','#f7d783',stat('Vow','ปฏิญาณ','t0','maxMp',12),stat('Devotion','ศรัทธา','t4','regen',3),talent('Hold fast','ตั้งมั่น','a23','Stand still for +8 MP next turn','ไม่เดิน เทิร์นหน้ามานา +8','stillMana',8))],
    1:[
      path('Storm','อัสนี','#dab0ff',stat('Static','ประจุไฟ','s4','matk',3),stat('Conduct','นำสายฟ้า','t1','crit',4),talent('Chain surge','พายุสายฟ้า','a24','Shock 2+ foes for +9 gauge','ช็อต 2 ตัวขึ้นไป เกจ +9','shockGauge',9)),
      path('Tides','สายน้ำ','#72e6ff',stat('Sea foam','ฟองคลื่น','s5','max',10),stat('Mist veil','ม่านหมอก','a5','evade',4),talent('Undertow','คลื่นหวน','s7','High Tide restores 8 MP','น้ำขึ้น คืนมานา 8','tideMana',8)),
      path('Rift','พับมิติ','#ffda8b',stat('Hourglass','ทรายกาล','s6','maxMp',14),stat('Ebb','น้ำลด','a15','regen',3),talent('Slipstream','ย้อนกระแส','a31','Time Fold grants 12 gauge','พับมิติ เกจ +12','foldGauge',12))],
    2:[
      path('Marksman','ตาเหยี่ยว','#ffca76',stat('Draw','โก่งศร','s8','atk',3),stat('True aim','ตาเหยี่ยว','t2','aim',7),talent('High ground','ยอดผา','a17','High ground hit +8 gauge','ยิงโดนจากที่สูง เกจ +8','hillGauge',8)),
      path('Briar','หนามป่า','#a8f293',stat('Bark','เปลือกไม้','a19','max',12),stat('Snare','บ่วงหนาม','s9','matk',4),talent('Sap','ยางไม้','t9','Briar hit heals 9 HP','หนามโดนศัตรู ฟื้น 9','briarHeal',9)),
      path('Meteor','ดาวตก','#ff927a',stat('Kindling','เชื้อไฟ','s10','maxMp',15),stat('Blaze','เพลิงลาม','a25','mult',12),talent('Star trail','หางดาว','a3','Starfall restores 10 MP','ดาวตก คืนมานา 10','starMana',10))],
    6:[
      path('Fangs','เขี้ยวพิษ','#dc9aff',stat('Twin blades','มีดแฝด','a0','atk',3),stat('Vital point','จุดตาย','t3','crit',5),talent('Execution','ปลิดชีพ','t11','Kill a foe for +12 gauge','สังหารศัตรู เกจ +12','killGauge',12)),
      path('Veil','พรางกาย','#96d8ff',stat('Footwork','ย่องเบา','t10','evade',4),stat('Shroud','คลุมเงา','a1','mdef',2),talent('Hideaway','หลบพัก','t12','Vanish heals 12 HP','หายตัว ฟื้นชีวิต 12','vanishHeal',12)),
      path('Eclipse','คราส','#ff96be',stat('Dusk','พลบค่ำ','t14','maxMp',12),stat('Nightfall','ราตรี','a26','regen',3),talent('Afterimage','เงาซ้อน','t13','Shadowstep hit +10 MP','ก้าวเงาโจมตีโดน มานา +10','shadowMana',10))],
    7:[
      path('Sun','แสงอาทิตย์','#ffdc83',stat('Radiance','รัศมี','a3','matk',3),stat('Halo','วงแสง','t15','aim',6),talent('Solar pulse','แสงสะท้อน','s3','Sun Ray hit +6 gauge','แสงสุริยันโดน เกจ +6','rayGauge',6)),
      path('Grace','เยียวยา','#a1efbd',stat('Mercy','เมตตา','s7','max',10),stat('Blessing','คำอวยพร','a4','mdef',2),talent('Shared grace','พรคู่','t4','Grace also heals caster 9','พรเยียวยา ฟื้นตนอีก 9','graceHeal',9)),
      path('Wings','ปีกสวรรค์','#96deff',stat('Chalice','จอกทิพย์','a5','maxMp',14),stat('Prayer','ภาวนา','t1','regen',3),talent('Flight','โบยบิน','s0','Sky Wings lasts +1 turn','ปีกสวรรค์นานขึ้น 1 เทิร์น','longWings',1))],
    8:[
      path('Fury','โทสะ','#ff987c',stat('Heavy axe','ขวานหนัก','a6','atk',4),stat('Rampage','บ้าคลั่ง','t5','mult',12),talent('Blood rage','เดือดดาล','a28','Below half HP +8 gauge per turn','ชีวิตต่ำกว่าครึ่ง เกจ +8 ทุกเทิร์น','rageGauge',8)),
      path('Pact','โลหิต','#ff91ad',stat('Pulse','ชีพจร','a7','max',16),stat('Iron hide','หนังเหล็ก','s11','def',2),talent('Blood price','ทวงเลือด','s7','Blood Pact hit heals 10','สัญญาเลือดโดน ฟื้น 10','pactHeal',10)),
      path('Cyclone','พายุขวาน','#ffd682',stat('Stamina','กำลังวังชา','t7','maxMp',12),stat('Wild swing','เหวี่ยงขวาน','s1','crit',4),talent('Tempest','พายุคลั่ง','a8','Whirlwind hits 2+ foes +14 MP','พายุโดน 2 ตัวขึ้นไป มานา +14','spinMana',14))],
    9:[
      path('Rime','เกล็ดน้ำแข็ง','#92eaff',stat('Icicle','คมเหมันต์','a9','matk',3),stat('Shard','เศษน้ำแข็ง','t6','crit',4),talent('Frostbite','กัดกร่อน','a29','Hit a frosted foe +7 gauge','ตีเป้าติดน้ำแข็ง เกจ +7','iceGauge',7)),
      path('Glacier','ธารน้ำแข็ง','#98bcff',stat('Ice coat','เกราะเย็น','s11','def',2),stat('Frozen core','แกนน้ำแข็ง','a10','max',12),talent('Permafrost','กำแพงนิรันดร์','a11','Ice Wall restores 12 MP','กำแพงน้ำแข็ง คืนมานา 12','wallMana',12)),
      path('Winter','ฤดูหนาว','#d7b7ff',stat('Snowfall','หิมะโปรย','t1','maxMp',12),stat('Cold front','ลมหนาว','s5','regen',3),talent('Hibernate','จำศีล','a30','Frost Lock hit heals 8','ตรึงเหมันต์โดน ฟื้น 8','frostHeal',8))],
    10:[
      path('Hammer','ค้อนศึก','#ffbb76',stat('Forge','ตีเหล็ก','a12','atk',3),stat('Impact','แรงกระแทก','t7','mult',12),talent('Fracture','บดขยี้','a14','Break a foe +12 gauge','ทำให้เสียหลัก เกจ +12','breakGauge',12)),
      path('Citadel','ป้อมปราการ','#a9d9ff',stat('Granite','หินแกรนิต','a13','max',15),stat('Bedrock','ชั้นหิน','t0','armor',1),talent('Foundation','ฐานมั่น','s11','Stand still to heal 6 next turn','ไม่เดิน เทิร์นหน้าฟื้น 6','stillHeal',6)),
      path('Earth','ธรณี','#bce391',stat('Ore','สายแร่','a20','maxMp',14),stat('Tremor','แรงสั่น','s10','matk',4),talent('Landform','ปั้นผา','a30','Rampart grants 10 MP','ยกพื้น คืนมานา 10','earthMana',10))],
    11:[
      path('Clock','เข็มเวลา','#d1abff',stat('Tick','เสียงนาฬิกา','a15','matk',3),stat('Pendulum','ลูกตุ้ม','t8','aim',6),talent('Time theft','ขโมยเวลา','a31','Clockbolt hit +7 gauge','ศรกาลเวลาโดน เกจ +7','clockGauge',7)),
      path('Stasis','หยุดนิ่ง','#90caff',stat('Still air','ลมหยุด','a10','mdef',2),stat('Pause','ห้วงหยุด','s6','max',10),talent('Respite','พักกาล','t4','Stasis heals 11 HP','หยุดเวลา ฟื้นชีวิต 11','stasisHeal',11)),
      path('Encore','วนซ้ำ','#ffc78a',stat('Echo','เสียงสะท้อน','a16','maxMp',16),stat('Loop','วงเวลา','t15','regen',3),talent('Reprise','บรรเลงซ้ำ','a2','Encore also gives ally 10 MP','เล่นซ้ำ มอบมานาเพื่อน 10','encoreMana',10))],
    12:[
      path('Spirits','ภูตป่า','#abeb96',stat('Wisp','หิ่งห้อย','a18','matk',3),stat('Heartwood','แก่นไม้','a20','crit',4),talent('Kinship','สายใยอสูร','t9','Own beast alive +7 gauge per turn','มีอสูรตน เกจ +7 ทุกเทิร์น','beastGauge',7)),
      path('Grove','พงไพร','#ffdc8b',stat('Oak','ต้นโอ๊ก','a19','max',14),stat('Barkskin','เกราะไม้','s9','def',2),talent('Shelter','ร่มเงา','a27','Near brush +8 MP per turn','ใกล้พุ่มไม้ มานา +8 ทุกเทิร์น','brushMana',8)),
      path('Spring','บ่อทิพย์','#82e5ed',stat('Pool','แอ่งน้ำ','t1','maxMp',14),stat('Current','ธารไหล','s5','regen',3),talent('Life well','น้ำอมฤต','a5','Spirit Well heals caster 12','บ่อวิญญาณ ฟื้นตน 12','wellHeal',12))],
    14:[
      path('Inferno','เพลิงนรก','#ff9768',stat('Ember','สะเก็ดไฟ','f1','matk',4),stat('Fire fang','เขี้ยวมังกร','f2','crit',4),talent('Flashpoint','ลุกโชน','f3','Ignite a foe +10 gauge','จุดไฟติดศัตรู เกจ +10','igniteGauge',10)),
      path('Phoenix','ฟีนิกซ์','#ffdc87',stat('Ash','เถ้าถ่าน','f0','max',12),stat('Fireproof','ทนเพลิง','s2','mdef',2),talent('Rebirth','เกิดใหม่','f4','Phoenix Storm heals caster 25','พายุฟีนิกซ์ ฟื้นตน 25','phoenixHeal',25)),
      path('Wildfire','ไฟลาม','#ff99ac',stat('Fuel','เชื้อเพลิง','s8','maxMp',14),stat('Lava','ลาวา','s10','regen',3),talent('Cascade','เพลิงต่อเนื่อง','a25','Detonate hit +10 MP','จุดระเบิดโดน มานา +10','blastMana',10))],
    15:[
      path('Draw','อิไอ','#fff0a8',stat('Hone','ลับคม','h1','atk',3),stat('Precision','ตัดจุดตาย','t2','mult',12),talent('Swift draw','ชักไร้เงา','h3','Flash Draw hit +10 gauge','ชักดาบโดน เกจ +10','drawGauge',10)),
      path('Moon','จันทรา','#a5d8ff',stat('Pale light','แสงจันทร์','h0','maxMp',12),stat('Crescent','จันทร์เสี้ยว','h2','crit',4),talent('Moonwash','อาบแสง','h4','Moonlit Edge heals 9','เคลือบจันทรา ฟื้น 9','moonHeal',9)),
      path('Stillness','จิตนิ่ง','#dbb7ff',stat('Breath','ลมหายใจ','s0','evade',4),stat('Silence','สงัด','t8','regen',3),talent('Zen','ว่างเปล่า','t14','No sword draw +8 MP next turn','ไม่ชักดาบ เทิร์นหน้ามานา +8','zenMana',8))]
  }
  const paths=k=>trees[k]
  const keys=[...new Set(Object.values(trees).flatMap(list=>list.flatMap(p=>p[4].flatMap(n=>Object.keys(n[4])))))]
  function state(b,k) {
    const raw = b.mastery?.[k]
    const xp = Number.isSafeInteger(raw?.xp) ? Math.max(0,Math.min(1200,raw.xp)) : 0
    const level = levels.filter(n=>xp>=n).length
    const ranks = [0,0,0], total = points.filter(n=>level>=n).length
    let free = total
    ranks.forEach((_,i)=>{
      const n=raw?.ranks?.[i]
      if (Number.isInteger(n) && n>0 && n<=3 && n<=free) {ranks[i]=n; free-=n}
    })
    return {xp,level,ranks,free,total,start:levels[level-1],next:levels[level],milestone:points[total]}
  }
  function save(b,k,xp,ranks) {
    b.mastery={...b.mastery,[k]:{xp,ranks}}
  }
  function assign(b,k,i,rank) {
    const {xp,ranks,free}=state(b,k)
    if(i===-1) ranks.fill(0)
    else if(!free || !Number.isInteger(i) || !paths(k)?.[i] || ranks[i]+1!==rank || rank>3) return false
    else ranks[i]=rank
    save(b,k,xp,ranks)
    return true
  }
  function bonuses(b,k) {
    const v={}
    if (state(b,k).level >= 4) v.signatureRefund=5
    state(b,k).ranks.forEach((n,i)=>paths(k)?.[i][4].slice(0,n).forEach(node=>{
      for(const [key,value] of Object.entries(node[4])) v[key]=(v[key]||0)+value
    }))
    return v
  }
  // Local calendar days, Monday to Sunday, no consecutive login requirement.
  function calendar(b,date=new Date()) {
    const day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)
    const monday=day-(day+3)%7
    const days=[...new Set(Array.isArray(b.victoryDays)?b.victoryDays:[])].filter(n=>Number.isInteger(n)&&n>=monday&&n<monday+7)
    return {day,days,done:days.includes(day)}
  }
  function award(b,party,first,date) {
    const {day,days,done}=calendar(b,date)
    if(!done) days.push(day)
    b.victoryDays=days
    const weekly=!done && days.length===3
    const bonus=(done?0:20)+(weekly?60:0)
    const amount=(first?40:20)+bonus
    const up=[],ready=[]
    const maxed=party.every(k=>state(b,k).level===10)
    for(const k of new Set(party)){
      const before=state(b,k)
      save(b,k,Math.min(1200,before.xp+amount),before.ranks)
      const after=state(b,k)
      if(after.level>before.level) up.push(k)
      if(after.total>before.total) ready.push(k)
    }
    return {amount,up,ready,daily:!done,weekly,maxed}
  }
  // A separate bag for planning. Never put the trial into the active profile.
  function trial(b,k) {
    const sample={victoryDays:[...(b.victoryDays||[])]}
    save(sample,k,1200,state(b,k).ranks)
    return sample
  }
  return {paths,keys,state,assign,bonuses,calendar,award,trial}
})()

// Tile IDs grew outward with the field: decimal for the first 10 by 10, then one range for each wider ring.
const Game = (() => {
  const within = (v, a, b) => v >= a && v <= b
  const tileId = (x, y) =>
    within(x, 0, 9) && within(y, 0, 9)
      ? x * 10 + y
      : within(x, -2, 11) && within(y, -2, 11)
        ? 100 + (x + 2) * 14 + y + 2
        : 300 + (x + 3) * 16 + y + 3
  const X = (p) => (p >= 300 ? Math.floor((p - 300) / 16) - 3 : p >= 100 ? Math.floor((p - 100) / 14) - 2 : Math.floor(p / 10))
  const Y = (p) => (p >= 300 ? ((p - 300) % 16) - 3 : p >= 100 ? ((p - 100) % 14) - 2 : p % 10)
  const dist = (p, q) => Math.abs(X(p) - X(q)) + Math.abs(Y(p) - Y(q))
  // The field is an octagon of 16 rows on screen: x + y runs from the far edge to the near one.
  const EDGE = { x: [-3, 12], rows: [2, 17], side: 12 }
  const cells = []
  for (let x = EDGE.x[0]; x <= EDGE.x[1]; x++)
    for (let y = EDGE.x[0]; y <= EDGE.x[1]; y++)
      if (within(x + y, ...EDGE.rows) && Math.abs(x - y) <= EDGE.side) cells.push(tileId(x, y))
  cells.sort((p, q) => X(p) + Y(p) - X(q) - Y(q))
  const valid = new Set(cells)
  function offset(p, dx, dy) {
    const x = X(p) + dx,
      y = Y(p) + dy
    if (!within(x, ...EDGE.x) || !within(y, ...EDGE.x)) return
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
    ['Slash', 0, 1, 'Deal {d} damage to an adjacent target. Gain 10 MP.'],
    ['Repulse', 1, 2, 'Hit for {d} and push 2 tiles. Collision: 30 to both. A fall defeats the target.'],
    [
      'Dawnfall',
      3,
      3,
      'Leap to a free tile. Deal {d} to adjacent foes and objects, then raise the landing into high ground.',
    ],
    ['Arc Bolt', 0, 4, 'Deal {d}. Electrify all connected water for {d} to other foes. Gain 10 MP.'],
    [
      'High Tide',
      2,
      4,
      'Flood a cross. Heal allies there for {h}. Join pools to extend the reach of Arc Bolt.',
    ],
    [
      'Time Fold',
      1,
      6,
      'Move a spell seal up to 6 tiles, or exchange two units. Choose a seal or unit first.',
    ],
    ['Renew', 0, 0, ''],
    ['Firebow', 0, 5, 'Deal {d}. Ignite connected brush or thorns for 24 extra to anyone inside. Gain 10 MP.'],
    [
      'Briar',
      1,
      5,
      'Thorns deal {d} in a cross and bind foes without cover for one turn. Ignite the thorns through next turn.',
    ],
    [
      'Starfall',
      3,
      6,
      'Mark a cross for {d} damage to all at turn end. Ignites brush. Time Fold can move the seal.',
    ],
    ['Guard', 0, 0, 'Halve incoming damage until next turn and recover 15% MP. Select yourself to confirm.'],
  ].map(([name, cost, range, tip]) => ({ name, cost, range, tip }))
  const heroes = [0, 1, 2, 6, 7, 8, 9, 10, 11, 12, 14, 15]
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
    [110, 12],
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
    ['Hayate', 'Moonblade Ronin', 94, 4, [53, 54, 55]],
  )
  function define(id, name, cost, range, kind, tip, base = 0) {
    skills[id] = { name, cost, range, kind, tip, base, ultimate: id >= 40 && ![52, 53, 54, 55].includes(id) }
  }
  define(14, 'Twin Fang', 0, 1, 'arc', 'ฟัน {d} · ได้โบนัสเพิ่ม 22 เมื่อตีหลัง', 34)
  define(15, 'Vanish', 20, 0, 'arc', 'หายตัวจนถึงเทิร์นหน้า ศัตรูจะไม่เล็งโจมตีโดยตรง')
  define(16, 'Shadowstep', 30, 5, 'arc', 'พุ่งไปช่องว่าง ฟันรอบตัว {d} · ขึ้นได้ 1 ระดับ ยกเว้นตอนบิน')
  define(17, 'Sun Ray', 0, 4, 'gold', 'ลำแสง {d}', 25)
  define(18, 'Grace', 20, 5, 'heal', 'ฟื้น {h} HP และล้างสถานะเสีย')
  define(19, 'Mana Gift', 30, 4, 'heal', 'ส่ง 30 MP ให้เพื่อนและตั้งรับให้เป้าหมาย')
  define(20, 'Cleave', 0, 1, 'fire', 'โจมตี {d} บวก 1 ต่อ HP ที่เสียไป 4 หน่วย', 36)
  define(21, 'Blood Pact', 15, 1, 'fire', 'ฟัน {d} ฟื้น HP ตามเลือดที่ดูดได้ สูงสุด 35', 45)
  define(22, 'Whirlwind', 30, 0, 'gold', 'หมุนโจมตีทุกด้านระยะ 2 ทำดาเมจ {d}')
  define(23, 'Ice Lance', 0, 4, 'guard', 'หอกน้ำแข็ง {d}', 30)
  define(24, 'Frost Lock', 20, 4, 'guard', 'โจมตี {d} · แช่แข็งน้ำและตรึงศัตรูรอบจุดร่าย')
  define(25, 'Ice Wall', 35, 4, 'guard', 'สร้างกำแพงน้ำแข็ง 3 ช่อง หมุนแนวได้ บังกระสุนทุกชนิดของทั้งสองฝ่าย · วางทับศัตรู: {d} และดันออก 1 ช่อง')
  define(26, 'Maul', 0, 1, 'gold', 'ทุบเป้าหมาย {d}', 40)
  define(27, 'Rampart', 20, 4, 'gold', 'ยกพื้นต่ำเป็นที่สูง ใช้ใต้ตัวเองหรือเพื่อนได้ หรือสร้างสะพานข้ามเหว')
  define(28, 'Fault', 35, 4, 'gold', 'โจมตีศัตรู {d} และทำให้ที่สูงใต้เป้าหมายยุบลงหนึ่งระดับ')
  define(29, 'Clockbolt', 0, 4, 'arc', 'โจมตี {d} บวก MP ที่ดูดได้สูงสุด 10 · ปิดผนึกเวทวางตรา 1 รอบ', 26)
  define(30, 'Stasis', 30, 4, 'arc', 'หยุดเวลาเป้าหมาย ข้ามการเดิน โจมตีและสวน 1 รอบ')
  define(31, 'Encore', 40, 4, 'arc', 'คืนสิทธิ์เดินและออกท่าให้เพื่อนที่ใช้แอ็กชันแล้ว ยกเว้นตัวเอง')
  define(32, 'Wisp', 0, 4, 'leaf', 'วิญญาณป่า {d}', 28)
  define(33, 'Wild Roots', 20, 4, 'leaf', 'ตรึงศัตรูและดูดพลัง {d} รอบจุดร่าย ฟื้น 15 ต่อศัตรู')
  define(34, 'Spirit Well', 35, 4, 'heal', 'สร้างรูนชีวิต ผู้ยืนอยู่ทั้งสองฝ่ายฟื้นพลังชีวิต 18 ตอนเริ่มแต่ละเทิร์น')
  define(35, 'Breath', 0, 3, 'arc', 'ลมหายใจอสูร · ผลตามธาตุของอสูร', 40)
  define(36, 'Potion', 0, 0, 'heal', 'ฟื้น 30% MP ใช้แอ็กชัน · คนละครั้งต่อด่าน')
  define(37, 'Sky Wings', 25, 4, 'heal', 'ติดปีกให้เพื่อน 2 เทิร์น บินข้ามเหว สิ่งกีดขวางและศัตรู ปีนฟรีและไม่เจ็บเมื่อตก')
  define(40, 'Heaven’s Judgment', 0, 4, 'gold', 'ดาบสวรรค์ {d} รูปกากบาท ผลักออกและยกจุดกลาง')
  define(
    41,
    'Wrath of the Ocean',
    0,
    5,
    'arc',
    'คลื่นรัศมี 2 ผลักศัตรูออกจากไลรา 1 ช่อง ช็อตน้ำที่เชื่อมถึงกัน {d} ฟื้นฝ่ายเรา {h}',
  )
  define(42, 'Thousand Suns', 0, 6, 'fire', 'เลือก 3 ช่อง ยิงจุดละ {d} ที่สูง +10 ต่อระดับ เผาพื้น 2 รอบ')
  define(
    43,
    'Dance of the Eclipse',
    0,
    5,
    'arc',
    'เลือกจุดจบกระบวนท่า ฟันหลังศัตรูใกล้จุดนั้นสูงสุด 5 ตัว ตัวละ {d} ไม่โดนสวน',
  )
  define(44, 'Miracle of Eden', 0, 5, 'heal', 'ชุบชีวิต 50% หรือฟื้น {h} HP ล้างสถานะและรักษา 2 รอบ')
  define(
    45,
    'Ragnarok',
    0,
    2,
    'fire',
    'โจมตี {d} บวก HP ที่เสียไป ทำลายสิ่งกีดขวาง เปิดเหวที่จุดกลาง รับความเสียหายเพิ่ม 50% หนึ่งรอบ',
  )
  define(
    46,
    'Eternal Winter',
    0,
    6,
    'guard',
    'แช่แข็งน้ำทั่วสนาม ศัตรูในน้ำหยุด 1 รอบ โจมตีระยะ 2 ทำดาเมจ {d} สร้างกำแพงรอบนอก',
  )
  define(47, 'Genesis', 0, 6, 'gold', 'เลือก 3 ช่อง เสาหินถล่ม {d} ใส่ศัตรูในช่องและช่องติดกัน ศัตรูที่โดนเสาตรงตัวสตัน 1 เทิร์น')
  define(48, 'The Lost Second', 0, 6, 'arc', 'ย้อน HP ตำแหน่งและพื้นในระยะ 2 กลับต้นเทิร์น ไม่คืน MP หรือสิทธิ์ใช้สกิล')
  define(49, 'Awakening', 0, 5, 'leaf', 'เลือกที่ว่าง อัญเชิญอสูร 3 รอบ โจมตี {d} (ฟีนิกซ์แรงกว่า 20) ตามพื้น น้ำ ไฟ พุ่มไม้ น้ำแข็ง ที่สูง หรือหิน')
  // Skill 50 belongs to Azhar, so Ignis uses 51 for his finisher and 52 for his third skill.
  define(38, 'Fireball', 0, 4, 'fire', 'ลูกไฟ {d} · แรงขึ้น 12 เมื่อเป้าหมายไฟลุกอยู่', 28)
  define(39, 'Flame Dragon', 25, 4, 'fire', 'มังกรไฟพุ่งเป็นเส้นตรง 4 ช่อง ทะลุศัตรูทุกตัว {d} ไม่โดนเพื่อน · แรงขึ้น 12 เมื่อเป้าหมายไฟลุกอยู่')
  define(51, 'Phoenix Storm', 0, 5, 'fire', 'พายุฟีนิกซ์รัศมี 2 โจมตีศัตรู {d} ทำให้ไฟลุกทันทีโดยไม่ต้องมีตราก่อน และเผาพื้น 2 รอบ (เว้นช่องที่เพื่อนยืน)')
  define(52, 'Detonate', 35, 4, 'fire', 'ใช้กับศัตรูที่มีตราเพลิงหรือไฟลุก · มีตรา {d} และไฟลุก · ไฟลุกอยู่ แรงขึ้น 20 ไฟดับแล้วติดตราใหม่ · สะเก็ดไฟ {b} โดนศัตรูที่ติดกัน')
  // Hayate's blade: one light cut, one turn to prepare it, and two long-cooldown draws that spend what was prepared.
  define(53, 'Iai Slash', 0, 1, 'moon', 'ชักดาบฟัน {d} แล้วเก็บเข้าฝัก · ใช้พลังจันทราและสมาธิทั้งหมดที่มี', 32)
  define(54, 'Moonlit Edge', 20, 0, 'moon', 'เคลือบดาบในฝักด้วยพลังจันทรา ท่าดาบครั้งต่อไปแรงขึ้น 100% · อยู่จนกว่าจะฟันโดน')
  define(55, 'Flash Draw', 35, 4, 'moon', 'พุ่งเป็นเส้นตรงไปช่องว่าง 2–4 ช่อง ฟันศัตรูทุกตัวที่ผ่าน {d} · ใช้พลังจันทราและสมาธิทั้งหมด')
  define(56, 'Moonfall Severance', 0, 4, 'moon', 'ชักดาบครั้งเดียว ผ่าแนวตรงยาว 4 กว้าง 3 ช่อง {d} · ใช้พลังจันทราและสมาธิทั้งหมด')
  heroes.forEach((k, i) => cast[k][4].push(k === 14 ? 51 : k === 15 ? 56 : 40 + i))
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
    54: 1,
    55: 3,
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
    15: ['Still Mind', 'จิตนิ่งดั่งน้ำ', 'End a turn without drawing the blade: gain 1 Focus, up to 3. Each Focus adds 25% to the next sword skill.', 'จบเทิร์นโดยไม่ชักดาบ ได้สมาธิ 1 ขั้น สูงสุด 3 ท่าดาบครั้งต่อไปแรงขึ้นขั้นละ 25%'],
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
      if (u.k === 15) {
        if (!u.drew && (u.focus || 0) < STILL) {
          u.focus = (u.focus || 0) + 1
          fx.push({ p: u.p, kind: 'moon', element: 'focus', id: u.id, name: u.name })
        }
        delete u.drew
      }
    }
  }
  // Every skill that draws the katana, and how much harder it lands for what was prepared. One draw spends it all.
  const draws = [53, 55, 56]
  const COAT = 1, FOCUS = 0.25, STILL = 3
  const edge = (u) => (u.coat ? COAT : 0) + (u.focus || 0) * FOCUS
  const honed = (u, a) => Math.round(formula(u, a).total * edge(u))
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
    if (a === 54) return !u.coat
    if (a === 55) return !!flashPath(s, u, p)
    if (a === 56) return severed(s, u.p, p).some((q) => at(s, q)?.enemy || obj(s, q))
    if (skills[a].base) return t?.enemy || o
    if (a === 39) return dragonPath(s, u.p, p).some((q) => at(s, q)?.enemy || obj(s, q))
    if (a === 52) return t?.enemy && (s.practice || t.burning || t.brand >= s.turn)
    if (a === 16) return open(s, p) && (u.wings || height(s, p) <= height(s, u.p) + 1)
    if (a === 34) return open(s, p) && !s.board[p].rune
    if (a === 25) return open(s, p) || (t?.enemy && !o)
    if ([43, 49].includes(a)) return open(s, p)
    if (a === 27) return !t?.enemy && !o && !height(s, p)
    if (a === 28) return t ? t.enemy : o || height(s, p) > 0
    if (a === 18) return t && !t.enemy
    if (a === 19 || a === 31) return t && !t.enemy && t !== u && (s.practice || a === 19 || t.acted)
    if (a === 30) return t?.enemy
    if (a === 45) return !t && ![4, 7].includes(o?.kind)
    if (a === 36) return !!s.practice || (!u.potion && u.mp < u.maxMp)
    return true
  }
  // Skills that fly from the caster to the target. Blades, ground magic and anything from the sky are not here.
  const bolts = [4, 8, 9, 17, 23, 24, 29, 30, 32, 35, 38, 39]
  // The ice wall standing in a projectile's way, or null. Nothing flies over one, whoever fired it.
  // A shot that only grazes a corner passes, unless there is ice on both sides of the line.
  function screen(s, from, to) {
    const dx = X(to) - X(from), dy = Y(to) - Y(from), half = (Math.abs(dx) + Math.abs(dy)) / 2
    let left = null, right = null
    for (let i = 0; i <= Math.abs(dx); i++)
      for (let j = 0; j <= Math.abs(dy); j++) {
        if (!(i + j) || i + j === half * 2) continue
        const q = offset(from, i * Math.sign(dx), j * Math.sign(dy))
        if (q == null || obj(s, q)?.kind !== 5) continue
        const side = dx * j * Math.sign(dy) - dy * i * Math.sign(dx)
        if (side > -half && side <= half && (left == null || dist(from, q) < dist(from, left))) left = q
        if (side < half && side >= -half && (right == null || dist(from, q) < dist(from, right))) right = q
      }
    return left == null || right == null ? null : dist(from, left) <= dist(from, right) ? left : right
  }
  // Foes that shoot. The rest have to come close.
  const shoots = (u) => u.k === 4
  // Three tiles in a row, along either axis.
  const wallRow = (p, turned) => [p, ...(turned ? [offset(p, -1, 0), offset(p, 1, 0)] : [offset(p, 0, -1), offset(p, 0, 1)])].filter((q) => q != null)
  // Four tiles straight ahead, over gaps and high ground alike. An ice wall swallows the dragon.
  function dragonPath(s, from, p) {
    const dx = Math.sign(X(p) - X(from)), dy = Math.sign(Y(p) - Y(from))
    if (!!dx === !!dy) return []
    const path = [1, 2, 3, 4].map((n) => offset(from, dx * n, dy * n)).filter((q) => q != null)
    const wall = path.findIndex((q) => obj(s, q)?.kind === 5)
    return wall < 0 ? path : path.slice(0, wall + 1)
  }
  // The straight tiles from the caster to the landing, or null when something solid stands in the way.
  function flashPath(s, u, p) {
    const n = dist(u.p, p), dx = Math.sign(X(p) - X(u.p)), dy = Math.sign(Y(p) - Y(u.p))
    if (n < 2 || (dx && dy) || !open(s, p) || (!u.wings && height(s, p) > height(s, u.p) + 1)) return null
    const path = Array.from({ length: n }, (_, i) => offset(u.p, dx * (i + 1), dy * (i + 1)))
    return path.some((q) => q == null || rock(s, q) || obj(s, q)) ? null : path
  }
  // Four tiles ahead and three across.
  function severed(s, from, p) {
    const dx = Math.sign(X(p) - X(from)), dy = Math.sign(Y(p) - Y(from))
    if (!!dx === !!dy) return []
    return [1, 2, 3, 4].flatMap((n) => [0, -1, 1].map((w) => offset(from, dx * n + dy * w, dy * n + dx * w)))
      .filter((q) => q != null && floor(s, q))
  }
  function footprint(s, a, p, turned) {
    if (a === 43)
      return [
        p,
        ...alive(s, true)
          .sort((l, r) => dist(l.p, p) - dist(r.p, p))
          .filter((t) => dist(t.p, p) <= 5)
          .slice(0, 5)
          .map((t) => t.p),
      ]
    if (a === 25) return wallRow(p, turned).filter((q) => open(s, q) || (floor(s, q) && at(s, q)?.enemy))
    const radius = [22, 40, 41, 44, 45, 46, 48, 51].includes(a) ? 2 : [16, 24, 33, 52].includes(a) ? 1 : 0
    return area(p, radius).filter(
      (q) =>
        (a === 48 || (a === 27 && !rock(s, q)) || floor(s, q)) && (a !== 40 || X(q) === X(p) || Y(q) === Y(p)),
    )
  }
  function special(s, u, a, p, choices, fx) {
    const t = at(s, p),
      kind = skills[a].kind
    const list = footprint(s, a, p, choices)
    const damage = (q, n, part = 'd') => {
      spellDamage(s,u,q,forBlow(u, a, n, part),fx,kind,arcane.includes(a) ? true : undefined)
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
      let n = forBlow(u, a, skills[a].base)
      if (a === 53) n += honed(u, a)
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
      case 54:
        u.coat = true
        fx.push({ p, kind, element: 'coat', id: u.id })
        break
      case 55: {
        const extra = honed(u, a), path = flashPath(s, u, p)
        u.p = p
        for (const q of path) if (at(s, q)?.enemy) damage(q, 46 + extra)
        break
      }
      case 56: {
        const extra = honed(u, a)
        for (const q of severed(s, u.p, p)) {
          const v = at(s, q)
          fx.push({ p: q, kind })
          if (!v || v.enemy) damage(q, 78 + extra)
        }
        break
      }
      case 15:
        u.hidden = true
        break
      case 16:
        u.p = p
        for (const q of list) if (at(s, q)?.enemy) damage(q, 32)
        break
      case 18:
        cleanse(t)
        heal(s, t, outright(u, a), fx)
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
        // Foes caught in the row are shoved out of it, away from the caster if there is room, else the other way.
        for (const q of list) {
          const v = at(s, q)
          if (v) {
            damage(q, 22)
            const away = choices ? Math.sign(Y(p) - Y(u.p)) || 1 : Math.sign(X(p) - X(u.p)) || 1
            const dest = !v.hp ? null : [away, -away].map((d) => (choices ? offset(q, 0, d) : offset(q, d, 0)))
              .find((n) => n != null && height(s, n) <= height(s, q) && (open(s, n) || (chasm(s, n) && !v.wings && !v.guard)))
            if (dest != null) {
              if (chasm(s, dest)) fall(s, v, dest, fx, q)
              else {
                v.p = dest
                fx.push({ p: dest, kind: 'guard', drift: true, id: v.id })
              }
            }
          }
          wall(q, 5)
          if (obj(s, q)) obj(s, q).turned = !!choices
        }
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
        t.wings = 2 + (u.longWings || 0)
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
          } else heal(s, v, outright(u, a), fx)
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
          if (v.hp) heal(s, v, outright(u, a), fx)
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
        for (const q of dragonPath(s, u.p, p)) {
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
          // The ground burns for two rounds, except under friends.
          delete s.board[q].mist
          burn(s, q, fx)
          if (s.board[q].ground !== 'water') s.board[q].flame = 2
        }
        break
      case 52: {
        const ablaze = !!t.burning
        delete t.burning
        damage(p, ablaze ? 60 : 40)
        ignite(s, p, fx, t)
        for (const q of near(p)) if (at(s, q)?.enemy) damage(q, 25, 'b')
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
          damage: (element === 'fire' ? 65 : 45) + formula(u, a).extra,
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
    fang: {name:'Duskfang', row:0, size:.8, steps:5, range:1, power:18, stats:[22,8,2,2,0,108,14,24,155]},
    winter: {name:'Frostbinder', row:1, steps:2, range:4, power:13, stats:[10,17,1,6,0,102,4,10,145]},
    bomber: {name:'Cinder Goblin', row:2, steps:3, range:4, power:20, stats:[24,9,1,3,1,100,6,12,155]},
    howler: {name:'Snow Howler', row:0, size:.8, steps:5, range:1, power:17, stats:[22,8,2,3,0,106,12,20,150], tint:'hue-rotate(150deg) saturate(.45) brightness(1.75)'},
    ram: {name:'Stonehorn', row:3, steps:4, range:1, power:19, stats:[23,4,6,1,0,98,0,8,150]},
    mender: {name:'Mire Shaman', row:4, steps:3, range:4, power:9, stats:[6,14,2,6,0,100,8,6,145]},
    stormer: {name:'Stormcaller', row:1, steps:3, range:4, power:14, stats:[10,18,1,5,0,102,6,14,150], tint:'hue-rotate(205deg) saturate(1.5) brightness(1.1)'},
  }
  // Hits an object can take. A storm crystal, a boulder and a cornice all go at the first touch.
  const sturdy = { 4: 90, 5: 32, 6: 1, 7: 2, 8: 1, 9: 1 }
  const CHAPTER = 6
  // Every field is drawn as it looks on screen: 16 staggered rows, and a tile touches the four diagonal to it.
  // . stone, ^ hill, A summit, % mountain, ~ water, # ravine, " brush, s snow, i ice, L life rune, M mana rune,
  // C rift crystal, D cracked dam, * storm crystal, o boulder, 1-6 starting tiles, E-K and Z places for foes,
  // and v u > < a snow cornice on a hill whose avalanche runs that way.
  const legend = {
    '.': {}, '^': { h: 1 }, A: { h: 2 }, '%': { ground: 'rock' }, '~': { ground: 'water' }, '#': { ground: 'gap' }, '"': { ground: 'brush' },
    s: { ground: 'snow' }, i: { ground: 'ice' }, L: { rune: true }, M: { rune: 'mana' }, C: { kind: 4 }, D: { kind: 7 }, '*': { kind: 8 }, o: { kind: 9 },
    v: { h: 1, kind: 6, dir: [0, 1] }, u: { h: 1, kind: 6, dir: [0, -1] }, '>': { h: 1, kind: 6, dir: [1, 0] }, '<': { h: 1, kind: 6, dir: [-1, 0] },
  }
  const screenRows = Array.from({ length: EDGE.rows[1] - EDGE.rows[0] + 1 }, (_, r) =>
    cells.filter((p) => X(p) + Y(p) === EDGE.rows[0] + r).sort((p, q) => X(p) - X(q)))
  function sketch({ grid, foes = [], extra = [], waves = [], under = {}, rocks, collapse, ...rest }) {
    const tiles = [], props = [], places = {}, start = []
    if (grid.length !== screenRows.length) throw Error(rest.name + ' has ' + grid.length + ' rows')
    grid.forEach((line, r) => {
      const marks = line.split(' ').filter(Boolean)
      if (marks.length !== screenRows[r].length) throw Error(rest.name + ' row ' + r + ' has ' + marks.length + ' tiles')
      marks.forEach((mark, i) => {
        const p = screenRows[r][i]
        if (!legend[mark]) (/\d/.test(mark) ? start : places)[/\d/.test(mark) ? mark - 1 : mark] = p
        const { kind, dir, ...tile } = legend[mark] || legend[under[mark] || '.']
        if (kind === 4) props.push([p, kind])
        const hp = kind === 4 && rest.objective === 'crystals' ? rest.crystal || 150 : sturdy[kind]
        tiles.push([p, { h: 0, ground: 'stone', ...tile, ...(kind ? { obj: { kind, hp, max: hp, ...(dir ? { dir } : {}) } } : {}) }])
      })
    })
    // A place is a letter in the drawing, or "row,column" counted on screen from the top left corner.
    const spot = (v) => {
      const [r, c] = v.split(',').map(Number)
      const p = v in places ? places[v] : screenRows[r]?.find((q) => X(q) - Y(q) === c - EDGE.side)
      if (p == null) throw Error(rest.name + ' has no place ' + v)
      return p
    }
    const land = (list) => list.map(([k, v, job]) => (job ? [k, spot(v), job] : [k, spot(v)]))
    return {
      ...rest, start, props, tiles, foes: land(foes), extra: land(extra),
      waves: waves.map((w) => ({ turn: w.turn, foes: land(w.foes) })),
      ...(rocks ? { rocks: rocks.map((v) => v.map(spot)) } : {}),
      ...(collapse ? { collapse: collapse.map((v) => v.map(spot)) } : {}),
    }
  }
  const maps = [
    {
      name: 'Skyreach Ruins', art: 'court', goal: 'Defeat all enemies',
      story: 'The tide has started flowing upward. At the broken gate of Skyreach, three strangers hear the same voice from the water. “Give me back my sky.”',
      tactic: 'ทุบผลึกสายฟ้าริมบึงตอนศัตรูลุยน้ำ ทั้งบึงจะโดนช็อตพร้อมกัน',
      quest: { kind: 'fall', n: 1 },
      foes: [[3, 'E'], [3, 'F'], [4, 'G']],
      extra: [[3, 'H'], [3, 'J']],
      waves: [{ turn: 3, foes: [[3, 'K'], [3, 'J', 'fang']] }],
      under: { G: '~' },
      grid: [
        '    % % % . . " . . .',
        '   % % . . . % . . ^ .',
        '  % . . " . % % . ^ ^ .',
        ' . . . L . . % . . . . .',
        '. . . . " . . . . . . . ^',
        ' . 1 . . . . . % . E J .',
        '. 2 4 . . ^ . % % . . . .',
        ' . 3 5 . ^ ^ . % . F . K',
        '. . 6 . . ^ . . . . . " .',
        ' . . M . . . . * . ~ . .',
        '. " . . . # . . ~ G ~ H .',
        ' . . . % # # . ~ ~ ~ ~ .',
        '  . . % % # . ~ ~ ~ * .',
        '   . . . # # . ~ ~ M .',
        '    . . . # . . . . L',
        '     . . # . . . . .',
      ],
    },
    {
      name: 'Moonlit Aqueduct', art: 'moon', objective: 'crystals', goal: 'Break both rift crystals', flow: [0, 1],
      story: 'The stolen sea hangs above the old aqueduct. Two rift crystals keep it suspended. Break them, and the current will carry you to the throne.',
      tactic: 'คริสตัลหนึ่งอยู่หลังภูเขา อีกอันอยู่ฟากคลอง ล่อศัตรูลงคลองแล้วทุบผลึกสายฟ้า',
      quest: { kind: 'shock', n: 4 },
      foes: [[3, 'E'], [3, 'F', 'reaver'], [4, 'G', 'sniper'], [4, 'H']],
      extra: [[3, 'J', 'fang'], [3, 'K']],
      waves: [{ turn: 3, foes: [[3, 'J'], [4, 'K']] }, { turn: 5, foes: [[3, 'E', 'ram']] }],
      grid: [
        '    . . . % % . C . .',
        '   . . " . % . . . . %',
        '  . . . . % % . E . % %',
        ' . 1 . . . % . . . . % ~',
        '. 2 4 . . . . . . J . ~ ~',
        ' . 3 5 . . . " . . . ~ ~',
        '. . 6 . % . . . F . ~ ~ .',
        ' . . . % % . . . . ~ ~ *',
        '. " M . % . . . * ~ ~ K .',
        ' . . . . . . . . ~ ~ G .',
        '. . ^ ^ . . M . ~ ~ . C .',
        ' . ^ ^ . . . . ~ ~ . . .',
        '  . ^ . . L . ~ ~ H . .',
        '   % % . . . ~ ~ . . "',
        '    % % . . ~ ~ . . .',
        '     % % . # # . . .',
      ],
    },
    {
      name: 'Crown of Cinders', art: 'dusk', objective: 'boss', goal: 'Slay Azhar, the Uncrowned',
      story: 'Azhar is chaining the sun to his empty throne. Every living rift crystal halves the damage he takes. Shatter the crystals or turn his own magic against him.',
      tactic: 'มีสองทางสู่บัลลังก์ คือสันเขาด้านบนกับช่องแคบด้านล่าง ตีหินกลิ้งให้กวาดศัตรูที่เรียงแถวมา',
      quest: { kind: 'turns', n: 7 },
      foes: [[5, 'Z'], [3, 'E'], [3, 'F'], [4, 'G']],
      extra: [[3, 'J', 'fang'], [4, 'K']],
      waves: [{ turn: 4, foes: [[3, 'J', 'fang']] }, { turn: 6, foes: [[4, 'K', 'bomber']] }],
      grid: [
        '    % % . . . % % C %',
        '   % . . . . . % . . %',
        '  . . ~ ~ . . ^ . . A .',
        ' . . ~ ~ ~ . . ^ . Z . ^',
        '. . . ~ * . # . ^ . ^ ^ .',
        ' . . . . . # # . . E J .',
        '% . . M . . # # . . . . %',
        ' % 1 " . . . # # . F . %',
        '% 2 4 . ^ . . # . . . K %',
        ' . 3 5 . o . . # # . . .',
        '. . 6 . . . . . # # . C .',
        ' . % . . . . . . # . . .',
        '  % . . . " . . . M . %',
        '   . . o . . . . G % %',
        '    . . L . . . . % %',
        '     . . " . . . . %',
      ],
    },
    {
      name: 'Thornwake Pass', art: 'court', objective: 'survive', turns: 6, goal: 'Hold out for 6 turns',
      story: 'A broken link from Azhar’s crown leads into the green ravine. Villagers are fleeing through the pass behind you. Hold the iron sentinels here until everyone is through.',
      tactic: 'ภูเขาบีบให้ศัตรูเข้าได้แค่ช่องเดียว ยืนอุดช่องไว้ แล้วตีหินกลิ้งสวนออกไป',
      quest: { kind: 'fall', n: 2 },
      foes: [[3, 'E', 'sentinel'], [3, 'F', 'ram'], [4, 'G', 'mender'], [3, 'H', 'fang'], [4, 'J']],
      extra: [[3, 'K', 'fang'], [4, '3,3', 'bomber']],
      waves: [{ turn: 2, foes: [[3, 'E']] }, { turn: 3, foes: [[3, 'F', 'reaver'], [4, 'J', 'winter']] }, { turn: 4, foes: [[3, 'H', 'fang'], [4, 'G']] }, { turn: 5, foes: [[3, 'F', 'sentinel'], [3, 'K']] }],
      rocks: [['4,16', '5,15', '7,15', '9,17', '6,14'], ['4,18', '6,16', '8,18', '10,16', '5,13'], ['5,17', '7,13', '9,19', '10,18', '6,18']],
      grid: [
        '    . . J . % % % % %',
        '   . . . . . % % % % %',
        '  . . . . E . % % % . .',
        ' . . . . " . . % % . . .',
        '. . . F . . . o % . . L .',
        ' . . . . . ^ . . . . 1 .',
        '% . . . G ^ ^ . . . 2 4 .',
        ' % % . . . ^ . . # . 3 5',
        '% % % . . . . # # . M 6 .',
        ' % % % . . . o # . . . .',
        '% % . . . H . . . . . . .',
        ' . . . . . M . . % . . .',
        '  . . K . . . . % % % .',
        '   . . . ~ ~ . % % % %',
        '    . . ~ ~ ~ % % % %',
        '     . ~ ~ . % % % %',
      ],
    },
    {
      name: 'Mirrorwater Shrine', art: 'moon', objective: 'crystals', goal: 'Break both rift crystals', tide: true,
      story: 'Two crystal bells call the sea back into the sky. Silence them before the tide drinks the last of your magic.',
      tactic: 'คริสตัลอยู่บนเกาะกลางน้ำ แม่มดพายุรอช็อตคนที่ลุยน้ำ จัดการเธอก่อนข้าม',
      quest: { kind: 'chain', n: 3 },
      foes: [[4, 'G', 'siphon'], [4, 'H', 'winter'], [3, 'F', 'sentinel'], [3, 'J', 'ram'], [4, 'K', 'stormer']],
      extra: [[3, 'E', 'reaver'], [4, '6,18', 'bomber']],
      waves: [{ turn: 3, foes: [[3, 'E', 'fang']] }, { turn: 5, foes: [[4, 'J'], [3, 'F']] }],
      under: { G: '^', H: '~', K: '~' },
      grid: [
        '    . . . . . . % % %',
        '   . 1 . . . . . % % %',
        '  . 2 4 . . . ^ . . % %',
        ' . . 3 5 . ^ ^ . E . % %',
        '. . . 6 . . . M . . . . %',
        ' % . . . . " . . F . . .',
        '% % . . . . . . . . . J .',
        ' % . ~ ~ . . % % . . ~ ~',
        '. . ~ ~ ~ . % % % . ~ ~ ~',
        ' . ~ ~ ~ ~ . % . . ~ ~ ~',
        'K ~ ~ ^ ^ ~ . M . ~ ~ ^ ~',
        ' ~ ~ ^ C G ~ . . ~ ~ C ^',
        '  ~ ~ ^ ^ ~ ~ . ~ ~ H ^',
        '   ~ ~ ~ ~ ~ * . ~ ~ ~',
        '    ~ ~ ~ ~ . . ~ ~ ~',
        '     ~ ~ ~ . L . ~ ~',
      ],
    },
    {
      name: 'Citadel of the Last Sun', art: 'dusk', objective: 'boss', goal: 'Defeat Veyron, the Sun Eater', bossHp: 260,
      story: 'Inside the eclipse, Veyron feeds on every wound to keep the sky chained. Break his guard and end the long night.',
      tactic: 'พื้นจะถล่มไล่หลังมา อย่าหยุดนาน ฆ่าหมอผีบึงก่อน ไม่งั้นมันรักษาเวย์รอน',
      quest: { kind: 'turns', n: 9 },
      foes: [[5, 'Z', 'eater'], [3, 'E', 'sentinel'], [4, 'F', 'siphon'], [4, 'G', 'bomber'], [3, 'H', 'fang'], [4, 'K', 'mender']],
      extra: [[3, 'J', 'reaver'], [4, '4,2', 'sniper']],
      waves: [{ turn: 3, foes: [[3, '1,17', 'ram']] }, { turn: 5, foes: [[4, 'J', 'winter']] }],
      collapse: [['7,17', '6,18', '8,16', '7,19', '8,18'], ['7,13', '6,14', '8,14', '7,15'], ['6,10', '7,11', '8,8', '7,9'], ['5,7', '6,8', '9,5', '4,6', '8,6'], ['3,11', '2,14', '10,14', '11,17', '12,16']],
      grid: [
        '    % % % . . . . . .',
        '   % % . . . . . . . .',
        '  % . . . ^ . . . . # #',
        ' % . . ^ ^ . J # . . # #',
        '. . F . . . # # # . . # #',
        ' . . . . . # # # . . . #',
        '. Z ^ . M . # # . . " . .',
        ' . . . . . . H . . . . .',
        '. E . . . % % . . . . 1 .',
        ' # . . . % % % . . . 2 4',
        '# # . . . % . . . % . 3 5',
        ' # . . G . . . . % % . 6',
        '  . . K . . # . . % M .',
        '   . L " . # # . . . .',
        '    . . . # # # . . .',
        '     . . # # # . . .',
      ],
    },
    {
      name: 'Whitefall Gate', art: 'snow', goal: 'Defeat all enemies',
      story: 'The sky came home, but the seasons did not. Snow has fallen on the northern gate for a hundred days, and something is howling inside it.',
      tactic: 'กำแพงเขามีประตูสองช่อง รอให้ศัตรูเบียดเข้าช่อง แล้วยิงชะง่อนหิมะให้ถล่มใส่',
      quest: { kind: 'slide', n: 3 },
      foes: [[3, 'E'], [3, 'F', 'howler'], [4, 'G'], [3, 'H', 'howler'], [3, 'J']],
      extra: [[3, 'K'], [4, '2,20']],
      waves: [{ turn: 3, foes: [[3, 'K', 'ram'], [3, 'E', 'howler']] }],
      grid: [
        '    s . s % % s . . s',
        '   s . . s % . . . s .',
        '  . . s . % % . . ^ . s',
        ' . . . s . % . s . . E .',
        '. 1 . . . . v . J s . . s',
        ' 2 4 . s . . . . . F . .',
        '. 3 5 . . M s . . . . . .',
        ' . 6 . . s % . s . . s K',
        '. . . s % % % . . G . s .',
        ' s . . . . % % . M . . .',
        '. . s . . . % . . s . . .',
        ' . . . . . s . . . . H .',
        '  s . . L . . u . . . s',
        '   s ~ ~ . . s % . . .',
        '    ~ ~ ~ . % % % . s',
        '     ~ ~ . % % % . .',
      ],
    },
    {
      name: 'Howling Ledge', art: 'snow', goal: 'Defeat all enemies', gale: [1, 0],
      story: 'The cliff road is open to the wind. Every few breaths it tries to throw the whole world off the edge.',
      tactic: 'ลมพัดลงเหวทุก 3 เทิร์น ยืนหลังเขาหรือเพื่อนไว้ แล้วต้อนศัตรูให้อยู่ริมเหว',
      quest: { kind: 'fall', n: 3 },
      foes: [[3, 'E', 'howler'], [4, 'F'], [3, 'J'], [4, 'H', 'winter'], [3, 'K', 'sentinel']],
      extra: [[3, '2,18'], [4, 'G']],
      waves: [{ turn: 3, foes: [[3, 'E', 'howler'], [3, 'F', 'ram']] }, { turn: 5, foes: [[4, 'G', 'sniper']] }],
      grid: [
        '    % % % % s . . . s',
        '   % % % . . s . . . .',
        '  % % s . . . . s . E .',
        ' % . . . s . . . M . . .',
        '. . . . . . ^ . . F . . #',
        ' . 1 . s . ^ ^ . s . # #',
        '. 2 4 . . . . . J . # # #',
        ' . 3 5 . . s . . # # # #',
        '. . 6 . . . . # # # . . .',
        ' s . . M . # # . . . . G',
        '. . . s . # # . s . ^ . .',
        ' . . . . . . . . . ^ ^ K',
        '  . s . . . . s . H . .',
        '   . . . # . . . . % %',
        '    s . # # # . L % %',
        '     . # # # # % % %',
      ],
    },
    {
      name: 'Avalanche Pass', art: 'snow', objective: 'survive', turns: 6, goal: 'Hold out for 6 turns',
      story: 'The last sleds are leaving the valley. Above the pass, a century of snow is waiting for one loud noise.',
      tactic: 'ศัตรูบุกจากสองฝั่ง ชะง่อนหิมะ 4 ก้อนคุมทั้งสองทาง เก็บไว้ใช้ตอนมันมาเป็นกลุ่ม',
      quest: { kind: 'slide', n: 5 },
      foes: [[3, 'E', 'howler'], [3, 'G'], [4, 'J'], [3, 'F', 'sentinel'], [4, 'K', 'winter'], [3, 'H']],
      extra: [[3, '8,2', 'howler'], [4, '8,24']],
      waves: [{ turn: 2, foes: [[3, 'E']] }, { turn: 3, foes: [[3, 'F', 'howler'], [4, 'J', 'mender']] }, { turn: 4, foes: [[3, 'G', 'ram'], [3, 'H']] }, { turn: 5, foes: [[3, 'K', 'howler'], [3, 'E', 'reaver']] }],
      grid: [
        '    % % % % % % % % %',
        '   % % % % % % % % % %',
        '  % % ^ v ^ % ^ > ^ % %',
        ' J . . . . . . . . . . K',
        '. s . . . s . . . s . . .',
        ' . E . . s . . . . s F .',
        '. . . . s . . 1 . . . s .',
        ' . . . s . . 2 4 . s . .',
        's . . . . . . 3 5 . . . .',
        ' . G . s . . L 6 . . H .',
        '. . . . s . . . s . . . s',
        ' . . . . . . M . . . . .',
        '  % % ^ < ^ % ^ u ^ % %',
        '   % % % % % % % % % %',
        '    % % % % % % % % %',
        '     % % % % % % % %',
      ],
    },
    {
      name: 'Frozen Mirror Lake', art: 'snow', objective: 'crystals', goal: 'Break both rift crystals', crystal: 110,
      story: 'Two crystals sleep on the lake and keep it frozen. Under the ice, spring is knocking.',
      tactic: 'บนน้ำแข็งผลักได้ไกล 4 ช่อง ผลักศัตรูลงช่องน้ำแข็งแตก แต่ระวังเขาศิลาจะทำแบบเดียวกันกับเรา',
      quest: { kind: 'fall', n: 2 },
      foes: [[4, 'E', 'winter'], [3, 'F', 'howler'], [3, 'G'], [4, 'J']],
      extra: [[3, '4,16', 'sentinel'], [4, '3,23']],
      waves: [{ turn: 4, foes: [[3, 'E', 'howler'], [3, 'G', 'ram']] }, { turn: 7, foes: [[4, 'J']] }],
      under: { E: 'i', F: 'i', G: 'i', J: 'i' },
      grid: [
        '    % % s . . s % % %',
        '   % s . i i i . s % %',
        '  s . i i i i i i . s %',
        ' . . i i i # i i i i . s',
        '. . i i i i i i i i i . .',
        ' 1 . i i i i i i i C i .',
        '2 4 . i i i # i i i i E s',
        ' 3 5 . i i # # i i i i .',
        '. 6 . i i i # i i F i i .',
        ' . . . i i i i i i i i J',
        's . L . i i i i i C G . .',
        ' . M . . i i # i i i . .',
        '  s . . . i i i i i . s',
        '   % . s . . i i . s %',
        '    % % . . s M . % %',
        '     % % % s . % % %',
      ],
    },
    {
      name: 'Hall of Lost Seasons', art: 'snow', goal: 'Defeat all enemies', gale: [0, 1],
      story: 'Spring, summer and autumn hang here in frozen glass. The Winter King’s guard stands between you and the doors.',
      tactic: 'สี่ห้องสี่ฤดู ห้องไฟมีพุ่มไม้ ห้องน้ำมีผลึกสายฟ้า เลือกห้องที่จะล่อศัตรูเข้าไป',
      quest: { kind: 'chain', n: 4 },
      foes: [[3, 'E', 'sentinel'], [4, 'J', 'sniper'], [3, 'F', 'howler'], [3, 'G', 'ram'], [4, 'H', 'mender']],
      extra: [[4, '4,22', 'bomber'], [3, 'K']],
      waves: [{ turn: 3, foes: [[3, 'K'], [4, 'J', 'winter']] }, { turn: 5, foes: [[3, 'F', 'howler'], [3, 'E', 'reaver']] }],
      under: { H: 'i' },
      grid: [
        '    . " . % ~ ~ . . .',
        '   " . . . % . ~ ~ . .',
        '  . . " . % % . ~ ~ * .',
        ' . " . . . % . . ~ . . .',
        '. . . . ^ % % . . . E . .',
        ' . . . . . . % . . . . ^',
        '% % . . . . . . . F . . J',
        ' % % % . . M . . . % % .',
        '. . % % . . . . . % % % %',
        ' 1 . . . . . . . . . % .',
        '2 4 . . . . # . . . . . s',
        ' 3 5 . s . # # . s . G s',
        '  6 . . . . # . . s i i',
        '   s . v . . . % i H i',
        '    . L . s . % % i i',
        '     . . s . % % . K',
      ],
    },
    {
      name: 'Throne of the Winter King', art: 'snow', objective: 'boss', goal: 'Defeat Hrimgar, the Winter King', gale: [0, 1], bossHp: 260,
      story: 'Hrimgar did not steal winter. He stayed in it, alone, until it became a kingdom. Now he will not let it end.',
      tactic: 'ภูเขากั้นหน้าบัลลังก์ ต้องอ้อมซ้ายหรือขวา เก็บชะง่อนหิมะไว้ใช้ก่อนบอสเข้าช่วงที่ 3',
      quest: { kind: 'turns', n: 8 },
      foes: [[5, 'Z', 'rime'], [3, 'E', 'howler'], [3, 'F', 'sentinel'], [4, 'K', 'winter'], [3, 'G', 'howler'], [4, '4,14', 'mender']],
      extra: [[3, 'J', 'reaver'], [4, '4,10']],
      waves: [{ turn: 3, foes: [[3, 'F', 'ram']] }, { turn: 5, foes: [[4, 'G', 'winter']] }],
      grid: [
        '    % % % % % % % % %',
        '   % % . ^ . . ^ . % %',
        '  % . . ^ A Z A ^ . . %',
        ' . . s . ^ . . ^ . s . .',
        '. s . . . . E . . . . s .',
        ' . . v . % % % % . > . .',
        '. . . . % % % % % . . . .',
        ' . F . s . % % . s . G .',
        's . . . . . % . . . . . s',
        ' . . s . ~ ~ . ~ ~ . s .',
        '. K . . ~ ~ 1 . ~ ~ . . J',
        ' . s . . . 2 4 . . . . s',
        '  . . M # . 3 5 . # L .',
        '   s . # # . 6 . # # s',
        '    . . # . . . . # .',
        '     . . . s . . . .',
      ],
    },
    {
      name: 'Drowned Fields', art: 'storm', goal: 'Defeat all enemies', rain: true, bolts: 1,
      story: 'A hundred winters melted in one night. The farms are lakes now, and the clouds are choosing targets.',
      tactic: 'บ่อน้ำเล็ก ๆ กระจายทั่วทุ่ง ฟ้าผ่าคนที่ยืนสูงที่สุดของแต่ละฝ่าย หลบออกจากวง แล้วช็อตศัตรูในบ่อ',
      quest: { kind: 'storm', n: 4 },
      foes: [[3, 'E'], [4, 'J', 'stormer'], [3, 'F'], [3, 'G'], [3, 'K', 'ram']],
      extra: [[4, '3,23', 'stormer'], [3, '8,22', 'fang']],
      waves: [{ turn: 3, foes: [[3, 'E'], [3, 'G', 'fang']] }],
      grid: [
        '    . . ~ ~ . . . % %',
        '   . . ~ . . . ~ . . %',
        '  % . . . " . ~ ~ . . .',
        ' % % . . . . . ~ . E . .',
        '. % . ~ ~ . . . . . . ~ .',
        ' . . ~ ~ * . ^ . . . ~ ~',
        '. 1 . ~ . . ^ ^ . F . ~ .',
        ' 2 4 . . . . ^ . . * . J',
        '. 3 5 . M ~ . . . ~ ~ . .',
        ' . 6 . . ~ ~ . . ~ ~ ~ .',
        '. . . . . ~ ~ . . ~ . G .',
        ' . ~ . . . ~ . . M . . .',
        '  ~ ~ . " . . % % . K .',
        '   ~ . . L . % % . ~ ~',
        '    . . . ~ . % . ~ ~',
        '     . . ~ ~ . . . ~',
      ],
    },
    {
      name: 'The Broken Dam', art: 'storm', goal: 'Defeat all enemies', rain: true, flow: [0, 1], dam: 10,
      story: 'The old dam held back a river. It is holding back an ocean now, and it is losing.',
      tactic: 'โจมตีเขื่อนร้าว 2 ครั้ง น้ำจะท่วมทุ่งโล่งทั้งผืน รอให้ศัตรูเดินมากลางทุ่งก่อน',
      quest: { kind: 'fall', n: 3 },
      foes: [[3, 'E'], [4, 'K', 'stormer'], [3, 'F', 'sentinel'], [3, 'G', 'reaver'], [4, 'H']],
      extra: [[3, '7,21', 'fang'], [4, '8,22', 'bomber']],
      waves: [{ turn: 3, foes: [[3, 'E', 'fang'], [3, 'K', 'ram']] }, { turn: 5, foes: [[4, 'H', 'sniper'], [3, 'G']] }],
      grid: [
        '    . . . . . % ~ ~ %',
        '   . . . ^ . % ~ ~ % %',
        '  . . ^ ^ . . D ~ % % .',
        ' . 1 . . . . . . % . . .',
        '. 2 4 . . . . . . . E . .',
        ' . 3 5 . . ^ . . . . . ^',
        '. . 6 . . ^ ^ . . F . ^ ^',
        ' . . . . . . . . . . . K',
        '% . . M . . . . . . G . .',
        ' % . . " . . . % . . . .',
        '% % . . . . % % % . . H .',
        ' % . . . . . % . M . ~ ~',
        '  . L . . . . . . ~ ~ ~',
        '   . ^ . . . . ~ ~ # #',
        '    ^ ^ . . ~ ~ # # %',
        '     . . . ~ # # % %',
      ],
    },
    {
      name: 'Thunder Causeway', art: 'storm', objective: 'survive', turns: 6, goal: 'Hold out for 6 turns', rain: true, bolts: 2, dam: 9,
      story: 'The ferries can only cross between thunderclaps. Hold the causeway while they load.',
      tactic: 'รบบนสันทางแคบกลางทะเล ผลักศัตรูลงน้ำแล้วช็อตทั้งทะเล แต่เทิร์นคู่ฟ้าผ่าฝั่งเราด้วย',
      quest: { kind: 'storm', n: 5 },
      foes: [[3, 'F', 'sentinel'], [3, 'J'], [4, 'E', 'stormer'], [3, 'H', 'fang'], [4, 'G']],
      extra: [[3, '6,18', 'reaver'], [4, '8,22', 'bomber']],
      waves: [{ turn: 2, foes: [[3, 'G']] }, { turn: 3, foes: [[4, 'E', 'stormer'], [3, 'F', 'ram']] }, { turn: 4, foes: [[3, 'G'], [3, 'H', 'fang']] }, { turn: 5, foes: [[3, 'F', 'sentinel'], [4, 'E']] }],
      under: { H: '.' },
      grid: [
        '    % ~ ~ ~ ~ ~ ~ % %',
        '   ~ ~ ~ . . ~ ~ ~ ~ ~',
        '  ~ ~ ~ . ^ . ~ ~ . . ~',
        ' ~ ~ ~ ~ . . ~ ~ . E ~ ~',
        '~ ~ ~ ~ ~ D ~ ~ ~ . ~ ~ ~',
        ' ~ . . ~ ~ . . ~ . . . ~',
        '. 1 . . . . . J . . . . .',
        ' 2 4 . ^ . * . . F . . .',
        '. 3 5 . . . . . % . . . G',
        ' . 6 . M . . . % . . . .',
        '~ . . ~ . . . ~ . . ~ . ~',
        ' ~ ~ ~ ~ . ~ ~ ~ ~ K ~ ~',
        '  ~ ~ ~ . . ~ ~ * . M ~',
        '   ~ ~ L ^ ~ ~ H . . ~',
        '    % ~ ~ ~ ~ ~ ~ ~ %',
        '     % ~ ~ ~ ~ ~ % %',
      ],
    },
    {
      name: 'Sunken Bells', art: 'storm', objective: 'crystals', goal: 'Break both rift crystals', rain: true, flood: 3, dam: 10,
      story: 'Two crystal bells ring under the water, and with every note the water climbs. Reach them while there is still ground to stand on.',
      tactic: 'ระฆังสองใบอยู่คนละปลายของทะเลสาบโค้ง น้ำเพิ่มทุก 2 เทิร์น เลือกว่าจะไปใบไหนก่อน',
      quest: { kind: 'shock', n: 6 },
      foes: [[4, 'E', 'stormer'], [3, 'F'], [4, 'H', 'winter'], [3, 'J'], [4, 'G', 'siphon']],
      extra: [[3, '8,20', 'reaver'], [4, '6,22']],
      waves: [{ turn: 3, foes: [[3, 'E', 'fang']] }, { turn: 5, foes: [[3, 'J', 'ram'], [4, 'F']] }],
      grid: [
        '    . . . % % . . . .',
        '   . . . . % % . C . .',
        '  . ^ . . . % . . . ^ .',
        ' . ^ ^ . . D . ~ ~ ~ . .',
        '. . . . . ~ ~ ~ ~ ~ ~ E .',
        ' 1 . . . ~ ~ ~ . . ~ ~ .',
        '2 4 . . ~ ~ . . ^ . ~ ~ .',
        ' 3 5 . ~ ~ * . ^ ^ . ~ .',
        '. 6 . . ~ ~ . . ^ . . F .',
        ' . . M . ~ ~ ~ . . . J .',
        '. . . . . ~ ~ ~ ~ . . . .',
        ' % . " . . . ~ ~ ~ ~ . .',
        '  % % . . . . . ~ ~ G .',
        '   % % . . % . . C . .',
        '    % . L % % % . H .',
        '     . . % % % . . .',
      ],
    },
    {
      name: 'Eye of the Storm', art: 'storm', goal: 'Defeat all enemies', rain: true, bolts: 1, gale: [0, 1], dam: 10,
      story: 'The stairs to the citadel hang in the open air. Wind on one side, lightning on the other, and Vorath’s best in between.',
      tactic: 'ภูเขากลางสนามล้อมด้วยเหว ต้องเลือกอ้อมบนหรืออ้อมล่าง ทุก 3 เทิร์นมีลม อย่ายืนริมเหว',
      quest: { kind: 'chain', n: 5 },
      foes: [[3, 'E', 'sentinel'], [4, 'J', 'stormer'], [3, 'F', 'fang'], [4, 'K'], [3, 'G', 'reaver']],
      extra: [[4, '3,23'], [3, '8,22']],
      waves: [{ turn: 3, foes: [[3, 'E', 'ram']] }, { turn: 5, foes: [[3, 'G'], [4, 'J', 'siphon']] }],
      grid: [
        '    . . . . ^ . . . .',
        '   . . ~ ~ . . . ^ . .',
        '  . . ~ ~ . . . . . . .',
        ' . . . . . # # . . E . .',
        '. . . . # # % # # . . . .',
        ' . 1 . # # % % # # . . J',
        '. 2 4 . # % % % # . F . .',
        ' . 3 5 . % % % % . . . .',
        '. . 6 . . % % % . . * . .',
        ' . . . . # % % # . . . .',
        '. ^ . . # # % # # . . G .',
        ' ^ ^ . M . # # . . . . .',
        '  . . . . . . . . ~ ~ K',
        '   . . " . D . ~ ~ ~ .',
        '    . . . . . ~ ~ ~ .',
        '     . . ^ . L ~ . .',
      ],
    },
    {
      name: 'The Storm Citadel', art: 'storm', objective: 'boss', goal: 'Defeat Vorath, the Tempest King', rain: true, bolts: 1, bossHp: 220, dam: 11,
      story: 'Vorath remembers when the storm was worshipped. He means to be remembered again, by whoever is still above the water.',
      tactic: 'คูน้ำคั่นหน้าบันไดบอส อย่าลุยน้ำตอนแม่มดพายุยังอยู่ อ้อมด้านล่างช้ากว่าแต่แห้ง',
      quest: { kind: 'turns', n: 9 },
      foes: [[5, 'Z', 'gale'], [4, 'J', 'stormer'], [3, 'E', 'sentinel'], [3, 'F'], [4, 'K', 'mender']],
      extra: [[4, '4,22', 'siphon'], [4, '5,21', 'bomber']],
      waves: [{ turn: 4, foes: [[3, 'G', 'fang'], [3, 'E', 'ram']] }, { turn: 6, foes: [[4, 'J']] }],
      under: { Z: '^', F: '~' },
      grid: [
        '    . . . % % ^ ^ A A',
        '   . . . . % . ^ ^ A A',
        '  . . . . . . . ^ Z ^ A',
        ' . . . . % D . . ^ ^ ^ .',
        '. . . % % % . ~ . . ^ . .',
        ' . . . % % . ~ ~ ~ . . J',
        '. 1 . . % . ~ ~ ~ ~ E . .',
        ' 2 4 . . . . ~ * ~ ~ ~ .',
        '. 3 5 . M . . ~ ~ F ~ ~ .',
        ' . 6 . . ^ . . . ~ ~ ~ .',
        '. . . . ^ ^ . . . ~ ~ K .',
        ' . . . . ^ . . . . . G .',
        '  ~ . . . . . % . M . .',
        '   ~ ~ . L % % % . . #',
        '    ~ ~ . . % % . # #',
        '     ~ . . . % . # #',
      ],
    },
  ].map(sketch)
  // The practice ground: a bit of everything, ringed by mountains.
  const ground = sketch({
    name: 'Practice',
    grid: [
      '    % % % % % % % % %',
      '   % . . ^ . . . . . %',
      '  % . ^ ^ ^ . ~ . # . %',
      ' % " ^ . ^ ^ . ~ # ^ . %',
      '% . . . . A L ~ # ^ ^ " %',
      ' % . " . . . ~ # ^ ^ . %',
      '% . . . . M . ~ M A ^ . %',
      ' % . . . . . ~ . ^ ^ . %',
      '% ^ . . . ^ ~ . . . . . %',
      ' % ^ . " . # ~ L . . . %',
      '% . . . . " ~ . . . . . %',
      ' % . . . # ^ ~ . " ^ " %',
      '  % " . # ^ ~ . . ^ . %',
      '   % . # . . ~ . . . %',
      '    % . . . . . . . %',
      '     % % % % % % % %',
    ],
  })
  const yard = () => Object.fromEntries(ground.tiles.map(([p, tile]) => [p, structuredClone(tile)]))
  const theme = (level) => ({ court: 0, moon: 1, dusk: 2, snow: 3, storm: 4 })[maps[level].art]
  const props = [
    null, // Retired prop ID kept for save compatibility.
    ['Life rune', 0, 'Either side restores 18 HP here at the start of each turn.'],
    ['Brush', 0, 'Halves ranged hits. Firebow and Starfall ignite connected brush, even under allies.'],
    null, // Retired prop ID kept for save compatibility.
    ['Rift crystal', 90, 'Each crystal halves direct damage to Azhar. Seals and terrain bypass his ward.'],
    ['Ice Wall', 32, 'Blocks movement and every projectile, from either side. Shatter it to reopen the route.'],
    ['Snow cornice', 1, 'Hit it to start an avalanche: 45 damage or more to everyone in its path, then a one-tile shove.'],
    ['Cracked dam', 2, 'Two hero attacks of any strength break it. The water then floods low ground across the field for good.'],
    ['Storm crystal', 1, 'Hit it and lightning bursts out: 45 damage or more to everyone beside it and to everyone in the water it touches, heroes included.'],
    ['Boulder', 1, 'Hit it and it rolls straight away from you: 45 damage or more to everyone in its lane. Mountains and slopes stop it, and it fills the first ravine it meets.'],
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
  // Nobody can stand in a ravine or on a mountain, but only a ravine lets anyone fall.
  const chasm = (s, p) => s.board[p]?.ground === 'gap'
  const rock = (s, p) => s.board[p]?.ground === 'rock'
  const floor = (s, p) => !!s.board[p] && !chasm(s, p) && !rock(s, p)
  const open = (s, p) => floor(s, p) && !obj(s, p) && !at(s, p)
  const rifts = (s) => cells.filter((p) => obj(s, p)?.kind === 4).length
  const height = (s, p) => s.board[p].h
  const mark = (s, p) => s.marks.find((m) => m.p === p)
  // Snake numbering keeps every successive pair adjacent.
  const deploymentTiles = (level) => maps[level].start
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
  const manaBonus = 20
  // Stance an enemy can lose before Break.
  const stance = (k) => (k === 5 ? 120 : 80)
  // Battles remember the field they were fought on. One left open on an older, smaller field starts again on
  // the new one with the same party and blessings. A finished one only needs its missing tiles to be drawn.
  const FIELD = 2
  function migrateTerrain(s) {
    if (s.field === FIELD || s.practice) return
    if (s.result)
      for (const board of [s.board, s.dawn?.board]) for (const p of board ? cells : []) board[p] ??= { h: 0, ground: 'rock' }
    else {
      const fresh = carry(deploy(start(s.level, s.perks, s.hard, s.party, s.tower)))
      for (const key of Object.keys(s)) delete s[key]
      Object.assign(s, fresh)
    }
    s.field = FIELD
  }
  // Foes grow with the campaign as the party does: tougher, and hitting harder.
  const growth = (level) => level * 9
  const might = (level) => level * 2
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
        role: job === 'fang' ? 'Pack Hunter' : job === 'winter' ? 'Ice Witch' : job === 'bomber' ? 'Bombardier' : job === 'eater' ? 'Sun Eater' : job === 'howler' ? 'Snow Hunter' : job === 'stormer' ? 'Storm Witch' : job === 'ram' ? 'Charging Brute' : job === 'mender' ? 'Swamp Healer' : job === 'rime' ? 'Winter King' : job === 'gale' ? 'Tempest King' : invaders[job] || (job === 'sniper' ? 'Rift Sniper' : job === 'reaver' ? 'Reaver' : role),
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
      ...(floor > 2 ? [[4, 'winter'], [3, 'reaver'], [3, 'sentinel'], [3, 'ram'], [4, 'mender']] : []), ...(floor > 4 ? [[4, 'sniper'], [4, 'siphon']] : [])]
    const spots = [...new Set([...map.foes, ...(map.extra || []), ...(map.waves || []).flatMap((w) => w.foes)].map(([, p]) => p))]
      .filter((p) => !['gap', 'rock'].includes(board[p].ground) && !board[p].obj)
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
      board = Object.fromEntries(map.tiles.map(([p, tile]) => [p, structuredClone(tile)]))
    if (
      party.length < 3 ||
      party.length > 5 ||
      new Set(party).size !== party.length ||
      party.some((k) => !heroes.includes(k))
    )
      throw Error('Invalid party')
    const roster = (tower && towerFoes(map, tower, party.length, board)) || [...map.foes, ...(map.extra || []).slice(0, party.length - 3)]
    const units = [...party.map((k, i) => [k, map.start[i]]), ...roster].map((v, i) => makeUnit(v, i, level, hard, tower))
    if (perks.includes(10)) for (const u of units) if (!u.enemy) u.gauge = 40
    // Some of the first foes guard their post instead of rushing out: the boss, heavy and long-range guards,
    // and whoever stands near a crystal. The rest of the field stays worth crossing.
    if (map.objective !== 'survive')
      for (const u of units)
        if (u.enemy && (u.k === 5 || ['sentinel', 'sniper'].includes(u.job) || map.props.some(([p]) => dist(p, u.p) <= 4))) u.post = true
    return rememberTurn({
      field: FIELD,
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
    const list = aimable(s, u, a, first)
    return clearShots(s, u, a, list)
  }
  // The dragon is never stopped short of its aim: it simply ends at the wall.
  const clearShots = (s, u, a, list) => (bolts.includes(a) && a !== 39 ? list.filter((p) => screen(s, u.p, p) == null) : list)
  function aimable(s, u, a, first) {
    if (a === 0) return u.moved ? [] : Object.keys(paths(s, u)).map(Number)
    if (!allowed(u, a)) return []
    if (!s.practice && (u.acted || cooldown(s, u, a) || u.mp < skills[a].cost || (skills[a].ultimate && u.gauge < 100))) return []
    if (a >= 14)
      return area(u.p, range(s, u, a)).filter(
        (p) => (floor(s, p) || ([27, 48].includes(a) && !rock(s, p))) && extraTarget(s, u, a, p),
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
    return clearShots(s, u, a, area(u.p, range(s, u, a))).filter(
      (p) => (floor(s, p) || ([27, 48].includes(a) && !rock(s, p))) && (a !== 2 || X(p) === X(u.p) || Y(p) === Y(u.p)),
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
  function affected(s, a, p, from, turned) {
    const list = struck(s, a, p, from, turned)
    if (obj(s, p)?.kind === 7 && obj(s, p).hp === 1) return [...new Set([...list, ...floodPath(s, p)])]
    const chain = list.flatMap((q) => (at(s, q) ? [] : obj(s, q)?.kind === 8 ? burstPath(s, q) : obj(s, q)?.kind === 9 ? rollPath(s, q, from) : []))
    return chain.length ? [...new Set([...list, ...chain])] : list
  }
  function struck(s, a, p, from, turned) {
    if (a === 39) return dragonPath(s, from, p)
    if (a === 55) return flashPath(s, { p: from, wings: 1 }, p) || [p]
    if (a === 56) return severed(s, from, p)
    if (obj(s, p)?.kind === 6 && !at(s, p)) return [p, ...slidePath(s, p)]
    if (a >= 14) return footprint(s, a, p, turned)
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
    return !u.briar && (s.board[p].ground === 'brush' || (!u.enemy && !!s.board[p].mist))
  }
  // Steam hides heroes and blinds foes. A foe caught in the burst stays blinded after walking out of it.
  const FOG = 25
  const fogged = (s, u, p = u.p) => !!u.enemy && (u.blind >= s.turn || !!s.board[p].mist)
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
    [34,14,3,4,0,107,12,26,185], // Hayate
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
  // What each skill takes from its caster: a fixed amount plus a share of one attack attribute.
  // The first number is what a hero without upgrades deals to a foe with four points of resistance (or heals),
  // so the fixed part follows from it. The second is the share. Parts: d damage, b a second blow, h healing.
  const formulas = {
    1: { d: [38, 1] }, 2: { d: [26, 0.5] }, 3: { d: [48, 1] },
    4: { d: [30, 1] }, 5: { h: [34, 0.5] },
    8: { d: [32, 1] }, 9: { d: [16, 0.5] }, 10: { d: [55, 1], raw: true },
    14: { d: [34, 1] }, 16: { d: [32, 0.8] },
    17: { d: [25, 1] }, 18: { h: [52, 1] },
    20: { d: [36, 1] }, 21: { d: [45, 1] }, 22: { d: [54, 1.2] },
    23: { d: [30, 1] }, 24: { d: [32, 0.8] },
    25: { d: [22, 0.6] }, 26: { d: [40, 1] }, 28: { d: [50, 1.2] },
    29: { d: [26, 1] },
    32: { d: [28, 1] }, 33: { d: [28, 0.8] },
    38: { d: [28, 0.8] }, 39: { d: [30, 0.8] }, 52: { d: [40, 1], b: [25, 0.5] },
    40: { d: [90, 1.5] }, 41: { d: [75, 1.5], h: [45, 1] }, 42: { d: [65, 1.2] }, 43: { d: [68, 1.2] },
    44: { h: [80, 1.5] }, 45: { d: [80, 1.5] }, 46: { d: [65, 1.5] }, 47: { d: [60, 1.2] },
    49: { d: [45, 1] }, 51: { d: [80, 1.5] },
    53: { d: [32, 1] }, 55: { d: [46, 1] }, 56: { d: [78, 1.5] },
  }
  // These are magic even in the hands of a fighter.
  const arcane = [9, 24, 25, 28, 33, 39, 40, 41, 46, 51, 52]
  function formula(u, a, part = 'd') {
    const row = formulas[a]?.[part]
    if (!row) return null
    const [base, times] = row, now = attributes(u), born = profile(u)
    const magic = part === 'h' || arcane.includes(+a) || now.spell
    const value = magic ? now.matk : now.atk, start = born[magic ? 1 : 0]
    const fixed = base + (part === 'h' || formulas[a].raw ? 0 : 4) - Math.round(times * start)
    const total = fixed + Math.round(times * value)
    return { stat: magic ? 'matk' : 'atk', value, times, fixed, total, extra: total - fixed - Math.round(times * start), grown: value - start }
  }
  // The base to hand to a blow: contest() then adds the attribute itself once.
  const forBlow = (u, a, n, part) => {
    const f = formula(u, a, part)
    return f ? n + f.extra - f.grown : n
  }
  // The amount for anything that meets no defense: healing and seals.
  const outright = (u, a, part = 'h') => {
    const f = formula(u, a, part)
    return formulas[a][part][0] + f.extra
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
    else if (obj(s,p)) hit(s,p,Math.max(1, n + lift(u, magic)),fx,kind)
  }
  // Objects have no defense, so contest() never sees them: add what the caster has gained here.
  function lift(u, magic) {
    if (!u || u.enemy) return 0
    const a = attributes(u), i = Number(magic ?? a.spell)
    return (i ? a.matk : a.atk) - profile(u)[i]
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
      aimBonus + (side === 'rear' ? 10 : 0) - (fogged(s, u, from) ? FOG : 0)))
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
  // Apply once per action, before assists and counters. Forecast and live combat share this code.
  function masteryAfterAction(s,u,a,target,fx) {
    const hits=fx.filter(e=>e.num?.startsWith('−') && s.units[e.id]?.enemy)
    const struck=hits.length>0
    const gauge=n=>{if(n && !s.practice) charge(u,n)}
    const restore=n=>{if(n) heal(s,u,n,fx)}
    const mana=n=>{if(n) gain(u,n)}
    switch(u.k) {
      case 1:
        if(a===4 && new Set(hits.map(e=>e.id)).size>=2 && fx.some(e=>e.element==='shock')) gauge(u.shockGauge)
        if(a===5) mana(u.tideMana)
        if(a===6) gauge(u.foldGauge)
        break
      case 2:
        if(struck && height(s,u.p)>0) gauge(u.hillGauge)
        if(a===9 && struck) restore(u.briarHeal)
        if(a===10) mana(u.starMana)
        break
      case 6:
        if(hits.some(e=>e.dead)) gauge(u.killGauge)
        if(a===15) restore(u.vanishHeal)
        if(a===16 && struck) mana(u.shadowMana)
        break
      case 7:
        if(a===17 && struck) gauge(u.rayGauge)
        if(a===18) restore(u.graceHeal)
        break
      case 8:
        if(a===21 && struck) restore(u.pactHeal)
        if(a===22 && new Set(hits.map(e=>e.id)).size>=2) mana(u.spinMana)
        break
      case 9:
        if(hits.some(e=>s.units[e.id]?.frost)) gauge(u.iceGauge)
        if(a===25) mana(u.wallMana)
        if(a===24 && struck) restore(u.frostHeal)
        break
      case 10:
        if(fx.some(e=>e.num==='BREAK')) gauge(u.breakGauge)
        if(a===27) mana(u.earthMana)
        break
      case 11:
        if(a===29 && struck) gauge(u.clockGauge)
        if(a===30) restore(u.stasisHeal)
        if(a===31 && target && u.encoreMana) gain(target,u.encoreMana)
        break
      case 12:
        if(a===34) restore(u.wellHeal)
        break
      case 14:
        if(fx.some(e=>e.element==='kindle')) gauge(u.igniteGauge)
        if(a===51) restore(u.phoenixHeal)
        if(a===52 && struck) mana(u.blastMana)
        break
      case 15:
        if(a===55 && struck) gauge(u.drawGauge)
        if(a===54) restore(u.moonHeal)
        break
    }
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
      15: fx.some(e => e.element === 'unsheathe'),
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
    if (source && !t && !fall) n = Math.max(1, n + lift(source))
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
      if (o.kind === 8) burst(s, p, fx)
      if (o.kind === 9) rolling(s, p, (source || areaSource || author)?.p, fx)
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
  // Falling snow, rolling stone and loose lightning grow with the campaign against foes, so the field stays a weapon.
  const FORCE = 45
  const force = (s, t) => (t?.enemy && !s.tower ? FORCE + s.level * 3 : t?.enemy ? FORCE + s.tower.floor * 2 : FORCE)
  // Hitting a mountain hurts more than hitting anything else.
  function crash(s, p, n, wall, fx) {
    if (rock(s, wall)) fx.push({ p, kind: 'gold', element: 'slam', wall })
    hit(s, p, n, fx, 'gold')
  }
  // Where the lightning of a storm crystal goes: every side of it, and all of any water it touches.
  function burstPath(s, p) {
    const out = new Set([p])
    for (const q of near(p)) {
      if (!floor(s, q)) continue
      out.add(q)
      for (const w of flood(s, q, 'water')) out.add(w)
    }
    return [...out]
  }
  function burst(s, p, fx) {
    const path = burstPath(s, p)
    fx.push({ p, kind: 'arc', element: 'burst', path })
    for (const q of path) {
      const t = at(s, q)
      if (!t && !obj(s, q)) continue
      if (t?.enemy && author && !author.enemy) feat(s, 'shock')
      hit(s, q, force(s, t), fx, 'arc', null, true, false, !!t && !t.enemy)
    }
  }
  // A boulder rolls straight away from the blow. Mountains, slopes and objects stop it; a ravine swallows it and is filled.
  function rollPath(s, p, from) {
    if (from == null || from === p) return []
    const dx = X(p) - X(from), dy = Y(p) - Y(from), out = []
    const dir = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]
    for (let q = offset(p, ...dir), last = p; q != null && !rock(s, q) && height(s, q) <= height(s, last); q = offset(q, ...dir)) {
      out.push(q)
      if (chasm(s, q) || obj(s, q)) break
      last = q
    }
    return out
  }
  function rolling(s, p, from, fx) {
    const path = rollPath(s, p, from)
    fx.push({ p, kind: 'gold', element: 'roll', path })
    for (const q of path) {
      const t = at(s, q)
      if (chasm(s, q)) s.board[q] = { h: 0, ground: 'stone' }
      else if (t || obj(s, q)) hit(s, q, force(s, t), fx, 'gold', null, true, false, !!t && !t.enemy)
    }
  }
  // Snow rushes five tiles from the cornice and widens to three lanes after the first.
  function slidePath(s, p, dir = s.board[p].obj?.dir) {
    if (!dir) return []
    const [dx, dy] = dir, out = []
    for (let i = 1; i <= 5; i++)
      for (const side of i > 1 ? [0, -1, 1] : [0]) {
        const q = offset(p, dx * i + dy * side, dy * i + dx * side)
        if (q != null && !rock(s, q) && height(s, q) < Math.max(1, height(s, p))) out.push(q)
      }
    return out
  }
  function avalanche(s, p, dir, fx) {
    const path = slidePath(s, p, dir)
    fx.push({ p, kind: 'guard', element: 'slide', path, dir })
    const caught = path.map((q) => at(s, q)).filter(Boolean)
    for (const q of path) {
      const tile = s.board[q], t = at(s, q)
      if (t || tile.obj) hit(s, q, force(s, t), fx, 'guard')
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
    if (chasm(s, q)) {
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
    return v.guard || v.wings || v.k === 5 || (q != null && (rock(s, q) || height(s, q) > height(s, v.p) || !!obj(s, q) || !!at(s, q)))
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
  function steam(s, p, fx) {
    const tile = s.board[p], t = at(s, p)
    delete tile.flame
    tile.mist = true
    if (t?.enemy) t.blind = s.turn
    fx.push({ p, kind: 'guard', element: 'mist' })
  }
  function floodTile(s, p, fx) {
    const tile = s.board[p]
    if (tile.flame) steam(s, p, fx)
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
    } else if (tile.ground === 'water') steam(s, p, fx)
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
      .filter((q) => alignment(q) > 0 && (open(s, q) || chasm(s, q)) && height(s, q) <= height(s, v.p))
      .sort((a, b) => alignment(b) - alignment(a) || Number(floor(s, b)) - Number(floor(s, a)))[0]
    if (dest == null) return
    if (chasm(s, dest)) fall(s, v, dest, fx)
    else v.p = dest
  }
  function shoveGap(s, u, from, t, target = t.p) {
    if (![3, 5].includes(u.k) || u.stopped || t.guard || t.wings || t.hidden || dist(from, target) !== 1)
      return
    const dir = [X(target) - X(from), Y(target) - Y(from)]
    let gap = offset(target, ...dir)
    // A Stonehorn's charge carries on across ice.
    if (u.job === 'ram')
      for (let i = 0; i < 3 && gap != null && open(s, gap) && s.board[gap].ground === 'ice' && !height(s, gap); i++) gap = offset(gap, ...dir)
    if (gap != null && chasm(s, gap)) return gap
  }
  // A Stonehorn drives its target back one tile, or up to four on ice, and into whatever is behind it.
  function charged(s, u, from, t) {
    if (u.job !== 'ram' || u.silent || t.guard || t.wings || dist(from, t.p) !== 1) return null
    const dir = [X(t.p) - X(from), Y(t.p) - Y(from)]
    let end = t.p
    for (let left = 1; left > 0; left--) {
      const q = offset(end, ...dir)
      if (q == null) break
      if (!open(s, q) && q !== u.p) return chasm(s, q) ? null : { end, wall: q, damage: mitigate(s, t, 25) }
      if (height(s, q) > height(s, end)) return { end, wall: q, damage: mitigate(s, t, 25) }
      if (s.board[q].ground === 'ice' && end === t.p) left = 4
      end = q
    }
    return end === t.p ? null : { end }
  }
  function fallRisk(s, t, p) {
    if (s.practice || t.guard || t.wings || t.hidden || !near(p).some((q) => chasm(s, q))) return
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
    hit(s, p, forBlow(u, 2, 26), fx, 'gold', u)
    shatter(s, t, fx)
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
        crash(s, q, adjacent && rock(s, next) ? force(s, at(s, q)) : 30, next, fx)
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
    if (p !== u.p) {
      if (!u.enemy && s.turn === 1) feat(s, 'walk')
      if (u.stillMana || u.stillHeal) u.walked = true
    }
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
      if (bolts.includes(v.actions[0]) && screen(s, v.p, t.p) != null) continue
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
      if (p == null || rock(s, p) || obj(s, p)) break
      const v = at(s, p)
      if (!v || v === u) continue
      if (v.enemy !== u.enemy) break
      const action = v.enemy ? (v.k === 4 ? 12 : 13) : v.actions[0]
      const range = v.enemy ? (v.k === 4 ? 3 : 1) : [1, 14, 20, 26, 53].includes(action) ? 1 : 3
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
    // Seren's greatsword breaks ice whenever it lands, on her own turn or beside a friend.
    if (v.k === 0) shatter(s, t, fx)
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
    if (shoots(t) && screen(s, t.p, u.p) != null) return { reason: 'wall' }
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
  // Skills with a strength roll to hit. The rest always land.
  const strength = (a) => skills[a].base || { 1: 38, 2: 26, 4: 30, 8: 32 }[a]
  // Every foe this skill can be aimed at right now, by unit id, with its chance to hit.
  function aims(s, u, a, first = null) {
    const out = {}
    if (a <= 0) return out
    for (const p of targets(s, u, a, first)) {
      const t = at(s, p)
      if (t?.enemy) out[t.id] = strength(a) ? strike(s, u, t, strength(a)).accuracy : 100
    }
    return out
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
      if (u.signatureRefund && a === u.actions[1]) gain(u, u.signatureRefund)
      if (skills[a].ultimate) u.gauge = 0
      if (u.k === 11) gain(u, Math.floor(skills[a].cost / 4))
    }
    note(s, u.name + ' used ' + skills[a].name + '.')
    if ([1, 4, 8, 14, 17, 20, 23, 26, 32, 38, 53].includes(a)) gain(u, 10)
    const t = at(s, p)
    const base = strength(a)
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
        for (const q of near(p)) {
          const v = at(s, q)
          if (v && !v.enemy) continue
          hit(s, q, forBlow(u, a, 48), fx, 'gold', u, false)
          shatter(s, v, fx)
        }
        s.board[p].h = Math.max(1, height(s, p))
        break
      case 4:
        if (s.board[p].ground === 'water') fx.push({ p, kind: 'arc', element: 'shock' })
        if (s.board[p].ground === 'water') feat(s, 'shock', list.filter((q) => at(s, q)?.enemy).length)
        for (const q of list)
          if (at(s, q)?.enemy || (q === p && obj(s, q))) q === p ? hit(s, q, 30, fx, 'arc', u) : spellDamage(s, u, q, 30, fx, 'arc', true)
        break
      case 5:
      case 9:
        for (const q of list) {
          if (obj(s, q)) continue
          const t = at(s, q)
          if (a === 5) floodTile(s, q, fx)
          else s.board[q].thornsUntil = s.turn + 1
          if (a === 5 && t && !t.enemy) heal(s, t, outright(u, a), fx)
          if (a === 9 && t?.enemy) {
            t.briar = t.bound = true
            spellDamage(s,u,q,forBlow(u, a, 16),fx,'leaf',true)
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
        s.marks.push({ p, n: outright(u, a, 'd'), fire: true, by: u.id })
        break
      case 11:
        u.guard = true
        gain(u, Math.ceil(u.maxMp * 0.15))
        if (s.perks.includes(11)) heal(s, u, 20, fx)
        fx.push({ p, kind: 'guard', num: 'Guard' })
        break
    }
    if (a >= 14) special(s, u, a, p, first, fx)
    if (draws.includes(a)) {
      if (edge(u)) fx.push({ p: u.p, kind: 'moon', element: 'unsheathe', id: u.id })
      delete u.coat
      delete u.focus
      u.drew = true
    }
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
    if (u.hasCapstone) masteryAfterAction(s,u,a,t,fx)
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
  const unbroken = (s) => s.units.every((u) => u.enemy || u.k === 13 || u.hp > 0)
  function stars(s) {
    if (s.result !== 'won') return 0
    return 1 + 2 * unbroken(s) + 4 * questMet(s)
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
    return base + (s.hard ? 6 : 0) + (s.tower ? 0 : might(s.level)) + (s.tower ? Math.floor((s.tower.floor * (s.party.length - 1)) / 4) : 0)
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
  // Steps left to the nearest tile from which a unit could strike its target, walking round mountains and ravines.
  function approach(s, u, t) {
    const goals = cells.filter((q) => floor(s, q) && !obj(s, q) && dist(q, t.p) <= reach(u, s, q) && !(shoots(u) && screen(s, q, t.p) != null))
    const steps = new Map(goals.map((q) => [q, 0])), queue = [...goals]
    for (const q of queue)
      for (const p of near(q)) {
        if (!floor(s, p) || obj(s, p)) continue
        const cost = steps.get(q) + 1 + Math.max(0, height(s, q) - height(s, p)) + Number(['water', 'snow'].includes(s.board[q].ground))
        if (steps.get(p) <= cost) continue
        steps.set(p, cost)
        queue.push(p)
      }
    return steps
  }
  // Enemies read the field too: a cornice, a storm crystal or a boulder is a weapon when heroes stand in its way.
  const trapPath = (s, p, from) => {
    const kind = at(s, p) ? null : obj(s, p)?.kind
    return kind === 6 ? slidePath(s, p) : kind === 8 ? burstPath(s, p) : kind === 9 ? rollPath(s, p, from) : null
  }
  function sabotage(s, u, from) {
    let best = null
    for (const p of area(from, reach(u, s, from))) {
      const path = trapPath(s, p, from)
      if (!path) continue
      const splash = []
      let score = 100
      for (const q of path) {
        const t = q === from ? u : at(s, q)
        if (!t || (t === u && q !== from)) continue
        if (t.enemy) {
          score -= 70
          continue
        }
        const damage = mitigate(s, t, FORCE)
        score += damage + (damage >= t.hp ? 60 : 0)
        splash.push({ id: t.id, p: q, damage })
      }
      if (splash.length && score > (best?.score ?? 100)) best = { score, prop: p, splash }
    }
    return best
  }
  // Trained foes keep clear of ground that is about to hurt. Plain guards never look down.
  function hazards(s, u) {
    const bad = new Map()
    if (!u.job) return bad
    for (const p of [...(s.cracks || []), ...(s.strikes || []).map((v) => v.p), ...cells.filter((p) => s.board[p].flame)]) bad.set(p, 25)
    const shock = alive(s, false).some((v) => v.actions.includes(4) || v.actions.includes(41))
    for (const p of cells) {
      if (obj(s, p)?.kind === 8) for (const q of burstPath(s, p)) bad.set(q, Math.max(bad.get(q) || 0, 8))
      else if (shock && s.board[p].ground === 'water') bad.set(p, Math.max(bad.get(p) || 0, 6))
    }
    return bad
  }
  // A guard leaves its post once hurt, once a hero comes within two turns of a strike, or when the battle drags on.
  const ALERT = 7
  const stirred = (s, u) =>
    u.hp < u.max || s.turn >= ALERT || alive(s, false).some((t) => !t.hidden && (approach(s, u, t).get(u.p) ?? 99) <= u.steps * 2)
  const MEND = 28
  function plan(s, u) {
    let best = { score: -Infinity, p: u.p, path: [], target: null }
    if (u.stopped) return best
    if (u.post && !stirred(s, u)) return { ...best, guarding: true }
    const routes = paths(s, u)
    const retreatPlan = retreat(s, u, routes)
    const recovery = retreatPlan?.p
    const rest = { recovering: recovery != null, resource: retreatPlan?.resource }
    if (recovery != null) best = { ...best, ...rest, p: recovery, path: routes[recovery]?.path || [] }
    const foes = alive(s, false).filter((t) => !t.hidden),
      trails = foes.map((t) => approach(s, u, t)),
      bad = hazards(s, u),
      hurt = u.job === 'mender' && !u.silent ? alive(s, true).filter((v) => v !== u && v.max - v.hp >= 15) : []
    const consider = (p, option) => {
      if (option.score > best.score) best = { target: null, ...option, ...rest, p, path: routes[p]?.path || [] }
    }
    for (const p of [u.p, ...Object.keys(routes).map(Number)]) {
      if (recovery != null && p !== recovery) continue
      const ground = height(s, p) * 3 - (routes[p]?.cost || 0) * 0.1 - (bad.get(p) || 0)
      const trap = sabotage(s, u, p)
      if (trap) consider(p, { ...trap, score: trap.score + ground })
      for (const v of hurt)
        if (dist(p, v.p) <= reach(u, s, p)) {
          const near = Math.min(...foes.map((t) => dist(p, t.p)), 6)
          consider(p, { mend: v.id, score: 130 + Math.min(MEND, v.max - v.hp) + 20 * (1 - v.hp / v.max) + near * 4 + ground })
        }
      for (const [i, t] of foes.entries()) {
        const d = dist(p, t.p),
          close = d <= reach(u, s, p),
          ice = close && shoots(u) ? screen(s, p, t.p) : null,
          can = close && ice == null
        // With no clear shot from anywhere, a shooter breaks the ice instead.
        if (ice != null && dist(p, ice) <= reach(u, s, p)) consider(p, { prop: ice, splash: [], score: 50 - t.hp * 0.06 + ground })
        const extra = can ? specialAttack(s,u,t) : {}
        const shot = strike(s,u,t,power(s,u) + (extra.isolated ? 18 : 0),p)
        const {damage,crit,critDamage} = outcomes(s,t,shot)
        const gap = can && damage < t.hp ? shoveGap(s, u, p, t) : undefined
        const bash = can && gap == null && damage < t.hp ? charged(s, u, p, t) : null
        const chain = can && gap == null && damage < t.hp ? chainPlan(s, u, t, p) : null
        const score =
          (chain?.damage || 0) +
          (gap != null ? 200 : 0) +
          (bash ? (bash.damage || 0) + (s.board[bash.end].ground === 'water' ? 12 : 2) : 0) +
          (extra.splash?.reduce((n,v)=>n+v.damage,0) || 0) +
          (extra.bind && !t.bound ? 12 : 0) +
          (can ? 100 + damage + (damage >= t.hp ? 60 : 0) : 0) -
          (can ? 0 : (trails[i].get(p) ?? d + 30) * 12) -
          t.hp * 0.06 +
          (u.job === 'sniper' ? Math.min(d, 6) * 5 : u.k === 4 ? Math.min(d, 4) * 2 : 0) +
          (hasCover(s, u, p) ? 4 : 0) +
          (s.board[p].rune === 'mana' && u.mp < u.maxMp ? 5 : 0) +
          ground
        consider(p, {
          score,
          target: can ? t.id : null,
          ...extra, damage, crit, critDamage, accuracy: shot.accuracy,
          chain,
          gap,
          ...(bash ? { bash } : {}),
        })
      }
    }
    return best
  }
  const eclipseReady = (s, u) => u.k === 5 && !u.silent && !u.stopped && s.turn >= (u.eclipseTurn || 1)
  // `deed` is the plan itself: it may strike an object or mend an ally instead of attacking.
  function attack(s, u, target, report, deed) {
    return credited(u, () => attackNow(s, u, target, report, deed))
  }
  const face = (u, q) => (u.facing = [Math.sign(X(q) - X(u.p)), Math.sign(Y(q) - Y(u.p))])
  function attackNow(s, u, target, report, { prop, mend } = {}) {
    const fx = [],
      t = s.units[target],
      ally = s.units[mend]
    if (!u.stopped && prop != null && obj(s, prop) && dist(prop, u.p) <= reach(u, s)) {
      face(u, prop)
      note(s, u.name + ' attacked ' + props[obj(s, prop).kind][0] + '.')
      hit(s, prop, power(s, u), fx, u.k === 4 && u.job !== 'bomber' ? 'arc' : 'fire')
    } else if (!u.stopped && !u.silent && ally?.hp && dist(ally.p, u.p) <= reach(u, s)) {
      face(u, ally.p)
      heal(s, ally, MEND, fx)
    } else if (!u.stopped && t && t.hp && dist(t.p, u.p) <= reach(u, s) && !(shoots(u) && screen(s, u.p, t.p) != null)) {
      const q = t.p
      face(u, q)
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
      const bash = t.hp ? charged(s, u, u.p, t) : null
      if (bash) {
        t.p = bash.end
        fx.push({ p: bash.end, kind: 'guard', drift: true, id: t.id })
        if (bash.damage) {
          if (rock(s, bash.wall)) fx.push({ p: bash.end, kind: 'gold', element: 'slam', wall: bash.wall })
          hit(s, bash.end, 25, fx, 'gold', null, true, false, true)
        }
      }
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
      const target = move.target == null ? undefined : s.units[move.target]
      const before = target?.hp
      const gauge = target?.gauge
      const start = s.marks.length
      const ultimate = !!target && eclipseReady(s, u)
      const stopped = u.stopped
      u.p = move.p
      const report = {}
      attack(s, u, move.target, report, move)
      if (report.chain) assist(s, report.chain)
      const seals = s.marks.slice(start)
      const lethal = !!target && !target.hp
      const damage = (move.damage || 0) + (report.chain?.damage || 0)
      result.push({
        ...move, id: u.id, stopped, ultimate, lethal, seals, chain: report.chain,
        gain: target ? (target.gauge - gauge || 0) : 0,
        aim: move.prop ?? s.units[move.mend]?.p ?? (target && (move.gap != null || move.bash ? state.units[target.id].p : target.p)),
        danger: !!(move.prop != null && move.splash.length) || !!target && (move.bash?.damage || move.bind || !!move.splash?.length || ultimate || lethal || move.gap != null || damage >= before / 2 || damage >= 35),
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
      if (!s.practice) charge(u, 5 + (u.fervor || 0))
      if (u.rageGauge && u.hp*2<u.max && !s.practice) charge(u,u.rageGauge)
      if (u.beastGauge && !s.practice && alive(s,false).some(v=>v.k===13 && v.owner===u.id && v.life>1)) charge(u,u.beastGauge)
      if (u.brushMana && beside(s,u.p,'brush')) gain(u,u.brushMana)
      if (u.zenMana && !u.drew) gain(u,u.zenMana)
      if (u.stillMana && !u.walked) gain(u, u.stillMana)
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
    for (const u of alive(s,false)) {
      if (u.renew && u.hp*2<u.max) heal(s,u,u.renew,fx)
      if (u.stillHeal && !u.walked) heal(s,u,u.stillHeal,fx)
      delete u.walked
    }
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
    burstPath,
    rollPath,
    trapPath,
    chasm,
    rock,
    yard,
    gusty,
    sheltered,
    flood,
    incoming,
    reinforcements,
    fallen,
    questMet,
    unbroken,
    stars,
    offers,
    phase,
    attributes,
    hasCover,
    screen,
    bolts,
    fogged,
    FOG,
    aims,
    draws,
    edge,
    flashPath,
    formula,
    formulas,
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
    makeUnit,
    migrateTerrain,
    rememberTurn,
    Mastery,
  }
})()
if (typeof module !== 'undefined') module.exports = Game
