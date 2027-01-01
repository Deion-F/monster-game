/**
 * The start screen. It opens on the player: their progress, furthest fight, favorite card and record, with one
 * button to play the way they did last time. Choosing another way to play is a step behind it.
 */
const Home = (() => {
    const $ = id => document.getElementById(id);

    /**
     * @param {'home'|'setup'} [view]
     */
    function open(view = 'home') {
        show(view);
        const dialog = $('welcome-dialog');
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    function show(view) {
        $('home').hidden = view !== 'home';
        $('setup').hidden = view !== 'setup';
        if (view === 'home') render();
        else showLevelRecord();
    }

    /** Bind the start screen's buttons, once */
    function bind() {
        const on = (id, handler) => $(id).addEventListener('click', handler);
        on('home-setup', () => { show('setup'); $('welcome-dialog').scrollTop = 0; });
        on('setup-back', () => { show('home'); $('welcome-dialog').scrollTop = 0; });
        on('home-resume', () => $('welcome-dialog').close());
        on('home-book', () => Book.open());
        // What is found can change while the book lies open in another tab
        $('book-dialog').addEventListener('close', () => { if ($('welcome-dialog').open && !$('home').hidden) render(); });
        $('level-options').addEventListener('change', showLevelRecord);
    }

    function render() {
        const { make } = Book;
        const total = Progress.record();
        const book = Progress.book();
        const favorite = Progress.favorite();
        const furthest = Progress.furthest();
        const { name } = Progress.setup;
        const isNew = !total.played && !book.found && !favorite;

        $('welcome-dialog').classList.toggle('new-player', isNew);
        $('home-greeting').textContent = isNew ? 'A monster duel for one standard deck.' : `Welcome back${name ? `, ${name}` : ''}.`;

        // Their favorite, with how far they got beside it
        const card = Book.picture(favorite);
        card.className = 'home-card';
        const facts = make('dl', 'home-facts');
        const fact = (title, value, note) => {
            const group = make('div');
            group.append(make('dt', '', title), make('dd', 'home-value', value), make('dd', 'home-note', note));
            facts.appendChild(group);
        };
        fact('Favorite card', favorite ? Book.fullName(favorite) : 'None yet',
            favorite ? `Played ${favorite.times} time${favorite.times === 1 ? '' : 's'}` : 'The monster you play most');
        fact('Furthest fight', furthest ? BOT_LEVELS[furthest].label : 'None yet', furthestNote(furthest));
        $('home-player').replaceChildren(card, facts);

        $('home-record').replaceChildren(...(total.played ? [Recap.figures([
            [total.wins, total.wins === 1 ? 'win' : 'wins'],
            [total.played, total.played === 1 ? 'match' : 'matches'],
            [total.best, 'best streak']
        ], 'Your record against the bot')] : []));

        $('home-book-bar').replaceChildren(Book.bar(book.found, book.total, 'Fusions found'));
        $('home-book-count').textContent = `${book.found} of ${book.total}`;

        const mode = MATCH_MODES[chosenMode()];
        $('home-play-note').textContent = mode.twoPlayer
            ? `${mode.label}: ${chosenNames().join(' and ')}`
            : `${mode.label} on ${BOT_LEVELS[chosenLevel()].label}${$('god-mode').checked ? ', God mode' : ''}`;
        const { game } = window;
        $('home-resume').hidden = !(game.started && !game.gameOver);
        $('home-saved').hidden = Progress.keeps;
    }

    /** What lies past the toughest level beaten */
    function furthestNote(furthest) {
        const levels = Object.keys(BOT_LEVELS);
        const next = levels[levels.indexOf(furthest) + 1];
        if (!furthest) return `${BOT_LEVELS[next].label} is the first to beat`;
        return next ? `Beaten. ${BOT_LEVELS[next].label} is next` : 'Beaten, and there is none tougher';
    }

    /** Under the bot's level: how you did against it so far */
    function showLevelRecord() {
        const { played, wins, best } = Progress.record(chosenLevel());
        $('level-record').textContent = played
            ? `${wins} of ${played} won, best streak ${best}`
            : 'Not played yet';
    }

    return { open, show, bind, render };
})();
