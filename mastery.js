// Icon art is sampled from the game's own painted spell atlases.
function masteryPanel(b,k,active,planning=false) {
  const Mastery=G.Mastery
  const m=Mastery.state(b,k), c=Mastery.calendar(b)
  const signature=tr(G.skills[G.cast[k][4][1]].name)
  const summary=m.next ? L('Next level in ','อีก ')+(m.next-m.xp)+L(' XP',' XP จะเลื่อนระดับ') : L('Max level','ระดับสูงสุด')
  const branches=Mastery.paths(k)
  const colors=branches.map(branch=>branch[3])
  const marks={
    learned:'<path d="M4 10l4 4 8-9"/>',
    available:'<path d="M4 10h12M10 4v12"/>',
    locked:'<rect x="5" y="9" width="10" height="8" rx="1" fill="currentColor" stroke="none"/><path d="M7 9V6a3 3 0 0 1 6 0v3"/>'
  }
  const node=(i,j)=>{
    const [name,thai,info,detail,,image]=branches[i][4][j]
    const learned=m.ranks[i]>j, open=m.ranks[i]===j && m.free>0
    const state=learned?'learned':open?'available':'locked'
    const status=learned?L('Learned','เรียนแล้ว'):open?L('Spend 1 point','ใช้ 1 แต้ม'):m.ranks[i]<j?L('Learn the previous skill first','เรียนขั้นก่อนหน้าก่อน'):L('No points left','ไม่มีแต้มเหลือ')
    return `<button data-node="${i}-${j+1}" class="${state}" title="${status}" aria-label="${L(name,thai)} · ${L(info,detail)} · ${status}" ${open?'':'disabled'}>
      <span class="msSeal" aria-hidden="true"><i class="msSpell ${image}"></i><i class="msMark"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${marks[state]}</svg></i></span>
      <span class="msLabel"><strong>${L(name,thai)}</strong><small>${L(info,detail)}</small></span></button>`
  }
  const lines=(compact)=>colors.map((tone,i)=>{
    const sign=i-1
    const positions=compact?[50,50+sign*30,50+sign*33,50+sign*33]:[50,50+sign*26,50+sign*33,50+sign*36]
    return positions.slice(1).map((x,j)=>{
      const y=j*27+10, last=positions[j],lit=m.ranks[i]>j
      const d=j===0?`M50 1 C50 8 ${x} 2 ${x} 23`:`M${last} ${y-14} C${last} ${y+1} ${x} ${y-3} ${x} ${y+13}`
      return `<path d="${d}" stroke="${lit?tone:'#917f62'}" class="${lit?'lit':''}"/>`
    }).join('')
  }).join('')
  return `<section class="master" ${active?'':'hidden'}>
    <div class="msHead"><div><small>${planning ? L('BUILD PREVIEW','จำลอง · ไม่บันทึก') : L('HERO MASTERY','ฝึกฝนฮีโร่')}</small><strong>${tr(G.cast[k][0])} · Lv. ${m.level}</strong></div>
    <div class="msPoints" aria-live="polite"><span>${m.total ? L('Available ','เหลือ ')+m.free+' / '+m.total+L(' pts',' แต้ม') : L('First point at Lv. 2','แต้มแรก Lv. 2')}</span>
    <div aria-hidden="true">${Array.from({length:5},(_,i)=>`<i class="${i<m.free?'ready':i<m.total?'used':''}"></i>`).join('')}</div></div>
    <button id="msPlan" aria-pressed="${planning}">${planning ? L('Exit preview','ออกจากโหมดจำลอง') : L('Plan at Lv. 10','ลองจัด Lv. 10')}</button></div>
    <div class="msXp" ${planning?'hidden':''}><progress aria-label="${L('Mastery XP','ค่าประสบการณ์ฝึกฝน')}" max="${m.next ? m.next-m.start : 1}" value="${m.next ? m.xp-m.start : 1}"></progress>
    <div class="msRow"><span>${summary}</span><span>${m.milestone?L('Next point at Lv. ','แต้มถัดไป Lv. ')+m.milestone:L('All points earned','รับแต้มครบแล้ว')}</span></div></div>
    <div class="msTree">
      <svg class="msLines" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" aria-hidden="true"><g class="wide">${lines(false)}</g><g class="compact">${lines(true)}</g></svg>
      <i class="msStar" aria-hidden="true"></i>
      ${branches.map(([en,th],i)=>`<div class="msBranch" style="--tone:${colors[i]};--direction:${i-1}">
       <b>${L(en,th)} <em>${m.ranks[i]}/3</em></b>${[0,1,2].map(j=>node(i,j)).join('')}</div>`).join('')}
    </div>
    <div class="msRow msFoot"><span>${L('Start at the top · 1 point per skill · Mix paths freely','เริ่มจากด้านบน · สกิลละ 1 แต้ม · ผสมสายได้')}</span>
    <button id="msReset" ${m.free===m.total?'disabled':''}>${L('Free reset','คืนแต้มฟรี')}</button></div>
    <div class="msSignature">${m.level>=4?'✓ ':''}Lv. 4 · ${signature} ${L('refunds 5 MP after use','คืนมานา 5 หลังใช้')}</div>
    <div class="msQuest"><b>${L('Victory bonus','โบนัสชัยชนะ')}</b> · ${c.done?'✓ ':''}${L('First win today','ชนะครั้งแรกวันนี้')} +20 XP · ${L('Win on 3 days this week','ชนะ 3 วันในสัปดาห์นี้')} (${Math.min(c.days.length,3)}/3) +60 XP
    <small>${L('Party earns 40 XP per new stage or record floor, 20 for repeats. Week resets Monday.','ทีมที่ลงสนามได้ 40 XP เมื่อผ่านด่านใหม่หรือทำสถิติชั้นใหม่ เล่นซ้ำได้ 20 XP เริ่มสัปดาห์ใหม่วันจันทร์')}</small></div>
  </section>`
}
