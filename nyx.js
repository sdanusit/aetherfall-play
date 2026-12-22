// Nyx's 4 x 6 atlas. Each anchor is the ground projection of the hips,
// not the centre of the bounding box (cape, blades and spell change width).
const NyxFrames = (() => {
  const anchors = [
    [143, 237],
    [148, 235],
    [150, 234],
    [154, 236],
    [151, 236],
    [147, 235],
    [150, 235],
    [145, 236],
    [143, 236],
    [134, 233],
    [139, 235],
    [143, 231],
    [142, 233],
    [135, 234],
    [129, 234],
    [146, 235],
    [141, 240],
    [140, 240],
    [130, 240],
    [135, 240],
    [127, 241],
    [123, 241],
    [131, 240],
    [141, 241],
  ]
  function frame(a) {
    if (a.walk) return Math.floor(Motion.stride(a) * 4) % 8
    const slash = a.melee
    const before = a.t / a.release
    const after = (a.t - a.hit) / (1 - a.hit)
    if (a.guard) return a.t < 0.15 || a.t > 0.85 ? 8 : 9
    if (slash) {
      // Hold the crouch until the dash starts; the first cut lands on hit.
      if (before < 1) return before < 0.18 ? 8 : before < (a.dash ? 0.64 : 0.52) ? 9 : 10
      return after < 0.14 ? 11 : after < 0.29 ? 12 : after < 0.49 ? 13 : after < 0.74 ? 14 : 15
    }
    if (before < 1) return 16 + Math.floor(before * 4)
    if (a.t < a.hit) return 20
    return after < 0.31 ? 21 : after < 0.65 ? 22 : 23
  }
  function draw(ctx, sheet, index, x, y, height, flip) {
    const [ax, ay] = anchors[index]
    const scale = height / 212
    ctx.save()
    ctx.translate(x, y)
    if (flip) ctx.scale(-1, 1)
    ctx.drawImage(
      sheet,
      (index % 4) * 256,
      Math.floor(index / 4) * 256,
      256,
      256,
      -ax * scale,
      -ay * scale,
      256 * scale,
      256 * scale,
    )
    ctx.restore()
  }
  // Twin Fang has a separate strip. Register both knives to the same
  // foot pivot as the pose so weapon enhancement follows the crossing wrists.
  const pivots = [250, 647, 1138, 1544, 235, 680, 1114, 1582]
  const knives = [
    [[144,241,40,309],[348,245,425,312]],
    [[548,222,462,158],[800,226,871,155]],
    [[993,139,940,30],[1239,133,1253,17]],
    [[1540,210,1646,260],[1654,211,1562,262]],
    [[210,694,349,611],[330,690,175,610]],
    [[661,644,585,542],[737,642,799,544]],
    [[1031,706,928,778],[1248,717,1315,779]],
    [[1489,687,1383,765],[1672,699,1758,759]],
  ]
  const twinEdges = knives.map((pair,i)=>pair.map(edge=>edge.map((p,j)=>
    (p-(j%2 ? (i<4 ? 402 : 846) : pivots[i]))/10)))
  function twin(ctx,sheet,i,x,y,height) {
    const sx = Math.round((i%4)*sheet.width/4)
    const sy = i<4 ? 0 : 444
    const scale = height / 350
    const width = Math.round((i%4+1)*sheet.width/4)-sx
    ctx.drawImage(sheet,sx,sy,width,427,
      x+(sx-pivots[i])*scale,y-402*scale,width*scale,427*scale)
  }
  return { draw, frame, twin, twinEdges }
})()
