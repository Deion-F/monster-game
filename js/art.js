/**
 * Card art: every face is drawn here as SVG, from parts, when it is first needed.
 *
 * - Monsters: 36 creatures, a family of nine for each suit: hearts are fire and horns, diamonds stone and
 *   crystal, clubs the wild garden, spades the deep sea. Each is a set of parts (body, top, sides, back,
 *   eyes, mouth) hung on the anchors in MONSTERS. Size, horns, teeth and the glow behind it grow with the rank.
 * - Suits: each has its colors and leaves its mark on the chest.
 * - Fusions: the stronger card gives the body, arms and mouth; the weaker one gives its eyes, headgear and
 *   a second pair of limbs, in its own colors. 36 rank pairs times 16 suit pairs, no two alike.
 * - Traps show what they do, and the Joker is chaos.
 *
 * CardArt.svg(card) returns the drawing, CardArt.url(card) the same as an image address.
 */
const CardArt = (() => {
    const W = 250, H = 352; // a card's proportions
    const INK = '#1A0A2E';
    const BONE = '#FFF3DC';

    const SUITS = {
        hearts:   { base: '#FF4F7B', light: '#FF9DB0', shade: '#B81C58', horn: '#FFE0D2', bg: ['#C22A62', '#3C0A33'], glow: '#FF8FB0', eye: '#FFE14D' },
        diamonds: { base: '#FFA51F', light: '#FFD978', shade: '#D2590C', horn: '#FFF4D0', bg: ['#D9711A', '#47161F'], glow: '#FFD257', eye: '#4FF0E6' },
        clubs:    { base: '#3CCB74', light: '#A6F29A', shade: '#0E7F62', horn: '#F4F7C8', bg: ['#17906B', '#082B35'], glow: '#9BF57F', eye: '#FFD93B' },
        spades:   { base: '#5C8BFF', light: '#A9CBFF', shade: '#3142C4', horn: '#E3EAFF', bg: ['#3F55D8', '#140E45'], glow: '#86B4FF', eye: '#FF7BD5' }
    };

    // Suit marks, centered, about 100 tall
    const PIPS = {
        hearts: 'M0 46C-20 26-50 8-50-18C-50-40-34-50-22-50C-10-50-2-42 0-32C2-42 10-50 22-50C34-50 50-40 50-18C50 8 20 26 0 46Z',
        diamonds: 'M0-54C10-32 24-16 42 0C24 16 10 32 0 54C-10 32-24 16-42 0C-24-16-10-32 0-54Z',
        clubs: 'M0-50C16-50 26-38 26-25C26-19 24-14 21-10C38-14 52-2 52 13C52 28 40 38 27 38C18 38 11 34 7 28C8 38 12 46 18 50H-18C-12 46-8 38-7 28C-11 34-18 38-27 38C-40 38-52 28-52 13C-52-2-38-14-21-10C-24-14-26-19-26-25C-26-38-16-50 0-50Z',
        spades: 'M0-52C18-28 50-14 50 12C50 28 38 36 27 36C18 36 11 32 7 25C8 36 12 46 18 50H-18C-12 46-8 36-7 25C-11 32-18 36-27 36C-38 36-50 28-50 12C-50-14-18-28 0-52Z',
        joker: 'M0-54L13-17L52-17L21 7L32 45L0 22L-32 45L-21 7L-52-17L-13-17Z'
    };

    // Rank letters: outlines of Chakra Petch Bold (SIL Open Font License), 100 tall, [advance, path]
    const GLYPHS = {
        '0': [93, 'M8 -17V-83L24 -100H69L85 -83V-17L69 0H24ZM60 -17 66 -23V-77L60 -83H34L27 -77V-23L34 -17Z'],
        '1': [55, 'M25 -79 4 -68V-86L29 -100H45V0H25Z'],
        '2': [82, 'M6 -22 57 -69V-79L52 -83H29L24 -79V-69H5V-85L20 -100H61L76 -85V-63L26 -18V-16H77V0H6Z'],
        '3': [86, 'M5 -15V-31H24V-21L29 -17H55L60 -21V-37L55 -42H26V-59H55L60 -63V-79L55 -83H30L25 -79V-69H6V-85L21 -100H64L79 -85V-57L72 -50L79 -43V-15L64 0H20Z'],
        '4': [83, 'M50 -19H1V-38L46 -100H69V-35H81V-19H69V0H50ZM51 -35V-78H50L20 -37V-35Z'],
        '5': [87, 'M6 -15V-32H26V-21L31 -17H56L61 -21V-44L56 -49H8V-100H78V-83H27V-65H65L80 -50V-15L65 0H22Z'],
        '6': [89, 'M8 -15V-85L23 -100H66L82 -85V-70H62V-78L57 -83H32L27 -78V-55L36 -63H67L82 -48V-15L67 0H23ZM58 -17 63 -22V-41L58 -46H38L27 -36V-22L32 -17Z'],
        '7': [75, 'M51 -82V-83H1V-100H71V-82L31 0H10Z'],
        '8': [91, 'M7 -15V-43L16 -52L9 -59V-85L24 -100H67L83 -85V-59L75 -52L84 -43V-15L69 0H23ZM58 -59 63 -64V-78L58 -83H33L28 -78V-64L33 -59ZM60 -17 65 -22V-38L60 -43H32L27 -38V-22L32 -17Z'],
        '9': [90, 'M9 -15V-28H28V-22L33 -17H57L62 -22V-45L54 -36H23L7 -52V-85L23 -100H66L82 -85V-15L66 0H24ZM53 -53 62 -62V-78L57 -83H32L27 -78V-58L32 -53Z'],
        'A': [92, 'M37 -100H55L92 0H72L64 -22H29L20 0H1ZM59 -38 46 -76H46L33 -38Z'],
        'J': [83, 'M3 -17V-36H22V-24L29 -17H48L55 -23V-100H74V-17L58 0H20Z'],
        'Q': [100, 'M95 8 83 20 63 0H24L8 -16V-84L24 -100H76L92 -84V-16L82 -6ZM65 -17 73 -24V-76L65 -83H35L27 -76V-24L35 -17Z'],
        'K': [93, 'M9 -100H29V-58H44L68 -100H90L61 -50L92 0H70L44 -42H29V0H9Z'],
        'O': [100, 'M8 -16V-84L24 -100H76L92 -84V-16L76 0H24ZM65 -17 73 -24V-76L65 -83H35L27 -76V-24L35 -17Z'],
        'E': [87, 'M9 -100H82V-84H29V-58H77V-42H29V-16H82V0H9Z'],
        'R': [96, 'M88 -33V0H68V-29L60 -38H29V0H9V-100H72L87 -85V-54L78 -44ZM29 -54H63L68 -59V-79L63 -84H29Z'],
    };

    const n = v => Math.round(v * 100) / 100;

    /** A drawing in progress: collects gradients and keeps outlines the same weight at any scale */
    class Pen {
        constructor() { this.defs = []; this.scale = 1; }

        def(markup) {
            const id = `g${this.defs.length}`;
            this.defs.push(markup.replace('ID', id));
            return id;
        }

        radial(stops, cx = 0.36, cy = 0.28, r = 0.85) {
            return `url(#${this.def(`<radialGradient id="ID" cx="${cx}" cy="${cy}" r="${r}">${Pen.stops(stops)}</radialGradient>`)})`;
        }

        linear(stops, x2 = 0, y2 = 1) {
            return `url(#${this.def(`<linearGradient id="ID" x2="${x2}" y2="${y2}">${Pen.stops(stops)}</linearGradient>`)})`;
        }

        static stops(stops) {
            return stops.map(([at, color, opacity]) =>
                `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? '' : ` stop-opacity="${opacity}"`}/>`).join('');
        }

        /** An outlined shape */
        shape(d, fill, width = 5) {
            return `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${n(width / this.scale)}" stroke-linejoin="round" stroke-linecap="round"/>`;
        }

        /** A shape with no outline */
        flat(d, fill, opacity = 1) {
            return `<path d="${d}" fill="${fill}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
        }

        line(d, color = INK, width = 4, opacity = 1) {
            return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width / this.scale)}" stroke-linecap="round" stroke-linejoin="round"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
        }

        /** An arm: outlined, and fading into the body where they meet (its path starts and ends there, open) */
        arm(d, color) {
            return this.shape(d, this.linear([[0, color, 0], [0.17, color]], 1, 0));
        }

        /** A thick bent limb with an outline */
        limb(d, color, width) {
            return this.line(d, INK, width * this.scale + 9) + this.line(d, color, width * this.scale);
        }

        dot(x, y, r, fill, width = 5) {
            return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${n(width / this.scale)}"` : ''}/>`;
        }

        /** Draw something moved to x, y and scaled */
        at(x, y, scale, draw, turn = 0) {
            const before = this.scale;
            this.scale = before * Math.abs(scale);
            const inner = draw();
            this.scale = before;
            return `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${scale === 1 ? '' : ` scale(${n(scale)})`}">${inner}</g>`;
        }

        /** The same drawing on the right and, flipped, on the left */
        both(draw) {
            const half = draw();
            return `<g transform="scale(-1 1)">${half}</g>${half}`;
        }

        /**
         * An eye. `lid` covers that share of it from above and `tilt` slants the lid (positive: angry).
         */
        eye(x, y, r, { iris, lidColor, lid = 0, tilt = 0, slit = false, look = 0 }) {
            const k = 1 - 2 * lid;
            const w = Math.sqrt(Math.max(0, 1 - k * k)) * r;
            const lidPath = `M${n(-w)} ${n(-k * r)}A${n(r)} ${n(r)} 0 ${lid > 0.5 ? 1 : 0} 1 ${n(w)} ${n(-k * r)}Z`;
            return `<g transform="translate(${n(x)} ${n(y)})">${this.dot(0, 0, r, '#FFFDF7')}`
                + this.dot(look * r, r * 0.12, r * 0.6, iris, 0)
                + (slit ? `<ellipse cx="${n(look * r)}" cy="${n(r * 0.12)}" rx="${n(r * 0.17)}" ry="${n(r * 0.52)}" fill="${INK}"/>`
                    : this.dot(look * r, r * 0.12, r * 0.36, INK, 0))
                + this.dot(look * r - r * 0.24, -r * 0.16, r * 0.18, '#FFFFFF', 0)
                + (lid ? `<g transform="rotate(${tilt})">${this.shape(lidPath, lidColor)}</g>` : '')
                + '</g>';
        }

        /** A slanted, glowing eye: no white, a slit pupil. Drawn on the right side */
        glare(x, y, w, h, color, turn = -16) {
            const d = `M${-w} ${n(h * 0.3)}C${n(-w * 0.5)} ${-h} ${n(w * 0.4)} ${n(-h * 1.1)} ${w} ${n(-h * 0.5)}C${n(w * 0.8)} ${n(h * 0.7)} ${n(-w * 0.2)} ${n(h * 1.2)} ${-w} ${n(h * 0.3)}Z`;
            return `<g transform="translate(${x} ${y}) rotate(${turn})">${this.shape(d, color, 6)}`
                + `<ellipse rx="${n(w * 0.13)}" ry="${n(h * 0.62)}" fill="${INK}"/>`
                + `<ellipse cx="${n(-w * 0.4)}" cy="${n(-h * 0.2)}" rx="${n(w * 0.14)}" ry="${n(h * 0.18)}" fill="#fff"/></g>`;
        }

        /** Teeth: a row of triangles from x1 to x2 along y, pointing down (length above 0) or up */
        teeth(x1, x2, y, length, count, color = BONE, sag = 0) {
            const step = (x2 - x1) / count;
            let out = '';
            for (let i = 0; i < count; i++) {
                const x = x1 + i * step;
                const bend = u => y + sag * (1 - ((u - (x1 + x2) / 2) / ((x2 - x1) / 2)) ** 2);
                out += `M${n(x)} ${n(bend(x))}L${n(x + step / 2)} ${n(bend(x + step / 2) + length)}L${n(x + step)} ${n(bend(x + step))}Z`;
            }
            return this.shape(out, color, 2.5);
        }
    }

    // Pieces that several creatures of a family share

    /** A crystal standing on x, y */
    const shard = (p, x, y, w, h, turn, color) => p.at(x, y, 1, () =>
        p.shape(`M${n(-w / 2)} 0V${n(-h * 0.62)}L${n(w * 0.1)} ${-h}L${n(w / 2)} ${n(-h * 0.56)}V0Z`, color, 4)
        + p.flat(`M${n(-w / 2)} 0V${n(-h * 0.62)}L${n(w * 0.1)} ${-h}L${n(-w * 0.05)} ${n(-h * 0.5)}V0Z`, '#FFFFFF', 0.4), turn);

    /** A leaf growing from x, y; `turn` 0 points it up */
    const leaf = (p, x, y, length, width, turn, color) => p.at(x, y, 1, () =>
        p.shape(`M0 0C${-width} ${n(-length * 0.3)} ${n(-width * 0.8)} ${n(-length * 0.75)} 0 ${-length}C${n(width * 0.8)} ${n(-length * 0.75)} ${width} ${n(-length * 0.3)} 0 0Z`, color, 4)
        + p.line(`M0 -4V${n(-length * 0.66)}`, INK, 2.5, 0.55), turn);

    /** A tentacle: a limb with suckers at the given spots */
    const tentacle = (p, d, color, width, suckers, dot) => p.limb(d, color, width) + suckers.map(([x, y]) => p.dot(x, y, width * 0.2, dot, 0)).join('');

    /** A body with straight sides, for creatures of stone */
    const rock = ([start, ...points]) => [start, ...points.map(([x, y], i) => {
        const [a, b] = i ? points[i - 1] : start;
        return [a, b, x, y, x, y];
    })];

    /*
     * The creatures: a family for each suit, growing from the 2 up to the 10.
     *   hearts: fire and horns; diamonds: stone and crystal; clubs: the wild garden; spades: the deep sea
     * Coordinates: x is measured from the card's middle, y from its top.
     *   body: the right half of the outline, a start point and then curves (mirrored for the left half)
     *   skin: markings on the body, in the same coordinates; back: what stands behind it
     *   top, eyes, mouth: where those parts hang (y); side: the right shoulder; size: how big it is overall
     *   hat: the top sits over the body, not behind it, and ends at this height; floats: hovers over its shadow
     *   behind: the arms come from behind the body, so they join it at its edge and never cross the face
     * Parts are drawn around their own anchor, so a fusion can hang one creature's parts on another's body.
     */
    const MONSTERS = {};

    MONSTERS.hearts = {
        2: {
            size: 0.6, topAt: 206, eyesAt: 252, mouthAt: 283, sideAt: [42, 280], chestAt: 302, mark: 0.17,
            body: [[0, 203], [18, 210, 50, 234, 50, 270], [50, 300, 32, 314, 0, 314]],
            top: (p, c) => p.shape('M-15 12C-28-8-12-16-13-32C-5-28-1-22 1-15C6-26 5-38-2-50C20-38 28-10 15 12Z', c.eye)
                + p.flat('M-7 10C-13-2-3-8-4-16C4-10 12-2 7 10Z', '#FF7A2E'),
            side: (p, c) => p.arm('M-8-9C8-14 20-8 18 3C16 12 2 12-8 8', c.base),
            eyes: (p, c) => p.eye(10, -2, 21, { iris: c.shade, look: -0.1 }) + p.eye(-23, 5, 11, { iris: c.shade, look: 0.1 }),
            mouth: (p) => p.line('M-11-2Q0 9 11-2', INK, 4.5)
        },
        3: {
            size: 0.7, topAt: 178, eyesAt: 226, mouthAt: 256, sideAt: [54, 262], chestAt: 0,
            body: [[0, 172], [36, 172, 50, 200, 56, 246], [62, 288, 62, 314, 40, 314], [26, 314, 22, 306, 0, 306]],
            top: (p, c) => p.both(() => p.shape('M14 6C14-8 20-24 36-30C46-16 46 4 40 20Z', c.horn)),
            side: (p, c) => p.arm('M-10-8C8-12 18-30 26-40C38-46 46-34 38-24C30-4 14 14-10 14', c.base),
            eyes: (p, c) => p.eye(-22, 0, 17, { iris: c.shade, look: 0.1 }) + p.eye(21, -2, 20, { iris: c.shade, look: -0.1 }),
            mouth: (p) => p.shape('M-20-4Q0 4 20-4Q17 19 0 19Q-17 19-20-4Z', '#6B1238')
                + p.flat('M-10 13Q0 6 10 13Q5 18 0 18Q-5 18-10 13Z', '#FF7D9C') + p.teeth(5, 15, 0, 9, 1)
        },
        4: {
            size: 0.8, topAt: 172, eyesAt: 212, mouthAt: 246, sideAt: [58, 268], chestAt: 290, mark: 0.22,
            body: [[0, 166], [50, 162, 80, 186, 76, 224], [74, 244, 62, 250, 64, 270], [68, 302, 50, 316, 0, 316]],
            back: (p, c) => p.shape('M46 298C92 304 104 274 92 246C104 248 110 256 111 266C120 252 114 234 104 222C140 244 140 312 56 316Z', c.eye)
                + p.flat('M66 304C104 300 114 280 108 262C124 280 112 306 70 312Z', '#FF7A2E'),
            top: (p, c) => p.both(() => p.shape('M20 14C20-20 38-50 66-60C80-32 76 4 58 32Z', c.base) + p.flat('M36 8C36-14 48-32 60-40C64-22 62 0 52 18Z', c.shade))
                + p.shape('M-16 8C-30-12-14-20-16-38C-6-32-2-26 0-18C6-28 4-40-2-52C22-38 32-12 16 8Z', c.eye) + p.flat('M-8 6C-14-6-4-12-4-20C6-12 14-4 8 6Z', '#FF7A2E'),
            side: (p, c) => p.shape('M-16 4C-8-8 24-8 28 18C30 42 20 48 2 48C-14 48-20 38-16 4Z', c.base) + p.line('M2 46V34M14 46V35', INK, 4),
            eyes: (p, c) => p.eye(-29, 0, 19, { iris: c.eye, lidColor: c.shade, lid: 0.24, tilt: 14, slit: true, look: 0.12 })
                + p.eye(29, 0, 19, { iris: c.eye, lidColor: c.shade, lid: 0.24, tilt: -14, slit: true, look: -0.12 }),
            mouth: (p, c) => p.shape('M-30-4C-26-24 26-24 30-4C32 18 16 28 0 28C-16 28-32 18-30-4Z', c.light)
                + p.shape('M-18 6Q0 12 18 6Q14 24 0 24Q-14 24-18 6Z', '#6B1238', 4) + p.teeth(-15, -5, 7, 10, 1) + p.teeth(5, 15, 7, 10, 1)
                + p.flat('M-11-14Q0-20 11-14Q8-2 0-2Q-8-2-11-14Z', INK)
        },
        5: {
            size: 0.9, topAt: 150, eyesAt: 194, mouthAt: 226, sideAt: [52, 196], chestAt: 0, floats: true,
            body: [[0, 138], [42, 138, 64, 168, 64, 210], [64, 258, 40, 286, 0, 292]],
            top: (p, c) => p.both(() => p.shape('M10 0C14-34 34-62 62-74C68-42 64-6 50 24Z', c.base)
                + p.flat('M24-4C28-28 40-44 54-54C56-32 52-10 44 8Z', c.shade)),
            side: (p, c) => p.shape('M-14-12C8-60 44-80 74-80C68-64 70-50 78-36C64-38 56-32 54-18C42-24 32-18 28-2C16-10 2-4-10 18Z', c.shade)
                + p.line('M2-14C22-44 46-66 70-76M8-10C28-24 40-26 52-22', INK, 3),
            eyes: (p, c) => p.eye(-26, 0, 21, { iris: c.eye, lidColor: c.shade, lid: 0.2, tilt: 12, slit: true, look: 0.1 })
                + p.eye(26, 0, 21, { iris: c.eye, lidColor: c.shade, lid: 0.2, tilt: -12, slit: true, look: -0.1 }),
            mouth: (p) => p.teeth(-17, -5, 1, 17, 1) + p.teeth(5, 17, 1, 17, 1) + p.line('M-24-3Q0 8 24-3', INK, 5)
        },
        6: {
            size: 1, topAt: 148, eyesAt: 192, mouthAt: 234, sideAt: [76, 226], chestAt: 0,
            body: [[0, 138], [52, 138, 86, 174, 86, 224], [86, 284, 62, 316, 0, 316]],
            back: (p, c) => {
                let d = '';
                for (let i = 0; i <= 16; i++) {
                    const a = Math.PI * (1.12 - i / 16 * 1.24), r = i % 2 ? 84 : 122;
                    d += `${i ? 'L' : 'M'}${n(Math.cos(a) * r)} ${n(226 - Math.sin(a) * r)}`;
                }
                return p.shape(`${d}Z`, c.shade);
            },
            top: (p, c) => p.shape('M-44 18C-46-2-48-14-54-28C-40-24-32-18-26-10C-26-28-22-42-12-56C-2-44 2-30 4-14C10-26 18-36 30-44C34-28 34-18 32-8C38-14 46-18 56-20C52-6 48 6 44 18Z', c.horn),
            side: (p, c) => p.arm('M-14-16C14-24 40-10 42 16C44 34 36 42 18 40C14 26 6 18-14 18', c.base)
                + p.shape('M40 20L46 46L30 34ZM30 36L30 56L16 38Z', BONE, 4),
            eyes: (p, c) => p.eye(-28, 0, 20, { iris: c.eye, lidColor: c.shade, lid: 0.42, tilt: 18, look: 0.16 })
                + p.eye(28, 0, 20, { iris: c.eye, lidColor: c.shade, lid: 0.42, tilt: -18, look: -0.16 }),
            mouth: (p) => p.line('M-34 8Q0-10 34 8', INK, 6) + p.teeth(-28, -14, 4, -20, 1) + p.teeth(14, 28, 4, -20, 1)
        },
        7: {
            size: 1.12, topAt: 118, eyesAt: 152, mouthAt: 190, sideAt: [76, 196], chestAt: 256,
            body: [[0, 104], [34, 104, 54, 124, 58, 152], [88, 156, 104, 180, 100, 218], [98, 272, 84, 318, 48, 318], [30, 318, 26, 300, 0, 300]],
            top: (p, c) => p.both(() => p.shape('M30 24C56 20 68 2 62-32C94-8 94 42 46 52Z', c.horn) + p.line('M62 24L52 12M74 10L64 0', INK, 3)),
            side: (p, c) => p.arm('M-30-26C10-42 40-12 40 34C54 44 58 78 44 96C24 112-10 104-14 82C-16 64-8 52 2 46C0 28-10 16-30 14', c.base)
                + p.line('M6 100L8 84M22 104L23 88M37 100L37 85', INK, 4),
            eyes: (p, c) => p.eye(-22, 4, 15, { iris: c.eye, slit: true, look: 0.1 }) + p.eye(22, 4, 15, { iris: c.eye, slit: true, look: -0.1 })
                + p.shape('M-46-20C-24-22-12-8 0-2C12-8 24-22 46-20C48-8 34 0 18 0C10 4 4 8 0 10C-4 8-10 4-18 0C-34 0-48-8-46-20Z', c.shade),
            mouth: (p) => p.shape('M-32-8Q0-16 32-8Q36 8 28 16Q0 22-28 16Q-36 8-32-8Z', BONE)
                + p.line('M-31 3Q0 0 31 3M-16-11V18M0-12V19M16-11V18', INK, 3)
                + p.teeth(-44, -28, 8, -28, 1) + p.teeth(28, 44, 8, -28, 1)
        },
        8: {
            size: 1.25, topAt: 100, eyesAt: 138, mouthAt: 205, sideAt: [92, 214], chestAt: 296, mark: 0.23,
            body: [[0, 88], [62, 88, 104, 128, 106, 196], [108, 274, 92, 322, 54, 322], [30, 322, 24, 312, 0, 312]],
            top: (p, c) => p.both(() => p.shape('M32 18C68 12 88-18 74-66C116-30 114 38 60 54Z', c.horn) + p.line('M78 14L66 4M88-6L74-14', INK, 3)),
            side: (p, c) => p.shape('M-20-26C16-34 38-52 26-84C22-98 40-104 48-90C66-54 42-6-14 16Z', c.shade)
                + p.shape('M-16 18C22 18 46 38 34 68C32 84 52 86 58 70C68 32 32-4-14-10Z', c.base)
                + p.dot(40, -62, 4, c.light, 0) + p.dot(38, -44, 4.5, c.light, 0) + p.dot(46, 44, 4.5, c.light, 0) + p.dot(47, 62, 4, c.light, 0),
            eyes: (p, c) => p.eye(-42, 4, 17, { iris: c.eye, lidColor: c.shade, lid: 0.42, tilt: 28, slit: true, look: 0.12 })
                + p.eye(42, 4, 17, { iris: c.eye, lidColor: c.shade, lid: 0.42, tilt: -28, slit: true, look: -0.12 })
                + p.eye(0, -12, 23, { iris: c.eye, lidColor: c.shade, lid: 0.34, slit: true }),
            mouth: (p) => p.shape('M-76-30C-44-8 44-8 76-30C86 26 52 72 0 72C-52 72-86 26-76-30Z', '#43082F')
                + p.flat('M-34 50C-22 26 22 26 34 50C24 66-24 66-34 50Z', '#FF5C86')
                + p.teeth(-66, 66, -24, 26, 8, BONE, 12) + p.teeth(-44, 44, 48, -20, 6, BONE, 20)
        },
        9: {
            size: 1.4, topAt: 96, eyesAt: 126, mouthAt: 162, sideAt: [58, 216], chestAt: 256,
            body: [[0, 74], [36, 74, 56, 98, 54, 130], [53, 156, 46, 168, 46, 182], [84, 190, 100, 226, 96, 268], [92, 306, 74, 326, 44, 326], [24, 326, 18, 314, 0, 314]],
            back: (p, c) => p.both(() => p.shape('M22 232C30 130 74 78 132 44C126 78 134 100 150 116C128 118 118 136 120 162C100 154 84 168 84 196C66 190 46 206 30 244Z', c.shade)
                + p.line('M40 200C54 140 84 92 126 56M52 186C74 156 92 146 116 152', INK, 3.5))
                + p.shape('M70 316C118 330 128 292 104 264L122 260L92 230L82 268L94 268C104 288 92 300 66 296Z', c.shade),
            top: (p, c) => p.both(() => p.shape('M40 28C58 18 78 16 100 24C84 32 72 42 54 54Z', c.shade)
                + p.shape('M12 4C22-34 52-60 98-64C76-42 66-14 46 22Z', c.horn) + p.line('M42-16L34-26M56-34L48-44', INK, 3))
                + p.shape('M-12-6L0-50L12-6Z', c.light),
            side: (p, c) => p.arm('M-14-8C20-22 50 2 46 40C44 60 32 66 18 60C20 42 8 26-14 24', c.base)
                + p.shape('M46 44L54 70L36 60ZM35 60L36 82L21 62ZM20 58L14 78L8 56Z', BONE, 4),
            eyes: (p, c) => p.both(() => p.glare(27, 0, 20, 14, c.eye, -20)),
            mouth: (p, c) => p.shape('M-34-14C-20-26 20-26 34-14C44 6 34 32 0 34C-34 32-44 6-34-14Z', c.light)
                + p.shape('M-32 4C-14 14 14 14 32 4C30 24 18 32 0 32C-18 32-30 24-32 4Z', '#FFC93B') + p.flat('M-16 20C-8 12 8 12 16 20C10 30-10 30-16 20Z', '#FF6A2B')
                + p.teeth(-28, 28, 5, 12, 5, BONE, 6)
                + p.dot(-10, -10, 3.4, INK, 0) + p.dot(10, -10, 3.4, INK, 0)
        },
        10: {
            size: 1.6, topAt: 74, eyesAt: 104, mouthAt: 146, sideAt: [90, 212], chestAt: 238, mark: 0.38,
            body: [[0, 52], [42, 52, 64, 78, 62, 116], [61, 140, 54, 154, 52, 164], [104, 164, 130, 196, 126, 246], [122, 300, 104, 330, 100, 366], [70, 366, 30, 366, 0, 366]],
            back: (p, c) => p.both(() => p.shape('M30 170C84 150 120 116 128 60C140 90 146 110 146 140V280H30Z', c.shade)),
            top: (p, c) => p.both(() => p.shape('M34 22C74 14 96-10 90-58C122-20 118 44 62 60Z', c.horn) + p.line('M84 16L70 6M95-2L80-10', INK, 3)
                + p.shape('M14 0L36-52L46 14Z', c.horn))
                + p.shape('M-20 0L0-68L20 0Z', c.horn) + p.at(0, -12, 0.2, () => p.shape(PIPS.diamonds, c.eye, 4)),
            side: (p, c) => p.shape('M-22 14C22 10 52 34 44 80C60 92 60 118 48 132C22 146-14 140-20 116C-22 98-14 88-6 82C-4 62-8 48-26 40', c.base)
                + p.shape('M44 120L46 150L28 134ZM26 128L24 158L8 136ZM6 128L-2 152L-14 126Z', BONE, 4)
                + p.shape('M-14-34L-2-78L18-38ZM18-36L46-70L44-14Z', c.horn)
                + p.shape('M-44-18C-20-60 46-54 56-2C60 30 20 40-28 30C-40 18-46 2-44-18Z', c.shade)
                + p.line('M-28-14C-8-36 26-32 40-6', c.light, 5, 0.8),
            chest: (p, c) => p.line('M-20 8L-46-6L-54 14L-84 6M20 8L46-6L54 14L84 6M-14 32L-26 56L-14 74L-24 104M14 32L26 56L14 74L24 104M0-34L-8-50L6-60L0-76', INK, 9)
                + p.line('M-20 8L-46-6L-54 14L-84 6M20 8L46-6L54 14L84 6M-14 32L-26 56L-14 74L-24 104M14 32L26 56L14 74L24 104M0-34L-8-50L6-60L0-76', c.eye, 4)
                + p.shape('M0-40L34-14L28 28L0 48L-28 28L-34-14Z', c.shade),
            eyes: (p, c) => p.both(() => p.glare(30, 2, 24, 16, c.eye, -22) + p.glare(20, 22, 11, 7, c.eye, -16)),
            mouth: (p) => {
                const hot = p.linear([[0, '#FF5A2B'], [0.6, '#FFC93B'], [1, '#FFF6B0']]);
                return p.shape('M-50-16C-24 0 24 0 50-16C52 24 28 42 0 42C-28 42-52 24-50-16Z', hot)
                    + p.teeth(-44, 44, -12, 21, 6, BONE, 10) + p.teeth(-30, 30, 27, -14, 5, BONE, 11);
            }
        }
    };

    MONSTERS.diamonds = {
        // A pebble with a crystal starting to grow
        2: {
            size: 0.6, topAt: 214, eyesAt: 256, mouthAt: 282, sideAt: [44, 288], chestAt: 301, mark: 0.15,
            body: rock([[0, 212], [28, 206], [48, 232], [55, 272], [44, 310], [16, 315], [0, 315]]),
            skin: (p, c) => p.flat('M0 212L28 206L12 238L-26 234L-28 206Z', '#FFFFFF', 0.28) + p.flat('M55 272L44 312H8L30 286Z', c.shade, 0.6),
            top: (p, c) => shard(p, 16, 8, 17, 36, 26, c.eye) + shard(p, -5, 8, 20, 46, -8, c.eye),
            side: (p, c) => p.shape('M-10-8L14-11L22 3L12 15L-10 11Z', c.base),
            eyes: (p, c) => p.eye(-18, 0, 15, { iris: c.shade, look: 0.1 }) + p.eye(18, 0, 15, { iris: c.shade, look: -0.1 }),
            mouth: (p) => p.line('M-11-2Q0 8 11-2', INK, 4.5) + p.shape('M0 3L8 1L7 10Z', BONE, 2.5)
        },
        // A geode cub: crystals bristle along its back
        3: {
            size: 0.7, topAt: 212, eyesAt: 244, mouthAt: 270, sideAt: [58, 296], chestAt: 299, mark: 0.17,
            body: rock([[0, 206], [42, 202], [72, 234], [74, 286], [56, 314], [0, 315]]),
            back: (p, c) => p.both(() => shard(p, 58, 246, 22, 56, 56, c.eye) + shard(p, 36, 226, 24, 66, 28, c.eye)) + shard(p, 0, 220, 28, 78, 0, c.eye),
            skin: (p, c) => p.flat('M-42 202H42L24 226H-24Z', '#FFFFFF', 0.28) + p.flat('M74 286L56 315H20L44 294Z', c.shade, 0.6) + p.flat('M-74 286L-56 315H-20L-44 294Z', c.shade, 0.35),
            top: (p, c) => p.both(() => p.shape('M22 12L30-20L58 4L52 20Z', c.base) + p.flat('M32 8L34-8L48 4Z', c.shade)),
            side: (p, c) => p.shape('M-14-8L16-12L30 4L24 20L-10 20Z', c.base) + p.line('M8 18V8M18 18V8', INK, 4),
            eyes: (p, c) => p.eye(-24, 0, 16, { iris: c.shade, look: 0.12 }) + p.eye(24, 0, 16, { iris: c.shade, look: -0.12 }),
            mouth: (p) => p.shape('M-7 0H0V13H-6ZM0 0H7L6 13H0Z', BONE, 3) + p.line('M-20-3Q0 5 20-3', INK, 5) + p.flat('M-8-16H8L0-7Z', INK)
        },
        // A scarab with a polished shell
        4: {
            size: 0.8, topAt: 174, eyesAt: 200, mouthAt: 224, sideAt: [84, 254], behind: true, chestAt: 282, mark: 0.22,
            body: [[0, 164], [40, 164, 56, 178, 60, 200], [82, 214, 88, 240, 84, 262], [78, 296, 46, 316, 0, 316]],
            back: (p, c) => p.both(() => p.limb('M56 226L98 208L114 226', c.shade, 8) + p.limb('M64 254L106 254L118 282', c.shade, 8) + p.limb('M58 282L94 294L100 320', c.shade, 8)),
            skin: (p, c) => p.flat('M-88 236Q0 262 88 236V320H-88Z', c.shade, 0.45) + p.flat('M20 262Q52 262 68 250Q70 284 40 300Q24 290 20 262Z', '#FFFFFF', 0.22)
                + p.line('M-90 234Q0 262 90 234M0 250V262M0 300V316', INK, 5),
            top: (p, c) => p.shape('M-13 12L-9-22L-34-46L-32-64L-8-42L0-62L8-42L32-64L34-46L9-22L13 12Z', c.horn) + p.flat('M-4 6L-2-24L2-24L4 6Z', c.eye),
            side: (p, c) => p.limb('M-16 4L14-14L26 8', c.base, 13) + p.shape('M17 4L37 4L31 30L24 18L15 26Z', c.horn, 4),
            eyes: (p, c) => p.eye(-33, 0, 16, { iris: c.eye, lidColor: c.shade, lid: 0.26, tilt: 16, look: 0.14 }) + p.eye(33, 0, 16, { iris: c.eye, lidColor: c.shade, lid: 0.26, tilt: -16, look: -0.14 }),
            mouth: (p, c) => p.line('M-13-4Q0 4 13-4', INK, 5) + p.both(() => p.shape('M12-8C34-12 42 8 26 24C28 12 22 6 10 6Z', c.horn, 4))
        },
        // A living crystal, circled by its own splinters
        5: {
            size: 0.9, floats: true, topAt: 146, eyesAt: 200, mouthAt: 230, sideAt: [74, 206], chestAt: 262, mark: 0.22,
            body: rock([[0, 128], [38, 152], [66, 204], [42, 262], [0, 302]]),
            skin: (p, c) => p.flat('M0 128L-38 152L-22 178H22L38 152Z', '#FFFFFF', 0.42) + p.flat('M-66 204L-38 152L-22 178L-34 236Z', '#FFFFFF', 0.16)
                + p.flat('M66 204L42 262L0 302L34 236Z', c.shade, 0.65) + p.flat('M66 204L38 152L22 178L34 236Z', c.shade, 0.3) + p.line('M-38 152L-22 178H22L38 152M-22 178L-34 236M22 178L34 236', '#FFFFFF', 2.5, 0.55),
            top: (p, c) => p.both(() => shard(p, 25, 18, 15, 34, 26, c.eye)) + shard(p, 0, 10, 22, 46, 0, c.eye),
            side: (p, c) => shard(p, 14, 24, 22, 54, 14, c.eye) + shard(p, 32, -30, 13, 32, 24, c.base) + shard(p, 26, 40, 15, 36, 158, c.base),
            eyes: (p, c) => p.both(() => p.glare(25, 0, 18, 13, c.eye, -18)),
            mouth: (p) => p.shape('M-20-3L-10 4L0-3L10 4L20-3L12 12L0 7L-12 12Z', '#5B1036', 4)
        },
        // A boulder with fists that hover beside it
        6: {
            size: 1, topAt: 150, eyesAt: 198, mouthAt: 238, sideAt: [70, 252], chestAt: 286, mark: 0.3,
            body: rock([[0, 142], [48, 132], [82, 162], [92, 222], [78, 292], [46, 318], [0, 316]]),
            skin: (p, c) => p.flat('M0 142L48 132L82 162L30 172L-30 172L-82 162L-48 132Z', '#FFFFFF', 0.3) + p.flat('M92 222L78 292L46 318H0L40 296L62 250Z', c.shade, 0.6)
                + p.line('M82 214L66 220L70 234M-88 250L-72 246L-66 262L-54 264M-60 150L-50 162', INK, 4),
            top: (p, c) => p.both(() => shard(p, 46, 6, 22, 46, 30, c.eye) + shard(p, 24, 4, 24, 62, 14, c.eye)) + shard(p, 0, 6, 28, 76, 0, c.eye),
            side: (p, c) => p.shape('M-8-8L20-22L46-8L52 26L34 46L4 42L-12 20Z', c.base) + p.flat('M-8-8L20-22L46-8L16 2Z', '#FFFFFF', 0.35) + p.line('M12 40V22M26 42V22M38 38V20', INK, 4),
            eyes: (p, c) => p.eye(-29, 4, 18, { iris: c.eye, slit: true, look: 0.12 }) + p.eye(29, 4, 18, { iris: c.eye, slit: true, look: -0.12 })
                + p.shape('M-58-10L-48-28L0-14L48-28L58-10L44 0L10-2L0 4L-10-2L-44 0Z', c.shade),
            mouth: (p) => p.shape('M-36-10H36L28 18H-28Z', '#4A1420') + p.shape('M-28-9H-14V3H-28ZM-9-9H9V4H-9ZM14-9H28V3H14ZM-22 17V7H-8V17ZM8 17V7H22V17Z', BONE, 3)
        },
        // A golem built of blocks
        7: {
            size: 1.12, topAt: 110, eyesAt: 144, mouthAt: 176, sideAt: [84, 192], chestAt: 246, mark: 0.36,
            body: rock([[0, 98], [40, 98], [54, 122], [50, 170], [92, 164], [106, 208], [84, 262], [92, 320], [28, 320], [20, 292], [0, 292]]),
            skin: (p, c) => p.flat('M-40 98H40L54 122H-54Z', '#FFFFFF', 0.35) + p.flat('M-92 164H92L98 184H-98Z', '#FFFFFF', 0.25) + p.flat('M106 208L84 262L92 320H50L60 250Z', c.shade, 0.6)
                + p.line('M-84 266H-46L-36 282M84 266H46L36 282M-52 196L-44 210M56 200L64 192', INK, 4),
            top: (p, c) => p.both(() => shard(p, 36, 8, 18, 40, 24, c.eye)) + shard(p, 0, 6, 30, 60, 0, c.eye),
            side: (p, c) => p.shape('M-12 26L30 22L42 62L34 102L-8 106L-22 68Z', c.base) + p.flat('M-12 26L30 22L34 40L-16 46Z', '#FFFFFF', 0.3) + p.line('M-2 104V84M12 103V83M24 102V82', INK, 4)
                + shard(p, 14, -20, 22, 44, 26, c.eye) + p.shape('M-30-28L14-36L38-8L30 28L-18 30Z', c.shade),
            eyes: (p, c) => p.both(() => p.shape('M8-3L40-13L38 9L12 11Z', c.eye) + p.flat('M20-5L28-7L27 9L20 9Z', INK)),
            mouth: (p, c) => p.shape('M-36-6H36L28 18H-28Z', c.shade) + p.line('M-26 6L-17 0L-9 8L0 0L9 8L17 0L26 6', INK, 4) + p.teeth(-34, -22, 0, -20, 1) + p.teeth(22, 34, 0, -20, 1)
        },
        // A three-horned charger with a crystal frill
        8: {
            size: 1.25, topAt: 118, eyesAt: 160, mouthAt: 210, sideAt: [76, 270], chestAt: 290, mark: 0.26,
            body: [[0, 104], [46, 102, 74, 122, 78, 158], [82, 184, 108, 198, 106, 244], [104, 292, 100, 324, 60, 324], [30, 324, 24, 314, 0, 314]],
            back: (p, c) => {
                let tips = '', d = '';
                for (let i = 0; i <= 10; i++) {
                    const a = Math.PI * (1.12 - i * 0.124), at = r => [n(Math.cos(a) * r), n(176 - Math.sin(a) * r)];
                    tips += shard(p, ...at(92), 24, 34, 90 - a * 180 / Math.PI, c.eye);
                    d += `${i ? 'L' : 'M'}${at(i % 2 ? 102 : 96).join(' ')}`;
                }
                return tips + p.shape(`${d}L60 240H-60Z`, c.shade) + `<g fill="none">${p.line('M-78 178A78 78 0 0 1 78 178', c.light, 6, 0.6)}</g>`;
            },
            skin: (p, c) => p.flat('M106 244L100 324H50L70 262Z', c.shade, 0.5),
            top: (p, c) => p.both(() => p.shape('M24 26C24 0 46-24 82-62C88-24 80 16 58 44Z', c.horn) + p.line('M44 10L58 20M56-8L72 2', INK, 3)),
            side: (p, c) => p.shape('M-20-12L22-18L36 10L34 52H-14L-24 18Z', c.base) + p.shape('M-10 52V40H2V52ZM6 52V38H18V52ZM22 52V40H33V52Z', BONE, 3),
            eyes: (p, c) => p.eye(-41, 4, 18, { iris: c.eye, lidColor: c.shade, lid: 0.36, tilt: 24, slit: true, look: 0.14 }) + p.eye(41, 4, 18, { iris: c.eye, lidColor: c.shade, lid: 0.36, tilt: -24, slit: true, look: -0.14 }),
            mouth: (p, c) => p.shape('M-52-16C-38-38 38-38 52-16C58 8 42 26 24 34L0 50L-24 34C-42 26-58 8-52-16Z', c.light)
                + p.shape('M-44 6Q0 26 44 6Q36 30 18 32L0 42L-18 32Q-36 30-44 6Z', '#4A1420', 4) + p.teeth(-34, 34, 11, 10, 6, BONE, 6)
                + p.shape('M-15-16C-14-36-6-52 0-66C6-52 14-36 15-16Z', c.horn) + p.dot(-28, -10, 3.6, INK, 0) + p.dot(28, -10, 3.6, INK, 0)
        },
        // A stone scorpion, its sting raised over its head
        9: {
            size: 1.4, topAt: 154, eyesAt: 182, mouthAt: 216, sideAt: [64, 206], behind: true, chestAt: 272, mark: 0.36,
            body: rock([[0, 142], [44, 138], [74, 162], [70, 200], [98, 214], [102, 264], [76, 312], [40, 330], [0, 332]]),
            back: (p, c) => p.both(() => p.limb('M80 232L112 220L122 262', c.shade, 12) + p.limb('M80 262L112 264L118 306', c.shade, 12) + p.limb('M66 294L98 300L100 332', c.shade, 12))
                + [[92, 236, 27], [110, 196, 25], [112, 154, 23], [98, 114, 22], [72, 84, 20]].map(([x, y, r]) => p.at(x, y, 1, () => p.shape(`M${-r} ${n(-r * 0.4)}L${n(-r * 0.3)} ${-r}L${n(r * 0.7)} ${n(-r * 0.8)}L${r} ${n(r * 0.3)}L${n(r * 0.3)} ${r}L${n(-r * 0.7)} ${n(r * 0.8)}Z`, c.base)
                    + p.flat(`M${-r} ${n(-r * 0.4)}L${n(-r * 0.3)} ${-r}L${n(r * 0.7)} ${n(-r * 0.8)}L0 ${n(-r * 0.2)}Z`, '#FFFFFF', 0.4))).join('')
                + p.shape('M64 58C36 40 2 58-8 104C6 92 18 90 30 94C44 92 58 84 64 58Z', c.eye) + p.flat('M58 60C36 50 12 62 0 90C14 78 36 74 58 60Z', '#FFFFFF', 0.45),
            skin: (p, c) => p.flat('M-44 138H44L74 162H-74Z', '#FFFFFF', 0.3) + p.flat('M102 264L76 312L40 332L0 332L60 290L72 230Z', c.shade, 0.6) + p.line('M-104 234L-40 246H40L104 234M-92 292L-38 304H38L92 292', INK, 5),
            top: (p, c) => p.both(() => shard(p, 34, 8, 18, 40, 24, c.eye)) + shard(p, 0, 4, 22, 34, 0, c.eye),
            side: (p, c) => p.limb('M-14 8C14 14 30 2 34-20', c.shade, 18)
                + p.shape('M14-22C-10-52 0-92 36-104C30-84 34-72 42-62C46-76 54-86 68-92C78-58 62-26 38-12C28-10 20-14 14-22Z', c.base) + p.flat('M12-34C0-56 8-80 26-92C20-70 20-50 26-34Z', '#FFFFFF', 0.35),
            eyes: (p, c) => p.both(() => p.glare(27, 0, 21, 14, c.eye, -20) + p.dot(56, -14, 6.5, c.eye, 4)),
            mouth: (p, c) => p.shape('M-28-10H28L18 16H-18Z', '#4A1420') + p.teeth(-22, 22, -8, 12, 4) + p.both(() => p.shape('M20-12C46-18 56 6 38 32C38 18 32 10 16 10Z', c.horn))
        },
        // The crystal titan
        10: {
            size: 1.6, topAt: 72, eyesAt: 104, mouthAt: 142, sideAt: [90, 204], chestAt: 242, mark: 0.38,
            body: rock([[0, 54], [44, 50], [64, 78], [58, 128], [44, 160], [108, 154], [130, 198], [116, 290], [104, 366], [0, 366]]),
            back: (p, c) => p.both(() => shard(p, 112, 200, 34, 118, 34, c.eye) + shard(p, 74, 190, 42, 148, 17, c.eye)),
            skin: (p, c) => p.flat('M-44 50H44L64 78H-64Z', '#FFFFFF', 0.4) + p.flat('M-108 154H108L120 176H-120Z', '#FFFFFF', 0.25) + p.flat('M130 198L116 290L104 366H52L70 270Z', c.shade, 0.6),
            top: (p, c) => p.both(() => shard(p, 52, 26, 20, 48, 40, c.eye) + shard(p, 30, 12, 26, 66, 16, c.eye)) + shard(p, 0, 8, 32, 80, 0, c.eye),
            side: (p, c) => p.shape('M-22 30L40 24L56 86L46 138L-12 142L-28 88Z', c.base) + p.flat('M-22 30L40 24L46 48L-26 56Z', '#FFFFFF', 0.3) + p.line('M-4 140V112M12 139V111M28 138V110', INK, 5)
                + shard(p, -8, -38, 24, 46, -4, c.eye) + shard(p, 22, -36, 26, 58, 20, c.eye)
                + p.shape('M-46-18L-20-52L30-52L56-16L46 28L-6 40L-42 16Z', c.shade) + p.flat('M-20-52L30-52L56-16L4-24Z', '#FFFFFF', 0.3),
            chest: (p, c) => p.line('M40-4L62-18L78-6L96-20M-40-4L-62-18L-78-6L-96-20M26 40L44 62L36 84L52 112M-26 40L-44 62L-36 84L-52 112', INK, 9)
                + p.line('M40-4L62-18L78-6L96-20M-40-4L-62-18L-78-6L-96-20M26 40L44 62L36 84L52 112M-26 40L-44 62L-36 84L-52 112', c.eye, 4)
                + p.shape('M0-56L48 0L0 58L-48 0Z', c.shade) + p.line('M0-44L37 0L0 45L-37 0Z', c.eye, 4),
            eyes: (p, c) => p.both(() => p.shape('M8-2L52-20L50 10L14 16Z', c.eye) + p.flat('M25-7L35-11L34 12L26 14Z', INK)) + p.shape('M0-34L9-22L0-8L-9-22Z', c.eye, 4),
            mouth: (p, c) => {
                const hot = p.linear([[0, '#0FA3A8'], [1, '#D8FFFA']]);
                return p.shape('M-50-12L50-12L40 26L0 38L-40 26Z', hot) + p.shape('M-40-11H-24V4H-40ZM-19-11H-3V7H-19ZM3-11H19V7H3ZM24-11H40V4H24ZM-30 27V13H-15V31ZM15 31V13H30V27ZM-10 34V17H10V34Z', BONE, 3);
            }
        }
    };

    MONSTERS.clubs = {
        // An acorn that has just sprouted
        2: {
            size: 0.6, topAt: 206, eyesAt: 266, mouthAt: 288, sideAt: [48, 290], behind: true, chestAt: 303, mark: 0.14,
            body: [[0, 202], [36, 202, 58, 222, 58, 246], [56, 252, 52, 252, 50, 254], [54, 294, 24, 316, 0, 316]],
            skin: (p, c) => p.flat('M-70 196H70V248Q0 262-70 248Z', c.shade) + p.line('M-46 216Q0 230 46 216M-56 234Q0 250 56 234M-30 204L-22 250M0 202V256M30 204L22 250', INK, 2.5, 0.5) + p.line('M-60 247Q0 262 60 247', INK, 5),
            top: (p, c) => p.line('M0 8Q-2-6 0-18', INK, 13) + leaf(p, 0, -14, 44, 17, -58, c.base) + leaf(p, 0, -14, 48, 18, 44, c.light) + p.line('M0 8Q-2-6 0-14', c.base, 5),
            side: (p, c) => leaf(p, -6, 2, 34, 11, 64, c.base),
            eyes: (p, c) => p.eye(-18, 0, 13, { iris: c.shade, look: 0.1 }) + p.eye(18, 0, 13, { iris: c.shade, look: -0.1 }),
            mouth: (p) => p.line('M-9-3Q0 6 9-3', INK, 4.5)
        },
        // A mushroom in a cap too big for it
        3: {
            size: 0.7, hat: 150, topAt: 216, eyesAt: 256, mouthAt: 278, sideAt: [40, 290], behind: true, chestAt: 299, mark: 0.16,
            body: [[0, 196], [30, 200, 38, 226, 40, 262], [46, 300, 40, 316, 24, 316], [12, 316, 10, 310, 0, 310]],
            top: (p, c) => p.shape('M-82 18C-94-34-46-68 0-68C46-68 94-34 82 18C52 32-52 32-82 18Z', c.shade) + p.flat('M-66 0C-68-34-34-54-6-56C-34-46-50-26-52 2Z', '#FFFFFF', 0.25)
                + p.dot(-38, -18, 11, c.eye, 4) + p.dot(4, -42, 13, c.eye, 4) + p.dot(44, -12, 12, c.eye, 4) + p.dot(4, 0, 8, c.eye, 4),
            side: (p, c) => p.limb('M-12 0C6 6 22 2 28-15', c.base, 13),
            eyes: (p, c) => p.eye(-16, 0, 13, { iris: c.shade, look: 0.1 }) + p.eye(16, 0, 13, { iris: c.shade, look: -0.1 }),
            mouth: (p) => p.shape('M-13-4Q0 1 13-4Q11 10 0 10Q-11 10-13-4Z', '#5B1036', 4) + p.teeth(-9, 0, -2, 8, 1)
        },
        // A cactus with a flower and a grudge
        4: {
            size: 0.8, topAt: 168, eyesAt: 214, mouthAt: 246, sideAt: [70, 258], behind: true, chestAt: 286, mark: 0.22,
            body: [[0, 158], [46, 158, 66, 188, 68, 234], [70, 290, 50, 316, 0, 316]],
            skin: (p, c) => p.line('M-38 164C-54 214-52 270-36 316M38 164C54 214 52 270 36 316M0 158V188M0 300V316', c.shade, 6, 0.8)
                + p.line('M-20 182L-14 176M20 182L14 176M-58 220L-52 214M58 220L52 214M-24 268L-18 262M24 268L18 262M-56 262L-50 256M56 262L50 256', BONE, 4),
            top: (p, c) => [-72, -36, 0, 36, 72].map(t => leaf(p, 0, 6, 34, 14, t, c.eye)).join('') + p.dot(0, 2, 11, '#FF7A2E', 4),
            side: (p, c) => p.limb('M-16 8C18 12 32 2 31-32', c.base, 23) + p.line('M31-40V-30M27-20L22-24M36-14L41-18M20 6L18 0', BONE, 4),
            eyes: (p, c) => p.eye(-25, 0, 18, { iris: c.shade, lidColor: c.shade, lid: 0.32, tilt: 16, look: 0.14 }) + p.eye(25, 0, 18, { iris: c.shade, lidColor: c.shade, lid: 0.32, tilt: -16, look: -0.14 }),
            mouth: (p) => p.shape('M-28-6Q0 4 28-6Q24 20 0 20Q-24 20-28-6Z', '#5B1036') + p.teeth(-22, 22, -3, 10, 4, BONE, 4)
        },
        // A flytrap that got tired of flies
        5: {
            size: 0.9, topAt: 142, eyesAt: 168, mouthAt: 214, sideAt: [22, 286], chestAt: 296, mark: 0.2,
            body: [[0, 134], [50, 132, 84, 160, 82, 202], [80, 242, 46, 256, 14, 258], [10, 264, 10, 268, 12, 272], [44, 272, 40, 300, 34, 318], [20, 318, 14, 318, 0, 318]],
            skin: (p, c) => p.flat('M-60 272H60V320H-60Z', c.shade, 0.6) + p.line('M-40 281H40', INK, 4),
            top: (p, c) => p.both(() => leaf(p, 42, 18, 44, 11, 46, c.shade) + leaf(p, 20, 8, 46, 12, 20, c.base)) + leaf(p, 0, 8, 50, 13, 0, c.shade),
            side: (p, c) => leaf(p, 0, 2, 92, 22, 58, c.base) + leaf(p, 4, 8, 68, 18, 88, c.shade),
            eyes: (p, c) => p.eye(-27, 0, 17, { iris: c.eye, lidColor: c.shade, lid: 0.34, tilt: 18, slit: true, look: 0.12 }) + p.eye(27, 0, 17, { iris: c.eye, lidColor: c.shade, lid: 0.34, tilt: -18, slit: true, look: -0.12 }),
            mouth: (p) => p.shape('M-72-14C-40 8 40 8 72-14C74 24 36 36 0 36C-36 36-74 24-72-14Z', '#B0174F') + p.flat('M-46 16C-24 30 24 30 46 16C30 34-30 34-46 16Z', '#FF7D9C')
                + p.teeth(-64, 64, -9, 20, 8, BONE, 10) + p.teeth(-50, 50, 24, -14, 7, BONE, 10)
        },
        // A bramble with a temper
        6: {
            size: 1, topAt: 144, eyesAt: 200, mouthAt: 240, sideAt: [80, 266], behind: true, chestAt: 288, mark: 0.28,
            body: [[0, 148], [48, 148, 78, 178, 80, 228], [82, 288, 56, 318, 0, 318]],
            back: (p, c) => [...Array(13)].map((_, i) => {
                const t = -126 + i * 21, a = t * Math.PI / 180;
                return leaf(p, n(Math.sin(a) * 62), n(234 - Math.cos(a) * 66), 58, 19, t, i % 2 ? c.base : c.shade);
            }).join(''),
            skin: (p, c) => p.line('M-70 200Q-40 178-14 158M14 158Q40 178 70 200M-78 262Q-52 262-40 312M78 262Q52 262 40 312', c.shade, 6, 0.7),
            top: (p, c) => p.both(() => p.limb('M14 14C18-14 34-30 58-38M28-14C26-32 32-46 42-54', c.horn, 7) + leaf(p, 58, -36, 26, 9, 70, c.base) + leaf(p, 42, -50, 24, 9, 20, c.base)),
            side: (p, c) => p.limb('M-16 2C14 12 34 2 32-30C30-50 10-48 13-33', c.light, 13) + p.shape('M14 15L22 27L26 11ZM32 2L45 8L39-8Z', BONE, 3),
            eyes: (p, c) => p.both(() => p.glare(28, 0, 21, 15, c.eye, -22)),
            mouth: (p) => p.shape('M-40-12Q0 4 40-12Q34 24 0 24Q-34 24-40-12Z', '#0B2B22') + p.teeth(-32, 32, -8, 13, 5, BONE, 6) + p.teeth(-22, 22, 20, -11, 4, BONE, 4)
        },
        // A stump that walks
        7: {
            size: 1.12, hat: 98, topAt: 112, eyesAt: 160, mouthAt: 206, sideAt: [66, 214], behind: true, chestAt: 264, mark: 0.34,
            body: [[0, 106], [30, 106, 62, 104, 66, 112], [62, 150, 62, 214, 68, 258], [74, 290, 100, 300, 106, 320], [74, 312, 56, 324, 36, 320], [22, 312, 12, 314, 0, 320]],
            skin: (p, c) => p.line('M-50 126C-46 190-56 240-66 290M50 126C46 190 56 240 66 290M-28 238C-32 270-34 290-40 312M28 238C32 270 34 290 40 312M0 130V142M0 292V312', c.shade, 6, 0.8),
            top: (p, c) => p.both(() => p.limb('M46 0C56-22 62-34 86-46M60-22C54-36 54-48 60-60', c.shade, 10) + leaf(p, 84, -44, 34, 12, 74, c.base) + leaf(p, 86, -44, 34, 12, 16, c.light) + leaf(p, 60, -58, 28, 10, -14, c.base))
                + p.shape('M-66 2C-66-18 66-18 66 2C66 20-66 20-66 2Z', c.horn) + p.line('M-42 2C-42-9 42-9 42 2C42 12-42 12-42 2ZM-18 2C-18-4 18-4 18 2C18 6-18 6-18 2Z', c.shade, 3),
            side: (p, c) => p.limb('M34 74L16 100M36 76L40 108M38 72L62 94', c.shade, 9) + p.limb('M-14 0C28-4 42 24 36 70', c.shade, 23) + p.line('M14-1C28 8 33 28 29 54', c.base, 5) + leaf(p, 28, -4, 34, 13, 34, c.base) + leaf(p, 20, -6, 28, 11, -8, c.light),
            eyes: (p, c) => p.both(() => p.shape('M6 2C10-22 40-26 46-10C44 12 20 22 6 2Z', INK, 3) + p.dot(27, -4, 9, c.eye, 0) + p.dot(24, -7, 3, '#FFFFFF', 0)),
            mouth: (p, c) => p.shape('M-44-12C-28 2 28 2 44-12C48 22 24 32 0 32C-24 32-48 22-44-12Z', p.linear([[0, '#B4570A'], [1, c.eye]]))
                + p.teeth(-26, -13, 26, -18, 1) + p.teeth(13, 26, 26, -18, 1) + p.teeth(-8, 8, -1, 13, 1)
        },
        // The bloom that bites
        8: {
            size: 1.25, topAt: 104, eyesAt: 140, mouthAt: 202, sideAt: [56, 296], behind: true, chestAt: 299, mark: 0.2,
            body: [[0, 100], [54, 100, 88, 136, 88, 186], [88, 234, 58, 262, 24, 268], [22, 274, 22, 276, 26, 280], [56, 282, 60, 304, 52, 324], [30, 324, 20, 318, 0, 318]],
            back: (p, c) => [...Array(12)].map((_, i) => {
                const t = i * 30 + 15, a = t * Math.PI / 180;
                return leaf(p, n(Math.sin(a) * 66), n(184 - Math.cos(a) * 66), 62, 26, t, i % 2 ? c.eye : '#FF9A3D');
            }).join(''),
            top: (p, c) => p.both(() => p.line('M12 12C14-10 24-22 38-28', INK, 11) + p.line('M12 12C14-10 24-22 38-28', c.light, 4) + p.dot(42, -31, 9, c.eye)) + p.line('M0 8V-26', INK, 11) + p.line('M0 8V-26', c.light, 4) + p.dot(0, -34, 9, c.eye),
            side: (p, c) => p.limb('M-16 0C20 14 58 2 56-36C54-60 32-60 34-42', c.base, 15) + leaf(p, 30, 6, 34, 13, 128, c.light),
            eyes: (p, c) => p.eye(-34, 0, 21, { iris: c.eye, lidColor: c.shade, lid: 0.4, tilt: 24, slit: true, look: 0.12 }) + p.eye(34, 0, 21, { iris: c.eye, lidColor: c.shade, lid: 0.4, tilt: -24, slit: true, look: -0.12 }),
            mouth: (p) => p.shape('M0-36C44-36 66-14 62 10C58 40 32 56 0 56C-32 56-58 40-62 10C-66-14-44-36 0-36Z', '#7A0F45') + p.dot(0, 14, 24, '#3A0630', 0)
                + [...Array(14)].map((_, i) => p.at(n(Math.sin(i * Math.PI / 7) * 57), n(10 + Math.cos(i * Math.PI / 7) * 41), 1, () => p.shape('M-9 0L0-23L9 0Z', BONE, 3), n(-i * 180 / 7))).join('')
        },
        // The antlered guardian
        9: {
            size: 1.4, topAt: 108, eyesAt: 144, mouthAt: 190, sideAt: [60, 254], chestAt: 278, mark: 0.36,
            body: [[0, 94], [30, 94, 48, 116, 46, 146], [44, 166, 38, 176, 40, 192], [84, 200, 104, 236, 98, 282], [94, 320, 70, 328, 40, 328], [20, 328, 16, 318, 0, 318]],
            back: (p, c) => p.both(() => [[126, 84], [104, 86], [82, 84], [60, 74]].map(([t, l], i) => leaf(p, 24, 206, l + 14, 24, t, i % 2 ? c.base : c.shade)).join('')),
            skin: (p, c) => [[-34, 214], [34, 214], [0, 222], [-60, 240], [60, 240]].map(([x, y]) => leaf(p, x, y - 24, 42, 17, 180, c.shade)).join(''),
            top: (p, c) => p.both(() => leaf(p, 32, 18, 46, 13, 82, c.base) + p.limb('M14 10C22-18 62-22 82-54C92-72 88-82 86-92M46-20C48-42 42-56 36-70M68-36C70-54 66-66 62-78M82-54C98-58 106-66 112-78', c.horn, 10)
                + leaf(p, 86, -88, 24, 9, -20, c.eye) + leaf(p, 112, -76, 24, 9, 40, c.eye) + leaf(p, 52, -20, 26, 10, 150, c.eye)),
            side: (p, c) => p.arm('M-16-10C22-26 48-2 44 34C46 58 34 66 14 62C18 40 6 26-16 22', c.base) + p.shape('M12 54L30 50L28 72H8ZM32 50L47 46L52 68L30 72Z', INK, 3) + p.line('M8-6C22-6 30 6 30 24', c.light, 4, 0.7),
            eyes: (p, c) => p.both(() => p.glare(27, 0, 20, 13, c.eye, -22)),
            mouth: (p, c) => p.shape('M-16-66C-8-72 8-72 16-66C14-44 22-24 32-6C36 18 18 32 0 32C-18 32-36 18-32-6C-22-24-14-44-16-66Z', c.horn)
                + p.flat('M-15-6Q-8-14-4-4Q-10 2-15-6ZM15-6Q8-14 4-4Q10 2 15-6Z', INK) + p.shape('M-24 10Q0 18 24 10Q18 28 0 28Q-18 28-24 10Z', '#0B2B22', 4) + p.teeth(-20, 20, 12, 10, 4, BONE, 3)
        },
        // The oldest tree in the wood
        10: {
            size: 1.6, topAt: 70, eyesAt: 120, mouthAt: 162, sideAt: [93, 218], chestAt: 280, mark: 0.38,
            body: [[0, 62], [36, 60, 66, 70, 66, 104], [64, 134, 52, 150, 60, 164], [106, 160, 130, 190, 120, 242], [110, 300, 120, 340, 130, 366], [70, 366, 30, 366, 0, 366]],
            back: (p, c) => p.both(() => p.limb('M54 190C98 166 104 130 116 96M100 146C116 138 122 130 130 118', c.shade, 15) + leaf(p, 114, 104, 50, 19, -24, c.base) + leaf(p, 114, 104, 50, 19, 24, c.light)),
            skin: (p, c) => p.line('M-52 78C-48 110-40 130-46 160M52 78C48 110 40 130 46 160M-90 190C-80 240-92 300-96 360M90 190C80 240 92 300 96 360M-62 220C-56 270-62 320-60 360M62 220C56 270 62 320 60 360', c.shade, 7, 0.8),
            top: (p, c) => p.both(() => p.limb('M36 10C62-6 90-4 104-36M76-6C74-24 78-36 82-48', c.horn, 10) + leaf(p, 104, -32, 34, 13, 24, c.light))
                + p.shape('M-66 16C-94 2-88-36-58-38C-54-62-18-70 0-54C18-70 54-62 58-38C88-36 94 2 66 16C40 30-40 30-66 16Z', c.shade)
                + p.flat('M-56-2C-72-10-66-28-46-28C-40-48-18-52-4-42C-22-34-30-20-28-6C-38 0-48 2-56-2ZM10-20C16-42 44-44 50-28C62-24 62-10 52-6C40-14 24-18 10-20Z', c.base) + p.dot(-34, -8, 7, c.eye, 4) + p.dot(26, -34, 7, c.eye, 4) + p.dot(58, 0, 7, c.eye, 4),
            side: (p, c) => p.limb('M4 96L-16 126M8 98L4 138M14 96L26 132', c.shade, 11) + p.limb('M-2-4C18 18 20 56 10 94', c.base, 32) + p.line('M6 14C15 32 16 56 9 82', c.light, 6)
                + p.at(8, -20, 0.78, () => p.shape('M-46 10C-58-14-38-34-22-30C-14-52 20-52 28-34C50-34 62-8 46 8C30 24-30 28-46 10Z', c.base) + p.flat('M-34 0C-38-14-26-22-14-18C-6-34 10-36 18-28C4-22-4-10-6 4C-16 10-28 8-34 0Z', c.light, 0.8)),
            chest: (p, c) => [0, 45, 90, 135, 180, 225, 270, 315].map((t, i) => leaf(p, n(Math.sin(t * Math.PI / 180) * 26), n(-Math.cos(t * Math.PI / 180) * 26), 38, 17, t, i % 2 ? c.light : c.eye)).join('')
                + p.shape('M0-34C22-36 38-20 36 2C34 26 18 38 0 38C-18 38-34 26-36 2C-38-20-22-36 0-34Z', c.shade),
            eyes: (p, c) => p.both(() => p.shape('M6 6C8-20 48-32 58-14C54 14 24 28 6 6Z', INK, 3) + p.glare(33, -2, 18, 12, c.eye, -20)),
            mouth: (p, c) => [[-44, 58, 152], [44, 58, 208], [-24, 72, 166], [24, 72, 194], [0, 66, 180]].map(([x, l, t], i) => leaf(p, x * 0.8, 10, l, 21, t, i % 2 ? c.light : c.base)).join('')
                + p.shape('M-52-16C-34 0 34 0 52-16C52 18 28 32 0 32C-28 32-52 18-52-16Z', p.linear([[0, '#E8890C'], [1, c.eye]])) + p.teeth(-42, 42, -9, 14, 6, BONE, 6) + p.teeth(-28, 28, 28, -15, 4, BONE, 4)
        }
    };

    MONSTERS.spades = {
        // A tadpole
        2: {
            size: 0.6, topAt: 212, eyesAt: 256, mouthAt: 284, sideAt: [46, 278], chestAt: 303, mark: 0.15,
            body: [[0, 206], [36, 206, 56, 230, 56, 262], [56, 296, 34, 316, 0, 316]],
            back: (p, c) => p.shape('M20 306C64 316 92 298 82 262C78 244 88 232 104 230C98 240 100 248 108 256C122 296 84 332 20 316Z', c.shade),
            top: (p, c) => p.shape('M-16 10C-16-14 2-30 26-32C18-22 18-8 22 10Z', c.shade) + p.line('M-4 4C-2-8 4-16 12-22', INK, 3),
            side: (p, c) => p.shape('M-10-10C10-18 28-12 36 4C24 2 18 6 16 16C6 8-2 8-10 10Z', c.shade),
            eyes: (p, c) => p.eye(-21, 0, 18, { iris: c.shade, look: 0.12 }) + p.eye(21, 0, 18, { iris: c.shade, look: -0.12 }),
            mouth: (p) => p.dot(0, 0, 6, '#5B1036', 4) + `<circle cx="27" cy="-6" r="4" fill="${'#FFFFFF'}" opacity=".5"/>`
        },
        // A jellyfish
        3: {
            size: 0.7, floats: true, topAt: 182, eyesAt: 222, mouthAt: 246, sideAt: [44, 256], chestAt: 194, mark: 0.18,
            body: [[0, 166], [48, 166, 72, 200, 70, 246], [66, 264, 54, 264, 48, 254], [40, 268, 28, 268, 22, 256], [14, 266, 6, 266, 0, 258]],
            back: (p, c) => p.both(() => p.limb('M16 252C8 274 28 286 18 312', c.light, 7) + p.limb('M38 250C32 276 54 288 42 314', c.base, 7)),
            top: (p, c) => p.both(() => p.line('M14 4C16-12 24-20 36-24', INK, 11) + p.line('M14 4C16-12 24-20 36-24', c.light, 4) + p.dot(40, -25, 8, c.eye)),
            side: (p, c) => p.limb('M0-6C24 2 10 20 26 30C38 38 26 48 38 58', c.light, 9),
            eyes: (p, c) => p.eye(-23, 0, 16, { iris: c.eye, look: 0.1 }) + p.eye(23, 0, 16, { iris: c.eye, look: -0.1 }),
            mouth: (p) => p.shape('M-12-5Q0 0 12-5Q10 9 0 9Q-10 9-12-5Z', '#5B1036', 4)
        },
        // A crab
        4: {
            size: 0.8, stalks: true, topAt: 170, eyesAt: 184, mouthAt: 236, sideAt: [74, 238], behind: true, chestAt: 0,
            body: [[0, 166], [46, 166, 78, 196, 78, 238], [78, 278, 46, 298, 0, 298]],
            back: (p, c) => p.both(() => p.limb('M46 270C76 262 84 280 88 316', c.shade, 9) + p.limb('M26 282C52 282 56 296 58 320', c.shade, 9)),
            top: (p, c) => p.shape('M-36 12C-42-8-24-18-15-6C-14-28 14-28 15-6C24-18 42-8 36 12Z', c.horn),
            side: (p, c) => p.limb('M-8 0C14 6 22-8 26-22', c.base, 11)
                + p.shape('M18-18C4-50 26-76 54-66C46-58 42-52 42-44C50-50 60-50 68-42C62-16 34-4 18-18Z', c.base),
            eyes: (p, c) => p.both(() => p.limb('M23 2C25-6 28-12 30-22', c.base, 8))
                + p.eye(-31, -32, 18, { iris: c.shade, lidColor: c.shade, lid: 0.18, tilt: 8, look: 0.12 })
                + p.eye(31, -32, 18, { iris: c.shade, lidColor: c.shade, lid: 0.18, tilt: -8, look: -0.12 }),
            mouth: (p) => p.shape('M-40-12Q0 4 40-12Q34 24 0 24Q-34 24-40-12Z', '#5B1036') + p.teeth(-34, 34, -9, 11, 6, BONE, 5)
        },
        // A pufferfish, fully puffed
        5: {
            size: 0.9, floats: true, topAt: 150, eyesAt: 198, mouthAt: 234, sideAt: [70, 222], chestAt: 270, mark: 0.26,
            body: [[0, 142], [50, 142, 76, 174, 76, 217], [76, 262, 48, 294, 0, 294]],
            back: (p, c) => {
                let d = '';
                for (let i = 0; i < 36; i++) {
                    const a = Math.PI * i / 18, r = i % 2 ? 76 : 104;
                    d += `${i ? 'L' : 'M'}${n(Math.sin(a) * r)} ${n(218 - Math.cos(a) * r)}`;
                }
                return p.shape(`${d}Z`, c.light);
            },
            skin: (p, c) => p.flat('M-80 140H80V190Q0 168-80 190Z', c.shade, 0.55) + p.flat('M-44 166L-38 152L-32 166ZM32 166L38 152L44 166ZM-60 250L-54 236L-48 250ZM48 250L54 236L60 250ZM-32 284L-26 270L-20 284ZM20 284L26 270L32 284Z', c.horn),
            top: (p, c) => p.shape('M-28 14C-26-20 2-42 34-40C26-26 28-10 32 14Z', c.shade) + p.line('M-10 6C-6-12 4-22 16-28M12 8C12-6 14-14 20-20', INK, 3),
            side: (p, c) => p.shape('M-12-14C16-36 42-34 54-16C46-10 46-4 52 2C46 6 46 12 50 20C32 32 6 26-12 16Z', c.shade) + p.line('M6-6L38-16M8 2H40M6 10L36 16', INK, 3),
            eyes: (p, c) => p.eye(-36, 0, 22, { iris: c.eye, lidColor: c.shade, lid: 0.22, tilt: 12, look: 0.12 }) + p.eye(36, 0, 22, { iris: c.eye, lidColor: c.shade, lid: 0.22, tilt: -12, look: -0.12 }),
            mouth: (p, c) => p.shape('M-22-2C-20-18-6-18 0-12C6-18 20-18 22-2C22 16 10 20 0 20C-10 20-22 16-22-2Z', c.eye) + p.shape('M-12 0Q0-6 12 0Q10 10 0 10Q-10 10-12 0Z', '#43082F', 4) + p.shape('M-5-2H0V5H-5ZM0-2H5V5H0Z', BONE, 2.5)
        },
        // An anglerfish from where the light stops
        6: {
            size: 1, topAt: 150, eyesAt: 188, mouthAt: 236, sideAt: [84, 238], chestAt: 303, mark: 0.18,
            body: [[0, 142], [54, 138, 92, 174, 94, 232], [94, 292, 60, 318, 0, 318]],
            back: (p, c) => p.both(() => p.shape('M60 190C82 164 100 150 124 146C116 164 116 176 124 186C114 194 114 206 122 216L70 240Z', c.shade) + p.line('M76 196L108 164M80 208L108 190', INK, 3)),
            skin: (p, c) => p.flat('M-90 140H90V170Q0 146-90 170Z', c.shade, 0.6) + p.dot(-50, 164, 5, c.light, 0) + p.dot(56, 168, 6, c.light, 0) + p.dot(70, 184, 4, c.light, 0),
            top: (p, c) => p.line('M0 14C-8-34 16-62 44-52', INK, 14) + p.line('M0 14C-8-34 16-62 44-52', c.shade, 6) + `<circle cx="50" cy="-40" r="32" fill="${c.eye}" opacity=".35"/>` + p.dot(50, -40, 14, c.eye) + p.dot(45, -45, 4, '#FFFFFF', 0),
            side: (p, c) => p.shape('M-14-12C10-24 34-20 50-6L36 0L48 14L32 16L38 32C16 34-4 26-14 14Z', c.shade) + p.line('M4-2L30-4M4 8L26 12', INK, 3),
            eyes: (p, c) => p.eye(-36, 0, 15, { iris: c.eye, lidColor: c.shade, lid: 0.32, tilt: 22, slit: true, look: 0.14 }) + p.eye(36, 0, 15, { iris: c.eye, lidColor: c.shade, lid: 0.32, tilt: -22, slit: true, look: -0.14 }),
            mouth: (p) => p.shape('M-74-14C-40-32 40-32 74-14C84 30 44 54 0 54C-44 54-84 30-74-14Z', '#120630') + p.teeth(-62, 62, -20, 24, 9, BONE, -8) + p.teeth(-64, 64, 26, -34, 7, BONE, 18)
        },
        // A shark that learned to walk
        7: {
            size: 1.12, topAt: 108, eyesAt: 146, mouthAt: 186, sideAt: [80, 212], chestAt: 262, mark: 0.36,
            body: [[0, 92], [24, 98, 54, 124, 62, 162], [90, 166, 106, 190, 100, 228], [96, 280, 84, 320, 48, 320], [30, 320, 26, 302, 0, 302]],
            skin: (p, c) => p.flat('M-60 172Q0 128 60 172L54 214Q0 232-54 214Z', BONE) + p.flat('M0 214C40 214 58 250 52 330H-52C-58 250-40 214 0 214Z', BONE, 0.28) + p.dot(-9, 116, 3.4, INK, 0) + p.dot(9, 116, 3.4, INK, 0)
                + p.line('M-78 186L-66 200M-86 194L-72 210M78 186L66 200M86 194L72 210', INK, 4),
            back: (p, c) => p.shape('M60 300C96 300 112 280 114 252C124 266 128 280 124 292C130 300 128 312 116 322C112 312 90 320 60 316Z', c.shade),
            top: (p, c) => p.shape('M-24 14C-20-18 2-50 44-66C36-40 38-10 46 18Z', c.shade) + p.line('M-2-2C6-22 16-34 28-42', c.light, 4, 0.7),
            side: (p, c) => p.shape('M30 20C56 24 60 44 54 62L30 52Z', c.shade) + p.arm('M-28-22C10-40 38-12 38 30C50 44 54 76 42 94C22 110-10 102-14 80C-16 62-8 52 2 46C0 28-10 18-28 16', c.base) + p.line('M6 98L8 82M22 102L23 86M37 98L37 83', INK, 4),
            eyes: (p, c) => p.eye(-31, 0, 14, { iris: c.eye, lidColor: c.shade, lid: 0.36, tilt: 26, slit: true, look: 0.1 }) + p.eye(31, 0, 14, { iris: c.eye, lidColor: c.shade, lid: 0.36, tilt: -26, slit: true, look: -0.1 }),
            mouth: (p) => p.shape('M-50-12Q0 10 50-12Q44 26 0 30Q-44 26-50-12Z', '#7A0F45') + p.teeth(-43, 43, -9, 13, 8, '#FFFFFF', 10) + p.teeth(-32, 32, 18, -12, 7, '#FFFFFF', 9)
        },
        // The kraken
        8: {
            size: 1.25, topAt: 112, eyesAt: 184, mouthAt: 226, sideAt: [66, 250], chestAt: 124, mark: 0.28,
            body: [[0, 62], [54, 72, 94, 122, 92, 182], [90, 214, 76, 232, 74, 258], [60, 280, 30, 276, 0, 276]],
            back: (p, c) => p.both(() => tentacle(p, 'M58 244C100 252 128 286 106 318C94 332 80 318 90 308', c.shade, 17, [[88, 260], [106, 280], [110, 300]], c.light)),
            skin: (p, c) => p.dot(-52, 134, 7, c.shade, 0) + p.dot(-64, 154, 5, c.shade, 0) + p.dot(54, 128, 8, c.shade, 0) + p.dot(66, 150, 5, c.shade, 0) + p.dot(36, 98, 5, c.shade, 0) + p.dot(-34, 100, 6, c.shade, 0),
            top: (p, c) => p.both(() => p.shape('M44 20C58-14 82-28 116-26C104-10 102 4 108 20C92 20 80 34 76 50Z', c.shade) + p.line('M62 14C72-2 84-10 98-14M72 28C80 16 88 10 96 8', INK, 3)),
            side: (p, c) => tentacle(p, 'M-18 0C36 20 66-20 50-66C42-88 16-82 22-60', c.base, 20, [[16, 10], [38, 0], [51, -22], [52, -46], [40, -72]], c.light),
            eyes: (p, c) => p.eye(-39, 0, 25, { iris: c.eye, lidColor: c.shade, lid: 0.34, tilt: 20, slit: true, look: 0.12 }) + p.eye(39, 0, 25, { iris: c.eye, lidColor: c.shade, lid: 0.34, tilt: -20, slit: true, look: -0.12 }),
            mouth: (p, c) => p.both(() => tentacle(p, 'M14 30C8 60 40 74 26 100', c.base, 17, [[15, 48], [28, 70], [29, 88]], c.light) + tentacle(p, 'M46 26C44 58 82 68 66 98', c.base, 17, [[49, 44], [66, 66], [70, 84]], c.light))
                + p.shape('M-26-10C-14-26 14-26 26-10C24 10 12 22 0 36C-12 22-24 10-26-10Z', c.horn) + p.line('M-25-4Q0 14 25-4', INK, 5)
        },
        // The sea serpent, rising from its coils
        9: {
            size: 1.4, topAt: 92, eyesAt: 122, mouthAt: 160, sideAt: [52, 232], chestAt: 288, mark: 0.32,
            body: [[0, 72], [42, 72, 62, 98, 58, 132], [56, 158, 44, 168, 42, 190], [40, 214, 50, 226, 62, 234], [116, 238, 122, 300, 96, 322], [70, 336, 30, 332, 0, 332]],
            back: (p, c) => p.both(() => p.shape('M26 206C40 130 78 76 128 58C116 82 120 98 130 112C114 120 112 136 122 152C104 158 100 172 108 192C88 190 66 200 50 222Z', c.shade)
                + p.line('M44 184C58 130 84 92 116 70M50 194C70 150 90 128 118 114M56 204C74 176 90 162 112 154', c.eye, 4)) + p.shape('M84 306C116 306 126 280 116 252C124 250 128 244 128 236C136 262 140 322 90 322Z', c.base),
            skin: (p, c) => p.flat('M0 184C22 184 26 200 28 236C40 262 40 300 34 334H-34C-40 300-40 262-28 236C-26 200-22 184 0 184Z', c.light, 0.75) + p.line('M-26 204Q0 214 26 204M-28 222Q0 234 28 222M-34 242Q0 256 34 242', INK, 3.5, 0.7)
                + p.line('M62 234C40 250 36 284 52 330M-62 234C-40 250-36 284-52 330', INK, 5),
            top: (p, c) => p.both(() => p.shape('M20 10C24-26 50-56 84-70C74-44 72-16 52 22Z', c.horn) + p.line('M42-10L56-2M52-28L66-20', INK, 3)) + p.shape('M-14 6C-14-22-4-44 0-60C4-44 14-22 14 6Z', c.eye),
            side: (p, c) => p.shape('M-18-12C22-46 62-40 82-14C66-12 60-4 62 8C46 4 38 12 38 26C20 16 2 18-18 22Z', c.shade) + p.line('M2 0C24-18 44-22 62-18M4 8C20 0 34-2 48-2', c.eye, 4),
            eyes: (p, c) => p.both(() => p.glare(30, 0, 21, 14, c.eye, -22)),
            mouth: (p, c) => p.shape('M-40-14C-22-32 22-32 40-14C50 14 28 48 0 50C-28 48-50 14-40-14Z', c.light) + p.shape('M-38 0C-16 12 16 12 38 0C36 28 20 42 0 42C-20 42-36 28-38 0Z', '#43082F')
                + p.line('M0 24V44L-8 56M0 44L8 56', '#FF7BD5', 5) + p.teeth(-34, -20, 5, 24, 1) + p.teeth(20, 34, 5, 24, 1) + p.teeth(-16, 16, 9, 9, 3) + p.dot(-11, -12, 3.4, INK, 0) + p.dot(11, -12, 3.4, INK, 0)
        },
        // The emperor of the deep
        10: {
            size: 1.6, topAt: 72, eyesAt: 108, mouthAt: 140, sideAt: [90, 208], chestAt: 256, mark: 0.36,
            skin: (p, c) => p.line('M-140 318Q0 350 140 318M-140 344Q0 376 140 344', c.shade, 6, 0.8),
            body: [[0, 50], [48, 50, 72, 82, 66, 122], [64, 146, 54, 156, 56, 166], [108, 164, 130, 196, 126, 248], [122, 300, 108, 330, 104, 366], [70, 366, 30, 366, 0, 366]],
            back: (p, c) => p.both(() => p.shape('M30 180C70 140 96 108 104 56C116 74 124 84 134 92V300H30Z', c.shade) + p.line('M60 176C88 146 100 116 108 82M84 190C108 160 116 134 124 108', c.eye, 5)),
            top: (p, c) => p.both(() => p.limb('M12 12C16-16 24-34 18-62M20-22C32-30 38-42 40-60M36 16C52-6 66-18 68-48M55-10C72-14 84-26 88-44', c.eye, 11)) + p.limb('M0 10V-46', c.eye, 11),
            side: (p, c) => p.shape('M44 44C72 52 78 78 70 102L40 88Z', c.shade) + p.shape('M-22 14C22 10 52 34 46 80C60 92 60 118 48 132C22 146-14 140-20 116C-22 98-14 88-6 82C-4 62-8 48-26 40', c.base)
                + p.shape('M44 120L48 152L28 134ZM26 128L24 160L8 136ZM6 128L-2 154L-14 126Z', c.horn, 4)
                + p.shape('M-44 26C-62-20-34-62 8-62C52-62 72-16 52 26C42 34 34 24 28 32C20 40 12 28 4 34C-4 40-14 28-20 32C-28 38-36 30-44 26Z', c.light) + p.line('M4 26V-46M-18 24C-24-6-18-28-10-42M28 24C34-6 28-28 20-42M-38 18C-44-8-38-22-28-34M46 18C52-8 46-22 38-34', c.shade, 5),
            chest: (p, c) => p.shape('M-54-20C-58-58 58-58 54-20C66 10 34 40 0 60C-34 40-66 10-54-20Z', c.light) + p.line('M0 58V32M-22 48L-14 28M22 48L14 28M-44 28L-30 16M44 28L30 16M-56-2L-42-4M56-2L42-4', c.shade, 5)
                + p.shape('M0-42C22-42 38-28 38-6C38 16 22 32 0 32C-22 32-38 16-38-6C-38-28-22-42 0-42Z', '#4FF0E6') + p.dot(0, -5, 27, c.shade, 5),
            eyes: (p, c) => p.both(() => p.glare(33, 0, 25, 16, '#4FF0E6', -22) + p.dot(58, -24, 5.5, '#4FF0E6', 4)),
            mouth: (p, c) => p.both(() => tentacle(p, 'M36 0C48 28 34 44 50 62C60 72 72 62 64 54', c.base, 13, [[42, 22], [42, 42]], c.light) + tentacle(p, 'M16 2C26 32 10 48 22 74C28 86 42 82 38 72', c.light, 13, [[20, 28], [17, 50]], c.shade)) + tentacle(p, 'M0 4C-6 34 8 46 0 80', c.base, 14, [[-1, 26], [2, 48]], c.light)
                + p.shape('M-48-14C-24-26 24-26 48-14C48 8 26 16 0 16C-26 16-48 8-48-14Z', c.shade) + p.shape('M-36-4Q0 8 36-4Q28 12 0 12Q-28 12-36-4Z', '#43082F', 4) + p.teeth(-28, 28, 0, 9, 6, BONE, 3)
        }
    };

    /** A creature's whole outline from the right half */
    function outline(half) {
        const [start, ...curves] = half;
        const x = v => n(125 + v), m = v => n(125 - v);
        let d = `M${x(start[0])} ${start[1]}`;
        curves.forEach(c => { d += `C${x(c[0])} ${c[1]} ${x(c[2])} ${c[3]} ${x(c[4])} ${c[5]}`; });
        for (let i = curves.length - 1; i >= 0; i--) {
            const c = curves[i];
            const [ex, ey] = i ? curves[i - 1].slice(4) : start;
            d += `C${m(c[2])} ${c[3]} ${m(c[0])} ${c[1]} ${m(ex)} ${ey}`;
        }
        return `${d}Z`;
    }

    /** The body with its light, belly patch and suit mark. `second` colors a fusion's lower half */
    function drawBody(p, m, c, second, suits) {
        const d = outline(m.body);
        const fill = second
            ? p.linear([[0, c.light], [0.16, c.base], [0.5, c.base], [0.78, second.base], [1, second.shade]])
            : p.radial([[0, c.light], [n(0.44 - m.size * 0.1), c.base], [n(1.1 - m.size * 0.18), c.shade]]);
        const clip = p.def(`<clipPath id="ID"><path d="${d}"/></clipPath>`);
        const top = m.body[0][1], bottom = Math.min(m.body[m.body.length - 1][5], 340);
        const chest = m.chestAt || top + (bottom - top) * 0.86;
        const wide = 46 * m.size + 12;
        const skin = m.skin ? `<g transform="translate(125 0)">${m.skin(p, c)}</g>` : '';
        const plate = m.chest ? p.at(125, chest, 1, () => m.chest(p, c)) : '';
        const mark = suits.length > 1
            ? suits.map((s, i) => p.at(125 + (i ? 1 : -1) * (m.mark ? m.mark * 36 + 1 : 17), chest, m.mark ? m.mark * 0.6 + 0.04 : 0.27, () => p.flat(PIPS[s], '#FFFDF2'))).join('')
            : p.at(125, chest, m.mark || 0.2 + m.size * 0.13, () => p.flat(PIPS[suits[0]], '#FFFDF2', 0.92));
        return p.shape(d, fill)
            + `<g clip-path="url(#${clip})">`
            + `<ellipse cx="125" cy="${n(chest + 8)}" rx="${n(wide)}" ry="${n(m.size * 40 + 6)}" fill="${second ? second.light : c.light}" opacity=".38"/>`
            + skin + plate + mark
            + `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="9" opacity=".28" transform="translate(6 7)"/></g>`
            + p.line(d);
    }

    /** What is behind a creature: its suit's color, light that grows with `power` (2 to 19), the ground */
    function drawBackdrop(p, suits, power) {
        const a = SUITS[suits[0]], b = SUITS[suits[1] || suits[0]];
        const cy = 200 - power * 3.2;
        const t = Math.min(1, (power - 2) / 12);
        let out = `<rect width="${W}" height="${H}" fill="${p.radial([[0, a.bg[0]], [1, a.bg[1]]], 0.5, 0.5, 0.75)}"/>`;
        if (suits.length > 1) out += `<path d="M250 0V352H60L118 214L84 196L190 0Z" fill="${p.radial([[0, b.bg[0]], [1, b.bg[1]]], 0.5, 0.5, 0.75)}"/>`;

        // Rays: one more for each point of strength
        const rays = power + 3;
        let d = '';
        for (let i = 0; i < rays; i++) {
            const at = (i / rays) * Math.PI * 2 - Math.PI / 2, half = Math.PI / rays * (0.32 + t * 0.2);
            d += `M125 ${n(cy)}L${n(125 + Math.cos(at - half) * 320)} ${n(cy + Math.sin(at - half) * 320)}L${n(125 + Math.cos(at + half) * 320)} ${n(cy + Math.sin(at + half) * 320)}Z`;
        }
        out += p.flat(d, a.glow, n(0.06 + t * 0.2));
        out += `<circle cx="125" cy="${n(cy)}" r="${n(70 + power * 8)}" fill="${p.radial([[0, a.glow, n(0.45 + t * 0.5)], [1, a.glow, 0]], 0.5, 0.5, 0.5)}"/>`;

        // Flames from 7 up, taller with strength
        if (power >= 7) {
            const flame = (scale, color, opacity) => {
                const h = (90 + power * 11) * scale, spikes = 9;
                let f = 'M-10 352';
                for (let i = 0; i < spikes; i++) {
                    const x = i * 270 / spikes - 10, w = 270 / spikes;
                    const tall = h * (0.62 + 0.38 * Math.sin(i * 2.4 + power)) + Math.abs(i - 4) * 26 * scale;
                    f += `C${n(x + w * 0.1)} ${n(352 - tall * 0.5)} ${n(x + w * 0.7)} ${n(352 - tall * 0.6)} ${n(x + w * 0.45)} ${n(352 - tall)}C${n(x + w * 1.1)} ${n(352 - tall * 0.7)} ${n(x + w)} ${n(352 - tall * 0.4)} ${n(x + w)} ${n(352 - tall * 0.3)}`;
                }
                return p.flat(`${f}L260 352Z`, color, opacity);
            };
            out += flame(1, a.glow, 0.34) + flame(0.66, b.eye, 0.5);
        }

        // The ground
        out += `<ellipse cx="125" cy="356" rx="190" ry="50" fill="${b.bg[1]}" opacity=".85"/>`;
        return out;
    }

    /** Floating sparks, more of them on stronger cards */
    function drawSparks(p, power, color) {
        let out = '';
        for (let i = 0; i < power; i++) {
            const x = 18 + (i * 89 + power * 31) % 214, y = 96 + (i * 57 + power * 13) % 214, r = 2 + (i * 7 + power) % 4;
            out += `M${x} ${n(y - r * 2)}L${n(x + r)} ${y}L${x} ${n(y + r * 2)}L${n(x - r)} ${y}Z`;
        }
        return p.flat(out, color, 0.85);
    }

    function letters(text, x, y, size, color) {
        const k = size / 100;
        let at = 0, out = '';
        for (const ch of text) {
            out += `<path transform="translate(${n(at)} 0)" d="${GLYPHS[ch][1]}"/>`;
            at += GLYPHS[ch][0];
        }
        return `<g fill="${color}" transform="translate(${n(x - at * k / 2)} ${n(y)}) scale(${n(k)})">${out}</g>`;
    }

    /** The corner tab with a rank over its suit */
    function drawCorner(p, value, suit, side = 'left') {
        const c = SUITS[suit];
        const small = side === 'right';
        const w = small ? 74 : 88, h = small ? 106 : 126;
        const x = small ? W - w : 0, mid = x + w / 2 + (small ? -3 : 3);
        const tab = small
            ? `M${W} 0H${x}V${h - 20}Q${x} ${h} ${x + 20} ${h}H${W}Z`
            : `M0 0H${w}V${h - 22}Q${w} ${h} ${w - 22} ${h}H0Z`;
        const size = (small ? 49 : 61) * (value.length > 1 ? 0.8 : 1);
        return p.flat(tab, INK, 0.93)
            + letters(value, mid, small ? 56 : 67, size, '#FFFFFF')
            + p.at(mid, small ? 80 : 95, small ? 0.29 : 0.37, () => p.flat(PIPS[suit], c.light));
    }

    /** The card's edge: gold for cards that need a sacrifice, two-colored for fusions */
    function drawFrame(p, color, width) {
        return `<rect x="${width / 2}" y="${width / 2}" width="${W - width}" height="${H - width}" rx="${23 - width / 2}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
    }

    const wrap = (p, inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">`
        + `<defs>${p.defs.join('')}<clipPath id="card"><rect width="${W}" height="${H}" rx="23"/></clipPath></defs><g clip-path="url(#card)">${inner}</g></svg>`;

    const GOLD = [[0, '#FFF0A8'], [0.35, '#FFC312'], [0.65, '#E0820F'], [1, '#FFE27A']];

    function drawMonster(value, suit) {
        const p = new Pen(), m = MONSTERS[suit][value], c = SUITS[suit], power = Number(value);
        const [sx, sy] = m.sideAt;
        const out = drawBackdrop(p, [suit], power) + drawSparks(p, power, c.glow)
            + (m.floats ? `<ellipse cx="125" cy="326" rx="52" ry="9" fill="${INK}" opacity=".5"/>` : `<ellipse cx="125" cy="318" rx="${n(40 + m.size * 52)}" ry="12" fill="${INK}" opacity=".5"/>`)
            + (m.back ? `<g transform="translate(125 0)">${m.back(p, c)}</g>` : '')
            + (m.floats || m.behind ? `<g transform="translate(125 ${sy})">${p.both(() => `<g transform="translate(${sx} 0)">${m.side(p, c)}</g>`)}</g>` : '')
            + (m.hat ? '' : p.at(125, m.topAt, 1, () => m.top(p, c)))
            + drawBody(p, m, c, null, [suit])
            + (m.hat ? p.at(125, m.topAt, 1, () => m.top(p, c)) : '')
            + (m.floats || m.behind ? '' : `<g transform="translate(125 ${sy})">${p.both(() => `<g transform="translate(${sx} 0)">${m.side(p, c)}</g>`)}</g>`)
            + p.at(125, m.mouthAt, 1, () => m.mouth(p, c))
            + p.at(125, m.eyesAt, 1, () => m.eyes(p, c))
            + drawCorner(p, value, suit)
            + (power >= 8 ? drawFrame(p, p.linear(GOLD, 1, 1), 9) : drawFrame(p, c.light, 5));
        return wrap(p, out);
    }

    function drawFusion([strong, weak]) {
        const p = new Pen();
        const m = MONSTERS[strong.suit][strong.value], w = MONSTERS[weak.suit][weak.value];
        const c = SUITS[strong.suit];
        // Two cards of one suit still show whose part is whose: the weaker one's parts go pale
        const s = SUITS[weak.suit];
        const c2 = strong.suit === weak.suit ? { ...s, base: s.light, shade: s.base, horn: s.eye } : s;
        const power = Number(strong.value) + Number(weak.value);
        const [sx, sy] = m.sideAt;
        const grow = (m.size / w.size) ** 0.7;
        // The weaker one's headgear sits on the head, or on the hat if the stronger one has a hat of its own
        const wearing = () => p.at(125, (m.hat || m.topAt) + (w.hat ? -8 : 4), Math.min(1.15, grow * 0.8), () => w.top(p, c2));
        const topped = () => p.at(125, m.topAt, 1, () => m.top(p, c));
        const pair = (part, y, x, k, turn) => `<g transform="translate(125 ${n(y)})">${p.both(() => p.at(x, 0, k, part, turn))}</g>`;
        const out = drawBackdrop(p, [strong.suit, weak.suit], power) + drawSparks(p, power, '#FFF3B0')
            + `<ellipse cx="125" cy="318" rx="${n(40 + m.size * 52)}" ry="12" fill="${INK}" opacity=".5"/>`
            + (w.back ? p.at(125, m.sideAt[1] - w.sideAt[1] * grow * 0.92, grow * 0.92, () => w.back(p, c2)) : '')
            + (m.back ? `<g transform="translate(125 0)">${m.back(p, c)}</g>` : '')
            + pair(() => w.side(p, c2), sy - 26 * m.size, sx * 0.92, grow, -24)
            + (m.floats || m.behind ? pair(() => m.side(p, c), sy, sx, 1) : '')
            + (m.hat ? '' : p.at(125, m.topAt, 1, () => m.top(p, c)))
            + drawBody(p, m, c, c2, [strong.suit, weak.suit])
            + (m.floats || m.behind ? '' : pair(() => m.side(p, c), sy, sx, 1))
            + (m.hat && w.hat ? topped() + wearing() : m.hat ? wearing() + topped() : wearing())
            + p.at(125, m.mouthAt, 1, () => m.mouth(p, c))
            + p.at(125, m.eyesAt + (w.stalks ? 16 * grow : 0), Math.min(m.size > 1.5 ? 1 : 1.25, grow), () => w.eyes(p, c2))
            + drawCorner(p, strong.value, strong.suit)
            + drawCorner(p, weak.value, weak.suit, 'right')
            + drawFrame(p, p.linear([[0, c.light], [0.42, c.base], [0.58, c2.base], [1, c2.light]], 1, 1), 9);
        return wrap(p, out);
    }

    /*
     * Traps. Each hero is drawn in its suit's colors on the trap's own ground.
     */
    const TRAPS = {
        // Ends the Battle phase: a raised hand on a stop sign, and the sword that met it
        A: {
            bg: ['#A3163F', '#2B0620'],
            draw: (p, c) => {
                const octagon = r => [...Array(8)].map((_, i) => `${i ? 'L' : 'M'}${n(125 + Math.cos((i + 0.5) * Math.PI / 4) * r)} ${n(192 + Math.sin((i + 0.5) * Math.PI / 4) * r)}`).join('') + 'Z';
                const fingers = ['M86 206L76 138', 'M112 200L108 112', 'M139 200L143 112', 'M165 206L176 140', 'M166 246C190 238 200 222 206 200'];
                const palm = 'M74 196C74 184 178 184 178 200C182 250 166 282 126 282C88 282 72 250 74 196Z';
                return p.shape(octagon(116), '#FFFDF7') + p.flat(octagon(103), '#EA2027')
                    + p.at(48, 276, 1, () => p.shape('M-8-4L-8-66L4-52L10-64V-4Z', '#DCE6F5', 4) + p.shape('M-24-6H26V6H-24Z', '#FFC312', 4) + p.shape('M-5 6H7V34H-5Z', '#6B3A1E', 4), 28)
                    + p.at(214, 116, 1, () => p.shape('M-10 26L-10-28L0-48L10-28V14L2 24Z', '#DCE6F5', 4), 34)
                    + p.shape('M60 168L70 156L74 172ZM196 164L210 160L204 174ZM34 188L46 184L42 198Z', '#DCE6F5', 3)
                    + fingers.map(d => p.line(d, INK, 34)).join('') + p.shape(palm, c.base, 9)
                    + fingers.map(d => p.line(d, c.base, 25)).join('') + p.flat(palm, p.radial([[0, c.light], [0.5, c.base], [1, c.shade]]))
                    + p.line('M70 142L78 184M104 118L107 176M140 118L138 176M171 142L166 180', c.light, 5, 0.75)
                    + p.shape('M84 274H168L176 312H76Z', c.shade) + p.line('M82 291H170', '#FFC312', 7)
                    + p.eye(126, 232, 30, { iris: c.eye, lidColor: c.shade, lid: 0.26, slit: true });
            }
        },
        // Sends the attack to someone else: an arrow that loops the loop and grins about it
        J: {
            bg: ['#D0561A', '#3A0D2B'],
            draw: (p, c) => {
                const loop = 'M-20 306C96 326 206 304 204 212C200 134 84 132 78 208C76 282 178 286 206 176';
                const target = (x, y, k, color) => p.at(x, y, k, () => p.dot(0, 0, 30, color) + p.dot(0, 0, 19, '#FFFDF7', 0) + p.dot(0, 0, 9, color, 0));
                return target(207, 74, 1.05, '#ED4C67')
                    + p.line(loop, INK, 49) + p.line(loop, p.linear([[0, c.light], [0.5, c.base], [1, c.shade]], 0, 1), 39)
                    + p.line('M-20 296C84 314 190 298 193 212', c.light, 5, 0.7)
                    + p.shape('M207 92L250 180L213 168L168 184Z', c.base)
                    + p.eye(102, 180, 18, { iris: c.eye, lidColor: c.shade, lid: 0.3, tilt: 14, look: 0.3 })
                    + p.eye(142, 167, 18, { iris: c.eye, lidColor: c.shade, lid: 0.3, tilt: -14, look: 0.3 })
                    + p.line('M20 252L52 262M12 228L38 240M30 276', '#FFE9B8', 5, 0.8)
                    + p.at(46, 302, 1, () => p.shape('M-40-9H24V9H-40Z', '#DCE6F5', 4) + p.shape('M20-15L52 0L20 15Z', '#DCE6F5', 4), 4);
            }
        },
        // Cancels a trap: crowned scissors that have just cut one in two
        Q: {
            bg: ['#8A2A9E', '#210A44'],
            draw: (p, c) => {
                const half = () => p.shape('M-3 6L14-14L44 88C38 96 28 92 22 84Z', '#E6ECF8') + p.line('M10 6L34 78', '#9FB0D6', 4);
                const trapHalf = side => p.at(125 + side * 60, 284, 1, () => p.shape(side < 0 ? 'M-34-46H26L14-20L28 0L12 24L22 46H-34Z' : 'M34-46H-22L-34-20L-20 0L-36 24L-26 46H34Z', '#4A148C')
                    + p.line(side < 0 ? 'M-24-36H8M-24 36H4' : 'M24-36H-6M24 36H-10', '#9980FA', 4)
                    + p.flat(side < 0 ? 'M4-26L-18 4H-2L4-8Z' : 'M-14-8L-8 4H-14L-14 28L14-8H0Z', '#FFC312'), side * 12);
                return trapHalf(-1) + trapHalf(1)
                    + p.at(125, 196, 1, () => p.both(half))
                    + p.at(125, 196, 1, () => p.both(() => p.line('M8 6L30-22', INK, 25) + p.line('M8 6L30-22', c.base, 15)
                        + p.dot(43, -50, 40, c.base) + p.dot(43, -50, 26, INK, 0)))
                    + p.eye(82, 146, 24, { iris: c.eye, lidColor: c.shade, lid: 0.3, tilt: 10, look: 0.12 })
                    + p.eye(168, 146, 24, { iris: c.eye, lidColor: c.shade, lid: 0.3, tilt: -10, look: -0.12 })
                    + p.line('M58 130L44 122M64 122L54 110M192 130L206 122M186 122L196 110', INK, 5)
                    + p.dot(125, 198, 12, '#FFC312') + p.line('M120 198H130', INK, 4)
                    + p.shape('M84 104L74 58L102 80L125 44L148 80L176 58L166 104Q125 92 84 104Z', '#FFC312')
                    + p.dot(74, 56, 7, c.light, 4) + p.dot(125, 42, 8, c.light, 4) + p.dot(176, 56, 7, c.light, 4)
                    + p.at(125, 82, 0.2, () => p.flat(PIPS.hearts, '#EA2027'));
            }
        },
        // Halves the attacker: a royal sword, and a monster in two equal parts
        K: {
            bg: ['#2C5A8C', '#120A38'],
            draw: (p, c) => {
                const halfBlob = side => p.at(125 + side * 34, 262, 1, () => `<g transform="scale(${side} 1)">`
                    + p.shape('M0-50C44-50 70-26 70 14C70 46 54 56 0 56L10 30L-2 8L12-14Z', p.radial([[0, c.light], [0.5, c.base], [1, c.shade]], 0.6, 0.2))
                    + p.shape('M34-44C40-62 52-70 62-70C64-54 60-42 52-32Z', c.horn, 4)
                    + p.line('M24-20L42-2M42-20L24-2', INK, 6) + p.line('M12 28Q28 14 44 28', INK, 5) + '</g>', side * 9);
                return halfBlob(-1) + halfBlob(1)
                    + p.line('M98 322L90 304M152 322L160 304M125 336V318', '#FFF6B0', 6)
                    + p.shape('M94 116H156L150 250L125 306L100 250Z', p.linear([[0, '#F7FAFF'], [0.5, '#D3DDF2'], [0.5, '#A9B7DB'], [1, '#8796C2']], 1, 0))
                    + p.line('M106 214L109 248L119 272', '#FFFFFF', 4)
                    + p.eye(109, 152, 14, { iris: c.shade, lidColor: '#8796C2', lid: 0.4, tilt: 16, look: 0.1 })
                    + p.eye(141, 152, 14, { iris: c.shade, lidColor: '#8796C2', lid: 0.4, tilt: -16, look: -0.1 })
                    + p.shape('M125 172C113 164 94 170 80 190C98 200 116 196 125 185C134 196 152 200 170 190C156 170 137 164 125 172Z', '#FFFDF7', 4)
                    + p.shape('M115 70H135V112H115Z', '#7A2E6B') + p.line('M117 82L133 88M117 92L133 98', '#FFC312', 3)
                    + p.shape('M70 104H180V122H70Z', '#FFC312') + p.dot(66, 113, 13, '#FFC312') + p.dot(184, 113, 13, '#FFC312') + p.dot(125, 113, 9, c.base, 4)
                    + p.shape('M94 78L85 34L108 53L125 20L142 53L165 34L156 78Q125 69 94 78Z', '#FFD64A')
                    + p.at(125, 59, 0.19, () => p.flat(PIPS.diamonds, '#EA2027')) + p.dot(125, 19, 6, c.light, 4) + p.dot(85, 33, 5, c.light, 4) + p.dot(165, 33, 5, c.light, 4);
            }
        }
    };

    function drawTrap(value, suit) {
        const p = new Pen(), trap = TRAPS[value], c = SUITS[suit];
        let rings = '';
        for (let r = 60; r <= 260; r += 40) rings += `<circle cx="125" cy="192" r="${r}" fill="none" stroke="#FFFFFF" stroke-width="14" opacity="${n(0.1 - r / 3200)}"/>`;
        const out = `<rect width="${W}" height="${H}" fill="${p.radial([[0, trap.bg[0]], [1, trap.bg[1]]], 0.5, 0.52, 0.72)}"/>${rings}`
            + `<ellipse cx="125" cy="326" rx="96" ry="13" fill="${INK}" opacity=".45"/>`
            + trap.draw(p, c)
            + drawCorner(p, value, suit)
            + drawFrame(p, INK, 9)
            + `<rect x="4.5" y="4.5" width="241" height="343" rx="18.5" fill="none" stroke="#12CBC4" stroke-width="6" stroke-dasharray="22 9"/>`;
        return wrap(p, out);
    }

    /** The Joker: every suit at once, and nothing the right way up */
    function drawJoker() {
        const p = new Pen(), cx = 125, cy = 196;
        const colors = ['#FF4F7B', '#2A0A4D', '#FFC312', '#5B1A9E', '#3CCB74', '#2A0A4D', '#5C8BFF', '#5B1A9E'];
        const spiral = (from, to) => {
            const point = (a, r) => `${n(cx + Math.cos(a + r / 95) * r)} ${n(cy + Math.sin(a + r / 95) * r)}`;
            const steps = [...Array(33)].map((_, i) => i * 10);
            return `M${steps.map(r => point(from, r)).join('L')}L${[...steps].reverse().map(r => point(to, r)).join('L')}Z`;
        };
        let out = `<rect width="${W}" height="${H}" fill="#2A0A4D"/>`;
        for (let i = 0; i < 16; i++) out += p.flat(spiral(i * Math.PI / 8, (i + 1.02) * Math.PI / 8), colors[i % 8]);
        out += `<circle cx="${cx}" cy="${cy}" r="230" fill="${p.radial([[0, '#FFF6B0', 0.75], [0.35, '#B53471', 0.25], [1, '#12062A', 0.75]], 0.5, 0.5, 0.5)}"/>`;

        // The four suits, blown in every direction
        [['hearts', 212, 60, 0.42, 24], ['clubs', 32, 158, 0.34, -32], ['diamonds', 222, 262, 0.4, 28], ['spades', 34, 286, 0.42, -18], ['hearts', 98, 40, 0.24, -40], ['spades', 150, 30, 0.26, 150]]
            .forEach(([s, x, y, k, turn]) => { out += p.at(x, y, k, () => p.shape(PIPS[s], SUITS[s].base), turn); });

        const hat = [
            ['M84 168C66 120 40 104 20 118C14 142 28 150 40 152C48 180 62 196 84 206Z', SUITS.hearts.base, 20, 122],
            ['M166 168C184 120 210 104 230 118C236 142 222 150 210 152C202 180 188 196 166 206Z', SUITS.clubs.base, 230, 122],
            ['M78 186C76 120 104 92 148 62C166 78 164 96 150 104C168 128 174 156 172 186Z', SUITS.spades.base, 152, 64]
        ];
        const face = 'M74 184C96 170 154 170 176 184C188 232 164 284 125 292C86 284 62 232 74 184Z';
        const whole = hat.map(h => h[0]).join('') + face;
        // Out of register, like a broken screen
        out += p.at(-9, 3, 1, () => p.flat(whole, '#12CBC4', 0.9)) + p.at(9, -3, 1, () => p.flat(whole, '#ED4C67', 0.9));
        // Ruff
        [...Array(9)].forEach((_, i) => {
            const a = Math.PI * (0.02 + i * 0.12), x = cx + Math.cos(a) * 62, y = 262 + Math.sin(a) * 38;
            out += p.at(x, y, 1, () => p.shape('M-16-12L16-12L0 32Z', ['#FFC312', '#FF4F7B', '#5C8BFF', '#3CCB74'][i % 4]), a * 180 / Math.PI - 90);
        });
        hat.forEach(([d, color, x, y]) => { out += p.shape(d, color) + p.dot(x, y, 11, '#FFC312') + p.line(`M${x - 5} ${y + 2}H${x + 5}`, INK, 3); });
        const clip = p.def(`<clipPath id="ID"><path d="${face}"/></clipPath>`);
        out += p.shape(face, '#FFFDF7') + `<g clip-path="url(#${clip})">${p.flat('M125 160L138 200L118 226L134 256L122 300H200V160Z', '#7B3FD0')}</g>` + p.line(face)
            // One eye spins, the other is a star
            + p.dot(99, 208, 21, '#C4E538') + p.line('M99 208C104 203 107 210 101 213C93 216 88 206 94 200C104 193 114 204 110 214C106 223 92 224 86 216', INK, 4)
            + p.at(152, 208, 0.44, () => p.shape(PIPS.joker, '#FFC312')) + p.dot(152, 207, 6, INK, 0)
            + p.line('M78 184Q94 172 114 186', INK, 6) + p.line('M138 176Q158 168 172 190', INK, 6)
            + p.shape('M78 238C98 252 152 252 173 230C174 262 150 280 122 280C98 280 80 262 78 238Z', '#3A0630')
            + p.teeth(82, 169, 240, 14, 7, BONE, 8) + p.teeth(94, 156, 268, -13, 5, BONE, 9)
            + p.at(125, 176, 0.3, () => p.shape(PIPS.diamonds, '#ED4C67'));

        // Its corner: the star and its name
        const tab = 'M0 0H86V74Q86 96 64 96H0Z';
        out += p.flat(tab, INK, 0.93) + p.at(47, 39, 0.44, () => p.flat(PIPS.joker, '#FFC312')) + letters('JOKER', 47, 82, 14, '#FFFFFF')
            + drawFrame(p, p.linear([[0, '#FF4F7B'], [0.3, '#FFC312'], [0.6, '#3CCB74'], [1, '#5C8BFF']], 1, 1), 10);
        return wrap(p, out);
    }

    /** The drawing for a card, face up */
    function svg(card) {
        if (card.isFusion) return drawFusion(card.fusionCards);
        if (MONSTERS[card.suit] && MONSTERS[card.suit][card.value]) return drawMonster(card.value, card.suit);
        if (TRAPS[card.value]) return drawTrap(card.value, card.suit);
        return drawJoker();
    }

    const urls = new Map();
    const kept = []; // decoded pictures, held so a card drawn again shows at once

    /** The drawing as an image address. Each face is drawn once and then reused */
    function url(card) {
        const name = c => `${c.suit}-${c.value}`;
        const key = card.isFusion ? card.fusionCards.map(name).join('+') : name(card);
        if (!urls.has(key)) {
            urls.set(key, `data:image/svg+xml,${encodeURIComponent(svg(card))}`);
            if (typeof Image !== 'undefined') {
                const image = new Image();
                image.src = urls.get(key);
                kept.push(image);
            }
        }
        return urls.get(key);
    }

    return { svg, url };
})();
