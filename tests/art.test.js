/** The card pictures: every face and fusion has its own, and cards and banner chips show them */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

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
const files = ['constants', 'utils', 'art', 'card', 'fx'];
vm.runInContext(files.map(f => fs.readFileSync(path.join(__dirname, '..', 'js', `${f}.js`), 'utf8')).join('\n;\n'), context);
const { CardArt, Card, Fx } = vm.runInContext('({ CardArt, Card, Fx })', context);

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const NUMBERS = ['2', '3', '4', '5', '6', '7', '8', '9', '10'];
const card = (value, suit) => Object.assign(new Card(suit, value), { faceUp: true });
const suited = values => SUITS.flatMap(suit => values.map(value => card(value, suit)));
const joker = () => card('JOKER', 'joker');

test('each of the 53 faces has its own picture', () => {
    const faces = [...suited([...NUMBERS, 'A', 'J', 'Q', 'K']), joker()].map(c => CardArt.svg(c));
    assert.equal(new Set(faces).size, 53);
    faces.forEach(svg => {
        assert.match(svg, /^<svg [^]*<\/svg>$/);
        assert.doesNotMatch(svg, /NaN|undefined/);
        assert.ok(svg.length < 30000);
    });
});

test('the four monsters of a rank are different creatures, not one in four colors', () => {
    // The body's outline is the shape its markings are clipped to
    const bodies = suited(NUMBERS).map(c => CardArt.svg(c).match(/<clipPath[^>]*><path d="([^"]+)"/)[1]);
    assert.equal(new Set(bodies).size, 36);
});

test('the four traps of a rank are different drawings, not one in four colors', () => {
    const shapes = suited(['A', 'J', 'Q', 'K']).map(c => CardArt.svg(c).replace(/#[0-9A-F]{6}/gi, '')
        .match(/<path d="[^"]+"/g).join(''));
    // Its corner names the suit, so count how much of a trap no other suit shares
    ['A', 'J', 'Q', 'K'].forEach((value, i) => {
        const four = SUITS.map((suit, s) => new Set(shapes[s * 4 + i].match(/d="[^"]+"/g)));
        four.forEach((own, s) => {
            const others = new Set(four.flatMap((set, o) => o === s ? [] : [...set]));
            assert.ok([...own].filter(d => !others.has(d)).length >= 8, `${value} of ${SUITS[s]}`);
        });
    });
});

test('every pair of monsters that can fuse makes a different picture', () => {
    const monsters = suited(NUMBERS);
    const fusions = monsters.flatMap(strong => monsters
        .filter(weak => Number(weak.value) < Number(strong.value))
        .map(weak => CardArt.svg(Card.createFusion(strong, weak))));
    assert.equal(fusions.length, 576);
    assert.equal(new Set(fusions).size, 576);
    fusions.forEach(svg => assert.doesNotMatch(svg, /NaN|undefined/));
});

test('a fusion looks the same whichever card was picked first', () => {
    const [nine, four] = [card('9', 'hearts'), card('4', 'clubs')];
    assert.equal(CardArt.url(Card.createFusion(nine, four)), CardArt.url(Card.createFusion(four, nine)));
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
