// What a victory pays: coins, stones in four grades, and the weapons, armor and jewelry each stage hides.
// Also what the shop asks for them.
// Pure numbers. Heroes keeps the bag, and the pages only read these tables.
const Loot = (() => {
  const G = typeof module === 'undefined' ? Game : require('./rules.js')
  const MAX = 15
  const grades = [
    ['Star shard', 'เศษดาว'],
    ['Frost core', 'แก่นเหมันต์'],
    ['Storm heart', 'หัวใจพายุ'],
    ['Eclipse crystal', 'ผลึกคราส'],
  ]
  // The last level each grade can reach, and how many stones each step takes.
  const tops = [4, 7, 10, 15]
  const steps = [1, 1, 2, 2, 1, 2, 3, 1, 2, 3, 1, 2, 2, 3, 3]
  const gradeOf = (level) => tops.findIndex((top) => level < top)
  const cost = (level) => steps[level]
  function paid(level) {
    const sum = [0, 0, 0, 0]
    for (let i = 0; i < level; i++) sum[gradeOf(i)] += steps[i]
    return sum
  }
  // Taking an item apart gives half of its stones back.
  const refund = (level) => paid(level).map((n) => Math.floor(n / 2))
  const FUSE = 3
  // Attribute ranks get dearer at the same steps as the forge.
  const rankCost = (rank) => (rank < 4 ? 1 : rank < 7 ? 2 : 3)
  const rankTotal = (rank) => Array.from({ length: rank }, (_, i) => rankCost(i)).reduce((a, n) => a + n, 0)

  const isBoss = (level) => G.maps[level].objective === 'boss'
  const chapter = (level) => Math.floor(level / G.CHAPTER)
  const mixes = [[1, 0, 0, 0], [0.5, 0.5, 0, 0], [0.2, 0.4, 0.4, 0]]
  const mix = (level) => mixes[Math.min(chapter(level), mixes.length - 1)]
  // Hunting stages lean to weapon stones, holding and shattering ones to armor stones.
  const lean = (level) => ({ boss: 0.5, survive: 0.3, crystals: 0.3 })[G.maps[level].objective] ?? 0.7

  // What a hero can wear. Four pieces of armor can be enhanced; a necklace and a ring cannot.
  const pieces = ['body', 'legs', 'hands', 'feet']
  const jewels = ['neck', 'ring']
  const slots = ['weapon', ...pieces, ...jewels]
  // Weapons and armor drink different stones.
  const stoneOf = (slot) => (slot === 'weapon' ? 'weapon' : 'outfit')

  // Each chapter hides one line of weapons, one set of armor and one of each jewel.
  // Every stage gives two kinds of piece, for any hero, and a few weapons.
  // [hero, slot, index]. Seren finds her five swords one at a time.
  const lines = [
    { weapon: 1, armor: 3, jewel: 1, swords: { 2: 1, 5: 2 } },
    { weapon: 2, armor: 2, jewel: 2, swords: { 5: 3 } },
    { weapon: 3, armor: 1, jewel: 3, swords: { 2: 4, 5: 5 } },
  ]
  const arms = [[1, 2], [6, 7], [14, 9], [8, 10], [11, 12], [15]]
  const wear = [['body', 'feet'], ['hands', 'neck'], ['legs', 'ring'], ['hands', 'feet'], ['legs', 'neck'], ['body', 'ring']]
  function items(level) {
    const line = lines[chapter(level)], stage = level % G.CHAPTER
    if (!line) return []
    return [
      ...(line.swords[stage] ? [[0, 'weapon', line.swords[stage]]] : []),
      ...arms[stage].map((k) => [k, 'weapon', line.weapon]),
      ...wear[stage].flatMap((slot) => G.heroes.map((k) => [k, slot, jewels.includes(slot) ? line.jewel : line.armor])),
    ]
  }
  // Every win brings a piece, with one more the first time and one more from a boss.
  const gearCount = (level, first) => 1 + (first ? 1 : 0) + (isBoss(level) ? 1 : 0)
  const EXTRA = 0.3
  // Stones that always fall, before the chance of one more.
  const count = (level, first, hard) => (first ? 2 : 1) + (isBoss(level) ? 1 : 0) + (hard ? 1 : 0)

  function pick(weights, random) {
    let left = random() * weights.reduce((a, n) => a + n, 0)
    for (let i = 0; i < weights.length; i++) if ((left -= weights[i]) < 0) return i
    return weights.findLastIndex((n) => n > 0)
  }
  const stone = (level, random, grade = pick(mix(level), random)) => ({ kind: random() < lean(level) ? 'weapon' : 'outfit', grade })
  // One victory. `owned(item)` says what the player already has, and a repeat is broken into stones.
  // Pieces mostly fit the heroes who fought, and weapons are likelier than their share of the list.
  function roll({ level, hard = false, first = false, stars = 0, party = [], owned = () => false }, random = Math.random) {
    const best = mix(level).findLastIndex((n) => n > 0)
    const total = count(level, first, hard) + stars + (random() < EXTRA ? 1 : 0)
    // A boss always drops one stone of the chapter's best grade, and in Eclipse one Eclipse crystal.
    const stones = Array.from({ length: total }, (_, i) =>
      stone(level, random, isBoss(level) && i === 0 ? (hard ? 3 : best) : isBoss(level) && hard && first && i === 1 ? 3 : undefined))
    const gear = []
    let left = items(level)
    for (let n = 0; n < gearCount(level, first) && left.length; n++) {
      const fresh = left.filter((v) => !owned(v))
      const mine = fresh.filter((v) => party.includes(v[0]))
      // The first victory never repeats a piece, and its first find is for somebody who fought.
      const pool = first && n === 0 && mine.length ? mine : first && fresh.length ? fresh : left
      const item = pool[pick(pool.map((v) => (owned(v) ? 1 : 3) * (party.includes(v[0]) ? 6 : 1) * (v[1] === 'weapon' ? 4 : 1)), random)]
      left = left.filter((v) => v !== item)
      const repeat = owned(item)
      gear.push({ k: item[0], slot: item[1], i: item[2], repeat })
      if (repeat) for (let i = 0; i < 2; i++) stones.push({ kind: stoneOf(item[1]), grade: best })
    }
    return { stones, gear }
  }
  // Tower floors pay on a new record, and sometimes on the way there.
  function tower(floor, record, random = Math.random) {
    const boss = floor % G.BOSS_EVERY === 0
    if (!record && random() >= 0.35) return []
    const grade = () => floor < 5 ? 0 : floor < 10 ? pick([0.4, 0.6], random) : boss ? 3 : pick([0, 0, 0.75, 0.25], random)
    return Array.from({ length: record && boss ? 2 : 1 }, () => ({ kind: random() < 0.5 ? 'weapon' : 'outfit', grade: grade() }))
  }
  // Coins from every win: more in later chapters, double the first time, and half as much again from a boss
  // or in Eclipse. Each new star adds a few.
  const purse = [30, 45, 60]
  const STAR = 10
  const coins = ({ level, hard = false, first = false, stars = 0 }) =>
    Math.round(purse[Math.min(chapter(level), purse.length - 1)] * (first ? 2 : 1) * (isBoss(level) ? 1.5 : 1) * (hard ? 1.5 : 1)) + stars * STAR
  const towerCoins = (floor, record) => (record ? 20 + 3 * Math.min(floor, 30) : 5 + Math.min(floor, 30)) * (floor % G.BOSS_EVERY === 0 ? 2 : 1)

  // The shop. Eclipse crystals are never sold: they are won from bosses in Eclipse and high in the tower.
  const stonePrice = [50, 130, 350]
  const boxPrice = [200, 300, 450]
  // A grade is for sale once a stage of its chapter is cleared. Star shards always are.
  const onSale = (grade, cleared) => grade === 0 || (grade < stonePrice.length && cleared.some((level) => chapter(level) === grade))
  // What a chapter's sealed chest may hold for one hero: only what the cleared stages hide, and never a repeat.
  function boxItems(ch, k, cleared, owned) {
    const seen = new Map()
    for (const level of cleared) if (chapter(level) === ch) for (const v of items(level)) if (v[0] === k && !owned(v)) seen.set(v.join(), v)
    return [...seen.values()]
  }
  const openBox = (list, random = Math.random) => list[pick(list.map((v) => (v[1] === 'weapon' ? 2 : 1)), random)]
  // Coin packs for the pretend top-up. The price in baht is only shown: nothing is ever charged.
  const packs = [{ coins: 300, baht: 35 }, { coins: 800, baht: 79 }, { coins: 1800, baht: 159 }, { coins: 4000, baht: 319 }]

  return { coins, towerCoins, packs, stonePrice, boxPrice, onSale, boxItems, openBox, MAX, FUSE, EXTRA, grades, tops, gradeOf, cost, paid, refund, rankCost, rankTotal, mix, lean, pieces, jewels, slots, stoneOf, items, gearCount, count, isBoss, roll, tower }
})()
if (typeof module !== 'undefined') module.exports = Loot
