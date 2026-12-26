// Version number and what changed, newest first. Add an entry at the top before every publish.
const Changelog = (() => {
  // [version, day, [[English, Thai], ...]]
  const releases = [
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
