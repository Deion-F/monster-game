/** What a phone has to paint again when something happens: only what changed (issue 16). How it feels needs a real phone. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, skip } = require('./helpers/screen');

const PHONE = { width: 390, height: 844, touch: true };

/** A stopped match on a phone, with a few cards on both sides */
async function openBoard() {
    const page = openPage(PHONE);
    page.click('#start-game');
    const { game } = page.window;
    await page.until(() => game.currentPhase === 'Setup' && game.currentPlayer, 'the first Setup');
    game.bot.performTurn = async () => {};
    game.currentPlayer = game.player;
    game.turnCounter = 3;
    const Card = page.read('Card');
    const put = (player, kind, index, suit, value) => {
        const card = new Card(suit, value);
        card.active = true;
        if (kind === 'monster') card.flipFaceUp();
        player[`${kind}Spaces`][index].card = card;
        return card;
    };
    [game.player, game.bot].forEach(p => [...p.monsterSpaces, ...p.trapSpaces].forEach(s => { s.card = null; }));
    put(game.player, 'monster', 0, 'spades', '9');
    put(game.player, 'monster', 1, 'hearts', '4');
    put(game.player, 'trap', 0, 'diamonds', 'K');
    put(game.bot, 'monster', 0, 'clubs', '7');
    put(game.bot, 'trap', 2, 'clubs', 'J');
    game.ui.updateGameState();
    const shown = () => ['player-monster-0', 'player-monster-1', 'player-trap-0', 'bot-monster-0', 'bot-trap-2']
        .map(id => page.$(`#${id} .card`));
    return { page, game, put, shown };
}

test('a card stays the same element until its face changes', { skip }, async () => {
    const { page, game, put, shown } = await openBoard();
    const inPiles = () => page.$$('#deck-stack > *, #discard-stack > *, #joker-stack > *');
    const before = shown();
    const piles = inPiles();
    game.ui.updateGameState();
    shown().forEach((el, i) => assert.equal(el, before[i]));
    inPiles().forEach((el, i) => assert.equal(el, piles[i]));

    // Its marks still follow the game
    const nine = game.player.monsterSpaces[0].card;
    game.currentPhase = 'Battle';
    game.ui.updateGameState();
    assert.equal(shown()[0], before[0]);
    assert.ok(before[0].classList.contains('can-attack'));
    nine.attackedThisTurn = true;
    game.ui.updateGameState();
    assert.ok(before[0].classList.contains('attacked') && !before[0].classList.contains('can-attack'));
    nine.attackedThisTurn = false;
    game.ui.updateGameState();
    assert.ok(!before[0].classList.contains('attacked'));

    // A King halves one, one leaves, another takes a slot, and the bot's trap is not armed any more
    nine.kingWeakened = 1;
    game.player.monsterSpaces[1].card = null;
    const three = put(game.bot, 'monster', 0, 'diamonds', '3');
    game.bot.trapSpaces[2].card.active = false;
    game.ui.updateGameState();
    const after = shown();
    assert.notEqual(after[0], before[0]);
    assert.ok(after[0].classList.contains('weakened'));
    assert.equal(after[0].querySelector('.monster-strength').textContent, String(page.read('applyKingEffect(9)')));
    assert.equal(after[1], null);
    assert.equal(after[2], before[2]);
    assert.equal(after[3].dataset.cardId, three.id);
    assert.equal(after[4].querySelector('.trap-face-label').textContent, 'Set');
    assert.ok(page.$$('.board-panel .monster-space, .board-panel .trap-space').every(space => space.children.length <= 1));
    assert.deepEqual(page.errors, []);
    page.close();
});

test('a card that stayed sends one click to its slot', { skip }, async () => {
    const { page, game, shown } = await openBoard();
    game.ui.updateGameState();
    game.ui.updateGameState();
    let clicks = 0;
    page.$('#player-monster-0').addEventListener('click', () => { clicks++; });
    page.click(shown()[0]);
    assert.equal(clicks, 1);
    page.close();
});

test('an arrow is only as large as it has to be, and points at the same places', { skip }, () => {
    const page = openPage(PHONE);
    const Fx = page.read('Fx');
    const box = (left, top) => ({ getBoundingClientRect: () => ({ left, top, width: 80, height: 110 }) });
    for (const kind of ['arrow', 'curvedArrow']) {
        const svg = Fx[kind](box(20, 400), box(280, 180), 'redirect');
        const [x, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
        assert.equal(svg.style.left, `${x}px`, 'its points stay in window coordinates');
        assert.equal(svg.style.top, `${y}px`);
        assert.equal(Number(svg.getAttribute('width')), w);
        assert.equal(Number(svg.getAttribute('height')), h);
        assert.ok(w * h < PHONE.width * PHONE.height / 2, `${kind} is ${w} by ${h}`);
        svg.querySelector('polygon').getAttribute('points').split(' ').forEach(point => {
            const [px, py] = point.split(',').map(Number);
            assert.ok(px > x && px < x + w && py > y && py < y + h, 'the head is inside');
        });
    }
    page.close();
});

test('ground is only masked where two lands meet', { skip }, () => {
    const page = openPage();
    const Field = page.read('Field');
    const land = { lane: 1, suits: ['clubs'], power: 'middle' };
    assert.ok(!Field.svg({ ...land, from: 0, to: 3 }).includes('mask'));
    assert.ok(Field.svg({ ...land, from: 0, to: 1.5 }).includes('mask="url(#m)"'));
    page.close();
});

test('the pulse on a target does not paint its card on every frame', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'css/styles.css'), 'utf8');
    assert.ok(css.includes('animation: pulse-target 1.2s steps('));
});
