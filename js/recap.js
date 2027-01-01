/**
 * What a finished match brought: the fusions it added to the Monster Book, the record, and the page that is
 * nearest to being finished. Shown in the popup at the end of a match (UI.showGameOverDialog).
 */
const Recap = (() => {
    const SHOWN = 3; // fusions pictured; the book has the rest

    /**
     * @param {Object} match
     * @param {{pair: string, made: boolean, isNew: boolean}[]} match.found - what it changed in the book
     * @param {string|null} match.level - the bot's level; null with two people
     * @param {boolean} match.counts - false in God mode
     * @param {boolean} match.furthest - whether this win was the first on the toughest level beaten so far
     */
    function render({ found, level, counts, furthest }) {
        const { make } = Book;
        const parts = [];
        if (!counts) {
            parts.push(make('p', 'recap-quiet', 'God mode was on, so this match doesn\'t count.'));
        } else {
            if (furthest) parts.push(make('p', 'recap-furthest', `New furthest fight: you beat ${BOT_LEVELS[level].label}`));
            parts.push(fusions(found));
            if (level) parts.push(tiles(level));
            const near = nearest(found);
            if (near) parts.push(near);
        }
        document.getElementById('recap').replaceChildren(...parts);
    }

    /** Best first: new to the book and yours, new and seen, then the ones that turned gold */
    function rank({ made, isNew }) {
        return isNew ? (made ? 0 : 1) : 2;
    }

    function fusions(found) {
        const { make, bar } = Book;
        const panel = make('button', 'recap-panel recap-fusions');
        panel.type = 'button';
        panel.dataset.book = '';
        const fresh = found.filter(f => f.isNew).length;
        const gold = found.length - fresh;
        let title = 'No new fusions this time';
        if (fresh > 0) title = `${fresh} new fusion${fresh === 1 ? '' : 's'}`;
        else if (gold > 0) title = `${gold} fusion${gold === 1 ? '' : 's'} turned gold`;
        panel.append(make('strong', 'recap-title', title));
        if (found.length > 0) {
            const row = make('span', 'recap-row');
            [...found].sort((a, b) => rank(a) - rank(b)).slice(0, SHOWN).forEach(({ pair, made, isNew }) => {
                const [strong, weak] = Book.monstersOf(pair);
                const cell = make('span', `book-cell${made ? ' mine' : ''}`);
                const words = made ? (isNew ? 'You made it' : 'Now gold') : 'Seen';
                cell.append(Book.picture(strong, weak, `${Book.fullName(strong)} with ${Book.fullName(weak)}`),
                    make('span', 'book-caption', words));
                row.appendChild(cell);
            });
            panel.append(row);
        }
        const book = Progress.book();
        panel.append(bar(book.found, book.total, 'Fusions found'),
            make('span', 'recap-note', `${book.found} of ${book.total} in your book`));
        return panel;
    }

    /** The record on this level */
    function tiles(level) {
        const { wins, streak, best } = Progress.record(level);
        return figures([[wins, wins === 1 ? 'win' : 'wins'], [streak, 'in a row'], [best, 'best streak']],
            `Your record on ${BOT_LEVELS[level].label}`);
    }

    /** A row of figures, each over its name */
    function figures(list, label) {
        const { make } = Book;
        const row = make('dl', 'figures');
        row.setAttribute('aria-label', label);
        list.forEach(([figure, name]) => {
            const tile = make('div', 'figure');
            tile.append(make('dt', '', name), make('dd', '', String(figure)));
            row.appendChild(tile);
        });
        return row;
    }

    /** A page this match finished, or else the one with the fewest fusions to go */
    function nearest(found) {
        const { make } = Book;
        const finished = found.filter(f => f.isNew).map(f => Progress.page(f.pair.split('+')[0]))
            .find(page => page.found === page.total);
        const page = finished || Progress.nearest();
        if (!page) return null;
        const [monster] = Book.monstersOf(page.name);
        const left = page.total - page.found;
        const panel = make('button', 'recap-panel recap-nearest');
        panel.type = 'button';
        panel.dataset.book = page.name;
        const words = make('span', 'recap-words');
        words.append(
            make('strong', '', finished ? 'Page complete' : 'Nearest page'),
            make('span', 'recap-note', finished
                ? `You found every fusion of the ${Book.fullName(monster)}`
                : `${left} more fusion${left === 1 ? ' finishes' : 's finish'} the ${Book.fullName(monster)}`)
        );
        panel.append(Book.picture(monster), words);
        return panel;
    }

    return { render, figures };
})();
