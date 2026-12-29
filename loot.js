// What a victory pays: stones in four grades, and the weapons and armor each stage hides.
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

  // Each chapter hides one line of weapons and one of armor, a few pieces per stage.
  // [hero, 'weapon' | 'outfit', index]. Seren finds her five swords one at a time.
  const lines = [
    { weapon: 1, outfit: 3, swords: { 2: 1, 5: 2 } },
    { weapon: 2, outfit: 2, swords: { 5: 3 } },
    { weapon: 3, outfit: 1, swords: { 2: 4, 5: 5 } },
  ]
  const spread = [
    { weapon: [1, 2], outfit: [0, 8] },
    { weapon: [6, 7], outfit: [1, 2] },
    { weapon: [14, 9], outfit: [10] },
    { weapon: [8, 10], outfit: [6, 7] },
    { weapon: [11, 12], outfit: [9, 11] },
    { weapon: [], outfit: [12, 14] },
  ]
  function items(level) {
    const line = lines[chapter(level)], stage = level % G.CHAPTER
    if (!line) return []
    return [
      ...(line.swords[stage] ? [[0, 'weapon', line.swords[stage]]] : []),
      ...spread[stage].weapon.map((k) => [k, 'weapon', line.weapon]),
      ...spread[stage].outfit.map((k) => [k, 'outfit', line.outfit]),
    ]
  }
  const home = (k, slot, i) => G.maps.findIndex((_, level) => items(level).some((v) => v[0] === k && v[1] === slot && v[2] === i))
  // After this many wins without a piece, the next win always brings one.
  const PATIENCE = 4
  const gearChance = (level, first, misses = 0) =>
    misses >= PATIENCE || (first && isBoss(level)) ? 1 : isBoss(level) ? 0.5 : 0.35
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
  function roll({ level, hard = false, first = false, stars = 0, party = [], misses = 0, owned = () => false }, random = Math.random) {
    const best = mix(level).findLastIndex((n) => n > 0)
    const total = count(level, first, hard) + stars + (random() < EXTRA ? 1 : 0)
    // A boss always drops one stone of the chapter's best grade, and in Eclipse one Eclipse crystal.
    const stones = Array.from({ length: total }, (_, i) =>
      stone(level, random, isBoss(level) && i === 0 ? (hard ? 3 : best) : isBoss(level) && hard && first && i === 1 ? 3 : undefined))
    let gear = null
    const list = items(level)
    if (random() < gearChance(level, first, misses)) {
      const fresh = list.filter((v) => !owned(v))
      // A guaranteed piece is never a repeat while something is still missing.
      const pool = fresh.length && gearChance(level, first, misses) === 1 ? fresh : list
      const item = pool[pick(pool.map((v) => (owned(v) ? 1 : 3) * (party.includes(v[0]) ? 3 : 1)), random)]
      gear = { k: item[0], slot: item[1], i: item[2], repeat: owned(item) }
      if (gear.repeat) for (let i = 0; i < 2; i++) stones.push({ kind: gear.slot, grade: best })
    }
    return { stones, gear, misses: gear ? 0 : misses + 1 }
  }
  // Tower floors pay on a new record, and sometimes on the way there.
  function tower(floor, record, random = Math.random) {
    const boss = floor % G.BOSS_EVERY === 0
    if (!record && random() >= 0.35) return []
    const grade = () => floor < 5 ? 0 : floor < 10 ? pick([0.4, 0.6], random) : boss ? 3 : pick([0, 0, 0.75, 0.25], random)
    return Array.from({ length: record && boss ? 2 : 1 }, () => ({ kind: random() < 0.5 ? 'weapon' : 'outfit', grade: grade() }))
  }
  return { MAX, FUSE, PATIENCE, EXTRA, grades, tops, gradeOf, cost, paid, refund, rankCost, rankTotal, mix, lean, items, home, gearChance, count, isBoss, roll, tower }
})()
if (typeof module !== 'undefined') module.exports = Loot
