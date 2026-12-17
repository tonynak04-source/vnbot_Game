// Fixture for the Windows smoke only. Start from a completed, sanitized
// Chapter II test save, then take the real world portal and rest at the lamp
// through the same handlers the E key uses. This cannot skip live player saves.
import assert from 'node:assert/strict';
import {LateCampaign} from '../game/late-campaign.mjs';
import {lateScene, lateLowerScene} from '../game/late-world.mjs';
import {writeSave} from '../game/portable-save.mjs';

const prior = {
  seals: ['non', 'ran'], lanterns: ['lamp1', 'lamp2', 'lamp3'],
  ao: true, lit: true, lost: true, jar: true, shortcut: true, gate: true, seen: true,
  win: true, checkpoint: 'bellRest', senFallen: true, drained: true,
  cryptEntered: true, bellOwned: true, chime: true, oath: true, cryptCleared: true,
  metBlacksmith: true, tempered: true, oreTaken: true, bosses: ['husk','undertow'],
  vow: 'return', echoes: ['verse1', 'verse2', 'verse3'],
  chuong: {
    version: 1, layer: 'forest', tone: 'east',
    fallen: ['root-cutter','dry-post','watchman','reed-guard','dew-guard','mask-broken','jailer','mist-lord'],
    reed: true, dew: true, heard: true, fort: true, child: true, decree: true,
    village: true, barter: true, trade: 'credit', braid: true, flag: true,
    pledge: 'seal', rescue: true, mask: 'mercy', rope: 'light', win: true, checkpoint: 'ford',
  },
  forestTravel: 'field', forestStarted: true,
  lateLedger: {version: 1, run: 'windows-city-smoke', records: []},
};
const game = new LateCampaign(false, prior);
assert.equal(game.chuong.win, true, 'Chapter II fixture must pass the normal save validator');
assert.equal(game.late?.region, 'rung-chuong-mu', 'Migrated receipts must unlock the portal');
assert(game.continueLate(), 'A completed older save must be able to resume');
function touch(id) {
  const scene = game.realm === 'late' ? game.late : null;
  // Use geometry exported by the world, not coordinates or a data patch in the WebView.
  const marker = (scene ? lateScene(scene) : lateLowerScene(game.late)).markers.find(m => m.id === id);
  assert(marker, 'Missing fixture target: '+id);
  assert(marker.kind !== 'portal' || marker.open, 'Closed fixture portal');
  Object.assign(game.player, {x:marker.x, y:marker.y, z:marker.z});
  assert.equal(game.interaction?.id, id);
  game.interact();
}
touch('ash-road');
assert.equal(game.late?.region, 'kinh-thanh-tro');
assert.equal(game.realm, 'late');
assert.equal(game.chapter, 3);
touch('city-rest');
assert.equal(game.late?.checkpoint, 'city-rest');
const save = game.save();
const restored = new LateCampaign(save.hard, save.profile, save.rpg);
assert.equal(restored.realm, 'late');
assert.equal(restored.late.region, 'kinh-thanh-tro');
assert.equal(restored.late.checkpoint, 'city-rest');
process.stdout.write(writeSave(save));
