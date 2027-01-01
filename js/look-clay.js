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
