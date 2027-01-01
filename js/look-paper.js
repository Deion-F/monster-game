/**
 * The cut paper look: stiff sheets that glide in, slap down flat, fold into each other and tear in two.
 * Sounds are made by tools/sounds/make.py, motion is played by js/fx.js.
 */
LOOKS.paper = {
    label: 'Cut paper',
    ready: true,

    // at: how far into the file its moment comes, in ms (the crease that joins two sheets, a trap slapped open)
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

    // The color of a card's frame
    suits: { hearts: '#FF5A6E', diamonds: '#FFB52E', clubs: '#3DBB7A', spades: '#5C88F5' },

    /*
     * Sheets laid over each other: flat color, a hard shadow under each and a thin light line where
     * the cut edge catches the light. Kept in the shade, so the cards stay the brightest paper on the table.
     */
    ground: {
        lands: {
            hearts:   { deep: '#2E1230', wash: '#74263A', far: '#4C1A35', near: '#7C2C40', edge: '#97453C', spark: '#BB6930', dull: '#5E2434' },
            diamonds: { deep: '#2C1C30', wash: '#75502A', far: '#4E3428', near: '#77542E', edge: '#8F6C36', spark: '#2A7A80', dull: '#1F5C66' },
            clubs:    { deep: '#0F2732', wash: '#1F5C46', far: '#153F39', near: '#236549', edge: '#3E7E50', spark: '#96783A', dull: '#5F6650' },
            spades:   { deep: '#151B46', wash: '#2C4A92', far: '#212F6E', near: '#345096', edge: '#4E6CB0', spark: '#84487E', dull: '#2C4274' }
        },
        bare: { sky: '#161C34', floor: '#262F52', far: '#2C3660', near: '#35406E' },
        defs: '',
        lump: (d, fill) => `<path d="${d}" fill="#070A18" opacity="0.45" transform="translate(1.8 2.6)"/>`
            + `<path d="${d}" fill="${fill}" stroke="#FFF6E0" stroke-opacity="0.2" stroke-width="0.9" stroke-linejoin="round"/>`,
        cord: (d, color, width) => [['#070A18', 0.45, width, 1.8, 2.6], [color, 1, width, 0, 0]]
            .map(([paint, opacity, w, x, y]) => `<path d="${d}" fill="none" stroke="${paint}" opacity="${opacity}" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="bevel" transform="translate(${x} ${y})"/>`).join('')
    },

    motion: {
        fly: 'cubic-bezier(.35, .2, .6, .95)', // light: it glides, and slows a little on the air under it

        /** Landing: slapped down flat. It can't squash, so it skews a touch and settles. k: how hard, 1 is a full blow */
        land: k => ({
            ms: 280,
            frames: [
                { scale: '1 1', rotate: '0deg', offset: 0, easing: 'ease-out' },
                { scale: `${1 - 0.035 * k} ${1 - 0.035 * k}`, rotate: `${(2.6 * k).toFixed(2)}deg`, offset: 0.25, easing: 'ease-in-out' },
                { scale: `${1 + 0.015 * k} ${1 + 0.015 * k}`, rotate: `${(-1.3 * k).toFixed(2)}deg`, offset: 0.6, easing: 'ease-in-out' },
                { scale: '1 1', rotate: '0deg', offset: 1 }
            ]
        }),

        /** Two sheets folded shut, edge on... */
        press: { scale: '0.05 1.06' },
        /** ...and the one that is folded open again */
        fused: {
            ms: 480,
            frames: [
                { scale: '0.05 1.06', offset: 0, easing: 'cubic-bezier(.2, .7, .3, 1)' },
                { scale: '1.1 1.02', offset: 0.42, easing: 'ease-in-out' },
                { scale: '0.95 1', offset: 0.68, easing: 'ease-in-out' },
                { scale: '1 1', offset: 1 }
            ]
        },

        /** Destroyed: torn across, from one edge to the other, and the two halves drop away */
        destroy: {
            ms: 720,
            frames: [{ scale: '1 1', offset: 0 }, { scale: '1 1', offset: 1 }],
            pieces: [
                {
                    clip: 'polygon(-20% -20%, 120% -20%, 120% 38%, 100% 38%, 91% 43%, 84% 41%, 74% 48%, 66% 45%, 55% 52%, 47% 49%, 38% 56%, 29% 53%, 19% 60%, 11% 58%, 0% 64%, -20% 64%)',
                    hinge: '0% 64%',
                    frames: [
                        { translate: '0 0', rotate: '0deg', opacity: 1, offset: 0, easing: 'cubic-bezier(.4, 0, .6, 1)' },
                        { translate: '-1% -2%', rotate: '-13deg', opacity: 1, offset: 0.52, easing: 'ease-in' },
                        { translate: '-10% 10%', rotate: '-24deg', opacity: 0, offset: 1 }
                    ]
                },
                {
                    clip: 'polygon(-20% 64%, 0% 64%, 11% 58%, 19% 60%, 29% 53%, 38% 56%, 47% 49%, 55% 52%, 66% 45%, 74% 48%, 84% 41%, 91% 43%, 100% 38%, 120% 38%, 120% 120%, -20% 120%)',
                    hinge: '0% 64%',
                    frames: [
                        { translate: '0 0', rotate: '0deg', opacity: 1, offset: 0, easing: 'cubic-bezier(.4, 0, .6, 1)' },
                        { translate: '1% 2%', rotate: '7deg', opacity: 1, offset: 0.52, easing: 'ease-in' },
                        { translate: '8% 24%', rotate: '17deg', opacity: 0, offset: 1 }
                    ]
                }
            ]
        },

        /** An attacker flies like a dart, and buckles against what it hits */
        stretch: '0.9 1.05',
        flatten: '1.03 0.84'
    }
};
