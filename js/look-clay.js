/**
 * The clay look: soft lumps that squash where they land and spring back.
 * Sounds are made by tools/sounds/make.py, motion is played by js/fx.js.
 */
LOOKS.clay = {
    label: 'Clay',
    ready: true,

    // at: how far into the file its moment comes, in ms (two lumps meeting, a trap slamming down)
    sounds: {
        draw:         { files: ['draw-1', 'draw-2', 'draw-3', 'draw-4', 'draw-5'], ladder: true }, // one card lands in your hand
        select:       { files: ['select'] },
        place:        { files: ['place'] }, // a monster lands on the field
        'trap-set':   { files: ['trap-set'] }, // a trap is set face down
        fusion:       { files: ['fusion'], at: 420 },
        joker:        { files: ['joker'] },
        shuffle:      { files: ['shuffle'] }, // the deck is rebuilt
        attack:       { files: ['attack'] }, // a monster lunges
        hit:          { files: ['hit'] }, // the attack connects
        destroy:      { files: ['destroy'], wait: 90 }, // a monster is destroyed, just after the hit
        damage:       { files: ['damage'], wait: 120 }, // a player loses health, just after that
        trap:         { files: ['trap'], at: 300 }, // a trap springs
        cancel:       { files: ['cancel'] }, // Queen
        redirect:     { files: ['redirect'] }, // Jack
        halve:        { files: ['halve'] }, // King
        'battle-end': { files: ['battle-end'] }, // Ace
        turn:         { files: ['turn'] }, // a new turn starts, with its banner
        phase:        { files: ['phase'] }, // the next phase starts
        victory:      { files: ['victory'] },
        defeat:       { files: ['defeat'] }
    },

    // The color of a card's frame
    suits: { hearts: '#FF6F7D', diamonds: '#FFC02E', clubs: '#63C76A', spades: '#6F96FF' },

    /*
     * The ground is clay too, pressed flat and left in the shade: duller and darker than any card.
     * A light edge and a dark one do the work of light here, because real shadows are slow to paint on a phone.
     */
    ground: {
        lands: {
            hearts:   { deep: '#35122B', wash: '#7A2A3C', far: '#541B34', near: '#85303F', edge: '#A2443F', spark: '#C06A35', dull: '#6B2A35' },
            diamonds: { deep: '#33192A', wash: '#7C4B22', far: '#573022', near: '#7F5028', edge: '#9A6A33', spark: '#2E8587', dull: '#226468' },
            clubs:    { deep: '#14262C', wash: '#2A6446', far: '#1C4838', near: '#2F7048', edge: '#4A8A50', spark: '#A07A34', dull: '#6B6A4C' },
            spades:   { deep: '#1D1846', wash: '#35509C', far: '#293A7A', near: '#3D58A2', edge: '#5874BC', spark: '#8C4A84', dull: '#34487F' }
        },
        bare: { sky: '#2B1635', floor: '#40244D', far: '#4A2B58', near: '#563365' },
        defs: '<linearGradient id="lit" x2="0.7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/>'
            + '<stop offset="0.55" stop-color="#14061E" stop-opacity="0"/><stop offset="1" stop-color="#14061E" stop-opacity="0.55"/></linearGradient>',
        lump: (d, fill) => `<path d="${d}" fill="#14061E" opacity="0.4" transform="translate(1.4 2.6)"/>`
            + `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="3" stroke-linejoin="round"/>`
            + `<path d="${d}" fill="none" stroke="url(#lit)" stroke-width="2.6" stroke-linejoin="round"/>`,
        cord: (d, color, width) => [['#14061E', 0.4, width, 1.4, 2.4], [color, 1, width, 0, 0], ['#fff', 0.2, width * 0.3, -width * 0.18, -width * 0.16]]
            .map(([paint, opacity, w, x, y]) => `<path d="${d}" fill="none" stroke="${paint}" opacity="${opacity}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y})"/>`).join('')
    },

    motion: {
        fly: 'cubic-bezier(.45, 0, .75, .8)', // heavy: it gathers speed and is still moving when it lands

        /** Landing, as sizes over time. k: how hard, 1 is a full blow */
        land: k => ({
            ms: 340,
            frames: [
                { scale: '1 1', offset: 0, easing: 'ease-out' },
                { scale: `${1 + 0.13 * k} ${1 - 0.15 * k}`, offset: 0.22, easing: 'ease-in-out' },
                { scale: `${1 - 0.05 * k} ${1 + 0.07 * k}`, offset: 0.55, easing: 'ease-in-out' },
                { scale: '1 1', offset: 1 }
            ]
        }),

        /** Two lumps pressed together until they touch... */
        press: { scale: '0.5 1.14' },
        /** ...and the one they turn into */
        fused: {
            ms: 560,
            frames: [
                { scale: '0.62 1.26', offset: 0, easing: 'ease-out' },
                { scale: '1.26 0.78', offset: 0.25, easing: 'ease-in-out' },
                { scale: '0.88 1.12', offset: 0.5, easing: 'ease-in-out' },
                { scale: '1.05 0.96', offset: 0.74, easing: 'ease-in-out' },
                { scale: '1 1', offset: 1 }
            ]
        },

        /** Destroyed: squashed flat */
        destroy: {
            ms: 570,
            frames: [
                { scale: '1 1', opacity: 1, offset: 0, easing: 'ease-out' },
                { scale: '1.25 0.6', opacity: 1, offset: 0.23, easing: 'ease-in-out' },
                { scale: '0.95 0.9', opacity: 1, offset: 0.38, easing: 'ease-in' },
                { scale: '1.35 0.3', opacity: 1, offset: 0.62, easing: 'ease-out' },
                { scale: '1.4 0.2', opacity: 0, offset: 1 }
            ]
        },

        /** An attacker on its way is drawn out, and flattens against what it hits */
        stretch: '0.94 1.08',
        flatten: '1.16 0.9'
    }
};
