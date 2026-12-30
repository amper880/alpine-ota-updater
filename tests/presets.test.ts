import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, newPresetId, presetMatches, sanitizePresets, PRESET_NAME_MAX } from '../src/lib/presets/presets.ts';

test('stored presets are validated', () => {
  const ok = { id: 'a', name: 'Tarcsa2', boardId: 'RAK_4631', sourceId: 'zephcore', role: 'repeater' };
  const out = sanitizePresets([
    ok,
    { ...ok }, // duplicate id
    { ...ok, id: 'b', role: 'gateway' },
    { ...ok, id: 'c', boardId: 7 },
    null,
    'x',
    { ...ok, id: 'd', name: '   ' },
  ]);
  assert.deepEqual(out.map((p) => p.id), ['a', 'd']);
  assert.equal(out[1].name, 'RAK_4631');
  assert.deepEqual(sanitizePresets({}), []);
});

test('names are trimmed, single-spaced and capped', () => {
  assert.equal(cleanName('  Wio   Tracker '), 'Wio Tracker');
  assert.equal(cleanName('x'.repeat(100)).length, PRESET_NAME_MAX);
});

test('preset matches only the exact selection', () => {
  const p = { id: 'a', name: 'T-Echo', boardId: 'T_Echo', sourceId: 'zephcore', role: 'companion' as const };
  assert.equal(presetMatches(p, { boardId: 'T_Echo', sourceId: 'zephcore', role: 'companion' }), true);
  assert.equal(presetMatches(p, { boardId: 'T_Echo', sourceId: 'zephcore', role: 'repeater' }), false);
  assert.equal(presetMatches(p, { boardId: undefined, sourceId: 'zephcore', role: 'companion' }), false);
});

test('preset ids differ', () => {
  assert.notEqual(newPresetId(1, 0.1), newPresetId(1, 0.2));
  assert.match(newPresetId(), /^p[0-9a-z]+$/);
});
