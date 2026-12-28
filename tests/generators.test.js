// Run: node --test "tests/*.test.js"   (Node 22, no dependencies)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// The site's scripts are plain browser globals, so load them the way index.html does.
const window = {};
const context = vm.createContext({ window });
for (const file of ['banks.js', 'generator.js', 'stem.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
}
const { GENERATORS, GENERATORS_STEM, makeRng } = window.WS;

const SEEDS = Array.from({ length: 300 }, (_, i) => `seed-${i}`);
const LEVELS = ['easy', 'medium', 'hard'];
const COMPUTE = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b };
const unordered = (p) => [p.a, p.b].sort((x, y) => x - y).join(',');

test('"What comes next?" letter patterns continue correctly and stay within A-Z', () => {
  let checked = 0;
  for (const grade of [1, 2, 3, 4, 5]) {
    for (const seed of SEEDS) {
      for (const p of GENERATORS_STEM.patternlogic(makeRng(seed), { grade, count: 20 })) {
        if (!/^[A-Z],/.test(p.seq)) continue;
        const c = p.seq.split(', ').map((s) => s.charCodeAt(0));
        const expected = c.length === 5
          ? c[1]                    // A, B, A, B, A
          : c[3] + (c[1] - c[0]);   // A, C, E, G
        assert.equal(p.answer, String.fromCharCode(expected), p.seq);
        assert.match(p.answer, /^[A-Z]$/, p.seq);
        checked++;
      }
    }
  }
  assert.ok(checked > 1000);
});

for (const [type, grades] of [['addition', [2, 3, 4, 5]], ['subtraction', [2, 3, 4, 5]], ['multiplication', [3, 4, 5]]]) {
  test(`one-digit ${type} fills the sheet and repeats only after every pair is used`, () => {
    for (const grade of grades) for (const difficulty of LEVELS) for (const count of [48, 120]) {
      const pool = type === 'subtraction' && difficulty === 'easy' ? 36 : 45;
      for (const seed of SEEDS.slice(0, 50)) {
        const probs = GENERATORS[type](makeRng(seed), { grade, difficulty, digits: '1x1', count });
        assert.equal(probs.length, count);
        assert.equal(new Set(probs.slice(0, pool).map(unordered)).size, pool);
        for (const p of probs) assert.equal(p.answer, COMPUTE[p.op](p.a, p.b));
        if (type !== 'subtraction') {
          const shown = new Map(probs.slice(0, pool).map((p) => [unordered(p), p.a]));
          for (const p of probs.slice(pool, pool * 2)) {
            if (p.a !== p.b) assert.notEqual(p.a, shown.get(unordered(p)), 'second round is turned around');
          }
        }
      }
    }
  });
}

test('kindergarten addition stays capped at its 21 distinct problems', () => {
  const probs = GENERATORS.addition(makeRng('k'), { grade: 0, difficulty: 'easy', digits: '2x2', count: 48 });
  assert.equal(new Set(probs.map(unordered)).size, 21);
  assert.equal(probs.length, 21);
});
