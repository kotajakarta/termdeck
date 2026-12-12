import assert from "node:assert/strict";
import { test } from "node:test";

import {
  accumulateScrollLines,
  canScrollInDirection,
  computeFlingVelocity,
  isScrolledUp,
  recordTouchSample,
  stepFling,
} from "../src/terminalScroll.ts";

test("isScrolledUp returns true only in normal buffer when viewport is above baseY", () => {
  assert.equal(isScrolledUp("normal", 100, 99), true);
  assert.equal(isScrolledUp("normal", 100, 0), true);
  assert.equal(isScrolledUp("normal", 100, 100), false);
  assert.equal(isScrolledUp("normal", 0, 0), false);
  assert.equal(isScrolledUp("alternate", 50, 10), false);
});

test("computeFlingVelocity averages recent touch samples within window and ignores stale pauses", () => {
  let samples = recordTouchSample([], 16, 100);
  samples = recordTouchSample(samples, 16, 116);
  samples = recordTouchSample(samples, 16, 132);
  samples = recordTouchSample(samples, 16, 148);

  const velocity = computeFlingVelocity(samples, 152);
  assert.ok(velocity > 0.9 && velocity < 1.5, `expected ~1 px/ms, got ${velocity}`);

  // If the finger paused too long before lifting, fling velocity must be 0.
  assert.equal(computeFlingVelocity(samples, 260), 0);
});

test("computeFlingVelocity clamps extreme spikes from coalesced timestamps", () => {
  const samples = [
    { dy: 500, time: 100 },
    { dy: 500, time: 101 },
  ];
  const velocity = computeFlingVelocity(samples, 102);
  assert.ok(velocity <= 8 && velocity > 0, `expected clamped velocity <= 8, got ${velocity}`);
});

test("stepFling clamps large frame dt and decays smoothly to zero", () => {
  const step = stepFling(2, 120);
  // dt is clamped to 32ms so a dropped frame does not teleport the viewport.
  assert.equal(step.deltaPx, 64);
  assert.ok(step.nextSpeed < 2 && step.nextSpeed > 1.5);

  const stopped = stepFling(0.02, 16);
  assert.equal(stopped.nextSpeed, 0);
});

test("accumulateScrollLines keeps sub-row remainder for alternate screen wheel events", () => {
  const first = accumulateScrollLines(0, 10, 20);
  assert.deepEqual(first, { lines: 0, remainder: 10 });

  const second = accumulateScrollLines(first.remainder, 15, 20);
  assert.deepEqual(second, { lines: 1, remainder: 5 });

  const up = accumulateScrollLines(0, -45, 20);
  assert.deepEqual(up, { lines: -2, remainder: -5 });
});

test("canScrollInDirection stops fling at top and bottom scrollback boundaries", () => {
  // No scrollback at all
  assert.equal(canScrollInDirection(0, 0, -10), false);
  assert.equal(canScrollInDirection(0, 0, 10), false);

  // At top boundary: cannot scroll further up (negative delta), can scroll down (positive delta)
  assert.equal(canScrollInDirection(0, 100, -10), false);
  assert.equal(canScrollInDirection(0, 100, 10), true);

  // At bottom boundary: can scroll up, cannot scroll further down
  assert.equal(canScrollInDirection(100, 100, -10), true);
  assert.equal(canScrollInDirection(100, 100, 10), false);

  // In the middle: can scroll either direction, zero delta returns false
  assert.equal(canScrollInDirection(50, 100, -10), true);
  assert.equal(canScrollInDirection(50, 100, 10), true);
  assert.equal(canScrollInDirection(50, 100, 0), false);
});
