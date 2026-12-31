// Absolute frame numbers for each independent 4×4 sheet. Release is the
// point of no return, impact is where the battle engine resolves the skill.
const Ultimate = (() => {
  const profiles = [
    // release ms, flight ms, recovery ms, contact pose, lift, tilt, color
    [1220, 285, 830, 10, 91, -0.05, '#ffca59'],
    [1280, 690, 840, 11, 52, 0.048, '#48ddff'],
    [1350, 1950, 1450, 12, 43, -0.065, '#ff8e3c'],
    [980, 1160, 1050, 10, 65, 0.075, '#91ff4b'],
    [1300, 350, 980, 10, 64, 0, '#fff19c'],
    [1250, 520, 1350, 10, 78, -0.06, '#ff5027'],
    [1190, 355, 930, 10, 46, 0.035, '#72edff'],
    [1230, 900, 1200, 11, 59, -0.043, '#ffb95d'],
    [1300, 980, 1350, 11, 40, 0.052, '#c995ff'],
    [1250, 980, 1450, 10, 18, -0.027, '#51ffbf'],
    [1940, 485, 1390, 11, 112, -0.092, '#ff5426'],
    [1500, 1500, 1500, 10, 58, -0.03, '#ff7a22'],
    [1700, 220, 1500, 9, 0, -0.04, '#a9c8ff'],
  ].map(([wind, flight, recovery, contact, lift, tilt, color]) => ({
    wind,
    flight,
    recovery,
    contact,
    lift,
    tilt,
    color,
  }))
  // Fractions of the flight window shared by the audio clock and projectiles.
  const volley = [0, 0.045, 0.088, 0.128, 0.165, 0.198, 0.23]
  // Kael's sun: how long an arrow climbs, when the sun caves in, and when it bursts.
  const suns = { travel: 0.2, collapse: 0.45, burst: 0.57 }
  // Seven accelerating passes, then a brief suspension before the final cross.
  const cuts = [0.105, 0.255, 0.392, 0.516, 0.628, 0.73, 0.822]
  function dance(a) {
    const t = (a.t - a.release) / (a.hit - a.release)
    const i = cuts.findIndex((f) => f > t)
    const next = i < 0 ? cuts.length : i
    const start = cuts[next - 1] || 0
    return { next, phase: Motion.clamp((t - start) / ((cuts[next] ?? 1) - start)) }
  }
  const profile = (id) => profiles[id === 56 ? 12 : id < 52 ? id - 40 : -1]
  function frame(a) {
    const contact = profile(a.a).contact
    if (a.t < a.release) return Math.floor((8 * a.t) / a.release)
    if (a.passes && a.t < a.hit) {
      const { next, phase } = dance(a)
      if (next === cuts.length) return phase < 0.6 ? 6 : 9
      return phase < 0.38 ? 8 : phase < 0.74 ? 9 : [5, 7, 11][next % 3]
    }
    if (a.t < a.hit) return 8 + Math.floor(((contact - 8) * (a.t - a.release)) / (a.hit - a.release))
    return Math.min(15, contact + Math.floor(((16 - contact) * (a.t - a.hit)) / (1 - a.hit)))
  }
  function draw(c, img, id, i, x, y, height, flip) {
    const atlas = UltimateAtlas[id],
      [sx, sy, w, h, px, py] = atlas.frames[i]
    const scale = height / atlas.height
    c.save()
    c.translate(x, y)
    if (flip) c.scale(-1, 1)
    const sheet = id === 40 ? SerenSword.ult(img) : img
    c.drawImage(sheet, sx, sy, w, h, -px * scale, -py * scale, w * scale, h * scale)
    if (sheet !== img) SerenSword.raisedBlade(c, i, px, py, scale)
    c.restore()
  }
  function lift(a) {
    const floating = [41, 44, 46, 48, 51].includes(a.a)
    const t = Motion.span(a.t, a.release * 0.33, a.release)
    const fall = Motion.span(a.t, a.release, floating ? a.hit + (1 - a.hit) * 0.8 : a.hit)
    return profile(a.a).lift * t * (1 - fall)
  }
  return {
    cuts,
    dance,
    volley,
    suns,
    profile,
    frame,
    draw,
    lift,
    eclipseName: () => L('Throne of Eclipse', 'สุริยคราสดับบัลลังก์'),
  }
})()
