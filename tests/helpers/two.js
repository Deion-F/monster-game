/** Plays a two-person match by pressing what is on the screen, picking at random */

function seeded(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Fill in the start screen and start */
function startMatch(page, mode, names = ['Ash', 'Rowan']) {
    page.click(`input[name="match-mode"][value="${mode}"]`);
    page.$('#player-name').value = names[0];
    page.$('#second-name').value = names[1];
    page.click('#start-game');
}

/**
 * One press by whoever has the screen. Returns what was pressed, or null when nothing can be right now.
 * @param {Object} page - see openPage
 * @param {() => number} random
 */
function pressSomething(page, random) {
    const { game } = page.window;
    const pick = list => list[Math.floor(random() * list.length)];
    const press = el => { el.click(); return el; };
    if (game.gameOver) return null;
    if (!page.$('#cover').hidden) {
        return press(pick(page.$$('#cover button').filter(b => !b.hidden)));
    }
    if (!page.$('#prompt-panel').hidden) {
        const buttons = page.$$('#prompt-panel button').filter(b => !b.disabled);
        const cards = page.$$('.pickable');
        const primary = buttons.find(b => b.classList.contains('primary'));
        if (primary && random() < 0.7) return press(primary);
        return press(pick(cards.length && random() < 0.8 ? cards : buttons.length ? buttons : cards));
    }
    if (game.attackInProgress || page.$('#end-phase-btn').disabled) return null;
    const options = [
        ...page.$$('#player-hand .card:not(.disabled)'),
        ...page.$$('.player-area-human .phase-highlight, .player-area-human .monster-space:has(.card)'),
        ...page.$$('.bot-area .monster-space.highlight'),
        ...(page.$('.bot-area.direct-target') ? [page.$('.bot-area')] : [])
    ];
    if (!page.$('#undo-btn').disabled && random() < 0.08) return press(page.$('#undo-btn'));
    if (options.length === 0 || random() < 0.12) return press(page.$('#end-phase-btn'));
    return press(pick(options));
}

module.exports = { seeded, startMatch, pressSomething };
