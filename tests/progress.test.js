/** What the game remembers on a device: fusions, the record, the favorite card and the setup */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createMatch, root } = require('./helpers/match');
const { openPage, skip } = require('./helpers/screen');
const { startMatch } = require('./helpers/two');

const saved = page => JSON.parse(page.window.localStorage.getItem('progress'));
/** Open the game again on the same device */
function reopen(page) {
    const text = page.window.localStorage.getItem('progress');
    page.close();
    return openPage({ saved: { progress: text } });
}

/** A match against the bot, with both hands known and nobody else moving */
function play(page, hand, { start = '#start-game' } = {}) {
    page.click(start);
    const { game } = page.window;
    game.bot.performTurn = async () => {};
    const Card = page.read('Card');
    const card = name => new Card({ '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs', '♠': 'spades' }[name.slice(-1)], name.slice(0, -1));
    game.currentPlayer = game.player;
    game.currentPhase = 'Setup';
    game.player.hand = hand.map(card);
    return { game, card, hand: game.player.hand.slice() };
}

/** Place the first card, then fuse the second with it */
function fuseTwo(game, [first, second], space = 0) {
    assert.ok(game.playMonsterCard(first, space));
    assert.ok(game.createFusion(second, first, space).success);
}

describe('Saved progress', { skip }, () => {
    test('the book has all 576 fusions, and a picture of each in every theme', () => {
        const page = openPage();
        const pairs = page.read('Progress.monsters.flatMap(m => Progress.page(m.name).all.map(f => f.pair))');
        assert.equal(new Set(pairs).size, 576);
        assert.equal(page.read('Progress.book().total'), 576);
        for (const look of ['clay', 'paper', 'glass']) {
            const files = new Set(fs.readdirSync(path.join(root, 'assets/looks', look, 'cards/fused')));
            assert.equal(pairs.filter(pair => !files.has(`${pair}.webp`)).join(), '', look);
        }
        page.close();
    });

    test('fusions, wins, streaks and plays are there when the game is opened again', () => {
        let page = openPage();
        const { game, hand: [four, five, three] } = play(page, ['4♣', '5♥', '3♦']);
        fuseTwo(game, [four, five]);
        assert.ok(game.playMonsterCard(three, 1));
        game.endCurrentPhase();
        game.endGame('player');
        page = reopen(page);
        assert.equal(page.read("Progress.page('hearts-5').all.find(f => f.how).pair"), 'hearts-5+clubs-4');
        assert.equal(page.read('Progress.book().found'), 1);
        assert.deepEqual({ ...page.read("Progress.record('easy')") }, { played: 1, wins: 1, streak: 1, best: 1 });
        assert.equal(page.read('Progress.furthest()'), 'easy');
        assert.equal(saved(page).plays['diamonds-3'], 1);
        page.close();
    });

    test('a card taken back counts for nothing', () => {
        const page = openPage();
        const { game, hand } = play(page, ['4♣', '5♥']);
        fuseTwo(game, hand);
        game.undoSetup();
        game.undoSetup();
        game.endCurrentPhase();
        assert.equal(page.read('Progress.book().found'), 0);
        assert.equal(page.read('Progress.favorite()'), null);
        page.close();
    });

    test('the bot’s fusions are seen; yours turn gold, and stay gold', () => {
        const page = openPage();
        const { game, card } = play(page, []);
        const how = () => page.read("Progress.page('spades-7').all.find(f => f.pair === 'spades-7+hearts-2').how");
        const fuse = player => {
            const two = card('2♥');
            two.flipFaceUp();
            player.monsterSpaces[0].card = two;
            player.hand = [card('7♠')];
            game.currentPlayer = player;
            game.currentPhase = 'Setup';
            assert.ok(game.createFusion(player.hand[0], two, 0, player === game.bot).success);
            game.settleSetup();
        };
        fuse(game.bot);
        assert.equal(how(), page.read('Progress.SEEN'));
        assert.equal(page.read('Progress.favorite()'), null, 'the bot’s cards are not your favorite');
        fuse(game.player);
        assert.equal(how(), page.read('Progress.MADE'));
        fuse(game.bot);
        assert.equal(how(), page.read('Progress.MADE'));
        page.close();
    });

    test('a loss ends the streak and keeps the best; a draw leaves both', () => {
        const page = openPage();
        const add = winner => page.read(`Progress.addMatch('hard', '${winner}')`);
        ['player', 'player', 'draw', 'player', 'bot', 'player'].forEach(add);
        assert.deepEqual({ ...page.read("Progress.record('hard')") }, { played: 6, wins: 4, streak: 1, best: 3 });
        page.close();
    });

    test('the favorite is the monster played most, the stronger one between equals', () => {
        const page = openPage({ saved: { progress: JSON.stringify({ version: 1, plays: { 'hearts-4': 3, 'clubs-9': 3, 'spades-10': 2 } }) } });
        const { suit, value, times } = page.read('Progress.favorite()');
        assert.deepEqual([suit, value, times], ['clubs', '9', 3]);
        page.close();
    });

    test('God mode counts for nothing', () => {
        const page = openPage();
        page.$('#god-mode').checked = true;
        const { game, hand } = play(page, ['4♣', '5♥']);
        fuseTwo(game, hand);
        game.endCurrentPhase();
        game.endGame('player');
        assert.equal(page.read('Progress.book().found'), 0);
        assert.equal(page.read('Progress.record().played'), 0);
        assert.match(page.$('#recap').textContent, /doesn't count/);
        page.close();
    });

    test('with two people on one device both make fusions, and the record against the bot stands', () => {
        const page = openPage();
        startMatch(page, 'pass');
        const { game } = page.window;
        const Card = page.read('Card');
        game.seats.forEach((player, i) => {
            const fusion = Card.createFusion(new Card('hearts', '5'), new Card('clubs', String(i + 2)));
            game.ui.countCards([{ player, fusion }]);
        });
        game.endGame('player');
        assert.equal(page.read("Progress.page('hearts-5').all.filter(f => f.how === Progress.MADE).length"), 2);
        assert.equal(page.read('Progress.record().played'), 0);
        assert.equal(page.$('#recap .figures'), null);
        page.close();
    });

    test('a browser that refuses to save still plays, and says so', () => {
        const page = openPage({ saved: null });
        assert.equal(page.$('#home-saved').hidden, false);
        const { game, hand } = play(page, ['4♣', '5♥']);
        fuseTwo(game, hand);
        game.endCurrentPhase();
        game.endGame('player');
        assert.equal(page.read('Progress.book().found'), 1, 'kept until the page closes');
        page.click('#game-over-book');
        assert.match(page.$('#book-note').textContent, /doesn't save/);
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('damaged progress is cleaned, and a later version’s is left alone', () => {
        for (const text of ['not json', '7', 'null', '[]', '{"version":1,"fusions":7,"plays":null,"levels":{"easy":{"played":"x"}},"setup":[]}',
            '{"version":1,"fusions":{"hearts-5+clubs-4":2,"joker+joker":2,"hearts-5+clubs-3":"no"},"plays":{"ace":4},"levels":{"nightmare":{"played":3}}}']) {
            const page = openPage({ saved: { progress: text } });
            assert.ok(page.read('Progress.book().found') <= 1, text);
            assert.equal(page.read('Progress.record().played'), 0);
            page.read("Progress.addMatch('easy', 'player')");
            assert.equal(saved(page).levels.easy.wins, 1);
            assert.deepEqual(page.errors, []);
            page.close();
        }
        const later = JSON.stringify({ version: 2, ladder: [1, 2] });
        const page = openPage({ saved: { progress: later } });
        page.read("Progress.addMatch('easy', 'player')");
        assert.equal(page.window.localStorage.getItem('progress'), later);
        assert.equal(page.read('Progress.record().wins'), 1);
        page.close();
    });
});

test('cards are handed over once, when the Setup they were placed in is over', () => {
    const m = createMatch();
    const counted = [];
    m.game.ui = new Proxy(m.game.ui, { get: (ui, key) => (key === 'countCards' ? steps => counted.push(steps) : ui[key]) });
    const [four, five, king] = m.hand(m.you, '4♣', '5♥', 'K♦');
    m.turn(m.you, 'Setup');
    fuseTwo(m.game, [four, five]);
    m.game.playTrapCard(king, 0);
    assert.equal(counted.length, 0);
    m.game.endCurrentPhase();
    m.game.endCurrentPhase();
    assert.equal(counted.length, 1);
    assert.equal(counted[0].filter(s => s.fusion).length, 1);
    assert.equal(counted[0].filter(s => s.played).map(s => s.played).join(), [four, five].join());
});
