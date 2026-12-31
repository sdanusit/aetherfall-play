// Each sheet has eight individually drawn poses, registered to the same foot line.
// Let the cloth settle a little longer than the gust that lifts it.
const IdleFrames = (() => {
  const heights = [236, 247, 276, 243, 275, 256, 251, 273, 268, 256, 230, 256, 277, 223, 250, 240]
  const cadence = [119, 139, 102, 128, 133, 150, 98, 127, 116, 124, 130, 140, 127, 95, 124, 146]
  const cycle = [0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1]
  function frame(k, ms, id = 0) {
    const step = Math.floor(ms / cadence[k] + id * 5.38 + k * 1.7)
    return cycle[step % cycle.length]
  }
  function draw(c, img, k, i, x, y, height, flip, guard = false, lift = 0) {
    const scale = height / heights[k]
    c.save()
    c.translate(x, y)
    if (flip) c.scale(-1, 1)
    if (k === 0 && !guard) {
      SerenSword.carry(c, img, false, i, 133, 288, scale, lift)
      c.restore()
      return
    }
    if (k === 0) img = SerenSword.idle(img)
    c.drawImage(
      img,
      (i % 4) * 320,
      Math.floor(i / 4) * 320,
      320,
      320,
      (k === 0 ? -133 : -160) * scale,
      (k === 0 ? -288 : -310) * scale,
      320 * scale,
      320 * scale,
    )
    c.restore()
  }
  function startTime(k, i) {
    return (((cycle.indexOf(i) - k * 1.7 + 32) % 16) + 0.01) * cadence[k]
  }
  return { draw, frame, heights, startTime }
})()
