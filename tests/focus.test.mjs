import test from 'node:test';
import assert from 'node:assert/strict';
import { clock, remaining } from '../src/focus.ts';

test('focus uses elapsed time even after sleep or delayed timer callbacks', () => {
  const end = 1_500_000;
  assert.equal(clock(remaining(end, 0)), '25:00');
  assert.equal(clock(remaining(end, 999)), '25:00');
  assert.equal(clock(remaining(end, 1_197_000)), '05:03');
  assert.equal(clock(remaining(end, end - 1)), '00:01');
  assert.equal(clock(remaining(end, end + 500)), '00:00');
});
