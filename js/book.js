/**
 * The Monster Book: every fusion there is, and the ones found on this device (js/progress.js).
 * One page for each monster that can lead a fusion. The pictures follow the theme that is on.
 *
 * A page can hold 32 pictures, so they load as they scroll into view, and the book is emptied when it closes.
 */
const Book = (() => {
    const SUIT_NAMES = {
        [CARD_SUITS.HEARTS]: ['♥', 'Fire'],
        [CARD_SUITS.DIAMONDS]: ['♦', 'Crystal'],
        [CARD_SUITS.CLUBS]: ['♣', 'Garden'],
        [CARD_SUITS.SPADES]: ['♠', 'Deep sea']
    };
    const $ = id => document.getElementById(id);

    /** An element with a class and words in it */
    function make(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    const fullName = monster => `${monster.value} of ${monster.suit}`;
    const shortName = monster => `${monster.value}${SUIT_NAMES[monster.suit][0]}`;

    /** The picture of a monster, of two fused ones, or with none the back of a card. Fetched once it is about to be seen */
    function picture(strong, weak = null, alt = '') {
        const image = document.createElement('img');
        image.loading = 'lazy';
        image.decoding = 'async';
        image.width = 410;
        image.height = 577;
        image.alt = alt;
        image.src = strong
            ? CardArt.url(weak ? { isFusion: true, fusionCards: [strong, weak] } : strong)
            : Look.file('cards/back.webp');
        return image;
    }

    /** The two monsters of a pair, by the name it has in the record */
    function monstersOf(pair) {
        return pair.split('+').map(name => Progress.monsters.find(m => m.name === name));
    }

    /** A thin bar: how much of something is done */
    function bar(done, total, label) {
        const el = make('span', 'progress-bar');
        el.setAttribute('role', 'progressbar');
        el.setAttribute('aria-label', label);
        el.setAttribute('aria-valuemin', '0');
        el.setAttribute('aria-valuemax', String(total));
        el.setAttribute('aria-valuenow', String(done));
        const fill = make('span');
        // One find in 576 should still show
        fill.style.width = done === 0 ? '0' : `max(6px, ${(100 * done / total).toFixed(2)}%)`;
        el.appendChild(fill);
        return el;
    }

    let suit = CARD_SUITS.HEARTS;
    let opened = null; // name of the monster whose page is open; null on the list of them
    let listTop = 0;   // how far the list was scrolled when that page was opened

    /**
     * @param {string|null} [name] - the monster whose page to open at, as in Progress.monsters
     */
    function open(name = null) {
        opened = name;
        if (name) suit = name.split('-')[0];
        listTop = 0;
        render();
        if (!$('book-dialog').open) $('book-dialog').showModal();
        $('book-body').scrollTop = 0;
    }

    function close() {
        $('book-dialog').close();
    }

    function render() {
        hideCloser();
        const { found, total } = Progress.book();
        $('book-count').textContent = `${found} / ${total}`;
        $('book-bar').replaceChildren(bar(found, total, 'Fusions found'));
        $('book-back').hidden = !opened;
        $('book-count').hidden = !!opened;
        $('book-bar').hidden = !!opened;
        $('book-tabs').hidden = !!opened;
        if (opened) renderPage(opened);
        else renderList();
    }

    function renderList() {
        $('book-title').textContent = 'Monster Book';
        $('book-tabs').replaceChildren(...Progress.SUITS.map(key => {
            const [symbol, label] = SUIT_NAMES[key];
            const tab = make('button', 'book-tab');
            tab.type = 'button';
            tab.dataset.suit = key;
            tab.setAttribute('aria-pressed', String(key === suit));
            tab.append(make('span', 'book-tab-suit', symbol), make('span', '', label));
            return tab;
        }));
        const grid = make('div', 'book-grid');
        Progress.monsters.filter(m => m.suit === suit).forEach(monster => {
            const page = Progress.page(monster.name);
            const leads = page.total > 0;
            const cell = make(leads ? 'button' : 'div', 'book-cell');
            cell.append(picture(monster));
            if (leads) {
                cell.type = 'button';
                cell.dataset.monster = monster.name;
                cell.classList.toggle('missing', page.found === 0);
                cell.classList.toggle('complete', page.found === page.total);
                cell.setAttribute('aria-label', `${fullName(monster)}: ${page.found} of ${page.total} fusions found`);
                cell.append(bar(page.found, page.total, ''), make('span', 'book-caption', `${page.found} of ${page.total}`));
                cell.querySelector('.progress-bar').setAttribute('aria-hidden', 'true');
            } else {
                cell.append(make('span', 'book-caption', 'Joins others'));
            }
            grid.appendChild(cell);
        });
        $('book-body').replaceChildren(grid);
        $('book-note').textContent = Progress.keeps
            ? 'Saved on this device only.'
            : 'This browser doesn\'t save, so the book lasts until you close the game.';
    }

    function renderPage(name) {
        const page = Progress.page(name);
        const [monster] = monstersOf(name);
        $('book-title').textContent = fullName(monster);
        const head = make('div', 'book-head');
        const words = make('div', 'book-head-words');
        words.append(
            make('p', 'book-head-count', page.found === page.total
                ? `All ${page.total} fusions found`
                : `${page.found} of ${page.total} fusions found`),
            bar(page.found, page.total, `Fusions of the ${fullName(monster)}`)
        );
        head.append(picture(monster), words);

        // Four to a row, so that a row is one number and a column one suit
        const grid = make('div', 'book-grid book-fusions');
        page.all.forEach(({ pair, strong, weak, how }) => {
            const cell = make('button', 'book-cell');
            cell.type = 'button';
            cell.dataset.pair = pair;
            cell.classList.toggle('missing', !how);
            cell.classList.toggle('mine', how === Progress.MADE);
            cell.setAttribute('aria-label', `With the ${fullName(weak)}: ${howFound(how)}`);
            cell.append(picture(strong, weak), make('span', 'book-caption', `+ ${shortName(weak)}`));
            grid.appendChild(cell);
        });
        $('book-body').replaceChildren(head, grid);
        $('book-note').textContent = 'Gold edge: you made it. Plain: seen. Dark: still to find.';
    }

    function howFound(how) {
        if (how === Progress.MADE) return 'you made it';
        return how === Progress.SEEN ? 'seen' : 'still to find';
    }

    /** One fusion, large. Any press puts it away */
    function showCloser(pair) {
        const [strong, weak] = monstersOf(pair);
        const { how } = Progress.page(strong.name).all.find(f => f.pair === pair);
        const closer = $('book-closer');
        const card = make('div', 'book-cell');
        card.classList.toggle('missing', !how);
        card.classList.toggle('mine', how === Progress.MADE);
        card.append(picture(strong, weak));
        const words = how
            ? [`${fullName(strong)} + ${fullName(weak)}`, `Strength ${Number(strong.value) + Number(weak.value)}. ${how === Progress.MADE ? 'You made it.' : 'Seen: fuse it yourself to turn it gold.'}`]
            : ['Still to find', `Fuse the ${fullName(strong)} with the ${fullName(weak)}.`];
        closer.replaceChildren(card, make('strong', '', words[0]), make('span', '', words[1]));
        closer.hidden = false;
        closer.focus();
    }

    function hideCloser() {
        const closer = $('book-closer');
        if (closer.hidden) return false;
        closer.hidden = true;
        closer.replaceChildren();
        return true;
    }

    /** One step back: from a picture to its page, from a page to the list, and then out */
    function back() {
        if (hideCloser()) return;
        if (!opened) return close();
        suit = opened.split('-')[0];
        opened = null;
        render();
        $('book-body').scrollTop = listTop;
    }

    /** Bind the book's buttons, once */
    function bind() {
        const dialog = $('book-dialog');
        $('book-close').addEventListener('click', close);
        $('book-back').addEventListener('click', back);
        $('book-closer').addEventListener('click', hideCloser);
        $('book-tabs').addEventListener('click', event => {
            const tab = event.target.closest('.book-tab');
            if (!tab) return;
            suit = tab.dataset.suit;
            render();
            $('book-body').scrollTop = 0;
            $('book-tabs').querySelector(`[data-suit="${suit}"]`).focus();
        });
        $('book-body').addEventListener('click', event => {
            const cell = event.target.closest('button.book-cell');
            if (!cell) return;
            if (cell.dataset.pair) return showCloser(cell.dataset.pair);
            listTop = $('book-body').scrollTop;
            opened = cell.dataset.monster;
            render();
            $('book-body').scrollTop = 0;
        });
        // Esc, and the back gesture on Android
        dialog.addEventListener('cancel', event => {
            if (!opened && $('book-closer').hidden) return;
            event.preventDefault();
            back();
        });
        dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
        dialog.addEventListener('close', () => {
            hideCloser();
            $('book-body').replaceChildren(); // its pictures need no memory while you play
        });
    }

    return { open, close, bind, make, bar, picture, monstersOf, fullName, shortName };
})();
