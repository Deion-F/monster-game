/** Taking back cards placed this Setup phase */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createMatch } = require('./helpers/match');
const { openPage, skip } = require('./helpers/screen');

/** Everything a step back has to restore, as text */
const state = ({ game, you }) => JSON.stringify({
    hand: you.hand, field: you.monsterSpaces, traps: you.trapSpaces, discard: game.deck.discardPile
});

test('undo takes back each card in turn: monster, trap, big monster with its sacrifices, fusion', () => {
    const m = createMatch();
    const [four, king, nine, six, five, three] = m.hand(m.you, '4♣', 'K♦', '9♠', '6♥', '5♥', '3♦');
    m.turn(m.you, 'Setup');
    const states = [state(m)];
    const step = done => { assert.ok(done); states.push(state(m)); };
    step(m.game.playMonsterCard(four, 0));
    step(m.game.playTrapCard(king, 0));
    step(m.game.playBigMonster(nine, 1, [six, three]));
    step(m.game.createFusion(four, five, 0).success);
    assert.equal(m.game.deck.discardPile.length, 2);

    states.pop();
    while (states.length) {
        assert.equal(m.game.undoSetup(), true);
        assert.equal(state(m), states.pop());
    }
    assert.equal(m.game.undoSetup(), false, 'nothing left to take back');
    assert.equal(m.allCards().length, 54);
    assert.ok(m.log.includes('Player takes back the fusion with STR 9'));
    assert.ok(m.log.includes('Player takes back a trap'), 'the log names no trap');
});

test('a card taken back can be placed again', () => {
    const m = createMatch();
    const [king] = m.hand(m.you, 'K♦');
    m.turn(m.you, 'Setup');
    m.game.playTrapCard(king, 0);
    m.game.undoSetup();
    assert.equal(king.faceUp, true);
    assert.equal(m.game.playTrapCard(king, 2), true);
    assert.equal(king.faceUp, false);
    assert.equal(king.active, false);
});

test('ending Setup keeps the cards on the field', () => {
    const m = createMatch();
    const [four] = m.hand(m.you, '4♣');
    m.turn(m.you, 'Setup');
    m.game.playMonsterCard(four, 0);
    m.game.endCurrentPhase();
    assert.equal(m.game.currentPhase, 'Battle');
    assert.equal(m.game.canUndo(), false);
    assert.equal(m.game.undoSetup(), false);
    assert.equal(m.you.monsterSpaces[0].card, four);
});

test('a Joker, and what was placed before it, can’t be taken back; cards after it can', () => {
    const m = createMatch();
    const [four, joker] = m.hand(m.you, '4♣', 'JOKER');
    m.turn(m.you, 'Setup');
    m.game.playMonsterCard(four, 0);
    m.game.playJoker(joker);
    assert.equal(m.game.canUndo(), false);
    const [seven] = m.hand(m.you, '7♦');
    m.game.playMonsterCard(seven, 0);
    assert.equal(m.game.undoSetup(), true);
    assert.equal(m.game.canUndo(), false);
});

test('you can’t take back the bot’s cards', () => {
    const m = createMatch();
    const [four] = m.hand(m.bot, '4♣');
    m.turn(m.bot, 'Setup');
    m.game.playMonsterCard(four, 0, true);
    assert.equal(m.game.canUndo(), false);
    m.turn(m.you, 'Setup');
    m.game.setupSteps = [];
    assert.equal(m.game.canUndo(), false);
});

test('the Undo button follows what can be taken back', { skip }, async () => {
    const page = openPage();
    page.click('#start-game');
    const { game } = page.window;
    await page.until(() => game.currentPhase === 'Setup', 'Setup');
    const button = page.$('#undo-btn');
    assert.equal(button.disabled, true);
    const card = game.deck.cards.find(c => c.value === '4');
    game.deck.cards.splice(game.deck.cards.indexOf(card), 1);
    game.player.addCardsToHand([card]);
    game.ui.updateGameState();
    page.click(`#player-hand .card[data-card-id="${card.id}"]`);
    page.click('#player-monster-1');
    assert.equal(game.player.monsterSpaces[1].card, card);
    assert.equal(button.disabled, false);
    page.click(button);
    assert.equal(button.disabled, true);
    assert.equal(page.$('#player-monster-1 .card'), null);
    assert.ok(page.$(`#player-hand .card[data-card-id="${card.id}"]`));
    assert.deepEqual(page.errors, []);
    page.close();
});
