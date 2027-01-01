#!/usr/bin/env node
/**
 * Play whole runs, or one build against every enemy of a tier, without a screen and with the real game code.
 *
 *   node tools/run-sim.js runs [runs=40] [--plan=theme|random|cards|trinkets] [--skill=casual|expert]
 *   node tools/run-sim.js build --deck="2♥ 3♥ …" --trinkets=runts,twins [--tier=3] [games=12 per enemy]
 *
 * Your side is played by the bot's own engine ("expert": no slips, "casual": like Medium with more slips).
 * plan: theme sticks to the theme it won first, random takes anything, cards and trinkets take only those.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');

function load(seed = 1) {
    const sandbox = {
        console, Math: Object.create(Math), setTimeout: fn => setImmediate(fn), clearTimeout: () => {},
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] }
    };
    sandbox.Math.random = () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(`class UI {
        constructor(game) { this.game = game; return new Proxy(this, { get: (t, p) => (p in t ? t[p] : () => undefined) }); }
        addLogMessage(m) { if (window.trace) console.log('T' + this.game.turnCounter + ' ' + m); }
        promptTrapResponse(c) { return window.human.bot.chooseDefensiveTrap(c, c.traps); }
        promptCancelTrap(t, q, c) { return Promise.resolve(window.human.bot.chooseQueenCancel(t, q, c)); }
        showFusionUpkeepDialog() { const c = window.human.bot.chooseUpkeep(); this.game.handleFusionUpkeep(c.cards, false, c.keep); }
        showDiscardDialog(n) { this.game.discardExcessCards(window.human.bot.selectCardsToDiscard(n)); }
    }`, sandbox);
    for (const file of ['constants', 'utils', 'trinkets', 'enemies', 'run', 'card', 'deck', 'player', 'board', 'bot', 'game']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'js', `${file}.js`), 'utf8'), sandbox, { filename: `${file}.js` });
    }
    vm.runInContext(`
    const SKILLS = { expert: { level: 'hard', brain: null }, casual: { level: 'medium', brain: { mistakeRate: 0.15, noise: 8, patience: 6 } } };
    /** The bot's engine on the human's side: "bot" and "player" swap places, and so do the isBot flags */
    class Human {
        constructor(game, skill) {
            const flips = ['playMonsterCard', 'playTrapCard', 'playBigMonster', 'createFusion', 'playJoker', 'processAttack', 'handleFusionUpkeep'];
            const view = new Proxy(game, { get(target, prop) {
                if (prop === 'bot') return target.player;
                if (prop === 'player') return target.bot;
                const value = target[prop];
                if (typeof value !== 'function') return value;
                if (!flips.includes(prop)) return value.bind(target);
                return (...args) => { const i = args.lastIndexOf(true); if (i !== -1) args[i] = false; return value.apply(target, args); };
            } });
            this.game = game;
            this.bot = new Bot(view, SKILLS[skill].level, SKILLS[skill].brain);
        }
        async turn() {
            const { game, bot } = this;
            bot.countUnseenCards(); bot.countQuietTurns(); bot.forgetTraps();
            await bot.runSetup();
            if (game.gameOver) return;
            if (game.willSkipBattle(game.player)) { game.endCurrentPhase(); return; }
            game.enterBattlePhase();
            await bot.runBattle();
            if (!game.gameOver && game.currentPhase === PHASES.BATTLE) game.endBattlePhase();
        }
    }
    async function playMatch(level, sides, skill) {
        const game = new Game();
        window.human = new Human(game, skill);
        game.startNewGame('You', level, { mode: 'bot', sides });
        let done = -1;
        for (let wait = 0; !game.gameOver && game.turnCounter < 160 && wait < 4000; wait++) {
            if (game.currentPlayer === game.player && game.currentPhase === PHASES.SETUP && done !== game.turnCounter) {
                done = game.turnCounter;
                wait = 0;
                await window.human.turn();
            }
            await new Promise(r => setTimeout(r, 0));
        }
        const winner = !game.gameOver ? 'draw' : game.player.health <= 0 && game.bot.health <= 0 ? 'draw' : game.player.health > 0 ? 'player' : 'bot';
        return { winner, turns: game.turnCounter, over: game.gameOver, left: game.player.health };
    }`, sandbox);
    sandbox.playMatch = vm.runInContext('playMatch', sandbox);
    sandbox.read = code => vm.runInContext(code, sandbox);
    return sandbox;
}

/** Play one run to its end with a plan for rewards */
async function playRun(box, plan, skill, stats, banned = []) {
    const Run = box.read('Run');
    const { TRINKETS, ENEMIES } = { TRINKETS: box.read('TRINKETS'), ENEMIES: box.read('ENEMIES') };
    const random = list => list[Math.floor(box.Math.random() * list.length)];
    Run.start();
    const starters = Run.now.starters.filter(id => !banned.includes(id));
    Run.pickStarter(random(starters));
    let theme = TRINKETS[Run.now.trinkets[0]].theme;
    for (;;) {
        const run = Run.now;
        if (run.stage === 'choose') {
            const wanted = run.options.findIndex(o => ENEMIES[o.enemy].theme === theme);
            // A careful player leaves the Tough one until the build stands
            const easy = run.options.findIndex(o => !o.tough);
            const at = plan === 'random' ? Math.floor(box.Math.random() * run.options.length) : wanted !== -1 ? wanted : easy;
            Run.fight(at);
        } else if (run.stage === 'fight') {
            const { level, sides } = Run.match();
            const option = run.options[run.picked];
            const result = await box.playMatch(level, sides, skill);
            const line = stats.fights[run.fight] || (stats.fights[run.fight] = { played: 0, won: 0, turns: 0 });
            line.played++; line.turns += result.turns;
            if (result.winner === 'player') line.won++;
            const foe = stats.enemies[option.enemy] || (stats.enemies[option.enemy] = { played: 0, won: 0 });
            foe.played++; if (result.winner === 'player') foe.won++;
            if (!result.over) stats.unfinished = (stats.unfinished || 0) + 1;
            Run.finish(result.winner);
        } else if (run.stage === 'reward') {
            const rewards = run.options[run.picked].rewards;
            const free = rewards.map((r, i) => ({ r, i })).filter(({ r }) => !r.taken && !banned.includes(r.trinket));
            const score = ({ r }) => (plan === 'random' ? box.Math.random() : plan === 'cards' ? (r.cards ? 2 : 1) : plan === 'trinkets' ? (r.trinket ? 2 : 1)
                // one of each in turn, and a trinket of the build's own theme first
                : (r.trinket ? (TRINKETS[r.trinket].theme === theme ? 4 : run.trinkets.length <= run.fight / 2 ? 2 : 1) : 1.5));
            free.sort((a, b) => score(b) - score(a));
            Run.takeReward(free.length ? free[0].i : null);
        } else if (run.stage === 'drop') {
            const monsters = run.deck.filter(c => /^\d/.test(c)).sort((a, b) => parseInt(a) - parseInt(b));
            Run.drop(monsters.slice(0, Run.drops(run)));
        } else {
            stats.reached.push(run.stage === 'won' ? 9 : run.fight);
            stats.won += run.stage === 'won' ? 1 : 0;
            stats.ends.push({ won: run.stage === 'won', trinkets: run.trinkets, deck: run.deck, lives: run.lives, fight: run.fight });
            Run.end();
            return;
        }
    }
}

module.exports = { load, playRun };

if (require.main === module) (async () => {
    const args = process.argv.slice(2);
    const option = (name, fallback) => { const hit = args.find(a => a.startsWith(`--${name}=`)); return hit ? hit.slice(name.length + 3) : fallback; };
    const number = Number(args.find(a => /^\d+$/.test(a))) || null;
    const skill = option('skill', 'casual');
    const box = load(Number(option('seed', 1)));
    box.read(option('try', '0')); // other numbers for this run only, e.g. --try="TRINKETS.ember.amount=2"
    const percent = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`;
    if (args[0] === 'build') {
        const tier = Number(option('tier', 3));
        const enemies = box.read('ENEMIES');
        const readCards = box.read('readCards');
        const healthOf = box.read('RUN_SETTINGS').HEALTH;
        const ladder = box.read('LADDER')[tier * 3 - 2];
        const styles = box.read('STYLES');
        const mine = { cards: readCards(option('deck', '')), trinkets: option('trinkets', '').split(',').filter(Boolean), health: healthOf };
        const out = {};
        let won = 0, played = 0;
        for (const enemy of Object.values(enemies).filter(e => e.tier === tier)) {
            let wins = 0;
            const games = number || 12;
            for (let i = 0; i < games; i++) {
                const r = await box.playMatch(ladder.level, { player: mine, bot: { name: enemy.name, cards: readCards(enemy.deck), trinkets: enemy.trinkets, health: ladder.health, brain: { ...ladder.brain, style: styles[enemy.theme] } } }, skill);
                if (r.winner === 'player') wins++;
            }
            out[enemy.name] = percent(wins, games);
            won += wins; played += games;
        }
        console.log(JSON.stringify({ all: percent(won, played), ...out }));
        return;
    }
    const stats = { fights: [], enemies: {}, reached: [], won: 0, ends: [] };
    const banned = option('without', '').split(',').filter(Boolean);
    for (let i = 0; i < (number || 40); i++) await playRun(box, option('plan', 'theme'), skill, stats, banned);
    if (args.includes('--json')) { console.log(JSON.stringify(stats)); return; }
    console.log(`runs ${stats.reached.length}, won ${percent(stats.won, stats.reached.length)}, unfinished matches ${stats.unfinished || 0}`);
    console.log(stats.fights.map((f, i) => `fight ${i + 1}: ${percent(f.won, f.played)} of ${f.played}, ${(f.turns / f.played).toFixed(1)} turns`).join('\n'));
    console.log(Object.entries(stats.enemies).map(([id, e]) => `${id} ${percent(e.won, e.played)} (${e.played})`).join(', '));
})();
