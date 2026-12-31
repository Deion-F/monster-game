/** The phone layout: sheets for traps and sacrifices, and attacks by touch. Sizes need a real browser. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, skip } = require('./helpers/screen');
const { seeded, startMatch, pressSomething } = require('./helpers/two');

const PHONE = { width: 390, height: 844, touch: true };
const SUITS = { '♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs' };

/** Start against the bot and stop it, so a test can lay out the board */
async function openDuel(size = PHONE) {
    const page = openPage(size);
    page.click('#start-game');
    const { game } = page.window;
    await page.until(() => game.currentPhase === 'Setup' && game.currentPlayer, 'the first Setup');
    game.bot.performTurn = async () => {};
    game.currentPlayer = game.player;
    game.turnCounter = 3;
    [game.player, game.bot].forEach(p => {
        p.hand = [];
        p.monsterSpaces.forEach(s => { s.card = null; });
        p.trapSpaces.forEach(s => { s.card = null; });
    });
    const Card = page.read('Card');
    const card = text => new Card(SUITS[text.slice(-1)], text.slice(0, -1));
    const put = (player, kind, index, text, active = true) => {
        const c = card(text);
        c.active = active;
        player[`${kind}Spaces`][index].card = c;
        return c;
    };
    return { page, game, card, put };
}

const inHand = card => `#player-hand .card[data-card-id="${card.id}"]`;

test('the script and the styles agree on when the phone layout is on', () => {
    const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const query = /UI\.PHONE = '([^']+)'/.exec(read('js/ui.js'))[1];
    assert.ok(read('css/styles.css').includes(`@media ${query} {`));
});

test('sacrifices are picked in a sheet that adds up their value', { skip }, async () => {
    const { page, game, card, put } = await openDuel();
    const four = put(game.player, 'monster', 0, '4♠');
    const [ten, six, two, queen] = ['10♠', '6♥', '2♣', 'Q♥'].map(card);
    game.player.hand = [ten, six, two, queen];
    game.ui.updateGameState();
    page.click(inHand(ten));
    page.click('#player-monster-1');

    const tray = () => page.$$('.tray-card').map(b => b.getAttribute('aria-label')).join('; ');
    assert.ok(page.$('#prompt-panel').classList.contains('sheet'));
    assert.equal(tray(), '4♠, worth 4; 6♥, worth 6; 2♣, worth 2', 'no trap, and not the monster being summoned');
    const summon = () => page.$('#prompt-panel .prompt-button.primary');
    assert.equal(summon().disabled, true);

    page.click('.tray-card[aria-label^="4♠"]');
    assert.equal(page.$('.tray-meter').getAttribute('aria-valuenow'), '4');
    page.click('.tray-card[aria-label^="6♥"]');
    assert.equal(page.$('.tray-meter').getAttribute('aria-valuenow'), '10');
    assert.equal(page.$('.prompt-status').textContent, '10 / 10');
    assert.equal(page.$('.tray-card[aria-label^="6♥"]').getAttribute('aria-pressed'), 'true');
    page.click(summon());
    assert.equal(game.player.monsterSpaces[1].card, ten);
    assert.equal(game.player.monsterSpaces[0].card, null);
    assert.ok(game.deck.discardPile.includes(four) && game.deck.discardPile.includes(six));
    assert.equal(page.document.body.classList.contains('sheet-open'), false);
    assert.deepEqual(page.errors, []);
    page.close();
});

test('the trap sheet says what the attack and each trap would do', { skip }, async () => {
    const { page, game, put } = await openDuel();
    put(game.bot, 'monster', 0, '9♠');
    put(game.bot, 'monster', 1, '7♣');
    put(game.player, 'monster', 0, '6♥');
    const traps = [put(game.player, 'trap', 0, 'K♦'), put(game.player, 'trap', 1, 'J♣'), put(game.player, 'trap', 2, 'A♦')];
    game.ui.updateGameState();
    const answer = game.ui.promptTrapResponse({
        attacker: game.bot, attackerIndex: 0, defender: game.player, defenderIndex: 0, traps, halved: 0
    });
    assert.equal(page.$('.prompt-text').textContent, 'If you let it through: your 6♥ is destroyed, you take 3.');
    const king = page.read('applyKingEffect(9)');
    const notes = page.$$('.sheet-choice').map(b => `${b.querySelector('.sheet-title').textContent} | ${b.querySelector('.sheet-note').textContent}`);
    assert.equal(notes.join('\n'), [
        `King: Halve Attack | 9 becomes ${king}: Bot's 9♠ is destroyed, Bot takes ${6 - king}.`,
        'Jack: Redirect Attack | Pick another monster for 9♠ to hit.',
        'Ace: End Battle Phase | Stops this attack and the 1 that could follow.'
    ].join('\n'));

    // A Jack goes on to its target on the board, without the sheet; Back returns to the sheet
    page.click(page.$$('.sheet-choice')[1]);
    assert.equal(page.$('#prompt-panel').classList.contains('sheet'), false);
    page.click('#prompt-panel .prompt-button');
    assert.equal(page.$('#prompt-panel').classList.contains('sheet'), true);
    page.click(page.$$('.sheet-choice')[0]);
    assert.equal((await answer).trap, traps[0]);
    assert.deepEqual(page.errors, []);
    page.close();
});

test('by touch, the first tap on a target shows the damage and the second attacks', { skip }, async () => {
    const { page, game, put } = await openDuel();
    game.currentPhase = 'Battle';
    put(game.player, 'monster', 0, '9♠');
    put(game.bot, 'monster', 0, '4♥');
    put(game.bot, 'monster', 1, '7♣');
    const attacks = [];
    game.processAttack = (from, to) => { attacks.push(`${from}>${to}`); };
    game.ui.updateGameState();
    page.click('#player-monster-0');
    page.click('#bot-monster-0');
    assert.equal(attacks.length, 0);
    assert.equal(page.$('#attack-preview').hidden, false);
    assert.match(page.$('#attack-preview').textContent, /Bot −5.*Tap again to attack/);
    page.click('#bot-monster-1');
    assert.equal(attacks.length, 0, 'another target is previewed first too');
    page.click('#bot-monster-1');
    assert.equal(attacks.join(), '0>1');
    page.close();
});

test('with a mouse on a desktop, one click attacks and choices stay in the panel', { skip }, async () => {
    const { page, game, card, put } = await openDuel({});
    const ten = card('10♠');
    game.player.hand = [ten, card('6♥'), card('5♣')];
    game.ui.updateGameState();
    page.click(inHand(ten));
    page.click('#player-monster-1');
    assert.equal(page.$$('.sheet, .tray-card').length, 0);
    page.click('#prompt-panel .prompt-button');
    assert.equal(page.$('#end-phase-label').textContent, 'End Setup');

    game.currentPhase = 'Battle';
    put(game.player, 'monster', 0, '9♠');
    put(game.bot, 'monster', 0, '4♥');
    const attacks = [];
    game.processAttack = (from, to) => { attacks.push(`${from}>${to}`); };
    game.ui.updateGameState();
    page.click('#player-monster-0');
    page.click('#bot-monster-0');
    assert.equal(attacks.join(), '0>0');
    page.close();
});

test('what the screenshots from a real phone showed', { skip }, async () => {
    const { page, game, card, put } = await openDuel();
    const nine = put(game.player, 'monster', 0, '9♥');
    const [four, heart, spade] = ['4♠', 'A♥', 'A♠'].map(card);
    [nine, four, heart, spade].forEach(c => c.flipFaceUp());
    game.player.hand = [four, heart, spade];
    game.ui.updateGameState();

    // Three Aces borrow the Ace of Spades artwork: their own rank and suit cover the painted ones
    const corners = c => page.$$(inHand(c) + ' .art-corner').map(el => el.textContent).join(' ');
    assert.equal(corners(heart), 'A♥ A♥');
    assert.equal(page.$(inHand(heart)).classList.contains('art-borrowed'), true);
    assert.equal(page.$(inHand(spade)).classList.contains('art-borrowed'), false);

    // The bot holds nothing: its fan is truly empty, so the outline shows (css :empty)
    assert.equal(page.$('#bot-hand-fan').childNodes.length, 0);

    // Fusing is asked in one short line
    page.click('#player-monster-0');
    assert.equal(game.ui.prompt.kind, 'fusion');
    assert.equal(page.$('.prompt-text').textContent, 'Pick a lower monster from your hand.');
    page.click(inHand(four));
    assert.equal(page.$('.prompt-status').textContent, '9♥ + 4♠ = STR 13');
    page.click('#prompt-panel .prompt-button');
    assert.equal(game.player.monsterSpaces[0].card, nine);

    // When the duel is over it is nobody's turn
    game.currentPlayer = game.bot;
    game.gameOver = true;
    game.ui.updateTurnAndPhase();
    assert.equal(page.$('#phase-indicator').textContent, 'Duel over');
    assert.deepEqual(page.errors, []);
    page.close();
});

test('the page tells Android browsers it is already dark', () => {
    const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.ok(read('index.html').includes('<meta name="color-scheme" content="only dark">'));
    assert.ok(read('css/styles.css').includes('color-scheme: only dark;'));
    assert.ok(!read('css/dialog.css').includes('color-scheme'), 'a plain "dark" there would drop the "only"');
});

for (const [mode, seeds] of [['bot', 5], ['pass', 4]]) {
    test(`whole matches on a phone, played at random (${mode})`, { skip }, async () => {
        const seen = new Set();
        for (let seed = 1; seed <= seeds; seed++) {
            const page = openPage(PHONE);
            const random = seeded(seed * 97);
            page.window.Math.random = random;
            startMatch(page, mode);
            const { game } = page.window;
            for (let step = 0; step < 60000 && !game.gameOver && game.turnCounter < 60; step++) {
                if (page.$('.sheet-choice')) seen.add('traps');
                if (page.$('.tray-card')) seen.add('sacrifices');
                pressSomething(page, random);
                await new Promise(resolve => setImmediate(resolve));
            }
            assert.deepEqual(page.errors, []);
            assert.ok(game.gameOver || game.turnCounter >= 60, `match ${seed} stuck on turn ${game.turnCounter}`);
            page.close();
        }
        assert.ok(seen.has('traps') && seen.has('sacrifices'), [...seen].join());
    });
}
