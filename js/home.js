/**
 * The start screen. It opens on the player: their furthest fight, favorite card and runs, with one button that
 * starts a run or goes on with it. A practice match and two players each have a setup behind a smaller button.
 */
const Home = (() => {
    const $ = id => document.getElementById(id);

    /**
     * @param {'home'|'practice'|'two'} [view]
     */
    function open(view = 'home') {
        show(view);
        const dialog = $('welcome-dialog');
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }

    function show(view) {
        $('home').hidden = view !== 'home';
        $('setup').hidden = view === 'home';
        if (view === 'home') { render(); return; }
        const modes = [...document.querySelectorAll('input[name="match-mode"]')];
        const isTwo = input => MATCH_MODES[input.value].twoPlayer;
        // Stay with the way two people played last, if that is what this opens on
        if (!modes.some(input => input.checked && isTwo(input) === (view === 'two'))) {
            modes.find(input => isTwo(input) === (view === 'two')).checked = true;
        }
        renderDeckOptions();
        showModeFields();
        showLevelRecord();
    }

    /** Bind the start screen's buttons, once */
    function bind() {
        const on = (id, handler) => $(id).addEventListener('click', handler);
        on('home-play', () => {
            $('welcome-dialog').close();
            if (!inRunFight()) Ladder.open(); // otherwise its board is right behind this screen
        });
        on('home-practice', () => { show('practice'); $('welcome-dialog').scrollTop = 0; });
        on('home-two', () => { show('two'); $('welcome-dialog').scrollTop = 0; });
        on('home-theme', () => $('theme-dialog').showModal());
        on('setup-back', () => { show('home'); $('welcome-dialog').scrollTop = 0; });
        on('home-resume', () => $('welcome-dialog').close());
        on('home-book', () => Book.open());
        // What is found can change while the book lies open in another tab
        $('book-dialog').addEventListener('close', () => { if ($('welcome-dialog').open && !$('home').hidden) render(); });
        $('level-options').addEventListener('change', showLevelRecord);
    }

    const isOn = () => window.game.started && !window.game.gameOver;
    const inRunFight = () => !!(isOn() && window.game.match.run && Run.now);

    function render() {
        const { make } = Book;
        const runs = Run.record;
        const { now } = Run;
        const book = Progress.book();
        const favorite = Progress.favorite();
        const { name } = Progress.setup;
        const isNew = !Progress.record().played && !runs.runs && !book.found && !favorite;

        $('welcome-dialog').classList.toggle('new-player', isNew);
        $('home-greeting').textContent = isNew ? 'Build a deck, collect trinkets and climb the ladder.' : `Welcome back${name ? `, ${name}` : ''}.`;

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
        fact('Furthest fight', runs.best ? `${runs.best} of ${LADDER.length}` : 'None yet',
            runs.wins ? `You won ${runs.wins === 1 ? 'a whole run' : `${runs.wins} whole runs`}` : 'Fights won in one run');
        $('home-player').replaceChildren(card, facts);

        $('home-book-bar').replaceChildren(Book.bar(book.found, book.total, 'Fusions found'));
        $('home-book-count').textContent = `${book.found} of ${book.total}`;

        $('home-play-title').textContent = now ? 'Continue your run' : 'Start a run';
        $('home-play-note').textContent = runNote(now);
        $('home-resume').hidden = !isOn() || inRunFight();
        $('home-saved').hidden = Progress.keeps;
    }

    /** Where the run stands, on the button that goes on with it */
    function runNote(run) {
        if (!run) return `${LADDER.length} fights, each tougher than the last`;
        if (run.stage === 'won') return 'You beat the ladder';
        if (run.stage === 'over') return 'It is over: see how far you got';
        const where = `Fight ${Math.min(LADDER.length, run.beaten.length + 1)} of ${LADDER.length}`;
        return `${where} · ${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left`;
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
