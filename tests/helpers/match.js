/**
 * Set up a match for the rule tests: the real game code with a stubbed UI, no browser and no waiting.
 *
 * Timers are held in a queue instead of running, so the bot never moves on its own and a test decides
 * when time passes (runTimers). Prompts are answered by the functions passed as `answers`:
 *   trap(context)              -> { trap, target } or null
 *   queen(trap, queens, chain) -> a Queen or null
 * With `trinkets: { you: [...], bot: [...] }` each side plays its own full deck with those trinkets, as in a run.
 * For the bot's side, pass `botTrap` and `botQueen`; it lets everything through by default.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', '..');
const GAME_FILES = ['constants', 'utils', 'trinkets', 'enemies', 'run', 'card', 'deck', 'player', 'board', 'bot', 'game'];

function seededRandom(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function createMatch({ answers = {}, seed = 1, keepHands = false, trinkets = null } = {}) {
    const timers = [];
    const log = [];
    const prompts = [];
    const sandbox = {
        console,
        Math: Object.create(Math),
        setTimeout: fn => { timers.push(fn); return timers.length; },
        clearTimeout: () => {},
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
        harness: { log, prompts, answers }
    };
    sandbox.Math.random = seededRandom(seed);
    sandbox.window = sandbox;
    vm.createContext(sandbox);

    // Every UI call does nothing, except the ones that ask a person to choose
    vm.runInContext(`
    class UI {
        constructor(game) {
            this.game = game;
            return new Proxy(this, { get: (target, prop) => (prop in target ? target[prop] : () => undefined) });
        }
        addLogMessage(message) { harness.log.push(message); }
        async promptTrapResponse(context) { return harness.answers.trap ? harness.answers.trap(context) : null; }
        async promptCancelTrap(trap, queens, chain) { return harness.answers.queen ? harness.answers.queen(trap, queens, chain) : null; }
        showFusionUpkeepDialog(count) { harness.prompts.push({ kind: 'upkeep', count }); }
        showDiscardDialog(excess) { harness.prompts.push({ kind: 'discard', excess }); }
        showGameOverDialog(winner) { harness.prompts.push({ kind: 'game-over', winner }); }
    }`, sandbox);
    for (const file of GAME_FILES) {
        vm.runInContext(fs.readFileSync(path.join(root, 'js', `${file}.js`), 'utf8'), sandbox, { filename: `${file}.js` });
    }

    const read = code => vm.runInContext(code, sandbox);
    const game = read('window.game = new Game()');
    if (trinkets) {
        const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A', 'J', 'Q', 'K'];
        const kit = worn => ({ health: 40, trinkets: worn || [],
            cards: ['hearts', 'diamonds', 'clubs', 'spades'].flatMap(suit => values.flatMap(value => [{ suit, value }, { suit, value }])) });
        game.setupMatch('You', 'medium', { mode: 'bot', sides: { player: kit(trinkets.you), bot: kit(trinkets.bot) } });
    }
    game.botPlayer.chooseDefensiveTrap = async (context, traps) => (answers.botTrap ? answers.botTrap(context, traps) : null);
    game.botPlayer.chooseQueenCancel = (trap, queens, chain) => (answers.botQueen ? answers.botQueen(trap, queens, chain) : null);

    // Tests place the cards they need, so both hands start empty unless asked otherwise
    if (!keepHands) {
        [game.player, game.bot].forEach(p => {
            p.deck.cards.push(...p.hand);
            p.hand = [];
        });
    }

    /** Take a card out of the deck (of a player, when each has their own), e.g. take('7♣'). Joker: take('JOKER') */
    function take(name, { deck } = game.player) {
        const suits = { '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs', '♠': 'spades' };
        const suit = suits[name.slice(-1)] || 'joker';
        const value = suits[name.slice(-1)] ? name.slice(0, -1) : 'JOKER';
        const at = deck.cards.findIndex(c => c.suit === suit && c.value === value);
        if (at === -1) throw new Error(`${name} is not in the deck`);
        return deck.cards.splice(at, 1)[0];
    }

    return {
        game,
        you: game.player,
        bot: game.bot,
        log,
        prompts,
        take,
        read,
        /** Put cards in a hand; returns them */
        hand(player, ...names) {
            const cards = names.map(name => take(name, player));
            player.addCardsToHand(cards);
            return cards;
        },
        /** Put a monster on the field; returns it */
        field(player, space, name) {
            const card = take(name, player);
            card.flipFaceUp();
            player.monsterSpaces[space].card = card;
            return card;
        },
        /** Set a trap that is already armed; returns it */
        armed(player, space, name) {
            const card = take(name, player);
            card.active = true;
            player.trapSpaces[space].card = card;
            return card;
        },
        /** Fuse two cards straight onto the field; returns the fusion */
        fusion(player, space, name1, name2) {
            this.hand(player, name1, name2);
            const [a, b] = player.hand.splice(-2);
            const fusion = read('Card').createFusion(a, b);
            player.monsterSpaces[space].card = fusion;
            return fusion;
        },
        /** Make it `player`'s turn, in the given phase, on a turn when attacks are allowed */
        turn(player, phase) {
            game.currentPlayer = player;
            game.currentPhase = phase;
            if (game.turnCounter === 1) game.turnCounter = player === game.firstPlayer ? 3 : 2;
        },
        /** Let the waiting timers run */
        runTimers() {
            timers.splice(0).forEach(fn => fn());
        },
        /** Every card in the match, wherever it is; a fusion counts as its two cards */
        allCards() {
            const parts = c => (c.isFusion ? c.fusionCards : [c]);
            const spaces = p => [...p.monsterSpaces, ...p.trapSpaces].filter(s => s.card).flatMap(s => parts(s.card));
            return [...game.deck.cards, ...game.deck.discardPile,
                ...game.player.hand, ...game.bot.hand, ...spaces(game.player), ...spaces(game.bot)];
        }
    };
}

module.exports = { createMatch, root };
