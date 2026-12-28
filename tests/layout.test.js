import { test } from 'node:test';
import assert from 'node:assert/strict';
import { screenLayout } from '../js/layout.js';

const PARTS = ['title', 'tools', 'hold', 'stats', 'next', 'well', 'pad'];
const isApart = (a, b) => a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top;

test('nichts überlappt oder ragt über den Rand, egal wie groß der Bildschirm ist', () => {
  for (let width = 320; width <= 1600; width += 7) {
    for (let height = 320; height <= 1400; height += 9) {
      // Kleiner ist kein Gerät, höchstens ein winziges Fenster am Computer.
      if (width <= height ? height < 454 : width < 560) continue;
      const layout = screenLayout(width, height), parts = PARTS.filter((name) => layout[name]);
      for (const [i, name] of parts.entries()) {
        const { left, top, width: w, height: h } = layout[name], at = `${name} bei ${width}×${height}`;
        assert.ok(left >= 0 && top >= 0 && left + w <= width && top + h <= height, `${at} ragt hinaus`);
        assert.ok(w >= 60 && h >= 48, `${at} ist zu klein: ${w}×${h}`);
        for (const other of parts.slice(i + 1)) assert.ok(isApart(layout[name], layout[other]), `${at} überlappt ${other}`);
      }
    }
  }
});

test('Blöcke sind auf echten Geräten groß genug', () => {
  const sizes = { 'iPhone SE': [375, 647, 19], 'iPhone SE in Safari': [375, 553, 15], 'iPhone 15': [393, 759, 24], 'iPhone Pro Max': [430, 839, 28], 'iPhone quer': [734, 372, 16], iPad: [834, 1150, 44], 'iPad quer': [1194, 790, 29] };
  for (const [name, [width, height, smallest]] of Object.entries(sizes)) {
    const { cell } = screenLayout(width, height);
    assert.ok(cell >= smallest, `${name}: ${cell}`);
  }
});
