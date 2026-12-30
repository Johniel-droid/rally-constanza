/* repetición: cámaras fijas junto a la pista y una aérea, como en televisión */
export const foto = (c) =>
  [
    c.P.x,
    c.P.y,
    c.P.z,
    c.Q.x,
    c.Q.y,
    c.Q.z,
    c.Q.w,
    c.giro,
    c.v,
    c.g,
    c.gasE,
    c.fre || 0,
    c.rpm,
    c.slip,
    c.ry[0],
    c.air ? 1 : 0,
    c.sus[0],
  ].map((v, i) => +v.toFixed(i < 3 ? 2 : i < 8 ? 3 : i === 12 ? 0 : 2));
