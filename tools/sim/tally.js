/**
 * What `simulate.js --balance` counts, for tools/balance.js. Sides are 'first' and 'second', by who took
 * the first turn. Everything is a plain sum, so tallies from several runs can be added together.
 */
const VALUES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A', 'J', 'Q', 'K', 'JOKER'];
const ACTIONS = ['normal monster', 'big monster', 'fusion', 'trap set', 'trap used', 'Joker', '5-card draw', 'only a Joker left'];

const share = () => ({ sides: 0, points: 0 }); // points: 1 for a win, a half for a draw

function emptyTally() {
    const per = (keys, make) => Object.fromEntries(keys.map(k => [k, make()]));
    return {
        games: 0, unfinished: 0, draws: 0, turns: 0, firstPoints: 0, reshuffles: 0,
        seatPoints: 0,                            // points of the seat the expert drives, to check both seats play alike
        opening: per(VALUES, share),              // sides that were dealt the card in their first 5
        used: per(ACTIONS, () => ({ ...share(), times: 0 })), // sides that did this at least once, and how often in all
        traps: per(['A', 'J', 'Q', 'K'], () => ({ set: 0, used: 0, cancelled: 0 })),
        lengths: []                               // games by number of turns
    };
}

/** Add tally b into a */
function addTally(a, b) {
    for (const [key, value] of Object.entries(b)) {
        if (value !== null && typeof value === 'object') a[key] = addTally(a[key] || (Array.isArray(value) ? [] : {}), value);
        else a[key] = (a[key] || 0) + (value || 0);
    }
    return a;
}

/**
 * Watch one match. Call after the hands are dealt and before the first turn.
 * @param {Object} game
 * @param {(card: Object) => string} rank - the card's value as in VALUES
 * @returns {(tally: Object, finished: boolean) => void} adds the match to a tally
 */
function watchMatch(game, rank) {
    const sideOf = player => (player === game.firstPlayer ? 'first' : 'second');
    const opening = { first: new Set(), second: new Set() };
    [game.player, game.bot].forEach(p => p.hand.forEach(c => opening[sideOf(p)].add(rank(c))));
    const times = { first: {}, second: {} };
    const traps = {};
    let reshuffles = 0;
    const count = (player, action) => {
        const mine = times[sideOf(player)];
        mine[action] = (mine[action] || 0) + 1;
    };
    const trap = (card, what) => {
        const t = traps[rank(card)] = traps[rank(card)] || { set: 0, used: 0, cancelled: 0 };
        t[what]++;
    };
    /** Run `then` after each call of a game method that worked */
    const after = (method, worked, then) => {
        const real = game[method].bind(game);
        game[method] = (...args) => {
            const result = real(...args);
            if (worked(result)) then(args, result);
            return result;
        };
    };
    const owner = isBot => (isBot ? game.bot : game.player);
    after('playMonsterCard', r => r, ([, , isBot]) => count(owner(isBot), 'normal monster'));
    after('playBigMonster', r => r, ([, , , isBot]) => count(owner(isBot), 'big monster'));
    after('createFusion', r => r.success, ([, , , isBot]) => count(owner(isBot), 'fusion'));
    after('playJoker', r => r, ([, isBot]) => count(owner(isBot), 'Joker'));
    after('playTrapCard', r => r, ([card, , isBot]) => { count(owner(isBot), 'trap set'); trap(card, 'set'); });
    after('springTrap', r => r, ([player, card]) => { count(player, 'trap used'); trap(card, 'used'); });
    // An empty hand draws 5 cards instead of 1; a Joker nobody plays keeps a hand from ever being empty
    const draw = game.handleDrawPhase.bind(game);
    game.handleDrawPhase = () => {
        const { hand } = game.currentPlayer;
        if (hand.length === 0) count(game.currentPlayer, '5-card draw');
        if (hand.length === 1 && rank(hand[0]) === 'JOKER') count(game.currentPlayer, 'only a Joker left');
        return draw();
    };
    after('handleDeckReshuffle', () => true, () => { reshuffles++; });
    const chain = game.activateTrapChain.bind(game);
    game.activateTrapChain = async (player, card, ...rest) => {
        const result = await chain(player, card, ...rest);
        if (result.activated && !result.effective) trap(card, 'cancelled');
        return result;
    };

    return (tally, finished) => {
        tally.games++;
        tally.turns += game.turnCounter;
        tally.reshuffles += reshuffles;
        for (const [value, t] of Object.entries(traps)) for (const what of Object.keys(t)) tally.traps[value][what] += t[what];
        for (const side of ['first', 'second']) {
            for (const [action, n] of Object.entries(times[side])) tally.used[action].times += n;
        }
        if (!finished) {
            tally.unfinished++;
            return;
        }
        tally.lengths[game.turnCounter] = (tally.lengths[game.turnCounter] || 0) + 1;
        const second = game.getOpponent(game.firstPlayer);
        const firstPoints = game.firstPlayer.health > 0 ? 1 : second.health > 0 ? 0 : 0.5;
        if (firstPoints === 0.5) tally.draws++;
        tally.firstPoints += firstPoints;
        tally.seatPoints += game.firstPlayer === game.player ? firstPoints : 1 - firstPoints;
        for (const side of ['first', 'second']) {
            const points = side === 'first' ? firstPoints : 1 - firstPoints;
            for (const value of opening[side]) {
                tally.opening[value].sides++;
                tally.opening[value].points += points;
            }
            for (const action of Object.keys(times[side])) {
                tally.used[action].sides++;
                tally.used[action].points += points;
            }
        }
    };
}

module.exports = { VALUES, ACTIONS, emptyTally, addTally, watchMatch };
