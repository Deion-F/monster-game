/**
 * The stained glass look: panes held in lead and lit from behind, that ring when they land and shatter when they break.
 * Sounds are made by tools/sounds/make.py, motion is played by js/fx.js.
 */
LOOKS.glass = {
    label: 'Stained glass',
    ready: true,

    // at: how far into the file its moment comes, in ms (two panes ringing as one, a trap lighting up)
    sounds: {
        draw:         { files: ['draw-1', 'draw-2', 'draw-3', 'draw-4', 'draw-5'], ladder: true },
        select:       { files: ['select'] },
        place:        { files: ['place'] },
        'trap-set':   { files: ['trap-set'] },
        fusion:       { files: ['fusion'], at: 420 },
        joker:        { files: ['joker'] },
        shuffle:      { files: ['shuffle'] },
        attack:       { files: ['attack'] },
        hit:          { files: ['hit'] },
        destroy:      { files: ['destroy'], wait: 90 },
        damage:       { files: ['damage'], wait: 120 },
        trap:         { files: ['trap'], at: 300 },
        cancel:       { files: ['cancel'] },
        redirect:     { files: ['redirect'] },
        halve:        { files: ['halve'] },
        'battle-end': { files: ['battle-end'] },
        turn:         { files: ['turn'] },
        phase:        { files: ['phase'] },
        victory:      { files: ['victory'] },
        defeat:       { files: ['defeat'] }
    },

    // The color of a suit's glass
    suits: { hearts: '#FF6A7A', diamonds: '#FFBE45', clubs: '#62E08A', spades: '#86B6FF' },

    /*
     * Panes in lead, like the cards, but at night: no sun stands behind this window,
     * so the cards stay the only glass on the table that is lit.
     */
    ground: {
        lands: {
            hearts:   { deep: '#260A22', wash: '#6E1F34', far: '#45132F', near: '#7A2338', edge: '#98423A', spark: '#BE6C22', dull: '#58202F' },
            diamonds: { deep: '#241A26', wash: '#6C4A1E', far: '#46301F', near: '#74521F', edge: '#8C6C2A', spark: '#1F8084', dull: '#175C66' },
            clubs:    { deep: '#08262A', wash: '#155A44', far: '#0E3E38', near: '#1A6446', edge: '#3A8048', spark: '#98802C', dull: '#4E5E3E' },
            spades:   { deep: '#0E1642', wash: '#20468E', far: '#18296C', near: '#284C94', edge: '#4470B4', spark: '#86447E', dull: '#21406E' }
        },
        bare: { sky: '#151327', floor: '#232142', far: '#28264A', near: '#302D57' },
        // Lead running through a lump, and the panes between catching the light differently
        defs: '<pattern id="panes" width="52" height="44" patternUnits="userSpaceOnUse">'
            + '<path d="M0 0H20L14 18L0 24Z M36 20L52 24V44H30L24 32Z" fill="#fff" opacity="0.09"/><path d="M20 0H52V24L36 20L14 18Z" fill="#0B0616" opacity="0.2"/>'
            + '<path d="M20 0L14 18L0 24M14 18L36 20L52 24M36 20L24 32L0 24M24 32L30 44M36 20L44 0M30 44L20 0" fill="none" stroke="#0B0814" stroke-width="1.5" stroke-linejoin="round"/></pattern>',
        lump: (d, fill) => `<path d="${d}" fill="${fill}"/><path d="${d}" fill="url(#panes)" stroke="#0B0814" stroke-width="2.6" stroke-linejoin="round"/>`
            + `<path d="${d}" fill="none" stroke="#A6A8D0" stroke-opacity="0.3" stroke-width="0.6" stroke-linejoin="round" transform="translate(-0.5 -0.6)"/>`,
        cord: (d, color, width) => [['#0B0814', width + 2.6, ''], [color, width - 1, ''], ['#0B0814', width, `stroke-dasharray="1.4 ${width * 1.9}"`]]
            .map(([paint, w, extra]) => `<path d="${d}" fill="none" stroke="${paint}" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="bevel" ${extra}/>`).join('')
    },

    motion: {
        fly: 'cubic-bezier(.3, .05, .2, 1)', // smooth and exact, as if it ran in a groove

        /** Landing: glass can't give, so it stops dead and trembles as it rings. k: how hard, 1 is a full blow */
        land: k => ({
            ms: 260,
            frames: [
                { scale: '1 1', rotate: '0deg', offset: 0, easing: 'ease-out' },
                { scale: `${1 - 0.03 * k} ${1 - 0.03 * k}`, rotate: `${(-1.1 * k).toFixed(2)}deg`, offset: 0.18, easing: 'ease-in-out' },
                { scale: `${1 + 0.02 * k} ${1 + 0.02 * k}`, rotate: `${(0.8 * k).toFixed(2)}deg`, offset: 0.42, easing: 'ease-in-out' },
                { scale: '1 1', rotate: `${(-0.4 * k).toFixed(2)}deg`, offset: 0.7, easing: 'ease-in-out' },
                { scale: '1 1', rotate: '0deg', offset: 1 }
            ]
        }),

        /** Two panes pressed into one frame... */
        press: { scale: '0.84 0.84' },
        /** ...and the light comes up behind the new window */
        fused: {
            ms: 500,
            frames: [
                { scale: '0.84 0.84', opacity: 0.3, offset: 0, easing: 'cubic-bezier(.2, .7, .3, 1)' },
                { scale: '1.12 1.12', opacity: 1, offset: 0.36, easing: 'ease-in-out' },
                { scale: '0.985 0.985', opacity: 1, offset: 0.7, easing: 'ease-in-out' },
                { scale: '1 1', opacity: 1, offset: 1 }
            ]
        },

        /** Destroyed: it cracks from where it was struck, holds for a blink, then bursts */
        destroy: {
            ms: 760,
            frames: [{ scale: '1 1', offset: 0 }, { scale: '1 1', offset: 1 }],
            pieces: shards([46, 42], [[-20, -20], [32, -20], [78, -20], [120, -20], [120, 50], [120, 120], [58, 120], [-20, 120], [-20, 34]])
        },

        /** An attacker shoots straight, and stops dead against what it hits */
        stretch: '0.96 1.03',
        flatten: '0.97 0.95'
    }
};

/** A pane cracked from `hit` out to the points round its rim: one shard between each two. All in % of the card */
function shards(hit, rim) {
    const list = points => points.map(([x, y]) => `${x}% ${y}%`).join(', ');
    return rim.map((a, i) => {
        const b = rim[(i + 1) % rim.length];
        const middle = [0, 1].map(k => Math.min(96, Math.max(4, (hit[k] + a[k] + b[k]) / 3)));
        const [x, y] = [0, 1].map(k => middle[k] - hit[k]);
        const spin = (i % 2 ? 1 : -1) * (14 + i * 4);
        const go = (k, fall) => `${(x * k).toFixed(1)}% ${(y * k + fall).toFixed(1)}%`;
        return {
            clip: `polygon(${list([hit, a, b])})`,
            hinge: list([middle.map(Math.round)]),
            frames: [
                { translate: '0% 0%', rotate: '0deg', opacity: 1, offset: 0, easing: 'ease-out' },
                { translate: go(0.07, 0), rotate: `${spin / 20}deg`, opacity: 1, offset: 0.1, easing: 'linear' },
                { translate: go(0.09, 0), rotate: `${spin / 16}deg`, opacity: 1, offset: 0.26, easing: 'cubic-bezier(.2, .5, .5, 1)' },
                { translate: go(0.85, 6), rotate: `${spin * 0.7}deg`, opacity: 1, offset: 0.62, easing: 'ease-in' },
                { translate: go(1.15, 40), rotate: `${spin * 1.3}deg`, opacity: 0, offset: 1 }
            ]
        };
    });
}
