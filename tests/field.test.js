/** The ground on each side takes after its monsters, and the colors stay readable and quieter than the cards */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { root } = require('./helpers/match');
const { openPage, skip } = require('./helpers/screen');
const { startMatch } = require('./helpers/two');

const SUITS = { '♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs' };
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** What Field.read says about a side, written like the board: '7♥ - 9♠', a fusion as '7♥+4♣' */
function reader(read) {
    const Card = read('Card');
    const Field = read('Field');
    const card = text => new Card(SUITS[text.slice(-1)], text.slice(0, -1));
    const make = text => {
        if (text === '-') return null;
        return text.includes('+') ? Card.createFusion(...text.split('+').map(card)) : card(text);
    };
    const lands = side => Field.read(side.split(' ').map(make))
        .map(land => `${land.suits.join('+')} ${land.power} ${land.from}-${land.to}`);
    return { make, lands };
}

test('monsters share out the ground of their side', { skip }, () => {
    const page = openPage();
    const { lands } = reader(page.read);
    assert.equal(lands('- - -').join(', '), '', 'bare ground');
    assert.equal(lands('- 7♣ -').join(', '), 'clubs middle 0-3', 'a lone monster holds it all');
    assert.equal(lands('3♥ - -').join(', '), 'hearts small 0-3');
    assert.equal(lands('3♥ - 9♠').join(', '), 'hearts small 0-1.5, spades big 1.5-3', 'two meet in the middle');
    assert.equal(lands('10♦ 5♣ -').join(', '), 'diamonds big 0-1, clubs middle 1-3');
    assert.equal(lands('2♥ 5♣ 9♠').join(', '), 'hearts small 0-1, clubs middle 1-2, spades big 2-3', 'three have a lane each');
    page.close();
});

test('a fusion brings the lands of both its cards, the stronger one first', { skip }, () => {
    const page = openPage();
    const { lands } = reader(page.read);
    assert.equal(lands('- 4♣+7♥ -').join(', '), 'hearts+clubs fusion 0-3');
    assert.equal(lands('- 4♥+7♥ -').join(', '), 'hearts fusion 0-3', 'two of a suit are one land');
    page.close();
});

test('every land is drawn, and no color in it is as bright as the monsters of that suit', { skip }, () => {
    const page = openPage();
    const Field = page.read('Field');
    const { make } = reader(page.read);
    const bright = hex => rgb(hex).reduce((sum, v, i) => sum + v * [0.299, 0.587, 0.114][i], 0);
    for (const { suits, ground } of Object.values(page.read('LOOKS'))) {
        for (const suit of Object.keys(suits)) {
            Object.entries(ground.lands[suit]).forEach(([name, color]) =>
                assert.ok(bright(color) < bright(suits[suit]) * 0.9, `${suit} ${name} ${color} is too bright`));
        }
    }
    const all = Object.keys(SUITS);
    const sides = all.flatMap(a => [`2${a} 6${a} 10${a}`, `- 7${a} -`, ...all.map(b => `9${a}+3${b} - -`)]);
    for (const side of sides) {
        for (const land of Field.read(side.split(' ').map(make))) {
            const svg = Field.svg(land);
            assert.doesNotMatch(svg, /NaN|undefined/);
            const doc = new page.window.DOMParser().parseFromString(svg, 'image/svg+xml');
            assert.equal(doc.querySelector('parsererror'), null);
        }
    }
    page.close();
});

test('each side shows the lands of its own monsters, and a monster takes its land with it', { skip }, async () => {
    const page = openPage();
    page.click('#start-game');
    const { game } = page.window;
    await page.until(() => game.currentPhase === 'Setup' && game.currentPlayer, 'the first Setup');
    game.bot.performTurn = async () => {};
    const { make } = reader(page.read);
    const lay = async (player, side) => {
        side.split(' ').forEach((text, i) => { player.monsterSpaces[i].card = make(text); });
        game.ui.updateGameState();
        await page.until(() => !page.$('.field-land.leaving'), 'the old land to fade');
    };
    const shown = area => page.$$(`${area} .field-land`).map(el => el.dataset.land.split(' ')[1]).join(' ');

    await lay(game.player, '- 7♥ -');
    await lay(game.bot, '4♠ - 5♦');
    assert.equal(shown('.player-area-human'), 'hearts');
    assert.equal(shown('.bot-area'), 'spades diamonds');
    const kept = page.$('.player-area-human .field-land');
    game.ui.updateGameState();
    assert.equal(page.$('.player-area-human .field-land'), kept, 'nothing is drawn again while nothing changes');

    await lay(game.player, '- 7♥ 6♣');
    assert.equal(shown('.player-area-human'), 'hearts clubs');
    await lay(game.player, '- - 6♣');
    assert.equal(shown('.player-area-human'), 'clubs');
    await lay(game.player, '- - -');
    await lay(game.bot, '- - -');
    assert.equal(page.$$('.field-land').length, 0, 'bare ground again');
    assert.equal(page.$$('.field[aria-hidden="true"]').length, 2, 'one ground a side, left out for screen readers');
    assert.equal(page.errors.length, 0);
    page.close();
});

test('when the board turns to the other person, their ground is there at once', { skip }, async () => {
    const page = openPage({ width: 390, height: 844, touch: true });
    startMatch(page, 'pass');
    const { game } = page.window;
    await page.until(() => game.currentPlayer, 'the match');
    const { make } = reader(page.read);
    game.player.monsterSpaces[0].card = make('9♠');
    game.bot.monsterSpaces[1].card = make('6♦');
    game.ui.updateBoard();
    const [mine, theirs] = [game.player, game.bot].map(p => p.monsterSpaces.map(s => s.card));
    game.player.monsterSpaces.forEach((s, i) => { s.card = theirs[i]; });
    game.bot.monsterSpaces.forEach((s, i) => { s.card = mine[i]; });
    game.ui.viewerChanged();
    assert.equal(page.$$('.field-land.leaving').length, 0);
    assert.match(page.$('.player-area-human .field-land').dataset.land, /diamonds/);
    assert.match(page.$('.bot-area .field-land').dataset.land, /spades/);
    page.close();
});

const looks = fs.readdirSync(path.join(root, 'css')).map(file => /^look-(\w+)\.css$/.exec(file)).filter(Boolean).map(m => m[1]);
for (const look of looks) test(`${look}: text and role colors can be read on every surface`, () => {
    // A look's own colors stand in front of the shared ones
    const sheets = [`css/look-${look}.css`, 'css/styles.css'].map(file => fs.readFileSync(path.join(root, file), 'utf8'));
    const value = name => {
        const v = sheets.map(css => new RegExp(`--${name}:\\s*([^;]+);`).exec(css)).find(Boolean)[1].trim();
        const other = /^var\(--([\w-]+)\)/.exec(v);
        return other ? value(other[1]) : v;
    };
    const light = hex => rgb(hex).map(v => v / 255)
        .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (a, b) => {
        const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05);
    };
    for (const text of ['text', 'text-soft', 'text-muted', 'you', 'bot', 'danger', 'success', 'react', 'redirect']) {
        for (const ground of ['ground', 'surface-sunken', 'surface']) {
            assert.ok(contrast(value(text), value(ground)) >= 4.5, `${text} on ${ground}`);
        }
    }
    assert.ok(contrast(value('on-you'), value('you')) >= 4.5, 'dark text on your yellow');
    assert.ok(contrast(value('on-you'), value('bot')) >= 4.5, 'dark text on the bot\'s violet');
    for (const badge of ['badge-big', 'badge-fusion', 'badge-weakened']) {
        assert.ok(contrast('#FFFFFF', value(badge)) >= 4.5, `white on ${badge}`);
    }
});
