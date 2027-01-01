/**
 * What this device remembers between visits: the fusions found for the Monster Book, the monsters played,
 * the record against each bot level, and how the last match was set up. It is kept in this browser only.
 *
 * One record under one key, with the version of its shape. When the browser keeps nothing (private windows,
 * blocked storage), the record lives for this visit and the game plays the same.
 */
const Progress = (() => {
    const KEY = 'progress';
    const VERSION = 1;
    const SEEN = 1; // the opponent made it
    const MADE = 2; // a person on this device made it
    const SUITS = [CARD_SUITS.HEARTS, CARD_SUITS.DIAMONDS, CARD_SUITS.CLUBS, CARD_SUITS.SPADES];
    const VALUES = ['10', '9', '8', '7', '6', '5', '4', '3', '2'];

    const empty = () => ({ version: VERSION, fusions: {}, plays: {}, levels: {}, setup: {} });
    let held = empty();  // what the game goes by when the browser can't say
    let keeps = true;    // whether the browser keeps the record

    /** The name of a monster, as in its picture's file: "hearts-10" */
    const nameOf = card => `${card.suit}-${card.value}`;
    const pairOf = fusion => fusion.fusionCards.map(nameOf).join('+');

    const count = value => (Number.isInteger(value) && value > 0 ? value : 0);
    const plain = value => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

    /** Every monster, strongest first within its suit */
    const monsters = SUITS.flatMap(suit => VALUES.map(value => ({ suit, value, name: `${suit}-${value}` })));
    const known = new Set(monsters.map(m => m.name));

    /** The fusions a monster leads: itself with every lower one, highest first */
    const pages = new Map(monsters.map(m => [m.name, monsters
        .filter(other => Number(other.value) < Number(m.value))
        .sort((a, b) => Number(b.value) - Number(a.value))
        .map(other => ({ pair: `${m.name}+${other.name}`, strong: m, weak: other }))]));
    const pairs = new Set([...pages.values()].flat().map(f => f.pair));

    /** Only what makes sense survives, so a damaged record can't break a page */
    function clean(saved) {
        const record = empty();
        Object.entries(plain(saved.fusions)).forEach(([pair, how]) => {
            if (pairs.has(pair) && (how === SEEN || how === MADE)) record.fusions[pair] = how;
        });
        Object.entries(plain(saved.plays)).forEach(([name, times]) => {
            if (known.has(name) && count(times)) record.plays[name] = count(times);
        });
        Object.keys(BOT_LEVELS).forEach(level => {
            const { played, wins, streak, best } = plain(plain(saved.levels)[level]);
            if (count(played)) record.levels[level] = { played: count(played), wins: count(wins), streak: count(streak), best: count(best) };
        });
        const { name, second, mode, level, enemy, tier, deck } = plain(saved.setup);
        if (typeof name === 'string') record.setup.name = name.slice(0, 20);
        if (typeof second === 'string') record.setup.second = second.slice(0, 20);
        if (Object.keys(MATCH_MODES).includes(mode)) record.setup.mode = mode;
        if (Object.keys(BOT_LEVELS).includes(level)) record.setup.level = level;
        // The enemy of a practice match
        if (enemy === 'classic' || Object.keys(THEMES).includes(enemy)) record.setup.enemy = enemy;
        if ([1, 2, 3].includes(tier)) record.setup.tier = tier;
        if (['starter', 'mirror', 'run'].includes(deck)) record.setup.deck = deck;
        return record;
    }

    /** The record as it is now. Read again each time, since the game may be open in another tab */
    function read() {
        if (!keeps) return held;
        let text;
        try { text = localStorage.getItem(KEY); } catch (e) { keeps = false; return held; }
        if (text === null) return held;
        let saved;
        try { saved = plain(JSON.parse(text)); } catch (e) { saved = {}; }
        // Written by a later version of the game: leave it as it is, and go by this visit alone
        if (saved.version > VERSION) { keeps = false; return held; }
        held = clean(saved);
        return held;
    }

    function change(edit) {
        const record = read();
        const result = edit(record);
        if (keeps) {
            try { localStorage.setItem(KEY, JSON.stringify(record)); } catch (e) { keeps = false; }
        }
        return result;
    }

    /**
     * Put fusions in the book
     * @param {{fusion: Card, mine: boolean}[]} found
     * @returns {{pair: string, made: boolean, isNew: boolean}[]} the ones that changed the book: new to it,
     *          or seen before and now made by you
     */
    function addFusions(found) {
        if (found.length === 0) return [];
        return change(record => found.flatMap(({ fusion, mine }) => {
            const pair = pairOf(fusion);
            const before = record.fusions[pair] || 0;
            const now = mine ? MADE : SEEN;
            if (!pairs.has(pair) || now <= before) return [];
            record.fusions[pair] = now;
            return [{ pair, made: mine, isNew: before === 0 }];
        }));
    }

    /** Count monsters a person played, for their favorite */
    function addPlays(cards) {
        const names = cards.map(nameOf).filter(name => known.has(name));
        if (names.length === 0) return;
        change(record => names.forEach(name => { record.plays[name] = (record.plays[name] || 0) + 1; }));
    }

    /**
     * Count a finished match against the bot. A draw is played, but neither won nor lost: the streak stands.
     * @param {string} level - key of BOT_LEVELS
     * @param {'player'|'bot'|'draw'} winner
     */
    function addMatch(level, winner) {
        change(record => {
            const line = record.levels[level] || (record.levels[level] = { played: 0, wins: 0, streak: 0, best: 0 });
            line.played++;
            if (winner === 'player') {
                line.wins++;
                line.streak++;
                line.best = Math.max(line.best, line.streak);
            } else if (winner === 'bot') {
                line.streak = 0;
            }
        });
    }

    function rememberSetup(setup) {
        change(record => { record.setup = clean({ setup }).setup; });
    }

    /** The record against one level, or against all of them together */
    function record(level) {
        const { levels } = read();
        const none = { played: 0, wins: 0, streak: 0, best: 0 };
        if (level) return { ...none, ...levels[level] };
        return Object.values(levels).reduce((sum, line) => ({
            played: sum.played + line.played,
            wins: sum.wins + line.wins,
            streak: Math.max(sum.streak, line.streak),
            best: Math.max(sum.best, line.best)
        }), none);
    }

    /** The toughest level beaten so far, or null */
    function furthest() {
        const { levels } = read();
        return Object.keys(BOT_LEVELS).filter(level => levels[level] && levels[level].wins > 0).pop() || null;
    }

    /** The monster played most; between equals the stronger one. Null before the first */
    function favorite() {
        const { plays } = read();
        const [best] = monsters.filter(m => plays[m.name])
            .sort((a, b) => plays[b.name] - plays[a.name] || Number(b.value) - Number(a.value));
        return best ? { ...best, times: plays[best.name] } : null;
    }

    /** One monster's page: every fusion it leads, and how each was found (0 when it is still missing) */
    function page(name) {
        const { fusions } = read();
        const all = pages.get(name).map(f => ({ ...f, how: fusions[f.pair] || 0 }));
        return { name, all, found: all.filter(f => f.how).length, total: all.length };
    }

    function book() {
        const found = Object.keys(read().fusions).length;
        return { found, total: pairs.size };
    }

    /** The started page with the fewest fusions to go; between equals the one that took more. Null without one */
    function nearest() {
        const [best] = monsters.map(m => page(m.name))
            .filter(p => p.found > 0 && p.found < p.total)
            .sort((a, b) => (a.total - a.found) - (b.total - b.found) || b.total - a.total);
        return best || null;
    }

    return {
        SEEN, MADE, SUITS, VALUES, monsters,
        addFusions, addPlays, addMatch, rememberSetup,
        record, furthest, favorite, page, book, nearest,
        get setup() { return { ...read().setup }; },
        /** Whether what is found now will still be there on the next visit */
        get keeps() { read(); return keeps; }
    };
})();
