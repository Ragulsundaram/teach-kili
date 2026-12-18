// Pure stroke maths. Points are [x,y] in 780x560 board units.
// n defaults to one point per 4 board units, so sharp hooks and out-and-back turns survive on long strokes
export function resample(points, n) {
  const p = points;
  if (!p.length) return Array.from({ length: n ?? 2 }, () => [0, 0]);
  const d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const total = d[d.length - 1];
  n = n ?? Math.max(2, Math.ceil(total / 4) + 1);
  if (total === 0) return Array.from({ length: n }, () => [p[0][0], p[0][1]]);
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const t = (total * k) / (n - 1);
    while (j < p.length - 2 && d[j + 1] < t) j++;
    const seg = d[j + 1] - d[j];
    const u = seg === 0 ? 0 : (t - d[j]) / seg;
    out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u]);
  }
  return out;
}

export function toPath(points) {
  const r = Math.round;
  const p = points;
  if (p.length < 2 || p.every(q => q[0] === p[0][0] && q[1] === p[0][1])) {
    return `M${r(p[0][0])} ${r(p[0][1])} L${r(p[0][0])} ${r(p[0][1])}`;
  }
  let d = `M${r(p[0][0])} ${r(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
  }
  return d;
}
