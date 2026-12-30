#!/usr/bin/env node
/**
 * Balance lab: the bot plays itself, thousands of times, to show what wins too often.
 *
 *   node tools/balance.js [games=20000] [--level=medium|hard] [--seed=1] [--json]
 *
 * Both sides play at the same level and take turns going first, so a lean comes from the cards, the turn
 * order or luck, not from skill. It reports; it changes no rule.
 *
 * How to read it: "±" is the 95% margin. A result inside its margin of 50% may be luck. The opening-hand
 * table is a fair test of a card, because the deal is random. The "what winners do" table is not: a side
 * that is ahead, or in a longer game, gets to do more of everything.
 */
const { execFile } = require('child_process');
const os = require('os');
const path = require('path');
const { VALUES, ACTIONS, emptyTally, addTally } = require('./sim/tally');

const args = process.argv.slice(2);
const option = (name, fallback) => (args.find(a => a.startsWith(`--${name}=`)) || `=${fallback}`).split('=')[1];
const games = Number(args.find(a => /^\d+$/.test(a)) || 20000);
const level = option('level', 'medium');
const seed = Number(option('seed', 1));

/** Share the games out over the processor's cores */
function play() {
    const workers = Math.max(1, Math.min(os.cpus().length, Math.ceil(games / 50)));
    const each = Math.ceil(games / workers);
    return Promise.all(Array.from({ length: workers }, (_, i) => new Promise((resolve, reject) => {
        const run = [path.join(__dirname, 'simulate.js'), String(each), '--quiet', '--opponent=expert', '--balance',
            `--level=${level}`, `--seed=${seed + i * 7919}`];
        execFile(process.execPath, run, { maxBuffer: 1 << 26 }, (error, out) => (error ? reject(error) : resolve(JSON.parse(out))));
    })));
}

const percent = (points, n) => (n ? (100 * points / n).toFixed(1) + '%' : '-');
const margin = (points, n) => {
    if (!n) return '';
    const p = points / n;
    return '±' + (196 * Math.sqrt(p * (1 - p) / n)).toFixed(1);
};
const row = (...cells) => `| ${cells.join(' | ')} |`;

function report(t) {
    const decided = t.games - t.unfinished;
    let half = 0;
    const median = t.lengths.findIndex(n => (half += n || 0) >= decided / 2);
    const lines = [
        `${t.games} games, ${level} against ${level}`,
        '',
        `Going first wins ${percent(t.firstPoints, decided)} ${margin(t.firstPoints, decided)}`,
        `Check: the two seats should win equally; one wins ${percent(t.seatPoints, decided)} ${margin(t.seatPoints, decided)}`,
        `Draws ${t.draws}, not finished in 200 turns ${t.unfinished}`,
        `A usual game lasts ${median} turns, both sides counted; the average is ${(t.turns / t.games).toFixed(1)}`,
        `The deck ran out ${(t.reshuffles / t.games).toFixed(2)} times a game`,
        '',
        'A card in the opening hand: how often that side wins',
        row('Card', 'Wins', 'Margin', 'Hands'),
        row('---', '---', '---', '---'),
        ...VALUES.map(v => [v, t.opening[v]])
            .sort(([, a], [, b]) => b.points / b.sides - a.points / a.sides)
            .map(([v, s]) => row(v, percent(s.points, s.sides), margin(s.points, s.sides), s.sides)),
        '',
        'Traps: how many of those set get used, and how many of those used a Queen cancels',
        row('Trap', 'Set a game', 'Used', 'Cancelled'),
        row('---', '---', '---', '---'),
        ...Object.entries(t.traps).map(([v, s]) => row(v, (s.set / t.games).toFixed(2), percent(s.used, s.set),
            v === 'Q' ? '-' : percent(s.cancelled, s.used))),
        '',
        'What winners do (not proof: being ahead lets you do more)',
        row('At least once', 'Wins', 'Margin', 'Times a game'),
        row('---', '---', '---', '---'),
        ...ACTIONS.map(a => row(a, percent(t.used[a].points, t.used[a].sides), margin(t.used[a].points, t.used[a].sides),
            (t.used[a].times / t.games).toFixed(2)))
    ];
    return lines.join('\n');
}

play().then(parts => {
    const total = parts.reduce(addTally, emptyTally());
    console.log(args.includes('--json') ? JSON.stringify(total) : report(total));
}).catch(error => {
    console.error(error.message);
    process.exit(1);
});
