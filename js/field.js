/**
 * The field: the ground on each side of the board takes after the monsters standing on it.
 *
 * - Each monster changes the ground of its own lane: hearts burn it, diamonds push crystal up through it,
 *   clubs grow over it, spades flood it. The stronger the monster, the taller and brighter its land.
 * - Lanes with no monster are claimed by the nearest one, so a lone monster holds the whole side and two or
 *   three share it. Where two lands meet they run into each other.
 * - A fusion brings the lands of both its cards at once.
 * - With no monsters the ground is bare rock. When a monster leaves, its land goes with it.
 *
 * The land is kept darker and duller than any card (see LANDS), so the monsters stay the brightest thing
 * on the board. It is only a picture: it changes no strength and no rule.
 *
 * Field.read(cards) says which lands a side has, Field.svg(land) draws one, Field.update(area, cards) shows them.
 */
const Field = (() => {
    // One unit is a hundredth of a field card's height, so the lanes line up with the cards at any size
    // The picture is wider than most screens show, so that there is land to the very edge of a wide one
    const W = 720, H = 190, MID = W / 2;
    const LANES = [MID - 90.7, MID, MID + 90.7];
    const FLOOR = 192;
    const INK = '#12061F';

    // Every color here is darker than the middle tones of the same suit's monsters (js/art.js)
    const LANDS = {
        hearts:   { deep: '#350B2B', wash: '#741B42', far: '#4F1036', near: '#7A1D44', edge: '#9A2C50', spark: '#C25A3C' },
        diamonds: { deep: '#33141F', wash: '#75401B', far: '#50251E', near: '#70401F', edge: '#8E5A28', spark: '#2A7C86' },
        clubs:    { deep: '#08262D', wash: '#125F49', far: '#0C4239', near: '#17694E', edge: '#2F8560', spark: '#94792F' },
        spades:   { deep: '#140E42', wash: '#2F43A6', far: '#212E80', near: '#3449A8', edge: '#4F69C6', spark: '#853F88' }
    };

    const n = v => Math.round(v * 10) / 10;

    /** The same numbers every time for the same land, so a land looks the same whenever it is drawn */
    function seeded(text) {
        let a = 7;
        for (const ch of text) a = (a * 31 + ch.charCodeAt(0)) | 0;
        return () => {
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
    const inked = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"`;
    const line = (d, color, width) =>
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const at = (x, y, turn, body, flip = 1) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${flip} 1)">${body}</g>`;

    /*
     * What grows on each land. Each is drawn standing on 0,0, `h` tall. `r` is the land's own random.
     */
    const GROWS = {
        hearts: [
            (h, c) => { // a horn of rock with a glowing crack
                const w = h * 0.24;
                return shape(`M${n(-w)} 0C${n(-w)} ${n(-h * 0.45)} ${n(-w * 0.5)} ${n(-h * 0.8)} ${n(w * 1.1)} ${n(-h)}C${n(w * 0.7)} ${n(-h * 0.7)} ${n(w * 1.2)} ${n(-h * 0.4)} ${n(w * 1.2)} 0Z`, c.near, inked)
                    + line(`M${n(w * 0.1)} ${n(-h * 0.62)}L${n(-w * 0.2)} ${n(-h * 0.42)}L${n(w * 0.35)} ${n(-h * 0.3)}L${n(w * 0.05)} ${n(-h * 0.08)}`, c.spark, 1.8);
            },
            (h, c) => { // a flame
                const w = h * 0.3;
                const flame = (k, fill, extra) => shape(`M${n(-w * k)} ${n(-h * 0.16)}C${n(-w * 1.3 * k)} ${n(-h * 0.5 * k)} ${n(-w * 0.2 * k)} ${n(-h * 0.6 * k)} ${n(w * 0.1 * k)} ${n(-h * k)}C${n(w * 0.5 * k)} ${n(-h * 0.7 * k)} ${n(w * 1.4 * k)} ${n(-h * 0.5 * k)} ${n(w * k)} ${n(-h * 0.16)}C${n(w * 0.7 * k)} 0 ${n(-w * 0.7 * k)} 0 ${n(-w * k)} ${n(-h * 0.16)}Z`, fill, extra);
                return flame(1, c.edge, inked) + flame(0.56, c.spark, 'opacity="0.75"');
            }
        ],
        diamonds: [
            (h, c) => { // a cluster of crystal
                const one = (w, k, fill, light) => shape(`M${-w} 0L${-w} ${n(-k * 0.72)}L0 ${n(-k)}L${w} ${n(-k * 0.72)}L${w} 0Z`, fill, inked)
                    + shape(`M${n(-w * 0.1)} 0L${n(-w * 0.1)} ${n(-k * 0.9)}L${n(w * 0.8)} ${n(-k * 0.7)}L${n(w * 0.8)} 0Z`, light, 'opacity="0.55"');
                const w = Math.max(4, h * 0.13);
                return at(-w * 1.5, 0, -20, one(n(w * 0.8), h * 0.62, c.spark, '#1B5C68'))
                    + at(w * 1.6, 0, 18, one(n(w * 0.8), h * 0.7, c.spark, '#1B5C68')) + one(n(w), h, c.spark, '#1B5C68');
            },
            (h, c) => { // a cut block of stone
                const w = h * 0.36;
                return shape(`M${n(-w)} 0L${n(-w)} ${n(-h * 0.66)}L${n(-w * 0.5)} ${n(-h)}L${n(w * 0.6)} ${n(-h * 0.92)}L${n(w)} ${n(-h * 0.5)}L${n(w)} 0Z`, c.near, inked)
                    + shape(`M${n(-w * 0.84)} ${n(-h * 0.62)}L${n(-w * 0.42)} ${n(-h * 0.9)}L${n(w * 0.5)} ${n(-h * 0.83)}L${n(w * 0.1)} ${n(-h * 0.55)}Z`, c.edge, 'opacity="0.7"');
            }
        ],
        clubs: [
            (h, c) => { // a fan of leaves
                const leaf = (k, fill) => {
                    const w = k * 0.22;
                    return shape(`M0 0C${n(-w * 1.6)} ${n(-k * 0.35)} ${n(-w)} ${n(-k * 0.8)} 0 ${n(-k)}C${n(w)} ${n(-k * 0.8)} ${n(w * 1.6)} ${n(-k * 0.35)} 0 0Z`, fill, inked)
                        + line(`M0 ${n(-k * 0.08)}L0 ${n(-k * 0.76)}`, c.edge, 1.6);
                };
                return at(0, 0, -44, leaf(h * 0.74, c.far)) + at(0, 0, 44, leaf(h * 0.74, c.far))
                    + at(0, 0, -20, leaf(h * 0.92, c.near)) + at(0, 0, 21, leaf(h, c.near));
            },
            (h, c) => { // a mushroom
                const w = h * 0.42;
                return shape(`M${n(-w * 0.26)} 0L${n(-w * 0.2)} ${n(-h * 0.6)}H${n(w * 0.2)}L${n(w * 0.26)} 0Z`, '#4E6B55', inked)
                    + shape(`M${n(-w)} ${n(-h * 0.5)}C${n(-w)} ${n(-h * 1.14)} ${n(w)} ${n(-h * 1.14)} ${n(w)} ${n(-h * 0.5)}C${n(w * 0.5)} ${n(-h * 0.42)} ${n(-w * 0.5)} ${n(-h * 0.42)} ${n(-w)} ${n(-h * 0.5)}Z`, c.near, inked)
                    + `<circle cx="${n(-w * 0.35)}" cy="${n(-h * 0.74)}" r="${n(h * 0.07)}" fill="${c.spark}"/><circle cx="${n(w * 0.3)}" cy="${n(-h * 0.66)}" r="${n(h * 0.05)}" fill="${c.spark}"/>`;
            },
            (h, c) => // a curling vine
                line(`M0 0C${n(-h * 0.2)} ${n(-h * 0.4)} ${n(h * 0.1)} ${n(-h * 0.6)} ${n(-h * 0.06)} ${n(-h * 0.86)}C${n(-h * 0.14)} ${n(-h)} ${n(-h * 0.36)} ${n(-h * 0.96)} ${n(-h * 0.32)} ${n(-h * 0.8)}C${n(-h * 0.3)} ${n(-h * 0.72)} ${n(-h * 0.2)} ${n(-h * 0.76)} ${n(-h * 0.22)} ${n(-h * 0.82)}`, INK, 7)
                + line(`M0 0C${n(-h * 0.2)} ${n(-h * 0.4)} ${n(h * 0.1)} ${n(-h * 0.6)} ${n(-h * 0.06)} ${n(-h * 0.86)}C${n(-h * 0.14)} ${n(-h)} ${n(-h * 0.36)} ${n(-h * 0.96)} ${n(-h * 0.32)} ${n(-h * 0.8)}C${n(-h * 0.3)} ${n(-h * 0.72)} ${n(-h * 0.2)} ${n(-h * 0.76)} ${n(-h * 0.22)} ${n(-h * 0.82)}`, c.edge, 3.4)
        ],
        spades: [
            (h, c) => { // a breaking wave
                const w = h * 0.62;
                return shape(`M${n(-w)} 0C${n(-w * 0.8)} ${n(-h * 0.6)} ${n(-w * 0.2)} ${n(-h)} ${n(w * 0.35)} ${n(-h * 0.94)}C${n(w * 0.8)} ${n(-h * 0.88)} ${n(w * 0.95)} ${n(-h * 0.56)} ${n(w * 0.66)} ${n(-h * 0.46)}C${n(w * 0.6)} ${n(-h * 0.66)} ${n(w * 0.3)} ${n(-h * 0.7)} ${n(w * 0.16)} ${n(-h * 0.52)}C${n(-w * 0.05)} ${n(-h * 0.3)} ${n(w * 0.3)} ${n(-h * 0.06)} ${n(w)} 0Z`, c.near, inked)
                    + line(`M${n(-w * 0.62)} ${n(-h * 0.24)}C${n(-w * 0.4)} ${n(-h * 0.62)} ${n(-w * 0.1)} ${n(-h * 0.8)} ${n(w * 0.26)} ${n(-h * 0.8)}`, c.edge, 2);
            },
            (h, c) => { // a branch of coral
                const d = `M0 0V${n(-h * 0.5)}M0 ${n(-h * 0.3)}C${n(-h * 0.24)} ${n(-h * 0.38)} ${n(-h * 0.26)} ${n(-h * 0.5)} ${n(-h * 0.24)} ${n(-h * 0.76)}M0 ${n(-h * 0.46)}C${n(h * 0.04)} ${n(-h * 0.7)} ${n(-h * 0.02)} ${n(-h * 0.8)} 0 ${n(-h)}M0 ${n(-h * 0.2)}C${n(h * 0.22)} ${n(-h * 0.28)} ${n(h * 0.26)} ${n(-h * 0.4)} ${n(h * 0.24)} ${n(-h * 0.64)}`;
                return line(d, INK, 9) + line(d, c.spark, 5);
            },
            (h, c) => // a ribbon of weed
                shape(`M-5 0C${n(-h * 0.2)} ${n(-h * 0.3)} ${n(h * 0.14)} ${n(-h * 0.5)} ${n(-h * 0.04)} ${n(-h)}C${n(h * 0.24)} ${n(-h * 0.56)} ${n(-h * 0.04)} ${n(-h * 0.3)} 6 0Z`, c.near, inked)
        ]
    };

    /** The lie of the ground, from x0 to x1, in the way of each land */
    function ground(suit, x0, x1, high, random) {
        const step = { hearts: 26, diamonds: 30, clubs: 34, spades: 30 }[suit] || 44;
        let d = `M${n(x0)} ${FLOOR + 6}L${n(x0)} ${n(FLOOR - high * 0.6)}`;
        for (let x = x0; x < x1; x += step) {
            const up = FLOOR - high * (0.55 + random() * 0.45);
            const next = Math.min(x + step, x1), mid = (x + next) / 2, down = FLOOR - high * 0.5;
            d += suit === 'hearts' ? `L${n(mid)} ${n(up)}L${n(next)} ${n(down)}`
                : suit === 'diamonds' ? `L${n(x + (next - x) * 0.2)} ${n(up)}L${n(x + (next - x) * 0.75)} ${n(up)}L${n(next)} ${n(down)}`
                : suit === 'spades' ? `Q${n(mid)} ${n(up - high * 0.3)} ${n(next)} ${n(down)}`
                : `C${n(x + step * 0.1)} ${n(up - high * 0.2)} ${n(next - step * 0.1)} ${n(up - high * 0.2)} ${n(next)} ${n(down)}`;
        }
        return `${d}L${n(x1)} ${FLOOR + 6}Z`;
    }

    /** How tall things may grow at x: low between the cards, tall where no card stands */
    function room(x) {
        const out = Math.abs(x - MID);
        return out < 80 ? 26 : out < 128 ? 26 + (out - 80) * 1.1 : Math.min(104, 84 + (out - 128) * 1.1);
    }

    const POWER = { small: 0.58, middle: 0.78, big: 1, fusion: 1.06 };

    /** The bare ground under everything: rock, with nothing growing on it */
    function bare() {
        const random = seeded('bare');
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">`
            + `<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#200E3C"/><stop offset="1" stop-color="#321A58"/></linearGradient></defs>`
            + `<rect width="${W}" height="${H}" fill="url(#g)"/>`
            + shape(ground('bare', 0, W, 64, random), '#3A2064', 'opacity="0.55"')
            + shape(ground('bare', 0, W, 34, random), '#45287A', 'opacity="0.6"') + '</svg>';
    }

    /**
     * One monster's land
     * @param {{lane: number, suits: string[], power: string, from: number, to: number}} land - see read()
     */
    function svg({ lane, suits, power, from, to }) {
        const random = seeded(`${lane}${suits}${power}${from}`);
        const [first, second = first] = suits.map(s => LANDS[s]);
        const k = POWER[power];
        // Lanes count from 0 to 3 at the edges; a land runs out over the ones beside it
        const edge = i => i <= 0 ? -40 : i >= 3 ? W + 40 : LANES[0] + (i - 0.5) * (LANES[1] - LANES[0]);
        const x0 = edge(from), x1 = edge(to);
        const blend = 26, span = x1 - x0 + 2 * blend;
        const share = n(100 * 2 * blend / span);
        const open = from <= 0, shut = to >= 3;
        // A side with one land has no edges to soften. Masks are slow to paint, so only draw one when it shows
        const soft = !(open && shut);
        let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>`
            + (soft ? `<linearGradient id="side"><stop offset="0" stop-color="#fff" stop-opacity="${open ? 1 : 0}"/><stop offset="${share}%" stop-color="#fff"/>`
            + `<stop offset="${n(100 - share)}%" stop-color="#fff"/><stop offset="100%" stop-color="#fff" stop-opacity="${shut ? 1 : 0}"/></linearGradient>`
            + `<mask id="m" maskUnits="userSpaceOnUse" x="${n(x0 - blend)}" y="0" width="${n(span)}" height="${H}"><rect x="${n(x0 - blend)}" width="${n(span)}" height="${H}" fill="url(#side)"/></mask>` : '')
            + `<linearGradient id="wash" x2="0" y2="1"><stop offset="0" stop-color="${second.deep}"/><stop offset="0.45" stop-color="${second === first ? first.deep : second.wash}"/><stop offset="1" stop-color="${first.wash}"/></linearGradient>`
            + `</defs><g${soft ? ' mask="url(#m)"' : ''}>`
            + `<rect x="-60" width="${W + 120}" height="${H}" fill="url(#wash)" opacity="${n(0.6 + k * 0.36)}"/>`
            + shape(ground(suits[suits.length - 1], x0 - blend, x1 + blend, 70 * k, random), second.far, 'opacity="0.85"')
            + shape(ground(suits[0], x0 - blend, x1 + blend, 34 * k, random), first.far, inked) + '</g>';

        // Things growing, from the back (tall, at the sides) to the front
        const things = [];
        let i = Math.floor(random() * 3);
        for (let x = Math.max(6, x0 + 8); x < Math.min(W - 4, x1 - 4); x += 21 + random() * 9) {
            const suit = suits[i % suits.length];
            const kinds = GROWS[suit];
            const height = room(x) * k * (0.62 + random() * 0.38);
            things.push([height, at(x, FLOOR - 4 - random() * 6, (random() - 0.5) * 12,
                kinds[Math.floor(i / suits.length) % kinds.length](height, LANDS[suit]), random() < 0.5 ? -1 : 1)]);
            i++;
        }
        things.sort((a, b) => b[0] - a[0]);
        return `${out}${things.map(t => t[1]).join('')}</svg>`;
    }

    const cache = new Map();
    function url(key, draw) {
        if (!cache.has(key)) cache.set(key, `data:image/svg+xml,${encodeURIComponent(draw())}`);
        return cache.get(key);
    }

    /**
     * Which lands a side has
     * @param {Array<Card|null>} cards - what stands in the three monster spaces
     * @returns {Array<{lane, suits, power, from, to, key}>} from and to are lane edges, 0 to 3
     */
    function read(cards) {
        const lanes = cards.map((card, lane) => card && lane).filter(lane => typeof lane === 'number');
        return lanes.map((lane, i) => {
            const card = cards[lane];
            const strength = calculateMonsterStrength(card);
            const suits = [...new Set(card.isFusion ? card.fusionCards.map(c => c.suit) : [card.suit])];
            const power = card.isFusion ? 'fusion' : strength >= 8 ? 'big' : strength >= 5 ? 'middle' : 'small';
            // An empty lane between two monsters is split down its middle
            const from = i === 0 ? 0 : (lanes[i - 1] + 1 + lane) / 2;
            const to = i === lanes.length - 1 ? 3 : (lane + 1 + lanes[i + 1]) / 2;
            return { lane, suits, power, from, to, key: [lane, suits.join('+'), power, from, to].join(' ') };
        });
    }

    /**
     * Show a side's lands: new ones rise from their monster's lane, old ones fade away
     * @param {HTMLElement} area - .player-area
     * @param {Array<Card|null>} cards
     * @param {boolean} [still] - change at once, when nothing on the board really moved
     */
    function update(area, cards, still = false) {
        if (!area) return;
        let field = area.querySelector('.field');
        if (!field) {
            field = document.createElement('div');
            field.className = 'field';
            field.setAttribute('aria-hidden', 'true');
            field.style.backgroundImage = `url("${url('bare', bare)}")`;
            area.prepend(field);
        }
        const lands = read(cards);
        const wanted = new Set(lands.map(land => land.key));
        const shown = new Set();
        const same = new Set(); // monsters that stay, though their land now ends somewhere else
        const monster = key => key.split(' ').slice(0, 3).join(' ');
        field.querySelectorAll('.field-land:not(.leaving)').forEach(el => {
            if (wanted.has(el.dataset.land)) shown.add(el.dataset.land);
            else if (still) el.remove();
            else {
                same.add(monster(el.dataset.land));
                el.classList.add('leaving');
                Fx.play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }).then(() => el.remove());
            }
        });
        if (still) field.querySelectorAll('.leaving').forEach(el => el.remove());
        lands.filter(land => !shown.has(land.key)).forEach(land => {
            const el = document.createElement('div');
            el.className = 'field-land';
            el.dataset.land = land.key;
            el.style.backgroundImage = `url("${url(land.key, () => svg(land))}")`;
            el.style.transformOrigin = `${n(50 + (LANES[land.lane] - MID) / W * 100)}% 100%`;
            field.appendChild(el);
            if (still) return;
            const low = Fx.reducedMotion() || same.has(monster(land.key)) ? 'none' : 'scale(0.9, 0.55)';
            Fx.play(el, [{ opacity: 0, transform: low }, { opacity: 1, transform: 'none' }],
                { duration: 800, delay: 140, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
        });
    }

    return { read, svg, bare, update, LANDS };
})();
