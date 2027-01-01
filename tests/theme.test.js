/**
 * The Theme option: on the start screen and in the menu, and everything on the table changes with it.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, skip } = require('./helpers/screen');

const root = path.join(__dirname, '..');
const picker = (page, place) => page.$$(`#${place} input[type="radio"]`);
const picked = (page, place) => picker(page, place).filter(i => i.checked).map(i => i.value).join();

/** Pick a theme the way a player does, and wait until it is on */
async function pick(page, place, name) {
    page.click(`#${place} input[value="${name}"]`);
    await page.until(() => page.document.documentElement.dataset.look === name, `the ${name} theme`);
}

/** Every address of a picture on the page that belongs to a theme */
function shown(page) {
    const painted = page.$$('[style]').map(el => el.style.backgroundImage).concat(
        page.$$('img').filter(i => !i.closest('.theme-options')).map(i => i.getAttribute('src')));
    return painted.flatMap(text => [...String(text).matchAll(/assets\/looks\/(\w+)\//g)].map(m => m[1]));
}

/** What lies where, leaving out copies that an effect is moving */
const table = page => page.$$('.monster-space, .trap-space, #player-hand').filter(el => el.id).map(el =>
    [...el.querySelectorAll('.card')].map(card => card.dataset.cardId).join()).join(' ');

async function midGame(page) {
    page.click('#start-game');
    const { game } = page.window;
    await page.until(() => game.currentPhase === 'Setup' && game.currentPlayer, 'the first Setup');
    game.bot.performTurn = async () => {};
    const Card = page.read('Card');
    const up = c => { c.flipFaceUp(); return c; };
    game.player.monsterSpaces[0].card = up(new Card('hearts', '9'));
    game.player.monsterSpaces[1].card = up(Card.createFusion(new Card('spades', '7'), new Card('clubs', '4')));
    game.ui.updateGameState();
    return game;
}

test('a first visit opens in clay, and only finished themes are offered', { skip }, () => {
    const page = openPage();
    assert.equal(page.document.documentElement.dataset.look, 'clay');
    for (const place of ['theme-options', 'menu-theme-options']) {
        assert.deepEqual(picker(page, place).map(i => i.value), ['clay', 'paper', 'glass']);
        assert.equal(picked(page, place), 'clay');
        assert.deepEqual(page.$$(`#${place} .theme-name`).map(e => e.textContent), ['Clay', 'Cut paper', 'Stained glass']);
        page.$$(`#${place} img`).forEach(i => assert.ok(fs.existsSync(path.join(root, i.getAttribute('src')))));
    }
    page.read('LOOKS').paper.ready = false;
    page.read('Theme').render();
    assert.deepEqual(picker(page, 'theme-options').map(i => i.value), ['clay', 'glass']);
    page.close();
});

test('the theme picked on the start screen shows at once and is remembered', { skip }, async () => {
    const page = openPage();
    await pick(page, 'theme-options', 'glass');
    assert.equal(page.window.localStorage.getItem('look'), 'glass');
    assert.deepEqual([...new Set(shown(page))], ['glass'], 'the monsters over the start screen');
    assert.equal(picked(page, 'menu-theme-options'), 'glass', 'the menu agrees');
    page.close();
});

test('the menu changes the theme in the middle of a game, and nothing of the old one stays', { skip }, async () => {
    const page = openPage({ width: 390, height: 844, touch: true });
    const game = await midGame(page);
    const look = page.read('Look'), field = () => page.$$('.field, .field-land').map(e => e.style.backgroundImage);
    const before = { hand: game.player.hand.map(c => c.id).join(), turn: game.turnCounter, field: field(),
        cards: table(page) };
    assert.ok(before.field.length >= 3, 'two lands on one side, and the bare ground');
    page.click('#menu-btn');
    page.click('#theme-btn');
    assert.ok(page.$('#theme-dialog').open);
    for (const name of ['paper', 'glass', 'clay']) {
        await pick(page, 'menu-theme-options', name);
        assert.deepEqual([...new Set(shown(page))], [name]);
        assert.equal(page.$('#theme-btn').textContent, `Theme: ${look.current.label}`);
        assert.equal(table(page), before.cards, 'the same cards in the same places');
        assert.equal(game.player.hand.map(c => c.id).join(), before.hand);
        assert.equal(game.turnCounter, before.turn);
        if (name === 'clay') assert.deepEqual(field(), before.field);
        else field().forEach((drawing, i) => assert.notEqual(drawing, before.field[i], 'the ground is made of the new stuff too'));
        // What is drawn after the change is in the new theme as well
        game.ui.updateGameState();
        assert.deepEqual([...new Set(shown(page))], [name]);
    }
    page.click('#theme-done');
    assert.ok(!page.$('#theme-dialog').open);
    assert.deepEqual(page.errors, []);
    page.close();
});

test('the new theme waits for its pictures, but not for ever, and the last pick wins', { skip }, async () => {
    const page = openPage();
    await midGame(page);
    const waiting = [];
    page.window.Image = class { set src(address) { waiting.push({ address, image: this }); } };
    page.click('#menu-theme-options input[value="paper"]');
    page.click('#menu-theme-options input[value="glass"]');
    assert.equal(page.document.documentElement.dataset.look, 'clay', 'no blank cards while the pictures are on their way');
    assert.ok(waiting.some(w => w.address.includes('looks/glass/cards/back')));
    waiting.forEach(w => w.image.onload && w.image.onload());
    await page.until(() => page.document.documentElement.dataset.look !== 'clay', 'the change');
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(page.document.documentElement.dataset.look, 'glass');
    assert.equal(picked(page, 'theme-options'), 'glass');
    page.close();
});

test('the sounds of the new theme are fetched when it is picked, and not before', { skip }, async () => {
    const page = openPage();
    const fetched = [];
    page.window.fetch = url => { fetched.push(url); return Promise.resolve({ ok: false }); };
    page.read('Sfx').preload();
    assert.ok(fetched.every(url => url.includes('/clay/')));
    await pick(page, 'theme-options', 'paper');
    const files = new Set(Object.values(page.read('LOOKS').paper.sounds).flatMap(s => s.files));
    assert.equal(fetched.filter(url => url.includes('/paper/sfx/')).length, files.size);
    assert.ok(!fetched.some(url => url.includes('/glass/')));
    page.close();
});

test('stained glass writes its numbers in the upright letters of its cards, so a 0 is not a small o', () => {
    const css = fs.readFileSync(path.join(root, 'css/look-glass.css'), 'utf8');
    const faces = css.match(/@font-face \{[^}]*\}/g);
    const numbers = faces.find(face => /unicode-range: U\+0*30-0*39;/i.test(face));
    assert.ok(numbers, 'no letters set aside for the numbers');
    const family = numbers.match(/font-family: '([^']+)'/)[1];
    assert.ok(css.match(/--font-display: ([^;]+);/)[1].startsWith(`'${family}'`), 'the numbers come from other letters first');
    const file = path.join(root, 'css', numbers.match(/url\('([^']+)'\)/)[1]);
    assert.ok(fs.statSync(file).size < 20 * 1024);
    assert.ok(fs.existsSync(file.replace(/\.woff2$/, '-LICENSE.txt')));
});
