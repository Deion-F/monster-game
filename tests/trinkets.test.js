/**
 * Own decks and trinkets: what each trinket does, and that it does it for its owner only.
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { createMatch } = require('./helpers/match');

const wear = (you, bot = [], more = {}) => createMatch({ trinkets: { you, bot }, ...more });
const strength = (m, card) => m.read('calculateMonsterStrength')(card);

/** You attack on your turn from a space: your `mine` (or what stands there) against the bot's `theirs` (or its health) */
async function attack(m, mine, theirs, space = 0) {
    if (mine) m.field(m.you, space, mine);
    const target = theirs ? m.field(m.bot, space, theirs) : null;
    m.turn(m.you, 'Battle');
    return { target, result: await m.game.processAttack(space, theirs ? space : null) };
}

describe('own decks', () => {
    test('each side draws from and discards to its own deck', () => {
        const m = wear([]);
        const [card] = m.hand(m.you, '3♥');
        m.you.discardDownToLimit([card], m.you.deck);
        assert.notEqual(m.you.deck, m.bot.deck);
        assert.equal(m.you.deck.discardPile.length, 1);
        assert.equal(m.bot.deck.discardPile.length, 0);
    });

    test('without decks of their own both sides share one, with no trinkets', () => {
        const m = createMatch();
        assert.equal(m.you.deck, m.bot.deck);
        assert.deepEqual([...m.you.trinkets], []);
    });

    test('a run\'s match has the health, name and hand its sides say', () => {
        const m = wear(['bandage', 'pocket'], [], { keepHands: true });
        assert.equal(m.you.health, 46);
        assert.equal(m.you.hand.length, 6);
        assert.equal(m.bot.health, 40);
        assert.equal(m.bot.hand.length, 5);
    });

    test('late in the match each turn costs its player more health, but not with one shared deck', () => {
        const late = (m, turn) => {
            m.game.turnCounter = turn;
            m.game.currentPlayer = m.you;
            m.game.tire();
            return m.you.health;
        };
        assert.equal(late(wear([]), 30), 40);
        assert.equal(late(wear([]), 31), 39);
        assert.equal(late(wear([]), 36), 37);
        assert.equal(late(createMatch(), 90), 40);
        const last = wear([]);
        last.you.health = 1;
        last.game.turnCounter = 33;
        last.game.currentPlayer = last.you;
        last.game.startTurn();
        assert.equal(last.game.gameOver, true);
    });
});

describe('trinkets that add strength', () => {
    test('a charm strengthens its suit, for its owner only', () => {
        const m = wear(['ember']);
        assert.equal(strength(m, m.field(m.you, 0, '5♥')), 6);
        assert.equal(strength(m, m.field(m.you, 1, '5♠')), 5);
        assert.equal(strength(m, m.field(m.bot, 0, '5♥')), 5);
    });

    test('small monsters count for more, and a fusion keeps what both parts bring', () => {
        const m = wear(['runts', 'strain']);
        assert.equal(strength(m, m.field(m.you, 0, '4♥')), 6);
        assert.equal(strength(m, m.fusion(m.you, 1, '4♦', '3♦')), 13); // 6 + 5, and 2 for one suit
        assert.equal(strength(m, m.fusion(m.you, 2, '6♦', '3♣')), 11); // 6 + 5
    });

    test('Pack call works while the field is full', () => {
        const m = wear(['pack']);
        const first = m.field(m.you, 0, '5♥');
        m.field(m.you, 1, '6♥');
        assert.equal(strength(m, first), 5);
        m.field(m.you, 2, '7♥');
        assert.equal(strength(m, first), 7);
    });

    test('War drum is for the first attack of the turn', async () => {
        const m = wear(['drum']);
        const { result } = await attack(m, '5♥', '6♣');
        assert.equal(result.defenderDestroyed, true);
        const again = await attack(m, '5♠', '6♦', 1);
        assert.equal(again.result.defenderDestroyed, false);
    });

    test('Stone skin is for defending', async () => {
        const m = wear([], ['skin']);
        const { target, result } = await attack(m, '5♥', '5♣');
        assert.equal(result.attackerDestroyed, true);
        assert.equal(result.defenderDestroyed, false);
        assert.equal(strength(m, target), 5);
    });

    test('Long fang adds to direct attacks, Thorn collar to failed ones', async () => {
        const fang = wear(['fang']);
        await attack(fang, '5♥');
        assert.equal(fang.bot.health, 33);
        const thorns = wear([], ['thorns']);
        await attack(thorns, '5♥', '7♣');
        assert.equal(thorns.you.health, 35);
    });
});

describe('trinkets that do something', () => {
    test('Old altar takes one off what a big monster needs', () => {
        for (const [worn, goes] of [[['altar'], true], [[], false]]) {
            const m = wear(worn);
            const [big, three, four] = m.hand(m.you, '8♥', '3♦', '4♦');
            m.turn(m.you, 'Setup');
            assert.equal(m.game.playBigMonster(big, 0, [three, four]), goes);
        }
    });

    test('Marrow bone draws two cards for each big monster, and the summon then stands', () => {
        const m = wear(['marrow']);
        const [big, three, five] = m.hand(m.you, '8♥', '3♦', '5♦');
        m.turn(m.you, 'Setup');
        m.game.playBigMonster(big, 0, [three, five]);
        assert.equal(m.you.hand.length, 2);
        assert.equal(m.game.canUndo(), false);
    });

    test('Binding thread pays for one fusion, the second still needs a card', () => {
        const m = wear(['thread']);
        m.turn(m.you, 'End');
        const first = m.fusion(m.you, 0, '5♥', '3♥');
        const second = m.fusion(m.you, 1, '6♥', '2♥');
        m.game.handleFusionUpkeep([], false, [0, 1]);
        assert.equal(m.you.monsterSpaces[0].card, first);
        assert.notEqual(m.you.monsterSpaces[1].card, second);
    });

    test('Twin seeds fuses equals', () => {
        for (const [worn, goes] of [[['twins'], true], [[], false]]) {
            const m = wear(worn);
            const target = m.field(m.you, 0, '4♥');
            const [four] = m.hand(m.you, '4♦');
            m.turn(m.you, 'Setup');
            m.game.createFusion(four, target, 0);
            assert.equal(m.you.monsterSpaces[0].card.isFusion, goes);
        }
    });

    test('Regrowth brings back the weaker part of a destroyed fusion', async () => {
        const m = wear(['regrowth']);
        m.fusion(m.you, 0, '5♥', '3♥');
        await attack(m, null, '10♣');
        assert.deepEqual(m.you.hand.map(c => c.value), ['3']);
        assert.ok(!m.you.deck.discardPile.some(c => c.value === '3'));
    });

    test('Hair trigger arms the first trap set in a turn, not the second', () => {
        const m = wear(['trigger']);
        const [jack, king] = m.hand(m.you, 'J♥', 'K♥');
        m.turn(m.you, 'Setup');
        m.game.playTrapCard(jack, 0);
        m.game.playTrapCard(king, 1);
        assert.equal(jack.active, true);
        assert.equal(king.active, false);
    });

    test('Hot streak and Warm nest draw once a turn', async () => {
        const m = wear(['streak'], ['nest']);
        const draw = () => [m.you.hand.length, m.bot.hand.length];
        await attack(m, '7♥', '4♣');
        assert.deepEqual(draw(), [1, 1]);
        await attack(m, '7♦', '3♣', 1);
        assert.deepEqual(draw(), [1, 1]);
    });

    test('a used trap hurts with Barbed hook and draws with Salvage net', async () => {
        const m = wear([], ['barb', 'salvage'], { answers: { botTrap: (context, traps) => ({ trap: traps[0], target: null }) } });
        m.armed(m.bot, 0, 'K♠');
        await attack(m, '6♥', '2♣');
        assert.equal(m.you.health, 38);
        assert.equal(m.bot.hand.length, 1);
    });

    test('Double net allows two traps of a type in a turn', () => {
        for (const [worn, left] of [[['double'], 1], [[], 0]]) {
            const m = wear(worn);
            const first = m.armed(m.you, 0, 'K♠');
            m.armed(m.you, 1, 'K♥');
            m.you.activateTrap(first, m.you.deck);
            assert.equal(m.you.usedTrapTypes.has('K') ? 0 : 1, left);
        }
    });

    test('Healing spring heals after a turn without an attack, never past full health', async () => {
        const m = wear(['spring']);
        m.you.health = 39;
        m.turn(m.you, 'End');
        m.game.endTurn();
        assert.equal(m.you.health, 40);
        m.you.health = 30;
        m.turn(m.you, 'Battle');
        await attack(m, '3♥');
        m.game.currentPhase = 'End';
        m.game.endTurn();
        assert.equal(m.you.health, 30);
    });

    test('Heavy tread hurts more when a big monster wins', async () => {
        const m = wear(['tread']);
        await attack(m, '9♥', '5♣');
        assert.equal(m.bot.health, 32);
    });
});
