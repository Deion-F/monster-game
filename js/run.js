/**
 * A run: nine fights up a ladder, with a deck and trinkets that grow after every win.
 *
 * Run keeps one run in this browser and moves it from step to step (see STAGES). It knows nothing of the screen:
 * js/ladder.js draws the steps, js/main.js starts the matches, and tools/run-sim.js plays whole runs without either.
 */

// Each fight: the enemies it offers (tier), their health, and how well they play (a level, and what it changes about it)
const LADDER = [
    { tier: 1, health: 18, level: 'easy' },
    { tier: 1, health: 20, level: 'easy', brain: { noise: 12 } },
    { tier: 1, health: 24, level: 'easy', brain: { noise: 9, mistakeRate: 0.25, forgetTrap: 0.25 } },
    { tier: 2, health: 24, level: 'medium', brain: { noise: 8, mistakeRate: 0.12 } },
    { tier: 2, health: 27, level: 'medium' },
    { tier: 2, health: 30, extra: 1, level: 'medium', brain: { noise: 2, mistakeRate: 0.02 } },
    { tier: 3, health: 33, level: 'hard', brain: { noise: 4, mistakeRate: 0.03 } },
    { tier: 3, health: 35, extra: 1, level: 'hard', brain: { noise: 2 } },
    { tier: 3, health: 37, extra: 2, level: 'hard' }
];

const RUN_SETTINGS = {
    LIVES: 3,
    HEALTH: 40,
    OPTIONS: 3,        // enemies to choose from
    TOUGH_FROM: 2,     // fights (counted from 0) from which one of them is Tough
    TOUGH_HEALTH: 6,
    PICKS: 2,          // rewards to take after a win; a Tough one gives one more
    DROPS: 2,          // cards you may leave behind after a win
    MIN_DECK: 14
};

// What an enemy of each theme likes more than it is worth, in health points (see Bot)
const STYLES = {
    fire: { attack: 3 },
    stone: { attack: -1 },
    garden: { fuse: 4 },
    sea: {},
    brood: {},
    giants: { big: 4 }
};

const Run = (() => {
    const KEY = 'run';
    const VERSION = 1;
    // starter: pick the first trinket, choose: pick an enemy, fight: its match is on, reward: take what was won,
    // drop: leave cards behind, won and over: the end
    const STAGES = ['starter', 'choose', 'fight', 'reward', 'drop', 'won', 'over'];
    const SUIT_MARKS = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };

    const empty = () => ({ version: VERSION, run: null, record: { runs: 0, wins: 0, best: 0 } });
    let held = empty();
    let keeps = true;

    const nameOf = card => card.value + SUIT_MARKS[card.suit];
    const isCard = name => typeof name === 'string' && /^([2-9]|10|[AJQK])[♥♦♣♠]$/.test(name);
    const isTrinket = id => typeof id === 'string' && Object.keys(TRINKETS).includes(id);
    const whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most;
    const list = value => (Array.isArray(value) ? value : []);

    function shuffled(items) {
        const all = [...items];
        for (let i = all.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [all[i], all[j]] = [all[j], all[i]];
        }
        return all;
    }

    // ------------------------------------------------------------------
    // Keeping it
    // ------------------------------------------------------------------

    const isReward = r => !!r && (isTrinket(r.trinket) || (list(r.cards).length > 0 && r.cards.every(isCard)));
    const isOption = o => !!o && Object.keys(ENEMIES).includes(o.enemy) && list(o.rewards).length > 0 && o.rewards.every(isReward) &&
        list(o.trinkets).every(isTrinket);

    /** A damaged run is dropped whole: half a run can't be played */
    function cleanRun(run) {
        const fine = run && STAGES.includes(run.stage) && whole(run.fight, LADDER.length - 1) && whole(run.lives, RUN_SETTINGS.LIVES) &&
            list(run.deck).length > 0 && run.deck.every(isCard) && list(run.trinkets).every(isTrinket) && list(run.starters).every(isTrinket) &&
            list(run.options).every(isOption) && (run.stage === 'starter' ? list(run.starters).length > 0 : list(run.options).length > 0) &&
            (!['fight', 'reward'].includes(run.stage) || !!run.options[run.picked]);
        return fine ? run : null;
    }

    function read() {
        if (!keeps) return held;
        let text;
        try { text = localStorage.getItem(KEY); } catch (e) { keeps = false; return held; }
        if (text === null) return held;
        let saved = {};
        try { saved = JSON.parse(text) || {}; } catch (e) { /* damaged: start afresh */ }
        if (saved.version > VERSION) { keeps = false; return held; }
        const record = saved.record || {};
        const count = n => (Number.isInteger(n) && n > 0 ? n : 0);
        held = {
            version: VERSION,
            run: cleanRun(saved.run),
            record: { runs: count(record.runs), wins: count(record.wins), best: Math.min(LADDER.length, count(record.best)) }
        };
        return held;
    }

    function change(edit) {
        const saved = read();
        edit(saved);
        held = saved;
        if (keeps) {
            try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { keeps = false; }
        }
        return saved.run;
    }

    /** Move the run on, if it stands at one of these stages */
    const step = (stages, edit) => {
        const { run } = read();
        if (!run || !stages.includes(run.stage)) return null;
        return change(saved => edit(saved.run, saved.record));
    };

    // ------------------------------------------------------------------
    // What a fight offers
    // ------------------------------------------------------------------

    /** Trinkets of a theme, or of no theme, that are still to be had */
    const loose = (theme, owned) => shuffled(Object.keys(TRINKETS).filter(id => TRINKETS[id].theme === theme && !owned.includes(id)));

    /** An enemy's three rewards: one of its trinkets, one of its card packs, and one more of either */
    function rewardsOf(enemy, owned) {
        const trinkets = loose(enemy.theme, owned);
        const packs = shuffled(enemy.packs).map(pack => ({ cards: pack.split(' ') }));
        const rewards = [trinkets.length ? { trinket: trinkets.shift() } : packs.pop(), packs.shift()];
        const spare = [...trinkets.slice(0, 1), ...loose(null, owned).slice(0, 1)].map(trinket => ({ trinket }));
        const last = shuffled([...packs, ...spare]).slice(0, RUN_SETTINGS.OPTIONS - rewards.filter(Boolean).length);
        return [...rewards, ...last].filter(Boolean);
    }

    function optionsFor(run) {
        const { tier, extra = 0 } = LADDER[run.fight];
        const fresh = shuffled(Object.keys(ENEMIES).filter(id => ENEMIES[id].tier === tier && !run.beaten.includes(id)));
        const options = fresh.slice(0, RUN_SETTINGS.OPTIONS).map(enemy => ({
            enemy, tough: false, trinkets: [...ENEMIES[enemy].trinkets], rewards: rewardsOf(ENEMIES[enemy], run.trinkets)
        }));
        if (run.fight >= RUN_SETTINGS.TOUGH_FROM) options[Math.floor(Math.random() * options.length)].tough = true;
        options.forEach(o => {
            const more = [...loose(ENEMIES[o.enemy].theme, o.trinkets), ...loose(null, o.trinkets)];
            o.trinkets.push(...more.slice(0, extra + (o.tough ? 1 : 0)));
        });
        return options;
    }

    function nextFight(run) {
        run.fight++;
        run.stage = 'choose';
        run.options = optionsFor(run);
        run.picked = null;
        run.picks = 0;
    }

    // ------------------------------------------------------------------
    // The steps
    // ------------------------------------------------------------------

    function start() {
        return change(saved => {
            saved.record.runs++;
            // Three first trinkets from three themes, none of them only good with cards you don't have yet
            const first = ['drum', 'skin', 'thread', 'twins', 'trigger', 'barb', 'runts', 'nest', 'altar', 'marrow', 'regrowth', 'spring'];
            const themes = [];
            const starters = shuffled(first).filter(id => !themes.includes(TRINKETS[id].theme) && themes.push(TRINKETS[id].theme)).slice(0, 3);
            saved.run = {
                stage: 'starter', fight: 0, lives: RUN_SETTINGS.LIVES, deck: readCards(STARTER_DECK).map(nameOf),
                trinkets: [], starters, beaten: [], options: [], picked: null, picks: 0
            };
            saved.run.options = optionsFor(saved.run);
        });
    }

    const pickStarter = id => step(['starter'], run => {
        if (!run.starters.includes(id)) return;
        run.trinkets.push(id);
        run.options = optionsFor(run); // no reward repeats the trinket just taken
        run.stage = 'choose';
    });

    /** Start, or start again, the fight with one of the three enemies */
    const fight = picked => step(['choose', 'fight'], run => {
        if (!run.options[picked]) return;
        run.picked = picked;
        run.stage = 'fight';
    });

    /** @param {'player'|'bot'|'draw'} winner - a draw costs nothing: choose again */
    const finish = winner => step(['fight'], (run, record) => {
        const option = run.options[run.picked];
        if (winner === 'player') {
            run.beaten.push(option.enemy);
            if (!run.helped) record.best = Math.max(record.best, run.fight + 1);
            run.picks = RUN_SETTINGS.PICKS + (option.tough ? 1 : 0);
            run.stage = 'reward';
            if (run.fight === LADDER.length - 1) {
                if (!run.helped) record.wins++;
                run.stage = 'won';
            }
        } else {
            if (winner === 'bot') run.lives--;
            run.stage = run.lives > 0 ? 'choose' : 'over';
            if (run.lives > 0) run.picked = null;
        }
    });

    /** @param {number} index - which of the beaten enemy's rewards; null to leave the rest */
    const takeReward = index => step(['reward'], run => {
        const rewards = run.options[run.picked].rewards;
        const reward = index === null ? null : rewards[index];
        if (index !== null && (!reward || reward.taken)) return;
        if (reward) {
            reward.taken = true;
            if (reward.trinket) run.trinkets.push(reward.trinket);
            else run.deck.push(...reward.cards);
            run.picks--;
        }
        if (!reward || run.picks === 0) run.stage = 'drop';
    });

    /** How many cards may be left behind now */
    const drops = run => Math.max(0, Math.min(RUN_SETTINGS.DROPS, run.deck.length - RUN_SETTINGS.MIN_DECK));

    /** @param {string[]} names - cards to leave behind, e.g. ['2♥'] */
    const drop = (names = []) => step(['drop'], run => {
        names.slice(0, drops(run)).forEach(name => {
            const at = run.deck.indexOf(name);
            if (at !== -1) run.deck.splice(at, 1);
        });
        nextFight(run);
    });

    const end = () => { change(saved => { saved.run = null; }); };

    /**
     * God mode tells what enemies are good and bad at, and lets you look at their hidden cards. A run that had it on
     * once (helped) never counts in the record, also after it is turned off again.
     */
    const setGod = on => step(['starter', 'choose', 'fight', 'reward', 'drop'], (run, record) => {
        run.god = on;
        if (!on || run.helped) return;
        run.helped = true;
        record.runs = Math.max(0, record.runs - 1);
    });

    // ------------------------------------------------------------------
    // Setting up the match (see Game.setupMatch)
    // ------------------------------------------------------------------

    const mySide = run => ({ cards: readCards(run.deck.join(' ')), trinkets: run.trinkets, health: RUN_SETTINGS.HEALTH });

    const healthOf = (option, fightIndex) => LADDER[fightIndex].health + (option.tough ? RUN_SETTINGS.TOUGH_HEALTH : 0);

    function enemySide(option, fightIndex) {
        const enemy = ENEMIES[option.enemy];
        return {
            name: enemy.name, cards: readCards(enemy.deck), trinkets: option.trinkets, health: healthOf(option, fightIndex),
            brain: { ...LADDER[fightIndex].brain, style: STYLES[enemy.theme] }
        };
    }

    /** The match of the fight that is on: { level, sides } */
    function match() {
        const { run } = read();
        if (!run || run.stage !== 'fight') return null;
        // Tough enemies play like the next fight's
        const plays = Math.min(LADDER.length - 1, run.fight + (run.options[run.picked].tough ? 1 : 0));
        const side = enemySide(run.options[run.picked], run.fight);
        return { level: LADDER[plays].level, sides: { player: mySide(run), bot: { ...side, brain: { ...LADDER[plays].brain, style: side.brain.style } } } };
    }

    /**
     * A practice match: any enemy at any strength, played by any level
     * @param {{theme: string, tier: number, level: string, deck: 'starter'|'mirror'|'run'}} choice
     */
    function practice({ theme, tier, deck }) {
        const id = Object.keys(ENEMIES).find(key => ENEMIES[key].theme === theme && ENEMIES[key].tier === tier);
        const enemy = ENEMIES[id];
        const { run } = read();
        const mine = deck === 'run' && run ? mySide(run)
            : { cards: readCards(deck === 'mirror' ? enemy.deck : STARTER_DECK), trinkets: deck === 'mirror' ? enemy.trinkets : [], health: RUN_SETTINGS.HEALTH };
        return {
            player: mine,
            bot: { name: enemy.name, cards: readCards(enemy.deck), trinkets: enemy.trinkets, health: LADDER[tier * 3 - 2].health, brain: { style: STYLES[theme] } }
        };
    }

    return {
        start, pickStarter, fight, finish, takeReward, drops, drop, end, setGod, match, practice, healthOf,
        get now() { return read().run; },
        get record() { return read().record; },
        get keeps() { read(); return keeps; }
    };
})();
