/**
 * Sounds and results come at the moment they belong to on screen.
 * jsdom has no clock for animations, so these check what is asked for and in which order.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, skip } = require('./helpers/screen');

/** A game on the player's turn, with every sound and animation noted down */
function play() {
    const page = openPage();
    const { read } = page;
    page.sounds = [];
    page.events = [];
    page.read('Sfx').play = (name, wait = 0) => { page.sounds.push({ name, wait }); page.events.push(name); };
    const Fx = read('Fx');
    const enter = Fx.enter;
    page.entrances = [];
    Fx.enter = (el, kind, wait = 0) => { page.entrances.push({ kind, wait }); return enter(el, kind, wait); };
    return page;
}

test('every dealt card has its own sound, as it lands', { skip }, () => {
    const page = play();
    page.read('startNewGame')('You');
    const cards = page.entrances.filter(e => e.kind === 'draw');
    const sounds = page.sounds.filter(s => s.name === 'draw');
    assert.ok(cards.length >= 5);
    assert.equal(sounds.length, cards.length);
    cards.forEach((card, i) => {
        const after = sounds[i].wait - card.wait;
        assert.ok(after > 0 && after < page.read('Fx.ENTER_MS').draw, 'the sound falls inside that card\'s own move');
        if (i) assert.ok(card.wait > cards[i - 1].wait, 'one after another');
    });
    assert.ok(!page.sounds.some(s => s.name === 'shuffle'), 'no shuffle over the deal');
    page.close();
});

/** One attack: the player's monster on space 0 against the bot's, or straight at the bot */
async function attack(page, mine, theirs, traps = []) {
    const { read } = page;
    read('startNewGame')('You');
    const game = page.window.game, Card = read('Card'), ui = game.ui;
    const card = value => { const c = new Card('hearts', value); c.flipFaceUp(); return c; };
    game.player.monsterSpaces.concat(game.bot.monsterSpaces, game.bot.trapSpaces, game.player.trapSpaces).forEach(s => { s.card = null; });
    game.player.monsterSpaces[0].card = card(mine);
    if (theirs) game.bot.monsterSpaces[0].card = card(theirs);
    Object.assign(game, { currentPlayer: game.player, currentPhase: 'Battle', turnCounter: 3, gameOver: false });
    ui.updateGameState();
    const health = game.bot.health;
    page.events.length = 0;
    const Fx = read('Fx'), lunge = Fx.lunge, impact = Fx.impact;
    Fx.lunge = (...args) => {
        page.events.push('lunge');
        const move = lunge(...args);
        return { contact: move.contact.then(() => { page.events.push('contact'); }), done: move.done };
    };
    Fx.impact = (el, tone) => { page.events.push(`shake:${tone}`); return impact(el, tone); };
    const update = ui.updatePlayerHealth.bind(ui);
    ui.updatePlayerHealth = () => { update(); if (game.bot.health < health) page.events.push('health'); };
    page.choose = trapContext => { page.events.push('asked'); return traps.length ? traps.shift()(trapContext) : null; };
    game.botPlayer.chooseDefensiveTrap = async context => page.choose(context);
    const result = await game.processAttack(0, theirs ? 0 : null);
    return { game, result };
}

test('the hit, the shake and the damage come at contact, in that order', { skip }, async () => {
    const page = play();
    const { game, result } = await attack(page, '9', '4');
    assert.equal(result.damage, 5);
    assert.equal(game.bot.monsterSpaces[0].card, null);
    const at = name => page.events.indexOf(name);
    assert.ok(at('attack') < at('lunge') || at('lunge') < at('contact'));
    assert.ok(at('contact') >= 0 && at('contact') < at('hit'));
    assert.ok(at('hit') < at('destroy'));
    assert.ok(at('hit') < at('health'));
    // Nothing waits for the attacker to walk home first
    assert.deepEqual(page.events.slice(at('contact'), at('contact') + 3), ['contact', 'hit', 'shake:danger']);
    page.close();
});

test('a trap is answered before the attacker moves, and an Ace stops it in place', { skip }, async () => {
    const page = play();
    const { read } = page;
    const Card = read('Card');
    const ace = new Card('spades', 'A');
    const give = page.window.game;
    const start = give.runTrapChain.bind(give);
    give.runTrapChain = attackInfo => {
        give.bot.trapSpaces[0].card = ace;
        ace.active = true;
        ace.turnSet = 1;
        return start(attackInfo);
    };
    give.bot.getActivatableTraps = () => (give.bot.trapSpaces[0].card ? [ace] : []);
    const { game, result } = await attack(page, '9', '4', [() => ({ trap: ace })]);
    assert.ok(page.events.includes('asked'));
    assert.equal(result.battleEnded, true);
    assert.ok(!page.events.includes('lunge'), 'the attacker never moved');
    assert.ok(game.bot.monsterSpaces[0].card, 'the target stands');
    page.close();
});

/** What Fx asks the browser to animate */
function watchMotion(page) {
    const asked = [];
    page.window.Element.prototype.animate = function (frames, options) {
        asked.push({ el: this, frames, options });
        return { finished: Promise.resolve(), cancel() {} };
    };
    return asked;
}

test('two monsters meet at the moment their fusion springs out and sounds', { skip }, () => {
    const page = play();
    const { read, document } = page;
    read('startNewGame')('You');
    const game = page.window.game, Card = read('Card');
    const nine = new Card('hearts', '9'), four = new Card('clubs', '4');
    [nine, four].forEach(c => c.flipFaceUp());
    Object.assign(game, { currentPlayer: game.player, currentPhase: 'Setup', gameOver: false });
    game.player.monsterSpaces.forEach(s => { s.card = null; });
    game.player.monsterSpaces[0].card = nine;
    game.player.hand.push(four);
    game.ui.updateGameState();
    const asked = watchMotion(page);
    page.sounds.length = 0;
    game.createFusion(nine, four, 0);
    const meet = read('Fx.MEET_MS');
    assert.equal(page.sounds.find(s => s.name === 'fusion').wait, meet);
    const parts = asked.filter(a => a.el.classList.contains('fx-ghost'));
    assert.equal(parts.length, 2);
    parts.forEach(p => assert.equal(p.options.duration, meet));
    const fused = document.querySelector('#player-monster-0 .card');
    assert.ok(asked.some(a => a.el === fused && a.options.delay === meet), 'it springs out then');
    page.close();
});

test('motion only moves, sizes and fades, so a phone never repaints for it', { skip }, async () => {
    const page = play();
    const asked = watchMotion(page);
    await attack(page, '9', '4');
    const free = ['transform', 'translate', 'scale', 'rotate', 'opacity', 'offset', 'easing', 'strokeDashoffset'];
    assert.ok(asked.length > 8);
    asked.flatMap(a => a.frames).forEach(frame => Object.keys(frame).forEach(key => assert.ok(free.includes(key), `${key} repaints`)));
    page.close();
});
