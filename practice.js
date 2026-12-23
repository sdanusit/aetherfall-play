// A separate battle state. Keep pristine spawn templates out of the live units.
const Practice = (() => {
  const G = typeof module === 'undefined' ? Game : require('./rules.js')
  const enemies = [3, 4, 5, ...Object.keys(G.raiders)]
  function template(foe) {
    if (!G.raiders[foe]) return G.start(foe === 5 ? 2 : 0).units.find((u) => u.k === foe)
    const level = G.maps.findIndex((m) => m.foes.some(([, , job]) => job === foe))
    return G.start(level).units.find((u) => u.job === foe)
  }
  function start(hero = 0, foe = 3, chain = false) {
    const elements = chain === 'elements'
    if (elements) hero = 6
    const party = elements ? [6, 2, 9, 0, 1] : [hero, ...G.heroes.filter((k) => k !== hero).slice(0, 2)]
    const s = G.start(0, [], false, party)
    const target = template(foe)
    // One foe card per training tile, without campaign reinforcements.
    s.units.length = party.length + 3
    s.waves = []
    // A two-step Repulse from Seren’s opening position ends at this edge.
    if (hero === 0) {
      s.board[74] = { ground: 'gap', h: 0 }
      s.board[73].rune = true
    }
    // Keep the training rune clear of the lead hero’s silhouette.
    delete s.board[33].rune
    s.board[32].rune = true
    delete s.board[35].rune
    s.board[26].rune = 'mana'
    const tiles = elements
      ? [44, 46, 34, 43, 24, 54, 53, 55]
      : hero === 0
        ? [44, 24, 46, 54, 53, 55]
        : [44, 34, 45, 54, 53, 55]
    if (chain === true) tiles[2] = 64
    s.units = s.units.map((u, id) => ({
      ...(u.enemy ? target : u),
      id,
      p: tiles[id],
      mp: u.enemy ? target.mp : u.maxMp,
    }))
    s.practice = { hero, foe, elements, spawns: structuredClone(s.units), kills: 0 }
    if (!elements) s.units[1].hp = Math.ceil(s.units[1].max / 2)
    s.log = []
    return G.rememberTurn(s)
  }
  function restore(s) {
    const fx = []
    for (const template of s.practice.spawns) {
      const u = s.units[template.id]
      if (u.hp) continue
      const origin = template.p
      const p = G.cells.filter((q) => G.open(s, q)).sort((a, b) => G.dist(origin, a) - G.dist(origin, b))[0]
      if (p == null) continue
      s.units[u.id] = { ...structuredClone(template), p }
      if (u.enemy) s.practice.kills++
      fx.push({ p, kind: 'heal', num: '✦' })
    }
    return fx
  }
  return { start, restore, enemies }
})()
if (typeof module !== 'undefined') module.exports = Practice
