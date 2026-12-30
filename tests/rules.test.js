/**
 * The rulebook in README.md ("Game Rules"), one section at a time, checked against the game code.
 * Run every test with: node --test
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { createMatch } = require('./helpers/match');

const strengthOf = (m, card) => m.read('calculateMonsterStrength')(card);

describe('Setup', () => {
    test('both players start at 40 health with 5 cards from one 54-card deck', () => {
        const m = createMatch({ keepHands: true });
        assert.equal(m.you.health, 40);
        assert.equal(m.bot.health, 40);
        assert.equal(m.you.hand.length, 5);
        assert.equal(m.bot.hand.length, 5);
        assert.equal(m.game.deck.getDeckCount(), 44);
        assert.equal(m.allCards().length, 54);
        assert.equal(m.allCards().filter(c => c.value === 'JOKER').length, 2);
    });

    test('the first draw brings the hand to 6', () => {
        const m = createMatch({ keepHands: true });
        m.game.startTurn();
        assert.equal(m.you.hand.length, 6);
        assert.equal(m.game.currentPhase, 'Setup');
    });
});

describe('Draw phase', () => {
    test('an empty hand draws 5', () => {
        const m = createMatch();
        m.game.startTurn();
        assert.equal(m.you.hand.length, 5);
    });

    test('over 10 cards, the player picks what to discard before the turn goes on', () => {
        const m = createMatch();
        m.hand(m.you, '2♥', '3♥', '4♥', '5♥', '6♥', '7♥', '8♥', '9♥', '10♥', 'J♥');
        m.game.startTurn();
        assert.equal(m.you.hand.length, 11);
        assert.equal(m.prompts.at(-1).kind, 'discard');
        assert.equal(m.game.currentPhase, 'Draw');

        assert.equal(m.game.discardExcessCards([]), false, 'too few cards is refused');
        assert.equal(m.game.discardExcessCards([m.you.hand[0]]), true);
        assert.equal(m.you.hand.length, 10);
        assert.equal(m.game.currentPhase, 'Setup');
        assert.equal(m.game.deck.getDiscardCount(), 1);
    });

    test('an empty deck is rebuilt from the discard pile, with no damage', () => {
        const m = createMatch();
        m.hand(m.you, '2♥');
        m.game.deck.discardMultiple(m.game.deck.cards.splice(0));
        m.game.startTurn();
        assert.equal(m.you.hand.length, 2);
        assert.equal(m.game.deck.getDiscardCount(), 0);
        assert.equal(m.game.deck.getDeckCount(), 52);
        assert.equal(m.you.health, 40);
        assert.equal(m.bot.health, 40);
    });
});

describe('Summoning', () => {
    test('2 to 7 are played straight to the field, one per space', () => {
        const m = createMatch();
        const [seven, two] = m.hand(m.you, '7♣', '2♣');
        m.turn(m.you, 'Setup');
        assert.equal(m.game.playMonsterCard(seven, 0), true);
        assert.equal(m.game.playMonsterCard(two, 0), false, 'the space is taken');
        assert.equal(m.game.playMonsterCard(two, 1), true);
    });

    test('nothing can be played outside your own Setup phase', () => {
        const m = createMatch();
        const [seven, king] = m.hand(m.you, '7♣', 'K♣');
        m.turn(m.you, 'Battle');
        assert.equal(m.game.playMonsterCard(seven, 0), false);
        m.turn(m.bot, 'Setup');
        assert.equal(m.game.playMonsterCard(seven, 0), false);
        assert.equal(m.game.playTrapCard(king, 0), false);
    });

    test('8 to 10 need monsters worth at least their value; overpaying is allowed', () => {
        const m = createMatch();
        const [nine, four, three, six] = m.hand(m.you, '9♠', '4♣', '3♣', '6♣');
        m.turn(m.you, 'Setup');
        assert.equal(m.game.playMonsterCard(nine, 0), false, 'never without sacrifices');
        assert.equal(m.game.playBigMonster(nine, 0, [four, three]), false, '7 does not pay for a 9');
        assert.equal(m.game.playBigMonster(nine, 0, [four, six]), true);
        assert.equal(m.you.monsterSpaces[0].card, nine);
        assert.equal(m.game.deck.getDiscardCount(), 2);
        assert.equal(m.you.hand.length, 1);
    });

    test('only monsters can be sacrificed, and never the summoned card itself', () => {
        const m = createMatch();
        const [eight, king] = m.hand(m.you, '8♠', 'K♣');
        m.turn(m.you, 'Setup');
        assert.equal(m.game.playBigMonster(eight, 0, [king]), false);
        assert.equal(m.game.playBigMonster(eight, 0, [eight]), false);
    });

    test('a fusion pays its full strength', () => {
        const m = createMatch();
        const fusion = m.fusion(m.you, 0, '6♥', '4♥');
        const [ten] = m.hand(m.you, '10♠');
        m.turn(m.you, 'Setup');
        assert.equal(m.game.playBigMonster(ten, 0, [fusion]), true);
        assert.equal(m.game.deck.getDiscardCount(), 2, 'both cards of the fusion are discarded');
    });

    test('with a full field, one of the sacrifices must come from it', () => {
        const m = createMatch();
        const [eight, seven, six] = m.hand(m.you, '8♠', '7♥', '6♥');
        const two = m.field(m.you, 0, '2♥');
        m.field(m.you, 1, '3♥');
        m.field(m.you, 2, '4♥');
        m.turn(m.you, 'Setup');
        assert.equal(m.game.playBigMonster(eight, null, [seven, six]), false);
        assert.equal(m.game.playBigMonster(eight, null, [seven, two]), true);
        assert.equal(m.you.monsterSpaces[0].card, eight);
    });
});

describe('Fusions', () => {
    test('a field monster fuses with a lower monster from hand; strength is the sum', () => {
        const m = createMatch();
        const seven = m.field(m.you, 0, '7♣');
        const [two] = m.hand(m.you, '2♦');
        m.turn(m.you, 'Setup');
        const result = m.game.createFusion(seven, two, 0);
        assert.equal(result.success, true);
        assert.equal(strengthOf(m, m.you.monsterSpaces[0].card), 9);
        assert.equal(m.you.hand.length, 0);
    });

    test('equal values, two hand cards and an existing fusion are refused', () => {
        const m = createMatch();
        const five = m.field(m.you, 0, '5♣');
        const fusion = m.fusion(m.you, 1, '7♥', '2♥');
        const [otherFive, three, four] = m.hand(m.you, '5♦', '3♦', '4♦');
        m.turn(m.you, 'Setup');
        assert.equal(m.game.createFusion(five, otherFive, 0).success, false);
        assert.equal(m.game.createFusion(four, three, 2).success, false);
        assert.equal(m.game.createFusion(fusion, three, 1).success, false);
    });

    test('upkeep: one monster card from hand or field keeps one fusion', () => {
        const m = createMatch();
        const fusion = m.fusion(m.you, 0, '7♥', '2♥');
        const [three] = m.hand(m.you, '3♦');
        m.turn(m.you, 'Battle');
        m.game.endCurrentPhase();
        assert.equal(m.prompts.at(-1).kind, 'upkeep');
        assert.equal(m.prompts.at(-1).count, 1);
        m.game.handleFusionUpkeep([three]);
        assert.equal(m.you.monsterSpaces[0].card, fusion);
        assert.equal(m.you.hand.length, 0);
    });

    test('upkeep: a trap or another fusion does not pay', () => {
        const m = createMatch();
        m.fusion(m.you, 0, '7♥', '2♥');
        const [king] = m.hand(m.you, 'K♦');
        m.turn(m.you, 'End');
        m.game.handleFusionUpkeep([king]);
        assert.equal(m.you.monsterSpaces[0].card.isFusion, false);
        assert.equal(m.you.hand.length, 1);
    });

    test('an unpaid fusion breaks: the stronger card stays, the weaker is discarded', () => {
        const m = createMatch();
        m.fusion(m.you, 0, '7♥', '2♥');
        m.turn(m.you, 'End');
        m.game.handleFusionUpkeep([]);
        assert.equal(m.you.monsterSpaces[0].card.value, '7');
        assert.equal(m.game.deck.discardPile.map(c => c.value).join(), '2');
    });

    test('with two fusions and one payment, the player says which one to keep', () => {
        const m = createMatch();
        const small = m.fusion(m.you, 0, '4♥', '2♥');
        m.fusion(m.you, 1, '7♥', '6♥');
        const [three] = m.hand(m.you, '3♦');
        m.turn(m.you, 'End');
        m.game.handleFusionUpkeep([three], false, [0]);
        assert.equal(m.you.monsterSpaces[0].card, small);
        assert.equal(m.you.monsterSpaces[1].card.isFusion, false);
    });
});

describe('Combat', () => {
    test('the weaker monster is destroyed and its controller takes the difference', async () => {
        const m = createMatch();
        m.field(m.you, 0, '10♠');
        m.field(m.bot, 0, '2♥');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, 0);
        assert.equal(m.bot.monsterSpaces[0].card, null);
        assert.equal(m.bot.health, 32);
        assert.equal(m.you.health, 40);
    });

    test('attacking a stronger monster costs the attacker', async () => {
        const m = createMatch();
        m.field(m.you, 0, '3♠');
        m.field(m.bot, 0, '7♥');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, 0);
        assert.equal(m.you.monsterSpaces[0].card, null);
        assert.equal(m.you.health, 36);
    });

    test('equal strength destroys both, with no damage', async () => {
        const m = createMatch();
        m.field(m.you, 0, '6♠');
        m.field(m.bot, 0, '6♥');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, 0);
        assert.equal(m.you.monsterSpaces[0].card, null);
        assert.equal(m.bot.monsterSpaces[0].card, null);
        assert.equal(m.you.health + m.bot.health, 80);
    });

    test('a direct attack needs an empty monster row and deals full strength', async () => {
        const m = createMatch();
        m.field(m.you, 0, '7♠');
        m.field(m.you, 1, '5♠');
        m.field(m.bot, 0, '3♥');
        m.turn(m.you, 'Battle');
        assert.equal((await m.game.processAttack(0, null)).success, false);
        await m.game.processAttack(0, 0);
        await m.game.processAttack(1, null);
        assert.equal(m.bot.health, 40 - 4 - 5);
    });

    test('a monster can attack on the turn it is summoned, but only once', async () => {
        const m = createMatch();
        const [seven] = m.hand(m.you, '7♠');
        m.turn(m.you, 'Setup');
        m.game.playMonsterCard(seven, 0);
        m.game.endCurrentPhase();
        assert.equal((await m.game.processAttack(0, null)).success, true);
        assert.equal((await m.game.processAttack(0, null)).success, false);
        assert.equal(m.bot.health, 33);
    });

    test('the first player skips battle on turn 1; the second player can attack on turn 2', async () => {
        const m = createMatch();
        m.game.startTurn();
        m.game.endCurrentPhase();
        assert.equal(m.game.currentPhase, 'End');
        m.runTimers();
        assert.equal(m.game.turnCounter, 2);
        assert.equal(m.game.isAttackAllowedThisTurn(m.bot), true);
    });
});

describe('Traps', () => {
    const answerWith = (value, target) => context => {
        const trap = context.traps.find(t => t.value === value);
        return trap ? { trap, target: target && target(context) } : null;
    };

    test('a trap arms at the end of the turn it was set', () => {
        const m = createMatch();
        const [king] = m.hand(m.you, 'K♠');
        m.turn(m.you, 'Setup');
        m.game.playTrapCard(king, 0);
        assert.equal(king.faceUp, false);
        assert.equal(king.active, false);
        m.game.endCurrentPhase();
        m.game.endCurrentPhase();
        m.runTimers();
        assert.equal(king.active, true);
    });

    test('King halves the attacker, rounding up, until the end of battle', async () => {
        const m = createMatch({ answers: { botTrap: (c, traps) => ({ trap: traps[0] }) } });
        const nine = m.field(m.you, 0, '9♠');
        m.field(m.bot, 0, '2♥');
        m.armed(m.bot, 0, 'K♥');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, 0);
        assert.equal(m.bot.health, 37, '9 halves to 5, against a 2');
        assert.equal(nine.kingWeakened, 1);
        m.game.endCurrentPhase();
        assert.equal(nine.kingWeakened, false);
    });

    test('two Kings halve twice: 9, 5, 3', () => {
        const m = createMatch();
        assert.equal(m.read('applyKingHalvings')(9, 2), 3);
    });

    test('Ace ends the Battle phase before the attack lands', async () => {
        const m = createMatch({ answers: { botTrap: (c, traps) => ({ trap: traps[0] }) } });
        m.field(m.you, 0, '7♠');
        m.field(m.you, 1, '6♠');
        m.armed(m.bot, 0, 'A♠');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, null);
        assert.equal(m.bot.health, 40);
        assert.equal(m.game.currentPhase, 'End');
        assert.equal((await m.game.processAttack(1, null)).success, false);
    });

    test("Jack can turn the attack on the attacker's own monster", async () => {
        const m = createMatch({
            answers: { botTrap: (c, traps) => ({ trap: traps[0], target: { player: c.attacker, index: 1 } }) }
        });
        m.field(m.you, 0, '7♠');
        m.field(m.you, 1, '4♠');
        m.field(m.bot, 0, '2♥');
        m.armed(m.bot, 0, 'J♠');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, 0);
        assert.equal(m.you.monsterSpaces[1].card, null);
        assert.equal(m.you.health, 37);
        assert.equal(m.bot.monsterSpaces[0].card.value, '2');
    });

    test('Jack cannot be used with nowhere to send the attack', async () => {
        let asked = false;
        const m = createMatch({ answers: { botTrap: () => { asked = true; return null; } } });
        m.field(m.you, 0, '7♠');
        m.field(m.bot, 0, '2♥');
        m.armed(m.bot, 0, 'J♠');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, 0);
        assert.equal(asked, false);
    });

    test('Queen cancels the trap just played', async () => {
        const m = createMatch({ answers: {
            botTrap: (c, traps) => ({ trap: traps[0] }),
            queen: (trap, queens) => queens[0]
        } });
        m.field(m.you, 0, '7♠');
        m.armed(m.you, 0, 'Q♠');
        m.armed(m.bot, 0, 'A♠');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, null);
        assert.equal(m.bot.health, 33);
        assert.equal(m.game.deck.getDiscardCount(), 2);
    });

    test('a Queen can cancel a Queen, and the first trap goes through', async () => {
        const m = createMatch({ answers: {
            botTrap: (c, traps) => ({ trap: traps[0] }),
            queen: (trap, queens) => queens[0],
            botQueen: (trap, queens) => queens[0]
        } });
        m.field(m.you, 0, '7♠');
        m.armed(m.you, 0, 'Q♠');
        m.armed(m.bot, 0, 'A♠');
        m.armed(m.bot, 1, 'Q♥');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, null);
        assert.equal(m.bot.health, 40);
        assert.equal(m.game.deck.getDiscardCount(), 3);
    });

    test('one trap of each type per player per turn', async () => {
        const offered = [];
        const m = createMatch({ answers: { botTrap: (c, traps) => { offered.push(traps.length); return { trap: traps[0] }; } } });
        m.field(m.you, 0, '7♠');
        m.field(m.you, 1, '6♠');
        m.armed(m.bot, 0, 'K♠');
        m.armed(m.bot, 1, 'K♥');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, null);
        await m.game.processAttack(1, null);
        assert.equal(m.bot.health, 40 - 4 - 6, 'the second King has to wait for another turn');
        assert.equal(offered.length, 1);
        assert.equal(m.bot.trapSpaces[1].card.value, 'K');
    });

    test('traps can be used on your own turn when your attack is turned on you', async () => {
        const m = createMatch({ answers: {
            botTrap: (c, traps) => {
                const jack = traps.find(t => t.value === 'J');
                return jack ? { trap: jack, target: { player: c.attacker, index: 1 } } : null;
            },
            trap: answerWith('A')
        } });
        m.field(m.you, 0, '7♠');
        m.field(m.you, 1, '4♠');
        m.armed(m.you, 0, 'A♥');
        m.field(m.bot, 0, '2♥');
        m.armed(m.bot, 0, 'J♠');
        m.turn(m.you, 'Battle');
        await m.game.processAttack(0, 0);
        assert.equal(m.you.monsterSpaces[1].card.value, '4');
        assert.equal(m.you.health, 40);
        assert.equal(m.game.currentPhase, 'End');
    });
});

describe('Joker', () => {
    test('clears both fields and hands, deals 5 each, skips your battle and leaves the match', () => {
        const m = createMatch();
        const [joker] = m.hand(m.you, 'JOKER', '7♥', 'K♥');
        m.hand(m.bot, '3♥');
        m.fusion(m.you, 0, '6♥', '4♥');
        m.field(m.bot, 0, '5♥');
        m.armed(m.bot, 0, 'A♥');
        m.turn(m.you, 'Setup');
        assert.equal(m.game.playJoker(joker), true);
        assert.equal(m.you.hand.length, 5);
        assert.equal(m.bot.hand.length, 5);
        assert.equal(m.you.getMonsterCount() + m.bot.getMonsterCount(), 0);
        assert.equal(m.bot.trapSpaces[0].card, null);
        assert.equal(m.game.deck.getDiscardCount(), 0);
        assert.equal(m.allCards().length, 53);
        assert.equal(m.game.jokersPlayed, 1);
        m.game.endCurrentPhase();
        assert.equal(m.game.currentPhase, 'End');
    });

    test('Setup phase only', () => {
        const m = createMatch();
        const [joker] = m.hand(m.you, 'JOKER');
        m.turn(m.you, 'Battle');
        assert.equal(m.game.playJoker(joker), false);
    });
});

describe('End of the match', () => {
    test('0 health loses; both at 0 is a draw', () => {
        const lose = createMatch();
        lose.you.takeDamage(45);
        lose.game.checkForGameOver();
        assert.equal(lose.prompts.at(-1).winner, 'bot');
        assert.equal(lose.you.health, 0);

        const draw = createMatch();
        draw.you.takeDamage(40);
        draw.bot.takeDamage(40);
        draw.game.checkForGameOver();
        assert.equal(draw.prompts.at(-1).winner, 'draw');
    });
});
