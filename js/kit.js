/**
 * What a side brings to a match, as pictures: its trinkets, one icon each in the color of its theme, and its cards.
 * Used by the run's screens (js/ladder.js) and by the board, where pressing a side's trinkets opens all of it.
 */
const Kit = (() => {
    // Drawn on a 24 by 24 field. Everything is filled with the ink color; `line` strokes it instead
    const line = (d, width = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const fill = d => `<path d="${d}" fill="currentColor" fill-rule="evenodd"/>`;
    const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
    const ICONS = {
        ember: fill('M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 2.5-6 .5 1.5 1 2 2 2.5C10.5 7 11 4.5 12 2zM12 19a2.6 2.6 0 0 0 2.6-2.8c0-1.7-1.6-2.5-2.3-4-.5 1.6-2.9 2.3-2.9 4.2A2.6 2.6 0 0 0 12 19z'),
        drum: fill('M4 11c0-2 3.6-3.2 8-3.2s8 1.2 8 3.2v6c0 2-3.6 3.5-8 3.5S4 19 4 17zm2.3.2c1 .8 3.2 1.3 5.7 1.3s4.7-.5 5.7-1.3C16.7 10.4 14.5 10 12 10s-4.7.4-5.7 1.2z') + line('M4 3l5 4M20 3l-5 4', 2),
        streak: fill('M14 1.5L4.5 13.5h6L8.5 22.5 19.5 9.5h-6.5z'),
        fang: fill('M4 4h16c0 3-1.5 5-3 5.5L15 21l-3.5-10.5L9 17 7 9.5C5.5 9 4 7 4 4z'),
        bedrock: fill('M7 4h10l5 6-10 11L2 10zM8 10l4 7 4-7z'),
        skin: fill('M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z'),
        thorns: line('M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12', 3) + fill('M12 .8l2 4.6h-4zM12 23.2l-2-4.6h4zM.8 12l4.6-2v4zM23.2 12l-4.6 2v-4zM4 4l4.7 1.9-2.8 2.8zM20 20l-4.7-1.9 2.8-2.8zM20 4l-1.9 4.7-2.8-2.8zM4 20l1.9-4.7 2.8 2.8z'),
        spring: fill('M12 1.5c3.5 5 7 8.5 7 13a7 7 0 0 1-14 0c0-4.5 3.5-8 7-13zM10.8 10.5v2.7H8.1v2.4h2.7v2.7h2.4v-2.7h2.7v-2.4h-2.7v-2.7z'),
        petal: [0, 72, 144, 216, 288].map(t => `<ellipse cx="12" cy="6.3" rx="3.5" ry="4.7" fill="currentColor" transform="rotate(${t} 12 12)"/>`).join('') + '<circle cx="12" cy="12" r="2.3" fill="var(--disc)"/>',
        thread: fill('M5 3h14v3.5h-2v11h2V21H5v-3.5h2v-11H5z') + `<path d="M7 9.3l10-1.6M7 13l10-1.6M7 16.7l10-1.6" stroke="var(--disc)" stroke-width="1.5"/>`,
        twins: fill('M11 21v-8C6 13 3 10 3 5c5 0 8 3 9 7 1-4 4-7 9-7 0 5-3 8-8 8v8z'),
        strain: fill('M8 3a5 5 0 0 1 4 2 5 5 0 0 1 8 6c0 4-4 7-8 10-4-3-8-6-8-10A5 5 0 0 1 8 3z') + `<path d="M8 11.5h8M12 7.5v8" stroke="var(--disc)" stroke-width="2.4" stroke-linecap="round"/>`,
        regrowth: line('M5 10a7.5 7.5 0 1 1-.5 5') + fill('M2.5 4.5l1.5 8 6.5-4z') + fill('M11.3 17v-4c-2-.2-3.3-1.5-3.3-3.6 2 0 3.2.8 4 2.3.8-1.5 2-2.3 4-2.3 0 2.1-1.3 3.4-3.3 3.6v4z'),
        tide: line('M2 9c2.5-3.5 4.5-3.5 7 0s4.5 3.5 6.5 0S20 5.5 22 9M2 16c2.5-3.5 4.5-3.5 7 0s4.5 3.5 6.5 0 4.5-3.5 6.5 0', 3),
        trigger: line('M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5', 2.2) + dot(12, 12, 2.2),
        salvage: line('M3 5c0 9 3.5 15 9 15s9-6 9-15zM8 5.5c0 6 1.5 11 4 14M16 5.5c0 6-1.5 11-4 14M4 10.5h16M6 15.5h12', 1.9),
        barb: line('M14 2.5v11a4.7 4.7 0 0 1-9.4 0v-1', 3) + fill('M1.5 14l3.2-6.5L9 13zM14 1a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 14 1z'),
        double: line('M8.5 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12M15.5 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12', 2.8),
        pack: dot(6, 15.5, 4.3) + dot(18, 15.5, 4.3) + dot(12, 7, 4.6),
        runts: fill('M4 4l4.5 3a9 9 0 0 1 7 0L20 4l.3 8c0 5-3.5 8.5-8.3 8.5S3.7 17 3.7 12zM7.3 10.7l.4 2.5 3.3.3zM16.7 10.7l-3.7 2.8 3.3-.3zM8.5 16c1 1.5 2 2 3.5 2s2.5-.5 3.5-2z'),
        nest: dot(8, 9, 3.6) + dot(16, 9, 3.6) + dot(12, 7.3, 3.6) + fill('M1.5 12h21c-.5 5.5-4.5 8.5-10.5 8.5S2 17.5 1.5 12z'),
        altar: fill('M3 5h18v4h-3v8h3v4H3v-4h3V9H3zM9 9v8h1.7V9zM13.3 9v8H15V9z'),
        marrow: fill('M6.5 2.5a3 3 0 0 1 3 3.3l8.7 8.7a3 3 0 1 1 1.3 5 3 3 0 1 1-5-1.3L5.8 9.5a3 3 0 1 1-1.3-5 3 3 0 0 1 2-2z'),
        tread: fill('M12 9.5c3.8 0 6.5 3 6.5 6.6 0 3.4-2.7 5.4-6.5 5.4s-6.5-2-6.5-5.4c0-3.6 2.7-6.6 6.5-6.6z') + dot(4, 9.5, 2.3) + dot(9, 5, 2.6) + dot(15, 5, 2.6) + dot(20, 9.5, 2.3),
        pocket: fill('M4 4h16v9c0 5-3.5 8-8 8s-8-3-8-8zM4 8.5c2.5 2.2 5 3 8 3s5.5-.8 8-3V7c-2.5 2.2-5 3-8 3S6.5 9.2 4 7z') + `<circle cx="12" cy="11" r="1.6" fill="var(--disc)"/>`,
        bandage: `<g transform="rotate(-45 12 12)">${fill('M4.5 7.5h15a4.5 4.5 0 0 1 0 9h-15a4.5 4.5 0 0 1 0-9z')}<path d="M9 7.5v9M15 7.5v9" stroke="var(--disc)" stroke-width="1.5"/><path d="M12 10v4M10 12h4" stroke="var(--disc)" stroke-width="1.6" stroke-linecap="round"/></g>`
    };

    /** The round badge with its picture */
    function icon(id) {
        const el = document.createElement('span');
        el.className = 'trinket-icon';
        el.dataset.theme = TRINKETS[id].theme || 'any';
        el.dataset.trinket = id;
        el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;
        return el;
    }

    /** Its picture, name and what it does */
    function full(id, tag = 'div') {
        const el = document.createElement(tag);
        el.className = 'trinket';
        const words = document.createElement('span');
        words.className = 'trinket-words';
        const name = document.createElement('strong');
        name.textContent = TRINKETS[id].name;
        const text = document.createElement('span');
        text.textContent = TRINKETS[id].text;
        words.append(name, text);
        el.append(icon(id), words);
        return el;
    }

    /** Cards as small pictures, the same card once with how many there are; strongest first, then the traps */
    function cards(list, tag = 'div') {
        const el = document.createElement(tag);
        el.className = 'kit-cards';
        const order = ['10', '9', '8', '7', '6', '5', '4', '3', '2', 'A', 'K', 'Q', 'J'];
        const groups = new Map();
        [...list].sort((a, b) => order.indexOf(a.value) - order.indexOf(b.value)).forEach(({ suit, value }) => {
            const name = `${suit}-${value}`;
            groups.set(name, { card: new Card(suit, value), times: (groups.get(name) || { times: 0 }).times + 1 });
        });
        groups.forEach(({ card, times }) => el.appendChild(picture(card, times)));
        return el;
    }

    /** One small card over its name */
    function picture(card, times = 1) {
        const cell = document.createElement('span');
        cell.className = 'kit-card';
        const image = document.createElement('img');
        image.src = CardArt.url(card);
        image.alt = '';
        const name = document.createElement('span');
        name.className = `kit-card-name suit-${card.suit}`;
        name.textContent = `${describeCard(card)}${times > 1 ? ` ×${times}` : ''}`;
        cell.append(image, name);
        return cell;
    }

    /** The strip of icons beside a side's name on the board */
    function renderStrip(button, player) {
        const key = player.trinkets.join();
        if (button.dataset.key !== key) {
            button.dataset.key = key;
            button.replaceChildren(...player.trinkets.map(icon));
        }
    }

    const el = (tag, text, className) => {
        const made = document.createElement(tag);
        if (className) made.className = className;
        if (text) made.textContent = text;
        return made;
    };

    /**
     * Open one side's kit during a match
     * @param {Game} game
     * @param {Player} player
     */
    function open(game, player) {
        const mine = player === game.player;
        const dialog = document.getElementById('kit-dialog');
        document.getElementById('kit-title').textContent = mine ? 'Your trinkets' : player.name;
        const parts = [];
        const { theme } = mine ? {} : game.match;
        if (theme && game.godMode) parts.push(traits(theme)); // otherwise the player finds out by playing
        if (player.trinkets.length) {
            if (!mine) parts.push(el('h3', player.trinkets.length === 1 ? 'Trinket' : 'Trinkets'));
            parts.push(...player.trinkets.map(id => full(id)));
        } else {
            parts.push(el('p', mine ? 'You have no trinkets yet.' : 'It has no trinkets.', 'kit-note'));
        }
        if (!mine) {
            // Its hand and deck together, so that this never tells what it holds
            const hidden = [...player.hand, ...player.deck.cards];
            parts.push(el('h3', `Still to come · ${hidden.length}`), el('p', 'In its hand or its deck.', 'kit-note'), cards(hidden));
            const gone = player.deck.discardPile;
            if (gone.length) parts.push(el('h3', `Discarded · ${gone.length}`), cards(gone));
        }
        document.getElementById('kit-body').replaceChildren(...parts);
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    /** What an enemy is good at and where it is weak: only for God mode */
    function traits(theme) {
        const { strength, weakness } = THEMES[theme];
        const list = el('dl', '', 'traits');
        [['Strong', strength], ['Weak', weakness]].forEach(([name, text]) => {
            const row = el('div', '', `trait-${name.toLowerCase()}`);
            row.append(el('dt', name), el('dd', text));
            list.appendChild(row);
        });
        return list;
    }

    return { ICONS, icon, full, cards, picture, renderStrip, open, traits };
})();
