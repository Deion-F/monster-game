/** The balance lab counts what happened, and adds up over several runs */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { execFileSync } = require('child_process');
const { emptyTally, addTally } = require('../tools/sim/tally');

const run = (...args) => execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', args[0]), ...args.slice(1)], { encoding: 'utf8' });

test('a run is repeatable and its counts add up', () => {
    const t = JSON.parse(run('balance.js', '40', '--json', '--seed=3'));
    assert.deepEqual(JSON.parse(run('balance.js', '40', '--json', '--seed=3')), t);
    assert.equal(t.games, 40);
    assert.equal(t.lengths.reduce((a, n) => a + n, 0), t.games - t.unfinished);
    assert.ok(t.firstPoints >= 0 && t.firstPoints <= t.games);
    // Every side is dealt 5 cards, so at most 5 different ones
    const sides = Object.values(t.opening).reduce((a, s) => a + s.sides, 0);
    assert.ok(sides > 2 * 40 * 3 && sides <= 2 * 40 * 5);
    for (const trap of Object.values(t.traps)) assert.ok(trap.used <= trap.set && trap.cancelled <= trap.used);
    assert.equal(Object.values(t.traps).reduce((a, x) => a + x.set, 0), t.used['trap set'].times);
    assert.equal(Object.values(t.traps).reduce((a, x) => a + x.used, 0), t.used['trap used'].times);
});

test('tallies add together', () => {
    const one = emptyTally();
    Object.assign(one, { games: 2, firstPoints: 1.5 });
    one.lengths[4] = 1;
    one.opening['7'].sides = 3;
    const sum = addTally(addTally(emptyTally(), JSON.parse(JSON.stringify(one))), JSON.parse(JSON.stringify(one)));
    assert.equal(sum.games, 4);
    assert.equal(sum.firstPoints, 3);
    assert.equal(sum.lengths[4], 2);
    assert.equal(sum.opening['7'].sides, 6);
});
