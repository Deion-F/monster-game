/** Two people at one screen: whose view is shown, the cover screens, and whole matches */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { createMatch } = require('./helpers/match');
const { openPage, skip } = require('./helpers/screen');
const { seeded, startMatch, pressSomething } = require('./helpers/two');

test('a coin flip decides who starts, and the starter skips their first Battle phase', () => {
    const m = createMatch();
    const starts = {};
    for (let i = 0; i < 200; i++) {
        m.game.setupMatch('Ash', 'medium', { mode: 'pass', secondName: 'Rowan' });
        assert.equal(m.game.player, m.game.firstPlayer);
        assert.equal(m.game.isAttackAllowedThisTurn(m.game.firstPlayer), false);
        starts[m.game.firstPlayer.name] = (starts[m.game.firstPlayer.name] || 0) + 1;
    }
    assert.ok(starts.Ash > 70 && starts.Rowan > 70, JSON.stringify(starts));
});

test('against the bot, you still start', () => {
    const m = createMatch();
    for (let i = 0; i < 20; i++) {
        m.game.startNewGame('Player');
        assert.equal(m.game.firstPlayer, m.game.player);
        assert.equal(m.game.player.name, 'Player');
    }
});

/** Empty both sides, then lay out exactly what a test needs */
function layOut(page, { attacker, field = [], defended = [], traps = [], attackerTraps = [] }) {
    const { game } = page.window;
    const defender = game.getOpponent(attacker);
    const all = [game.player, game.bot];
    all.forEach(p => {
        [...p.monsterSpaces, ...p.trapSpaces].forEach(s => { if (s.card) game.deck.cards.push(s.card); s.card = null; });
        game.deck.cards.push(...p.hand.splice(0));
    });
    const suits = { '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs', '♠': 'spades' };
    const take = name => game.deck.cards.splice(game.deck.cards.findIndex(c =>
        c.suit === suits[name.slice(-1)] && c.value === name.slice(0, -1)), 1)[0];
    const monsters = (p, names) => names.forEach((n, i) => { const c = take(n); c.flipFaceUp(); p.monsterSpaces[i].card = c; });
    const armed = (p, names) => names.forEach((n, i) => { const c = take(n); c.flipFaceDown(); c.active = true; p.trapSpaces[i].card = c; });
    monsters(attacker, field);
    monsters(defender, defended);
    armed(defender, traps);
    armed(attacker, attackerTraps);
    attacker.addCardsToHand([take('2♣')]);
    defender.addCardsToHand([take('3♣')]);
    game.turnCounter = 5;
    game.currentPlayer = attacker;
    game.currentPhase = 'Battle';
    game.setViewer(attacker);
    return defender;
}

/** Whole matches, pressing at random what is on the screen */
async function playMatches(mode) {
    for (let seed = 1; seed <= 12; seed++) {
        const page = openPage();
        const random = seeded(seed);
        page.window.Math.random = seeded(seed + 1000);
        startMatch(page, mode);
        const { game } = page.window;
        const everyCard = () => {
            const of = c => (c.isFusion ? c.fusionCards : [c]);
            return [...game.deck.cards, ...game.deck.discardPile, ...game.seats.flatMap(p => [...p.hand,
                ...[...p.monsterSpaces, ...p.trapSpaces].flatMap(s => (s.card ? of(s.card) : []))])].map(c => c.id);
        };
        let holder = null;
        for (let step = 0; step < 60000 && !game.gameOver && game.turnCounter < 60; step++) {
            if (mode === 'tabletop') {
                assert.equal(page.$('#cover').hidden, true, 'no covers at a table');
                assert.equal(page.document.body.classList.contains('flipped'), game.player === game.seats[1]);
            } else if (page.$('#cover').hidden) {
                assert.equal(game.player.name, holder, `seed ${seed}: ${holder} has the phone`);
            } else {
                holder = /^I'm (\w+)/.exec((page.$('#cover-look').hidden ? page.$('#cover-open-label') : page.$('#cover-look')).textContent)[1];
            }
            if (page.$('#cover').hidden && !game.attackInProgress) assert.equal(game.currentPlayer, game.player);
            pressSomething(page, random);
            await new Promise(resolve => setImmediate(resolve));
        }
        assert.ok(game.gameOver || game.turnCounter >= 60, `seed ${seed} stuck on turn ${game.turnCounter} (${game.currentPhase})`);
        assert.equal(new Set(everyCard()).size + game.jokersPlayed, 54, `seed ${seed}: every card is somewhere, once`);
        assert.deepEqual(page.errors, []);
        page.close();
    }
}

describe('Pass & Play', { skip }, () => {
    /** Start a match and hand it to whoever won the flip */
    async function begin(options) {
        const page = openPage(options);
        startMatch(page, 'pass');
        await page.until(() => !page.$('#cover').hidden, 'the first cover');
        return { page, game: page.window.game };
    }
    const open = async (page) => {
        page.click(page.$('#cover-open').hidden ? '#cover-look' : '#cover-open');
        await page.until(() => page.$('#cover').hidden, 'the cover to lift');
    };
    test('the board stays covered until the first player takes the phone', async () => {
        const { page, game } = await begin();
        assert.equal(page.$('#cover-title').textContent, `${game.firstPlayer.name} goes first`);
        assert.equal(page.$('.game-container').inert, true);
        assert.equal(page.$('#cover-open-label').textContent, `I'm ${game.firstPlayer.name}: show my hand`);
        await open(page);
        assert.equal(page.$('#player-name-label').textContent, game.firstPlayer.name);
        assert.equal(page.$('.game-container').inert, false);
        page.close();
    });

    test('letting go of the button early keeps the board covered', async () => {
        const { page } = await begin();
        const button = page.$('#cover-open');
        button.dispatchEvent(new page.window.MouseEvent('pointerdown', { button: 0 }));
        button.dispatchEvent(new page.window.MouseEvent('pointerup', { button: 0 }));
        await new Promise(resolve => setTimeout(resolve, 20));
        assert.equal(page.$('#cover').hidden, false);
        button.dispatchEvent(new page.window.MouseEvent('pointerdown', { button: 0 }));
        await page.until(() => page.$('#cover').hidden, 'the held button to open');
        page.close();
    });

    test('ending a turn covers the board, says what happened and turns the board around', async () => {
        const { page, game } = await begin();
        await open(page);
        const [first, second] = [game.player, game.bot];
        page.click('#end-phase-btn');
        await page.until(() => !page.$('#cover').hidden, 'the end-of-turn cover');
        assert.equal(page.$('#cover-kicker').textContent, 'End of turn 1');
        assert.equal(page.$('#cover-title').textContent, `Pass to ${second.name}`);
        assert.equal(page.$('#cover-recap-title').textContent, `What ${first.name} did`);
        assert.ok(page.$$('#cover-events li').length > 0);
        assert.equal(game.player, first, 'still the first player underneath');
        await open(page);
        assert.equal(game.player, second);
        assert.equal(page.$('#player-name-label').textContent, second.name);
        const shown = page.$$('#player-hand .card').map(el => el.dataset.cardId).sort();
        assert.equal(shown.join(), second.hand.map(c => c.id).sort().join());
        page.close();
    });

    test('an attack stops for the defender’s trap, then the phone goes back', async () => {
        const { page, game } = await begin();
        await open(page);
        const ash = game.player;
        const rowan = layOut(page, { attacker: ash, field: ['9♣'], defended: ['6♠'], traps: ['K♦'] });
        page.click('#player-monster-0');
        page.click('#bot-monster-0');
        await page.until(() => !page.$('#cover').hidden, 'the attack cover');
        assert.equal(page.$('#cover-title').textContent, `${rowan.name}, ${ash.name}'s 9♣ attacks your 6♠`);
        assert.equal(page.$('#cover-pass').textContent, `${rowan.name}: let it through`);
        await open(page);
        assert.equal(game.player, rowan);
        await page.until(() => !page.$('#prompt-panel').hidden, 'the trap prompt');
        assert.ok(page.$('#bot-monster-0').classList.contains('attack-source'), 'the attacker is now across the board');
        assert.ok(page.$('#player-monster-0').classList.contains('attack-target'));
        page.click('#player-trap-0');
        await page.until(() => !page.$('#cover').hidden, 'the cover to pass back');
        assert.equal(page.$('#cover-title').textContent, `Pass back to ${ash.name}`);
        assert.ok(page.$$('#cover-events li').some(li => li.textContent.includes('K♦')));
        await open(page);
        await page.until(() => !game.attackInProgress, 'the attack to resolve');
        assert.equal(game.player, ash);
        assert.equal(ash.monsterSpaces[0].card, null, '9 halved to 5 loses to 6');
        assert.equal(ash.health, 39);
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('a trap that can’t answer still brings up the cover, so its absence gives nothing away', async () => {
        const { page, game } = await begin();
        await open(page);
        const ash = game.player;
        const rowan = layOut(page, { attacker: ash, field: ['9♣'], defended: ['6♠'], traps: ['Q♦'] });
        page.click('#player-monster-0');
        page.click('#bot-monster-0');
        await page.until(() => !page.$('#cover').hidden, 'the attack cover');
        page.click('#cover-pass');
        await page.until(() => page.$('#cover-title').textContent === `Pass back to ${ash.name}`, 'the cover to pass back');
        assert.equal(rowan.monsterSpaces[0].card.value, '6', 'nothing resolves until the phone is back');
        await open(page);
        await page.until(() => !game.attackInProgress, 'the attack to resolve');
        assert.equal(rowan.health, 37);
        page.close();
    });

    test('with no armed trap across the board, attacks need no cover', async () => {
        const { page, game } = await begin();
        await open(page);
        const ash = game.player;
        const rowan = layOut(page, { attacker: ash, field: ['9♣'], defended: ['6♠'] });
        page.click('#player-monster-0');
        page.click('#bot-monster-0');
        await page.until(() => !game.attackInProgress, 'the attack to resolve');
        assert.equal(page.$('#cover').hidden, true);
        assert.equal(rowan.health, 37);
        page.close();
    });

    test('the game over panel names the winner, and New game keeps both names', async () => {
        const { page, game } = await begin();
        await open(page);
        const ash = game.player;
        const rowan = layOut(page, { attacker: ash, field: ['9♣'] });
        rowan.health = 3;
        page.click('#player-monster-0');
        page.click('.bot-area');
        await page.until(() => game.gameOver, 'the match to end');
        assert.equal(page.$('#game-result').textContent, `${ash.name} wins!`);
        page.click('#new-game');
        await page.until(() => !page.$('#cover').hidden, 'the next match');
        assert.equal(game.seats.map(p => p.name).join(), 'Ash,Rowan');
        assert.equal(game.mode, 'pass');
        page.close();
    });

    test('whole matches: the hand on screen always belongs to whoever last took the phone', () => playMatches('pass'));
});

describe('Tabletop', { skip }, () => {
    async function begin() {
        const page = openPage({ width: 1180, height: 820 });
        startMatch(page, 'tabletop');
        const { game } = page.window;
        await page.until(() => game.currentPhase === 'Setup' && !page.$('#end-phase-btn').disabled, 'the first turn');
        return { page, game, body: page.document.body.classList };
    }

    test('is offered only where two sides fit', () => {
        const offered = (width, height) => {
            const page = openPage({ width, height });
            const input = page.$('input[name="match-mode"][value="tabletop"]');
            page.close();
            return !input.disabled;
        };
        assert.equal(offered(1180, 820), true);
        assert.equal(offered(820, 1180), true, 'a tablet held upright can be turned');
        assert.equal(offered(390, 844), false);
        assert.equal(offered(932, 430), false, 'a phone on its side');
    });

    test('the first turn has a hint short enough for the corner, and the log counts cards properly', async () => {
        const { page, game } = await begin();
        page.click('#show-hand');
        const hint = page.$('#hint-line').textContent;
        assert.match(hint, /^No attacks this turn\. Pick a card/);
        assert.ok(hint.length <= 80, hint);
        assert.match(page.$('#game-log').textContent, new RegExp(`${game.player.name} draws 1 card(?!\\()`));
        page.close();
    });

    test('the board turns to whoever is acting, with no cover', async () => {
        const { page, game, body } = await begin();
        const first = game.player;
        assert.equal(body.contains('flipped'), first === game.seats[1]);
        page.click('#end-phase-btn');
        await page.until(() => game.currentPlayer !== first && game.currentPhase === 'Setup', 'the other turn');
        assert.equal(page.$('#cover').hidden, true);
        assert.equal(body.contains('flipped'), first === game.seats[0]);
        assert.equal(page.$('#bot-name').textContent, first.name);
        page.close();
    });

    test('hands stay face down until their owner looks', async () => {
        const { page, game, body } = await begin();
        assert.equal(body.contains('show-mine'), false);
        assert.equal(page.$('#show-hand').textContent, 'Show hand (6)');
        page.click('#player-hand .card');
        assert.equal(body.contains('show-mine'), true, 'tapping the face-down hand turns it up');
        assert.equal(game.ui.selectedCard, null, 'and picks nothing yet');
        assert.equal(page.$('#show-hand').textContent, 'Hide hand (6)');
        page.click('#show-hand');
        assert.equal(body.contains('show-mine'), false);
        const press = type => page.$('#peek-hand').dispatchEvent(new page.window.MouseEvent(type, { button: 0 }));
        press('pointerdown');
        assert.equal(body.contains('show-theirs'), true);
        press('pointerup');
        assert.equal(body.contains('show-theirs'), false);
        page.click('#show-hand');
        page.click('#end-phase-btn');
        await page.until(() => game.turnCounter === 2, 'the other turn');
        assert.equal(body.contains('show-mine'), false, 'the next player starts with their cards down');
        page.close();
    });

    test('the trap question opens on the defender’s side and reads the same whatever the trap is', async () => {
        const words = [];
        for (const trap of ['K♦', 'Q♦']) {
            const { page, game, body } = await begin();
            const ash = game.player;
            const rowan = layOut(page, { attacker: ash, field: ['9♣'], defended: ['6♠'], traps: [trap] });
            page.click('#player-monster-0');
            page.click('#bot-monster-0');
            await page.until(() => !page.$('#prompt-panel').hidden, 'the trap question');
            assert.equal(game.player, rowan);
            assert.equal(body.contains('flipped'), rowan === game.seats[1]);
            assert.equal(page.$('#bot-sub').textContent, `Waiting for ${rowan.name}`);
            words.push(page.$('#prompt-panel .prompt-text').textContent);
            page.click('#player-trap-0');
            assert.equal(body.contains('show-mine'), true, 'the first tap only turns the cards up');
            assert.equal(page.$('#prompt-panel').hidden, false);
            page.click('#player-trap-0');
            if (trap === 'Q♦') page.click('#prompt-panel button');
            await page.until(() => !game.attackInProgress, 'the attack to resolve');
            assert.equal(game.player, ash);
            assert.equal(ash.health, trap === 'K♦' ? 39 : 40);
            page.close();
        }
        assert.equal(words[0], words[1]);
    });

    test('whole matches', () => playMatches('tabletop'));
});
