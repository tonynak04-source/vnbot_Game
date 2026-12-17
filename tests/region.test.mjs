import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sites, canWalk, actors, findings, fighters, spawn } from '../game/region.mjs';

function probe(initial, flags) {
  const step = .5;
  const width = 8000;
  const start = [Math.round(initial.x / step), Math.round(initial.z / step)];
  const queue = [start];
  const distances = new Map([[start[0] + start[1] * width, 0]]);
  for (let i = 0; i < queue.length; i++) {
    const [a, b] = queue[i];
    const distance = distances.get(a + b * width);
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const x = a + dx, z = b + dz, key = x + z * width;
      if (distances.has(key) || !canWalk(x * step, z * step, flags)) continue;
      distances.set(key, distance + step);
      queue.push([x, z]);
    }
  }
  return (point, radius = .75) => {
    let result = Infinity;
    for (const [x, z] of queue) {
      if (Math.hypot(x * step - point.x, z * step - point.z) <= radius)
        result = Math.min(result, distances.get(x + z * width));
    }
    return result;
  };
}
const closed = {gate:false,arena:false,shortcut:false};
test('Main and side-quest interactions are on land reachable from the start', () => {
  const reachable = probe(spawn, closed);
  for (const p of [...actors, ...findings.filter(p => p.id !== 'shortcut'), ...fighters]) {
    assert.ok(Number.isFinite(reachable(p, 1.6)), p.name + ' must be reachable');
  }
  assert.equal(reachable(sites.arena), Infinity);
});

test('The route into the main boss arena requires opening the gate', () => {
  assert.equal(probe(spawn,{...closed, arena:true})(sites.arena), Infinity);
  assert.ok(Number.isFinite(probe(spawn,{...closed, gate:true,arena:true})(sites.arena)));
});

test('The unlocked reed bridge is a material shortcut, not scenery', () => {
  const before = probe(sites.field, closed)(sites.north);
  const after = probe(sites.field, {...closed,shortcut:true})(sites.north);
  assert.ok(Number.isFinite(after) && after < before * .84, before + ' before, ' + after + ' after');
});
