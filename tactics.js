// The panel is presentation only. Game.predict uses the same effects as the live turn.
const Tactics = (() => {
  const G = Game
  const row = (term, value) => '<div class="readout"><span>' + term + '</span><b>' + value + '</b></div>'
  const title = (s, a, p) => {
    const t = G.at(s, p),
      o = G.obj(s, p)
    const name = tr(t?.name) || (o ? tr(G.props[o.kind][0]) : L('Ground', 'พื้นสนาม'))
    return (
      '<div class="tactic-title"><i class="icon" style="' +
      skillIcon(a) +
      '"></i>' +
      tr(G.skills[a].name) +
      ' <span>◆</span> ' +
      name +
      '</div>'
    )
  }
  // What the burst would drown, and who is standing there.
  const flooding = (s, p) => {
    const path = G.floodPath(s, p), inside = (enemy) => G.alive(s, enemy).filter((v) => path.includes(v.p)).length
    return '<div class="chainReady">' + row(L('Floods', 'น้ำท่วมเพิ่ม'), path.filter((q) => s.board[q].ground !== 'water').length + L(' tiles', ' ช่อง')) +
      row(L('In the water', 'คนที่อยู่ในเขตน้ำ'), L('Foes ', 'ศัตรู ') + inside(true) + L(' · Heroes ', ' · ฝ่ายเรา ') + inside(false)) + '</div>'
  }
  // The recipe behind the numbers, for the hero casting now.
  function action(s, u, a, p, first, r) {
    const { info, reply, fx, delayed, after } = r,
      t = G.at(s, p)
    const rows = new Map()
    for (const e of fx) {
      if (!e.num || !/^[+−]/.test(e.num)) continue
      const key = e.id ?? 'obj' + e.p
      const entry = rows.get(key) || { name: tr(e.name), p: e.p, id: e.id, nums: [] }
      entry.nums.push(e.num)
      rows.set(key, entry)
    }
    const chance = info?.accuracy ?? 100
    let html = title(s, a, p) + Locale.recipeHtml(a, u),
      more = ''
    if (!s.practice && u.gauge != null) {
      const projected = after.units[u.id].gauge + r.counterGain
      html += row('✦ ' + L('Ultimate', 'ท่าไม้ตาย'), u.gauge + ' → ' + projected + '/100' +
        (r.counterGain ? L(' (counter +', ' (โดนสวน +') + r.counterGain + ')' : ''))
    }
    if (a === 37 && !s.practice)
      html += row(L('Ready again', 'ใช้ได้อีกครั้ง'), L('Turn ', 'เทิร์น ') + after.units[u.id].readyOn[a])
    if (a === 37)
      return (
        html +
        row(L('Success', 'โอกาสสำเร็จ'), '100%') +
        row(L('Flight', 'บินได้'), L('2 turns', '2 เทิร์น')) +
        row(
          L('MP', 'มานา'),
          s.practice ? L('∞ · No cooldown', '∞ · ไม่มีคูลดาวน์') : u.mp + ' → ' + after.units[u.id].mp,
        ) +
        '<small>' +
        Locale.skillTip(a, u) +
        (t.moved ? L(' Timer starts next turn.', ' เริ่มนับเทิร์นหน้า') : L(' Includes this turn.', ' รวมเทิร์นนี้')) +
        '</small>' +
        row(L('Counter', 'สวนกลับ'), '0%')
      )
    const who = t || G.obj(s, p)
    const primary = rows.get(t?.id ?? 'obj' + p)
    // The dam counts hits, not damage.
    for (const q of G.cells) {
      const dam = G.obj(s, q)
      if (dam?.kind !== 7) continue
      const left = G.obj(after, q)?.hp ?? 0
      if (left === dam.hp) continue
      html += row(tr(G.props[7][0]), left ? L('1 more hit to break', 'ตีอีก 1 ครั้งจะพัง') : L('Bursts now', 'พังทันที')) + flooding(s, q)
      if (q === p && !rows.size) return html
    }
    const heal = [5, 18, 44].includes(a)
    const swordHit =
      u.k === 0 &&
      s.practice &&
      [1, 2, 3, 40].includes(a) &&
      [...rows.keys()].some((id) => s.units[id]?.enemy)
    const elements = [...new Set(fx.filter((e) => e.element).map((e) => e.element))]
    const area =
      (elements.includes('combust') && rows.size > 1) ||
      (swordHit && s.practice.sword === 3 && rows.size > 1) ||
      (a >= 14 && !info) ||
      !who ||
      [3, 9, 10].includes(a) ||
      ([4, 8].includes(a) && G.affected(s, a, p).length > 1) ||
      heal ||
      (a === 2 && !t) ||
      (a === 4 && !t?.enemy && !G.obj(s, p))
    const entries = area ? [...rows.values()] : primary ? [primary] : []
    const total = entries
      .flatMap((e) => e.nums)
      .filter((n) => n[0] === (heal ? '+' : '−'))
      .reduce((sum, n) => sum + Number(n.slice(1)), 0)
    const heading = heal
      ? L('Total healing', 'ฟื้นชีวิตรวม')
      : area
        ? L('Total damage', 'ดาเมจรวม')
        : delayed
          ? L('Turn-end damage', 'ดาเมจสิ้นเทิร์น')
          : L('Damage', 'ดาเมจ')
    const hp = t ? after.units[t.id].hp : (G.obj(after, p)?.hp ?? 0)
    const result = area
      ? L('Affected<strong>', 'เป้าหมาย<strong>') + rows.size
      : L('Target HP<strong>', 'ชีวิต<strong>') + who.hp + ' → ' + hp
    html +=
      '<div class="outcome"><div>' +
      icon('aim') +
      (info ? L('Accuracy', 'ความแม่นยำ') : L('Success', 'โอกาสสำเร็จ')) +
      '<strong>' +
      chance +
      '%</strong></div><div>' +
      icon(heal ? 'hp' : 'hit') +
      heading +
      '<strong>' +
      total +
      '</strong></div><div>' +
      icon(area ? 'group' : 'hp') +
      result +
      '</strong></div></div>'
    const hits = fx.filter(e => e.odds)
    if (hits.length) {
      const firstHit = hits.find(e => e.id === t?.id) || hits[0]
      const odds = firstHit.odds
      html += '<div class="critOdds">' + row(L('Crit on hit ', 'โอกาสคริเมื่อโดน ') + odds.crit + '%',
        (hits.length > 1 ? tr(firstHit.name) + ' ' : '') + odds.damage + L(' / Crit ', ' / คริ ') + odds.critDamage) +
        '<small>' + L('Forecast assumes normal hits', 'พรีวิวคิดจากการโจมตีปกติ') + '</small></div>'
      for (const e of hits) if (e !== firstHit)
        more += row(tr(e.name) + L(' · Crit ', ' · คริ ') + e.odds.crit + '%', e.odds.damage + ' / ' + e.odds.critDamage)
    }
    if (area && t?.enemy && elements.length && primary)
      html += row(icon('hp') + L('Primary target HP', 'ชีวิตเป้าหลัก'), t.hp + ' → ' + hp)
    const survivors = G.alive(s, true).filter(v => after.units[v.id]?.hp && rows.has(v.id))
    const breaks = survivors.filter(v => after.units[v.id].broken && !v.broken)
    if (breaks.length)
      html += '<div class="chainReady">' + row(L('BREAK × ', 'เสียหลัก × ') + breaks.length,
        L('Skip action · +25% taken', 'งดออกท่า · รับเพิ่ม 25%')) + '</div>'
    if (t?.enemy && hp && primary) {
      const next = after.units[t.id]
      html += row(L('Break', 'เสียหลัก'), t.broken ? L('Damage +25%', 'รับเพิ่ม 25%') : t.strain + ' → ' + next.strain + '/' + t.limit)
    }
    for (const v of survivors.filter(v => v.k === 5)) {
      const stage = G.phase(after.units[v.id])
      if (stage !== G.phase(v)) html += row(L('Phase → ', 'เฟส → ') + stage,
        stage === 2 ? L('Twin seals', 'ตราคู่') : L('Twin seals · Range 4', 'ตราคู่ · ระยะ 4'))
    }
    for (const id of elements) {
      const detail = {
        combust: L('30 + 15 adjacent · consumes poison', '30 · รอบข้าง 15 · ใช้พิษหมด'),
        shatter: L('+30 · control remains', '+30 · ยังถูกตรึง'),
        mist: after.units.some((v) => v.enemy && v.hp > 0 && v.blind >= s.turn && !(s.units[v.id]?.blind >= s.turn))
          ? L('Foe hit chance −25% this turn', 'ศัตรูแม่น −25% เทิร์นนี้')
          : L('Foes inside −25% hit chance', 'ศัตรูในหมอกแม่น −25%'),
        melt: L('Ice → water', 'น้ำแข็ง → น้ำ'),
        frost: L('Water → ice · bind', 'น้ำ → น้ำแข็ง · ตรึง'),
        brand: L('2 turns · next fire sets it ablaze', '2 เทิร์น · โดนไฟอีกครั้งจะไฟลุก'),
        kindle: L('10 damage × 3 turns', 'เสียเลือด 10 × 3 เทิร์น'),
        coat: L('Next sword skill +100%', 'ท่าดาบครั้งต่อไป +100%'),
        unsheathe: '+' + G.edge(u) * 100 + '% · ' + L('spent on this draw', 'ใช้หมดในครั้งนี้'),
      }[id]
      if (detail) html += '<div class="chainReady">' + row('✦ ' + Locale.element(id), detail) + '</div>'
    }
    if (t?.enemy && !heal) {
      const c = r.chain
      const helper = s.units[c?.id ?? c?.helper]
      const whyChain = {
        reach: L('No ally’s first skill reaches this foe', 'ไม่มีเพื่อนคนไหนตีถึงเป้านี้'),
        dead: L('First hit defeats target', 'เป้าล้มจากการตีหลัก'),
        spent: L('Already assisted this turn', 'ช่วยไปแล้วในเทิร์นนี้'),
        bound: L('Helper restrained', 'เพื่อนถูกตรึงหรือหยุดเวลา'),
      }
      if (c?.id != null) {
        const effect = {
          poison: hp ? L('Poison 6 × 2', 'พิษ 6 × 2') : null,
          guard: L('Guard attacker', 'ตั้งรับให้ผู้โจมตี'),
          bind: hp ? L('Bind · no counter', 'ตรึง · ไม่สวน') : null,
          mana: L('Attacker +10 MP max', 'ผู้โจมตีฟื้นมานาสูงสุด 10'),
        }[c.effect]
        html +=
          '<div class="chainReady">' +
          row('✦ ' + (c.pincer ? L('Pincer', 'หนีบ') : L('Assist', 'ช่วยตี')), tr(helper.name) + ' −' + c.damage) +
          '<small>' +
          L('On hit · 1/turn · included above', 'เมื่อโจมตีโดน · 1/เทิร์น · รวมยอดแล้ว') +
          (effect ? ' · ' + effect : c.pincer ? '' : L(' · Stand opposite each other for a stronger Pincer', ' · ยืนฝั่งตรงข้ามกันจะเป็น “หนีบ” แรงกว่า')) +
          '</small></div>'
      } else {
        html +=
          '<div class="chainHint">' +
          L('Assist · ', 'ช่วยตี · ') +
          (helper ? tr(helper.name) + ' · ' : '') +
          (c ? whyChain[c.reason] : L('Use the first attack skill', 'ใช้สกิลโจมตีแรก')) +
          '</div>'
      }
    }
    if (delayed)
      html += L(
        '<div class="warning">All seals included if units stay here until turn end</div>',
        '<div class="warning">รวมตราทุกดวง หากยืนที่เดิมจนจบเทิร์น</div>',
      )
    if (info) {
      const dir = { rear: L('Rear', 'ด้านหลัง'), flank: L('Flank', 'ด้านข้าง'), front: L('Front', 'ด้านหน้า') }[
        info.side
      ]
      html +=
        '<div class="badges">' +
        badge('hit', L('Base', 'พื้นฐาน'), info.base) +
        badge('aim', dir, '+' + info.angle) +
        (info.high ? badge('high', L('Height', 'สูง'), '+' + info.high) : '') +
        '</div>'
      if (info.cover || info.ward > 1 || t.guard)
        html += row(
          L('Mitigation', 'ตัวลดดาเมจ'),
          [
            info.cover ? L('Cover ÷2', 'พรางตัว ÷2') : '',
            info.ward > 1 ? L('Ward ÷', 'ม่านเวท ÷') + info.ward : '',
            t.guard ? L('Guard ÷2', 'ตั้งรับ ÷2') : '',
          ]
            .filter(Boolean)
            .join(' · '),
        )
      if (G.bonus(s, u, a))
        html += row(
          L('Range', 'ระยะยิง'),
          G.skills[a].range + ' + ' + G.bonus(s, u, a) + ' = ' + G.range(s, u, a),
        )
      if (a === 8) {
        const mods = t.bound
          ? [L('Bound · Guaranteed hit', 'ถูกตรึง · ยิงโดนแน่นอน')]
          : [
              info.far ? L('Distance −15', 'ไกล −15') : '',
              info.cover ? L('Cover −20', 'พราง −20') : '',
              info.side === 'rear' ? L('Rear +10', 'หลัง +10') : '',
              info.aimBonus ? L('Height +', 'สูง +') + info.aimBonus : '',
            ].filter(Boolean)
        if (mods.length) html += row(L('Accuracy', 'แม่นยำ'), mods.join(' · '))
      }
      more += row(info.magic ? L('Magic attack', 'โจมตีเวท') : L('Attack', 'โจมตีกายภาพ'),
        L('power ', 'พลัง ') + (info.attack + info.skill)) +
        row(info.magic ? L('Magic defense','ป้องกันเวท') : L('Defense + armor','ป้องกัน + เกราะ'),
          '−' + info.defense + (info.armor ? ' −' + info.armor : ''))
      more += L(
        '<small>Front +0 · Flank +5 · Rear +12 · High ground +10</small>',
        '<small>หน้า +0 · ข้าง +5 · หลัง +12 · สูงกว่า +10</small>',
      )
    }
    let status = ''
    if (a === 2) {
      if (t && after.units[t.id].p !== p)
        status = L('Push ', 'ผลัก ') + G.dist(p, after.units[t.id].p) + L(' tiles · 100%', ' ช่อง · 100%')
      else if (t)
        status =
          after.units[t.id].hp || primary?.nums.length > 1
            ? L('Collision · 100%', 'ชนทันที · 100%')
            : L('Falls before push', 'ล้มก่อนถูกผลัก')
    }
    if (a === 3) {
      status = L('Raise ground · 100% (ignores facing)', 'ยกพื้น · 100% (ไม่คิดทิศ)')
      html += row(L('Landing impact', 'พลังรอบจุดลง'), G.formula(u, 3).total + L(' · Height +10', ' · สูงกว่า +10'))
    }
    if (a === 4 && s.board[p].ground === 'water')
      status = L('Shock connected water · 100%', 'ช็อตน้ำที่เชื่อมกัน · 100%')
    if (a === 5) status = L('Flood and heal allies · 100%', 'น้ำท่วมและฟื้นชีวิตฝ่ายเรา · 100%')
    if (a === 6)
      status = delayed
        ? L('Move seal · 100%', 'ย้ายตราเวท · 100%')
        : L('Swap with ', 'สลับกับ ') + tr(G.at(s, first).name) + ' · 100%'
    if (a === 8 && G.flammable(s.board[p])) status = L('Spread fire · ', 'ไฟลาม · ') + chance + '%'
    if (a === 9) status = L('Bind · No cover for 1 turn · 100%', 'ตรึง · ไม่พรางตัว 1 เทิร์น · 100%')
    if (a === 10) status = L('Place seal · 100%', 'วางตราระเบิด · 100%')
    if (a === 11)
      status =
        L('Halve damage · Recover ', 'ลดดาเมจ 50% · ฟื้น ') + (after.units[u.id].mp - u.mp) + L(' MP', ' มานา')
    if (fx.some((e) => e.num === 'Blocked'))
      return L(
        '<div class="warning">Cannot rewind · Original tile blocked. Choose another.</div>',
        '<div class="warning">ย้อนเวลาไม่ได้ · ช่องเดิมถูกกีดขวาง เลือกตำแหน่งอื่น</div>',
      )
    if (a >= 14) {
      more += '<small>' + Locale.skillTip(a, u) + '</small>'
      status =
        a === 49
          ? tr(after.units.at(-1).name) + L(' · 3 rounds', ' · 3 รอบ')
          : u.mp + ' → ' + after.units[u.id].mp + L(' MP', ' มานา')
      if (a === 41) {
        const count = G.alive(s, true).filter(
          (v) => after.units[v.id].hp && after.units[v.id].p !== v.p,
        ).length
        status = L('Wave · Push 1 tile × ', 'คลื่น · ผลัก 1 ช่อง × ') + count
      }
      if (a === 46) {
        const count = G.alive(s, true).filter(
          (v) => s.board[v.p].ground === 'water' && after.units[v.id].hp,
        ).length
        status = L('❄ Frozen · 1 turn × ', '❄ แช่แข็ง 1 เทิร์น × ') + count
      }
      if (a === 42)
        html += row(L('Power per tile', 'พลังต่อจุด'), G.formula(u, 42).total + L(' · Height +', ' · ที่สูง +') + 10 * s.board[u.p].h)
      if (a === 29 && t) html += row(L('Drain MP', 'ดูดมานา'), t.mp + ' → ' + after.units[t.id].mp)
      if (a === 19) status = tr(t.name) + ' ' + t.mp + ' → ' + after.units[t.id].mp + L(' MP', ' มานา')
      if (a === 30 || a === 24 || a === 33)
        status =
          (a === 30 ? L('Stasis', 'หยุดเวลา') : L('Bind', 'ตรึง')) + L(' · 1 turn · 100%', ' · 1 รอบ · 100%')
    }
    const falls = fx.filter((e) => e.fall)
    if (falls.length) {
      if (a === 2) status = ''
      html +=
        '<div class="warning">▼ ' +
        L('Lethal fall', 'ตกเหว · ล้มทันที') +
        ' · ' +
        falls.map((e) => tr(e.name)).join(', ') +
        '</div>'
    }
    if (status) html += row(icon('star') + L('Effect', 'ผล'), status)
    const why = {
      practice: L('Training', 'สนามทดลอง'),
      dead: L('Target defeated', 'เป้าหมายล้ม'),
      over: L('Battle ends', 'จบการต่อสู้'),
      bound: L('Bound', 'ถูกตรึง'),
      indirect: L('Indirect attack', 'ไม่ใช่การโจมตีตรง'),
      range: L('Beyond range ', 'เกินระยะ ') + reply.reach,
      spent: L('Already used', 'ใช้สิทธิ์แล้ว'),
      rear: L('Rear attack', 'โจมตีด้านหลัง'),
      wall: L('Ice wall in the way', 'กำแพงน้ำแข็งบัง'),
    }
    if (reply.reason !== 'indirect' || t?.enemy)
      html +=
        reply.id == null
          ? row(icon('counter') + L('No counter', 'ไม่สวนกลับ'), why[reply.reason])
          : '<div class="warning">' +
            row(
              icon('counter') + L('Counter on hit ', 'สวนเมื่อโดน ') + chance + '%',
              tr(u.name) +
                ' −' +
                reply.damage +
                L(' HP → ', ' ชีวิต → ') +
                Math.max(0, after.units[u.id].hp - reply.damage) + L(' · Crit ', ' · คริ ') + reply.crit + '% (−' + reply.critDamage + ')',
            ) +
            '</div>'
    if ([14, 16, 43].includes(a) && entries.some((e) => after.units[e.id]?.poison))
      html += row(L('Poison on hit', 'โจมตีติดพิษ'), L('6 × 2 turns', '6 × 2 เทิร์น'))
    if (swordHit) {
      const effects = [
        L('Guard · −50% damage', 'ตั้งรับ · ลดดาเมจ 50%'),
        L('Fire · 22 × 2 turns', 'ไฟ · 22 × 2 เทิร์น'),
        L('Freeze until next turn', 'แช่แข็งถึงเทิร์นหน้า'),
        fx.some((e) => e.kind === 'arc' && e.num)
          ? L('Water chain · +24', 'ช็อตน้ำ · +24')
          : L('Needs water', 'ต้องฟันเป้าในน้ำ'),
        L('Drain 18 · Rift 24', 'ดูดเลือด 18 · รอยแยก 24'),
      ]
      if (effects[s.practice.sword]) html += row(L('Blade on hit', 'ผลเมื่อฟันโดน'), effects[s.practice.sword])
    }
    if (!s.practice && G.skills[a].cooldown)
      html += row(L('Ready again', 'ใช้ได้อีกครั้ง'), L('Turn ', 'เทิร์น ') + after.units[u.id].readyOn[a])
    if (chance < 100)
      more +=
        L('<small>Miss ', '<small>พลาด ') +
        (100 - chance) +
        L('% · Action spent without effects or counter</small>', '% · เสียแอ็กชัน ไม่มีผลสกิลหรือการสวน</small>')
    if (area || rows.size > 1 || primary?.nums.length > 1 || delayed) {
      const results = [...rows.values()].map((e) => {
        const unit = s.units[e.id]
        const danger = unit && !unit.enemy && e.nums.some((n) => n[0] === '−')
        return '<span class="' + (danger ? 'danger' : '') + '">' + e.name + ' ' + e.nums.join(' ') + '</span>'
      })
      if (results.length) html += '<div class="splash">' + results.join(' · ') + '</div>'
    }
    if (t?.enemy && !info && a !== 3 && a !== 42)
      more += L(
        '<small>No facing or height bonus for this skill</small>',
        '<small>สกิลนี้ไม่รับโบนัสทิศหรือความสูง</small>',
      )
    if (more)
      html += '<details><summary>' + L('Details', 'รายละเอียด') + ' · D</summary>' + more + '</details>'
    return html
  }
  function move(s, u, p, path) {
    const tile = s.board[p]
    const danger = G.fallRisk(s, u, p)
    const risk = s.marks.filter((m) => G.dist(p, m.p) <= 1).reduce((n, m) => n + m.n, 0)
    return (
      title(s, 0, p) +
      (tile.rune === 'mana'
        ? row(L('Mana rune', 'รูนมานา'), L('+20 MP at turn start', 'มานา +20 เมื่อเริ่มเทิร์น'))
        : tile.rune
          ? row(tr(G.props[1][0]), L('+18 HP at turn start', 'ชีวิต +18 เมื่อเริ่มเทิร์น'))
          : '') +
      row(L('Move cost', 'ค่าเดิน'), path.cost + ' / ' + (u.steps + Number(s.perks.includes(0)))) +
      row(
        L('Terrain', 'ภูมิประเทศ'),
        {
          water: L('Water', 'น้ำ'),
          stone: L('Stone', 'หิน'),
          ice: L('Ice', 'น้ำแข็ง'),
          bridge: L('Stone bridge', 'สะพานหิน'),
          brush: L('Brush', 'พุ่มไม้'),
        }[tile.ground] +
          ' · ' +
          Locale.elevation(tile.h),
      ) +
      (u.wings ? row(L('Flight', 'ติดปีก'), u.wings + L(' turns', ' เทิร์น')) : '') +
      (tile.mist ? row(Locale.element('mist'), u.enemy ? L('Hit −25%', 'แม่น −25%') : L('Ranged ÷2', 'ระยะไกล ÷2')) : '') +
      (tile.ground === 'brush'
        ? row(L('Camouflage', 'พรางตัว'), L('Ranged damage −50%', 'ดาเมจระยะไกล −50%'))
        : '') +
      (danger
        ? '<div class="warning">⚠ ' +
          tr(danger.enemy) +
          L(' can shove you off the edge · Guard or use Wings', ' อาจผลักตกเหว · ตั้งรับหรือติดปีกกันตก') +
          '</div>'
        : '') +
      (risk
        ? L('<div class="warning">Turn-end seal ', '<div class="warning">ตราเวทสิ้นเทิร์น ') +
          (s.perks.includes(1) ? '+' : '−') +
          risk +
          L(' before HP limits</div>', ' ก่อนจำกัดพลังชีวิต</div>')
        : '')
    )
  }
  return { action, move, title, flooding }
})()
