// Pure stroke maths. Points are [x,y] in 780x560 board units.
export const THRESH = 70;

export function resample(points, n = 64) {
  const p = points;
  if (!p.length) return Array.from({ length: n }, () => [0, 0]);
  const d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const total = d[d.length - 1];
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

export function meanDist(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]);
  return s / a.length;
}

// takes[t][s] = array of [x,y]. problems use 0-based take and stroke indexes (stroke null for 'count').
export function checkTakes(takes) {
  const problems = [];
  const n0 = takes[0].length;
  for (let t = 1; t < takes.length; t++) {
    if (takes[t].length !== n0) { problems.push({ take: t, stroke: null, reason: 'count' }); continue; }
    for (let s = 0; s < n0; s++) {
      const ref = resample(takes[0][s]);
      const cur = resample(takes[t][s]);
      const d = meanDist(ref, cur);
      if (d <= THRESH) continue;
      const dr = meanDist(ref.slice().reverse(), cur);
      problems.push({ take: t, stroke: s, reason: dr < d ? 'direction' : 'shape' });
    }
  }
  return { ok: problems.length === 0, problems };
}

export function average(takes) {
  return takes[0].map((_, s) => {
    const rs = takes.map(t => resample(t[s]));
    const avg = rs[0].map((_, i) => [
      rs.reduce((a, r) => a + r[i][0], 0) / rs.length,
      rs.reduce((a, r) => a + r[i][1], 0) / rs.length,
    ]);
    const n = avg.length;
    return avg.map((_, i) => {
      if (i === 0 || i === n - 1) return avg[i];
      const k = Math.min(2, i, n - 1 - i);
      let x = 0, y = 0;
      for (let j = i - k; j <= i + k; j++) { x += avg[j][0]; y += avg[j][1]; }
      return [x / (2 * k + 1), y / (2 * k + 1)];
    });
  });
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
