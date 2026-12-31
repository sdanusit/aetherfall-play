// The shop: stones by the piece, and sealed chests that hold something new for the chosen hero.
// Prices are in Loot and the coins in Heroes' bag. A chest never says what may be inside.
const Shop = (() => {
  let hero = 0, back = 'home', note = '', prize = null
  const coins = (n) => Heroes.coin() + '<b>' + n.toLocaleString() + '</b>'
  const chapterName = (ch) => L('Chapter ' + (ch + 1), 'บท ' + (ch + 1))
  // Coming from a hero's page keeps that hero, and the way back leads there.
  function open(k) {
    if (k != null) hero = k
    back = k == null ? 'home' : 'hero-' + k
    note = ''
    prize = null
    location.hash = 'shop'
  }
  const leave = () => (location.hash = back)
  function render(root, refresh) {
    const bag = Heroes.bag(), cleared = Heroes.cleared()
    const stone = (kind, grade) => {
      const sale = Loot.onSale(grade, cleared), price = Loot.stonePrice[grade]
      return `<button data-buy="${kind}-${grade}" ${sale && bag.coins >= price ? '' : 'disabled'} class="${sale ? '' : 'shut'}">${Heroes.gem(kind, grade)}<span><b>${L(...Loot.grades[grade])}</b>
        <small>${sale ? L('You have ', 'มีอยู่ ') + bag[kind][grade] : L('Clear a stage in chapter ' + (grade + 1), 'ผ่านด่านในบท ' + (grade + 1) + ' ก่อน')}</small></span><span class="price${sale && bag.coins < price ? ' short' : ''}">${coins(price)}</span></button>`
    }
    const box = (ch) => {
      const met = cleared.some((level) => Math.floor(level / Game.CHAPTER) === ch), left = Heroes.boxed(ch, hero, bag).length, price = Loot.boxPrice[ch]
      const all = [...Array(Game.CHAPTER).keys()].every((i) => cleared.includes(ch * Game.CHAPTER + i))
      const why = !met ? L('Clear a stage in chapter ' + (ch + 1), 'ผ่านด่านในบท ' + (ch + 1) + ' ก่อน')
        : left ? L('One new piece', 'ของใหม่ 1 ชิ้น')
        : all ? L('Nothing new left for this hero', 'ตัวนี้มีครบแล้ว') : L('Clear more of this chapter to restock', 'ผ่านด่านในบทนี้เพิ่ม แล้วจะมีของใหม่')
      return `<button data-box="${ch}" ${left && bag.coins >= price ? '' : 'disabled'} class="${left ? '' : 'shut'}"><i class="chest" style="--x:${ch * 25}%"></i><b>${L(chapterName(ch) + ' chest', 'หีบ' + chapterName(ch))}</b><small>${why}</small><span class="price${left && bag.coins < price ? ' short' : ''}">${coins(price)}</span></button>`
    }
    root.insertAdjacentHTML('beforeend', `<section class="hall shop">
 <button id="homeBack">‹ ${back === 'home' ? L('Home', 'หน้าหลัก') : L('Heroes', 'ฮีโร่')}</button>
 <h1>${L('Shop', 'ร้านค้า')}</h1>
 <p class="wallet">${coins(bag.coins)}<small>${L('Every win pays coins', 'ชนะทุกด่านได้เหรียญ')}</small></p>
 <div class="stalls">
 <div class="kit chests"><h3>${L('Mystery chests', 'หีบปริศนา')}</h3>
 <p class="hallNote">${L('Choose a hero. A chest always holds a piece that hero does not have yet.', 'เลือกฮีโร่ แล้วเปิดหีบ ได้ของที่ตัวนั้นยังไม่มีเสมอ')}</p>
 <div class="shopHeroes">${Game.heroes.map((id) => `<button data-hero="${id}" aria-pressed="${hero === id}" aria-label="${tr(Game.cast[id][0])}" title="${tr(Game.cast[id][0])}"><img src="art/unit${id}.webp" alt=""></button>`).join('')}</div>
 <div class="boxes">${Loot.boxPrice.map((_, ch) => box(ch)).join('')}</div>
 <div class="unboxed" aria-live="polite">${prize ? `${Heroes.itemArt(prize.k, prize.slot, prize.i)}<span><small>${L('New gear for ', 'ของใหม่ของ')}${tr(Game.cast[prize.k][0])}</small><b>${Heroes.itemName(prize.k, prize.slot, prize.i)}</b><small>${Heroes.itemText(prize.k, prize.slot, prize.i)}</small></span><button id="wearIt">${L('Go and wear it', 'ไปสวมใส่')}</button>` : ''}</div></div>
 <div class="kit gems"><h3>${L('Enhancement stones', 'หินตีบวก')}</h3>
 <div class="shelves">${[['weapon', L('For weapons', 'สำหรับอาวุธ')], ['outfit', L('For armor', 'สำหรับเกราะ')]].map(([kind, title]) => `<div><h4>${title}</h4>${Loot.stonePrice.map((_, g) => stone(kind, g)).join('')}</div>`).join('')}</div>
 <p class="hallNote">${Heroes.gem('weapon', 3)}${L('Eclipse crystals are not sold. Win them from bosses in Eclipse, or from floor 10 of the tower.', 'ผลึกคราสไม่มีขาย ต้องชนะบอสโหมดคราส หรือขึ้นหอคอยชั้น 10 ขึ้นไป')}</p>
 <p class="bought" role="status">${note}</p></div>
 </div></section>`)
    // Drawing the page again keeps the keyboard where it was.
    const again = (selector) => {
      refresh()
      document.querySelector(selector + ':enabled')?.focus({ preventScroll: true })
    }
    $('homeBack').onclick = leave
    if ($('wearIt')) $('wearIt').onclick = () => Heroes.show(prize.k, prize.slot)
    for (const b of root.querySelectorAll('[data-hero]'))
      b.onclick = () => {
        hero = Number(b.dataset.hero)
        prize = null
        again(`[data-hero="${hero}"]`)
      }
    for (const b of root.querySelectorAll('[data-buy]'))
      b.onclick = () => {
        const [kind, grade] = b.dataset.buy.split('-')
        note = Heroes.buyStone(kind, Number(grade)) ? '✓ ' + L('Bought ', 'ซื้อแล้ว ') + Heroes.gemName(kind, Number(grade)) : L('Could not buy that', 'ซื้อไม่สำเร็จ')
        again(`[data-buy="${b.dataset.buy}"]`)
      }
    for (const b of root.querySelectorAll('[data-box]'))
      b.onclick = () => {
        prize = Heroes.buyBox(Number(b.dataset.box), hero)
        if (!prize) alert(L('Could not buy that', 'ซื้อไม่สำเร็จ'))
        again(prize ? '#wearIt' : `[data-box="${b.dataset.box}"]`)
      }
  }
  return { open, leave, render }
})()
