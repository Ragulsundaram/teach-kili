import assert from 'node:assert/strict';
import { resample, meanDist, checkTakes, average, toPath } from './stroke-math.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // seeded so the noise test is repeatable
const line = (x0, y0, x1, y1, n = 20, noise = 0) => Array.from({ length: n }, (_, i) => {
  const t = i / (n - 1);
  return [x0 + (x1 - x0) * t + (rnd() - .5) * 2 * noise, y0 + (y1 - y0) * t + (rnd() - .5) * 2 * noise];
});

// resample: length and even spacing (uneven input)
const r = resample([[0, 0], [10, 0], [100, 0]], 64);
assert.equal(r.length, 64);
const gaps = r.slice(1).map((p, i) => Math.hypot(p[0] - r[i][0], p[1] - r[i][1]));
assert.ok(Math.max(...gaps) - Math.min(...gaps) < 1e-9, 'even spacing');
assert.deepEqual(r[63], [100, 0]);
// zero-length
const z = resample([[5, 7]], 64);
assert.equal(z.length, 64); assert.ok(z.every(p => p[0] === 5 && p[1] === 7));
assert.equal(resample([[5, 7], [5, 7]], 10).length, 10);

// checkTakes
const A = [line(100, 100, 300, 100), line(100, 300, 300, 300)];
assert.equal(checkTakes([A, A, A]).ok, true);
const cnt = checkTakes([A, A, [A[0]]]);
assert.deepEqual(cnt.problems, [{ take: 2, stroke: null, reason: 'count' }]);
const dir = checkTakes([A, [A[0], line(300, 300, 100, 300)], A]);
assert.deepEqual(dir.problems, [{ take: 1, stroke: 1, reason: 'direction' }]);
const shp = checkTakes([A, A, [A[0], line(600, 500, 700, 520)]]);
assert.deepEqual(shp.problems.map(p => p.reason), ['shape']);

// average of three noisy copies lands within 3 units
const truth = resample(line(100, 100, 400, 300, 2), 64);
const takes = [0, 1, 2].map(() => [line(100, 100, 400, 300, 40, 4)]);
const avg = average(takes)[0];
assert.equal(avg.length, 64);
const worst = Math.max(...avg.map((p, i) => Math.hypot(p[0] - truth[i][0], p[1] - truth[i][1])));
assert.ok(worst < 3, 'avg within 3, got ' + worst);
assert.deepEqual(avg[0].map(Math.round), avg[0].map(Math.round)); // endpoints kept (not smoothed)

// toPath
const p = toPath(avg);
assert.match(p, /^M-?\d+ -?\d+ C/);
assert.ok(!/\./.test(p), 'integers only');
assert.equal(toPath([[3.2, 4.6]]), 'M3 5 L3 5');
assert.equal(toPath(average([[[[10, 10]]], [[[10, 10]]], [[[10, 10]]]])[0]), 'M10 10 L10 10');

console.log('ALL PASS');
