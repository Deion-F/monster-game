/** The card pictures: every face and fusion has its own, and cards and banner chips show them */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const { openPage, skip } = require('./helpers/screen');

const root = path.join(__dirname, '..');

/** Just enough of a page to build a card in */
class El {
    constructor() {
        this.children = [];
        this.dataset = {};
        this.style = {};
        this.textContent = '';
        const names = this.names = new Set();
        this.classList = { add: (...n) => n.forEach(x => names.add(x)), contains: n => names.has(n) };
    }
    set className(text) { text.split(' ').forEach(n => this.names.add(n)); }
    appendChild(el) { this.children.push(el); return el; }
    text(name) { return this.children.filter(el => el.names.has(name)).map(el => String(el.textContent)).join(); }
}

const context = vm.createContext({ console, window: {}, document: { createElement: () => new El(), addEventListener() {} } });
const files = ['constants', 'utils', 'looks', 'look-clay', 'look-paper', 'look-glass', 'art', 'card', 'fx'];
vm.runInContext(files.map(f => fs.readFileSync(path.join(root, 'js', `${f}.js`), 'utf8')).join('\n;\n'), context);
const { CardArt, Card, Fx, LOOKS, Look } = vm.runInContext('({ CardArt, Card, Fx, LOOKS, Look })', context);

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const NUMBERS = ['2', '3', '4', '5', '6', '7', '8', '9', '10'];
const card = (value, suit) => Object.assign(new Card(suit, value), { faceUp: true });
const suited = values => SUITS.flatMap(suit => values.map(value => card(value, suit)));
const joker = () => card('JOKER', 'joker');
/** Every pair the rules let you fuse: two monsters of different strength */
const fusions = () => suited(NUMBERS).flatMap(strong => suited(NUMBERS)
    .filter(weak => Number(weak.value) < Number(strong.value))
    .map(weak => Card.createFusion(strong, weak)));

/** The picture file of a card, checked to be a picture of a card's shape and light enough for a phone */
function picture(card, most) {
    const bytes = fs.readFileSync(path.join(root, CardArt.url(card)));
    assert.equal(bytes.toString('latin1', 0, 4) + bytes.toString('latin1', 8, 12), 'RIFFWEBP');
    const at = bytes.indexOf('VP8X') + 12, side = i => bytes.readUIntLE(at + i, 3) + 1;
    assert.ok(Math.abs(side(0) / side(3) - 250 / 352) < 0.01, `${CardArt.url(card)} is not the shape of a card`);
    assert.ok(side(0) >= 400, 'sharp enough for the large view of a card');
    assert.ok(bytes.length < most, `${CardArt.url(card)} is ${bytes.length} bytes`);
    return bytes.toString('base64');
}

for (const look of Object.keys(LOOKS)) {
    test(`${look}: each of the 53 faces has its own picture, and so has the back`, () => {
        Look.choose(look);
        const faces = [...suited([...NUMBERS, 'A', 'J', 'Q', 'K']), joker()].map(c => picture(c, 40000));
        assert.equal(new Set(faces).size, 53);
        assert.ok(fs.existsSync(path.join(root, Look.file('cards/back.webp'))));
    });

    test(`${look}: every pair of monsters that can fuse has a picture of its own`, () => {
        Look.choose(look);
        const all = fusions().map(f => picture(f, 40000));
        assert.equal(all.length, 576);
        assert.equal(new Set(all).size, 576);
    });
}

test('a fusion looks the same whichever card was picked first', () => {
    const [nine, four] = [card('9', 'hearts'), card('4', 'clubs')];
    assert.equal(CardArt.url(Card.createFusion(nine, four)), CardArt.url(Card.createFusion(four, nine)));
});

test('a fusion shows its stronger monster until its own picture is there', () => {
    const [nine, four] = [card('9', 'hearts'), card('4', 'clubs')];
    const fusion = Card.createFusion(nine, four);
    for (const shown of [fusion.getElement(), Fx.chip(fusion)]) {
        assert.equal(shown.style.backgroundImage, `url("${CardArt.url(fusion)}"), url("${CardArt.url(nine)}")`);
    }
});

test('a card shows its picture, with only what can change on top', () => {
    const nine = card('9', 'hearts');
    const field = nine.getElement();
    assert.equal(field.style.backgroundImage, `url("${CardArt.url(nine)}")`);
    assert.equal(field.text('monster-strength'), '9');
    assert.equal(nine.getElement(true).text('card-type'), 'Big Monster');

    const fusion = Card.createFusion(nine, card('4', 'clubs'));
    assert.equal(fusion.getElement().text('fusion-value'), '13');
    fusion.kingWeakened = 1;
    assert.equal(fusion.getElement().text('fusion-value'), String(vm.runInContext('applyKingHalvings(13, 1)', context)));

    const king = card('K', 'spades');
    assert.equal(king.getElement().text('trap-status-badge'), 'Next turn');
    assert.notEqual(king.getElement(true).text('card-type'), '');

    king.flipFaceDown();
    assert.equal(king.getElement().style.backgroundImage, undefined, 'a face-down card gives nothing away');
});

test('banner chips name the card on its picture', () => {
    const name = item => Fx.chip(item).text('fx-chip-name');
    assert.equal(name(card('10', 'spades')), '10♠');
    assert.equal(name(joker()), '★');
    assert.equal(name(Card.createFusion(card('10', 'spades'), card('7', 'hearts'))), '17');
    assert.equal(name({ card: card('A', 'clubs'), faceDown: true }), '');
});

test('only the pictures of cards that may turn up soon are fetched', { skip }, async () => {
    const page = openPage();
    const fetched = page.pictures;
    assert.equal(fetched.size, 0, 'nothing for the table behind the start screen');
    page.click('#start-game');
    const { game } = page.window;
    await page.until(() => game.currentPhase === 'Setup' && game.currentPlayer, 'the first Setup');
    game.bot.performTurn = async () => {};
    const hands = [...game.player.hand, ...game.bot.hand];
    hands.forEach(c => assert.ok(fetched.has(page.read('CardArt').url(c))));
    assert.ok(fetched.size <= hands.length + 6, `${fetched.size} pictures for ${hands.length} cards in hand`);

    // Choosing what to fuse fetches the fusions it could become
    const Own = page.read('Card');
    game.currentPlayer = game.player;
    game.player.monsterSpaces[0].card = new Own('hearts', '8');
    game.player.hand = [new Own('spades', '3'), new Own('clubs', '5'), new Own('clubs', '9'), new Own('clubs', 'K')];
    fetched.clear();
    game.ui.showFusionDialog(0);
    assert.deepEqual([...fetched].filter(a => a.includes('fused')).map(a => a.split('/').pop()).sort(),
        ['hearts-8+clubs-5.webp', 'hearts-8+spades-3.webp']);
    page.close();
});
