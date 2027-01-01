/** The screens that show progress: the start screen, the recap after a match, and the Monster Book */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, skip } = require('./helpers/screen');
const { startMatch } = require('./helpers/two');

const progress = {
    version: 1,
    fusions: { 'hearts-4+spades-3': 2, 'hearts-4+clubs-3': 1, 'hearts-4+hearts-3': 1, 'hearts-4+diamonds-3': 1,
        'hearts-4+spades-2': 2, 'hearts-4+clubs-2': 1, 'hearts-4+hearts-2': 1, 'diamonds-9+clubs-5': 1 },
    plays: { 'spades-8': 14, 'hearts-4': 2 },
    levels: { easy: { played: 4, wins: 3, streak: 0, best: 2 }, medium: { played: 5, wins: 2, streak: 1, best: 1 } },
    setup: { name: 'Ash', second: 'Rowan', mode: 'bot', level: 'medium' }
};
const open = (record = progress, options = {}) => openPage({ ...options, saved: record ? { progress: JSON.stringify(record) } : {} });
const text = (page, selector) => page.$(selector).textContent.replace(/\s+/g, ' ').trim();
const source = image => image.getAttribute('src');

describe('Start screen', { skip }, () => {
    const runs = record => JSON.stringify({ version: 1, run: null, record });

    test('a first visit has nothing to show yet, and starts a run', () => {
        const page = open(null);
        assert.ok(page.$('#welcome-dialog').open);
        assert.equal(page.$('#setup').hidden, true);
        assert.match(text(page, '#home-player'), /Favorite card.*None yet.*Furthest fight.*None yet.*Fights won in one run/);
        assert.equal(text(page, '#home-book-count'), '0 of 576');
        assert.equal(text(page, '#home-play-title'), 'Start a run');
        page.click('#home-play');
        assert.ok(page.$('#run-dialog').open);
        assert.equal(text(page, '#run-title'), 'Pick your first trinket');
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('shows the favorite card, the furthest fight of a run and the book', () => {
        const page = openPage({ saved: { progress: JSON.stringify(progress), run: runs({ runs: 4, wins: 0, best: 6 }) } });
        assert.equal(text(page, '#home-greeting'), 'Welcome back, Ash.');
        assert.match(text(page, '#home-player'), /8 of spades.*Played 14 times.*Furthest fight.*6 of 9/);
        assert.equal(source(page.$('#home-player img')), 'assets/looks/clay/cards/spades-8.webp');
        assert.equal(text(page, '#home-book-count'), '8 of 576');
        page.close();
    });

    test('a practice match starts on Easy, and plays like last time after that', () => {
        for (const [record, level, name] of [[null, 'easy', 'Player'], [progress, 'medium', 'Ash']]) {
            const page = open(record);
            page.click('#home-practice');
            assert.equal(text(page, '#setup-title'), 'Practice match');
            page.click('#start-game');
            const { game } = page.window;
            assert.deepEqual([game.botLevel, game.seats[0].name, game.twoPlayer, !!game.ownDecks], [level, name, false, false]);
            assert.deepEqual(page.errors, []);
            page.close();
        }
    });

    test('Two players leads to the other ways to play, and what was picked is remembered', () => {
        let page = open();
        page.click('#home-practice');
        assert.equal(page.$('#home').hidden, true);
        assert.match(text(page, '#level-record'), /2 of 5 won/);
        page.click('input[name="bot-level"][value="hard"]');
        assert.equal(text(page, '#level-record'), 'Not played yet');
        page.click('#setup-back');
        page.click('#home-two');
        assert.equal(text(page, '#setup-title'), 'Two players');
        assert.deepEqual(page.$$('#mode-options .mode').filter(m => !m.hidden).map(m => m.querySelector('input').value), ['pass', 'tabletop']);
        page.click('#setup-back');
        page.click('#home-practice');
        assert.ok(page.$('input[name="bot-level"][value="hard"]').checked);
        startMatch(page, 'pass', ['Kit', 'Lee']);
        const saved = page.window.localStorage.getItem('progress');
        page.close();
        page = openPage({ saved: { progress: saved } });
        page.click('#home-two');
        assert.ok(page.$('input[name="match-mode"][value="pass"]').checked);
        page.click('#start-game');
        assert.deepEqual([...page.window.game.seats.map(s => s.name)], ['Kit', 'Lee']);
        page.close();
    });

    test('a tabletop setup falls back to Pass & Play on a phone', () => {
        const page = open({ ...progress, setup: { ...progress.setup, mode: 'tabletop' } }, { width: 390, height: 844, touch: true });
        page.click('#home-two');
        assert.ok(page.$('input[name="match-mode"][value="pass"]').checked);
        page.close();
    });

    test('New game in the middle of a match can go back to it', () => {
        const page = open();
        assert.equal(page.$('#home-resume').hidden, true);
        page.click('#start-game');
        page.click('#new-game-btn');
        assert.equal(page.$('#home-resume').hidden, false);
        page.click('#home-resume');
        assert.equal(page.$('#welcome-dialog').open, false);
        assert.equal(page.window.game.gameOver, false);
        page.close();
    });
});

describe('Recap', { skip }, () => {
    /** End a match in which these fusions were made, as [pair, by you] */
    function finish(page, winner, made = []) {
        page.click('#start-game');
        const { game } = page.window;
        game.bot.performTurn = async () => {};
        const Card = page.read('Card');
        const card = name => new Card(...name.split('-'));
        game.ui.countCards(made.map(([pair, mine]) => ({
            player: mine ? game.player : game.bot, fusion: Card.createFusion(...pair.split('+').map(card))
        })));
        game.endGame(winner);
        return game;
    }

    test('pictures up to three new fusions, yours first, with the record and the nearest page', () => {
        const page = open();
        finish(page, 'player', [['clubs-6+clubs-2', false], ['hearts-4+spades-3', true], ['hearts-9+clubs-7', true],
            ['diamonds-5+spades-2', false], ['diamonds-9+clubs-5', true]]);
        assert.equal(text(page, '#game-result'), 'Victory!');
        assert.equal(text(page, '#recap .recap-title'), '3 new fusions', 'one was known, and one only turned gold');
        assert.deepEqual(page.$$('#recap .book-caption').map(c => c.textContent), ['You made it', 'Seen', 'Seen']);
        assert.equal(source(page.$('#recap .book-cell img')), 'assets/looks/clay/cards/fused/hearts-9+clubs-7.webp');
        assert.match(text(page, '#recap'), /11 of 576 in your book/);
        assert.deepEqual(page.$$('#recap .figures dd').map(d => d.textContent), ['3', '2', '2']);
        assert.match(text(page, '.recap-nearest'), /1 more fusion finishes the 4 of hearts/);
        page.click('.recap-nearest');
        assert.ok(page.$('#book-dialog').open);
        assert.equal(text(page, '#book-title'), '4 of hearts');
        page.close();
    });

    test('a fusion seen and then made in one match is one line, as yours', () => {
        const page = open();
        const game = finish(page, 'bot', [['clubs-6+clubs-2', false], ['clubs-6+clubs-2', true]]);
        assert.equal(text(page, '#recap .recap-title'), '1 new fusion');
        assert.deepEqual(page.$$('#recap .book-caption').map(c => c.textContent), ['You made it']);
        assert.match(text(page, '#game-over-message'), new RegExp(`conceded|${game.bot.health} health left`));
        page.close();
    });

    test('names a page this match finished, and a new furthest fight', () => {
        const page = open({ ...progress, setup: { ...progress.setup, level: 'hard' } });
        finish(page, 'player', [['hearts-4+diamonds-2', true]]);
        assert.match(text(page, '.recap-nearest'), /Page complete.*4 of hearts/);
        assert.match(text(page, '.recap-furthest'), /you beat Hard/);
        page.close();
    });

    test('nothing new says so, and a rematch starts with a clean recap', async () => {
        const page = open();
        finish(page, 'player', [['clubs-6+clubs-2', true]]);
        page.click('#new-game');
        assert.equal(page.$('#game-over-pop').hidden, true);
        page.window.game.endGame('bot');
        assert.equal(text(page, '#recap .recap-title'), 'No new fusions this time');
        page.click('#game-over-setup');
        assert.equal(page.$('#setup').hidden, false);
        assert.deepEqual(page.errors, []);
        page.close();
    });
});

describe('Monster Book', { skip }, () => {
    test('opens from the start screen on four suits of nine monsters, and tells how far each page is', () => {
        const page = open();
        page.click('#home-book');
        assert.equal(text(page, '#book-count'), '8 / 576');
        assert.equal(page.$$('.book-tab').length, 4);
        assert.equal(page.$$('#book-body .book-cell').length, 9);
        assert.equal(text(page, '[data-monster="hearts-4"]'), '7 of 8');
        assert.equal(page.$('[data-monster="hearts-2"]'), null, 'a 2 leads no fusion');
        page.click('.book-tab[data-suit="diamonds"]');
        assert.equal(text(page, '[data-monster="diamonds-9"]'), '1 of 28');
        page.close();
    });

    test('a page shows every fusion: gold, seen or still to find; each can be seen large', () => {
        const page = open();
        page.click('#book-btn');
        page.click('[data-monster="hearts-4"]');
        assert.equal(text(page, '.book-head-count'), '7 of 8 fusions found');
        const cells = page.$$('#book-body [data-pair]');
        assert.equal(cells.length, 8);
        assert.equal(cells.filter(c => c.classList.contains('mine')).length, 2);
        assert.deepEqual(cells.filter(c => c.classList.contains('missing')).map(c => c.dataset.pair), ['hearts-4+diamonds-2']);
        page.click('[data-pair="hearts-4+spades-3"]');
        assert.match(text(page, '#book-closer'), /4 of hearts \+ 3 of spades.*Strength 7. You made it/);
        page.click('#book-back');
        assert.equal(page.$('#book-closer').hidden, true);
        assert.equal(text(page, '#book-title'), '4 of hearts');
        page.click('#book-back');
        assert.equal(text(page, '#book-title'), 'Monster Book');
        page.close();
    });

    test('its pictures wait until they scroll into view, follow the theme, and go when it closes', async () => {
        const page = open();
        page.click('#home-book');
        assert.ok(page.$$('#book-body img').every(i => i.loading === 'lazy' || i.getAttribute('loading') === 'lazy' || i.loading === undefined));
        page.click('#theme-options input[value="paper"]');
        await page.until(() => page.document.documentElement.dataset.look === 'paper', 'the paper theme');
        assert.ok(page.$$('#book-body img').every(i => source(i).startsWith('assets/looks/paper/')));
        page.click('#book-close');
        assert.equal(page.$$('#book-dialog img').length, 0);
        page.close();
    });
});
