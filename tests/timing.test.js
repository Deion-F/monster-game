/**
 * Sounds and results come at the moment they belong to on screen.
 * jsdom has no clock for animations, so these check what is asked for and in which order.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, skip } = require('./helpers/screen');

/** A game on the player's turn, with every sound and animation noted down */
function play(look = 'clay') {
    const page = openPage();
    const { read } = page;
    read('Look').choose(look);
    page.sounds = [];
    page.events = [];
    page.read('Sfx').play = (name, wait = 0) => { page.sounds.push({ name, wait, at: page.window.performance.now() + wait }); page.events.push(name); };
    const Fx = read('Fx');
    const enter = Fx.enter;
    page.entrances = [];
    Fx.enter = (el, kind, wait = 0) => { page.entrances.push({ kind, wait, at: page.window.performance.now() + wait }); return enter(el, kind, wait); };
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
        const after = sounds[i].at - card.at;
        assert.ok(after > 0 && after < page.read('Fx.ENTER_MS').draw, 'the sound falls inside that card\'s own move');
        if (i) assert.ok(card.at > cards[i - 1].at, 'one after another');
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

const FREE = ['transform', 'translate', 'scale', 'rotate', 'opacity', 'offset', 'easing', 'strokeDashoffset'];
const looks = fs.readdirSync(path.join(__dirname, '../js')).map(file => /^look-(\w+)\.js$/.exec(file)).filter(Boolean).map(m => m[1]);

for (const look of looks) {
    test(`${look}: motion only moves, sizes and fades, so a phone never repaints for it`, { skip }, async () => {
        const page = play(look);
        // Everything has a place, so that broken cards and turned traps are shown too
        page.window.Element.prototype.getBoundingClientRect = () => ({ left: 10, top: 10, right: 110, bottom: 150, width: 100, height: 140, x: 10, y: 10 });
        const asked = watchMotion(page);
        await attack(page, '9', '4');
        assert.ok(asked.length > 8);
        assert.ok(asked.some(a => a.el.classList.contains('fx-destroy')), 'the loser breaks');
        const { Fx, Card, Look } = page.read('({ Fx, Card, Look })');
        for (const kind of ['draw', 'place']) Fx.enter(new Card('hearts', '10').getElement(), kind, 0, { weight: 10 });
        const { motion } = Look.current;
        const described = [2, 6, 10, 20].map(weight => motion.land(weight).frames);
        [...asked.map(a => a.frames), ...described].flat().forEach(frame =>
            Object.keys(frame).forEach(key => assert.ok(FREE.includes(key), `${key} repaints`)));
        page.close();
    });

    test(`${look}: a beaten monster breaks in the look's own way, and a trap keeps facing its owner`, { skip }, () => {
        const page = play(look);
        const { Fx, Card, Look } = page.read('({ Fx, Card, Look })');
        const asked = watchMotion(page);
        const place = { left: 10, top: 10, width: 100, height: 140 };
        const beaten = new Card('hearts', '9');
        Fx.ghost(beaten.getElement(), place, 'monster-space', 'destroy');
        const { pieces, ms } = Look.current.motion.destroy;
        const parts = page.$$('.fx-destroy .fx-piece');
        assert.equal(parts.length, pieces ? pieces.length : 0);
        assert.equal(page.$$('.fx-destroy .card').length, pieces ? pieces.length : 1, 'the whole card is gone once it is in pieces');
        parts.forEach(part => assert.ok(part.style.clipPath.startsWith('polygon'), 'cut once, before it moves'));
        asked.forEach(a => assert.equal(a.options.duration, ms, 'all of it ends together'));
        asked.length = 0;
        Fx.ghost(new Card('spades', 'A').getElement(), place, 'trap-space', 'reveal', true);
        assert.ok(asked.length >= 2);
        asked.flatMap(a => a.frames).forEach(frame => assert.ok(!('rotate' in frame)));
        page.close();
    });

    test(`${look}: the sounds of fusing and of a trap peak at their moment`, { skip }, () => {
        const page = play(look);
        const { sounds } = page.read('Look').current;
        for (const name of ['fusion', 'trap']) {
            const bytes = fs.readFileSync(path.join(__dirname, `../assets/looks/${look}/sfx/${sounds[name].files[0]}.wav`));
            const rate = bytes.readUInt32LE(24), from = bytes.indexOf('data') + 8, window = Math.round(rate * 0.012);
            let best = 0, peak = 0;
            for (let i = 0; i + window < (bytes.length - from) / 2; i += Math.round(window / 4)) {
                let sum = 0;
                for (let k = 0; k < window; k++) sum += bytes.readInt16LE(from + 2 * (i + k)) ** 2;
                if (sum > best) { best = sum; peak = (i + window / 2) / rate * 1000; }
            }
            assert.ok(Math.abs(peak - sounds[name].at) < 60, `${name} peaks at ${Math.round(peak)} ms, not ${sounds[name].at}`);
        }
        page.close();
    });
}
