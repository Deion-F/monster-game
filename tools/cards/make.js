/**
 * Paints the cards of a look and saves them where the game reads them (assets/looks/<look>/cards).
 * A picture that is already there is left alone, so delete the ones to paint again.
 *
 *   npm install --no-save @resvg/resvg-js sharp
 *   node tools/cards/make.js          every card, the back and all 576 fusions. About 25 minutes
 *   node tools/cards/make.js 0 4      only one part in four, so that four can run side by side
 *
 * The drawing is SVG with lights that a phone would be slow to draw, so it is done here, once.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { Resvg } = require('@resvg/resvg-js');

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const CARD = { width: 250, height: 352 };

const LOOKS = {
    clay: {
        single: suit => require(`./clay-${suit}`),
        joker: () => require('./jokers').clay(),
        back: () => require('./clay-back').back(),
        fusion: (strong, weak) => require('./clay-fusion').fusion(strong, weak),
    },
};

/** Drawn with room round it, since the renderer trips over soft shapes that hang far off the edge */
async function paint(svg, width) {
    const room = 120, k = width / CARD.width, height = Math.round(CARD.height * k);
    const sheet = svg
        .replace(/viewBox="[^"]*"/, `viewBox="${-room} ${-room} ${CARD.width + 2 * room} ${CARD.height + 2 * room}"`)
        .replace(/(<svg[^>]*?) width="[^"]*"/, '$1')
        .replace(/(<svg[^>]*?) height="[^"]*"/, '$1');
    const png = new Resvg(sheet, { fitTo: { mode: 'width', value: Math.round((CARD.width + 2 * room) * k) } }).render().asPng();
    return sharp(png).extract({ left: Math.round(room * k), top: Math.round(room * k), width, height }).png().toBuffer();
}

/** Every picture of a look: [file name, what draws it, width to draw at, width to save at, quality] */
function pictures(look) {
    const all = [
        ['joker', look.joker, 640, 440, 80],
        ['back', look.back, 640, 300, 80],
    ];
    for (const suit of SUITS) {
        for (const rank of RANKS) all.push([`${suit}-${rank}`, () => look.single(suit)[rank](), 640, 440, 80]);
    }
    // Two of the same number can't fuse, and the stronger one always gives the body
    for (const a of SUITS) for (let strong = 3; strong <= 10; strong++) {
        for (const b of SUITS) for (let weak = 2; weak < strong; weak++) {
            all.push([`fused/${a}-${strong}+${b}-${weak}`,
                () => look.fusion({ suit: a, value: String(strong) }, { suit: b, value: String(weak) }), 410, 410, 78]);
        }
    }
    return all;
}

(async () => {
    const [part = 0, parts = 1] = process.argv.slice(2).map(Number);
    for (const [name, look] of Object.entries(LOOKS)) {
        const folder = path.join(__dirname, '../../assets/looks', name, 'cards');
        fs.mkdirSync(path.join(folder, 'fused'), { recursive: true });
        for (const [i, [file, draw, width, saved, quality]] of pictures(look).entries()) {
            const to = path.join(folder, `${file}.webp`);
            if (i % parts !== part || fs.existsSync(to)) continue;
            await sharp(await paint(draw(), width)).resize(saved).webp({ quality, effort: 6 }).toFile(to);
            console.log(`${name}/${file}`);
        }
    }
})();
