/**
 * The run between its fights: pick a first trinket, pick one of three enemies, take a reward, leave cards behind.
 * Everything is drawn from Run.now into one dialog. js/run.js holds the rules of it.
 */
const Ladder = (() => {
    const { make } = Book;
    const $ = id => document.getElementById(id);
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    const LEVEL_WORDS = { easy: 'Plays carelessly', medium: 'Plays well', hard: 'Plays sharply' };
    const cardsOf = names => readCards(names.join(' ')).map(({ suit, value }) => new Card(suit, value));

    let view = null;        // 'kit' while the player looks at their own deck, over the step the run is at
    let leaving = [];       // places in the sorted deck of the cards to leave behind
    let looking = 0;        // which of the three enemies a phone shows
    let confirming = false; // giving the run up asks once more

    /** Open the run where it stands, or a new one */
    function open() {
        if (!Run.now) Run.start();
        view = null;
        leaving = [];
        confirming = false;
        render();
        if (!$('run-dialog').open) $('run-dialog').showModal();
        $('run-dialog').scrollTop = 0;
    }

    function close() {
        $('run-dialog').close();
    }

    /** Draw again after a step, from the top */
    function next() {
        render();
        $('run-dialog').scrollTop = 0;
        $('run-body').focus({ preventScroll: true });
    }

    function button(text, run, className = '') {
        const el = make('button', `dialog-button ${className}`.trim(), text);
        el.type = 'button';
        el.addEventListener('click', run);
        return el;
    }

    // ------------------------------------------------------------------
    // The top: how far, how many lives, what you carry
    // ------------------------------------------------------------------

    function top(run, title, note) {
        const head = make('div', 'run-head');
        const heading = make('h2', '', title);
        heading.id = 'run-title';
        const steps = make('ol', 'run-steps');
        const done = run.beaten.length;
        steps.setAttribute('aria-label', `${done} of ${LADDER.length} fights won`);
        LADDER.forEach((rung, i) => {
            const step = make('li', i < done ? 'done' : i === run.fight && run.stage !== 'over' ? 'now' : '', String(i + 1));
            steps.appendChild(step);
        });
        const lives = make('span', 'run-lives');
        lives.setAttribute('role', 'img');
        lives.setAttribute('aria-label', plural(run.lives, run.lives === 1 ? 'life' : 'live'));
        for (let i = 0; i < RUN_SETTINGS.LIVES; i++) lives.appendChild(make('span', i < run.lives ? 'life' : 'life lost', '♥'));
        head.append(heading, ...(run.god ? [make('span', 'run-god', 'God mode')] : []), lives, steps);
        const parts = [head];
        if (note) parts.push(make('p', 'run-note', note));
        $('run-top').replaceChildren(...parts);
    }

    /** Your deck and trinkets, one press away at every step */
    function pack(run) {
        const el = make('button', 'run-pack');
        el.type = 'button';
        el.append(make('span', 'run-pack-deck', `Your deck · ${run.deck.length}`));
        if (run.trinkets.length) {
            const icons = make('span', 'trinket-strip');
            icons.append(...run.trinkets.map(Kit.icon));
            el.append(icons);
        }
        el.addEventListener('click', () => { view = 'kit'; next(); });
        return el;
    }

    function foot(...parts) {
        $('run-foot').replaceChildren(...parts);
    }

    // ------------------------------------------------------------------
    // The steps
    // ------------------------------------------------------------------

    function renderStarter(run) {
        top(run, 'Pick your first trinket',
            `You start with ${run.deck.length} weak cards. Beat ${LADDER.length} enemies, each tougher than the last, and win cards and trinkets from every one. Lose ${RUN_SETTINGS.LIVES} fights and the run is over.`);
        const list = make('div', 'run-choices');
        run.starters.forEach(id => {
            const el = choice(Kit.full(id, 'span'), () => { Run.pickStarter(id); next(); });
            el.setAttribute('aria-label', `Take ${TRINKETS[id].name}: ${TRINKETS[id].text}`);
            list.appendChild(el);
        });
        $('run-body').replaceChildren(list);
        foot(pack(run), godButton(), home());
    }

    /** One thing to take, pressed as a whole */
    function choice(content, run) {
        const el = make('button', 'run-choice');
        el.type = 'button';
        el.append(content);
        el.addEventListener('click', run);
        return el;
    }

    function reward(r, tag = 'span') {
        if (r.trinket) return Kit.full(r.trinket, tag);
        const el = make(tag, 'run-cards');
        const words = ['', 'One card', 'Both cards', 'All three cards'][r.cards.length] || `All ${r.cards.length} cards`;
        el.append(make('span', 'run-cards-note', words), Kit.cards(cardsOf(r.cards), 'span'));
        return el;
    }

    const rewardWords = r => (r.trinket ? TRINKETS[r.trinket].name : cardsOf(r.cards).map(describeCard).join(' and '));

    function renderChoose(run) {
        top(run, 'Choose your enemy');
        const list = make('div', 'run-enemies');
        run.options.forEach((option, i) => list.appendChild(enemyPanel(run, option, i)));
        $('run-body').replaceChildren(enemyTabs(run), list);
        foot(pack(run), godButton(), home());
    }

    /** A phone has room for one enemy at a time: three small faces switch between them. Wide screens show all three. */
    function enemyTabs(run) {
        const tabs = make('div', 'enemy-tabs');
        run.options.forEach(({ enemy, tough }, i) => {
            const { name, face, theme } = ENEMIES[enemy];
            const tab = make('button', 'enemy-tab');
            tab.type = 'button';
            tab.setAttribute('aria-label', `Look at ${name}`);
            tab.setAttribute('aria-pressed', String(i === looking));
            tab.append(Book.picture(readCards(face)[0]), make('span', '', tough ? `${THEMES[theme].label}, tough` : THEMES[theme].label));
            tab.addEventListener('click', () => {
                looking = i;
                render();
                document.querySelectorAll('.enemy-tab')[i].focus({ preventScroll: true });
            });
            tabs.append(tab);
        });
        return tabs;
    }

    function enemyPanel(run, option, index) {
        const enemy = ENEMIES[option.enemy];
        const theme = THEMES[enemy.theme];
        const panel = make('article', 'enemy');
        panel.dataset.theme = enemy.theme;
        panel.classList.toggle('looking', index === looking);

        const head = make('div', 'enemy-head');
        const face = Book.picture(readCards(enemy.face)[0]);
        face.className = 'enemy-face';
        const words = make('div', 'enemy-words');
        words.append(make('h3', '', enemy.name), make('span', 'enemy-theme', theme.label));
        const { level } = LADDER[Math.min(LADDER.length - 1, run.fight + (option.tough ? 1 : 0))];
        words.append(make('span', 'enemy-stats', `${Run.healthOf(option, run.fight)} health · ${LEVEL_WORDS[level].toLowerCase()}`));
        if (option.trinkets.length) {
            const icons = make('span', 'trinket-strip');
            icons.append(...option.trinkets.map(Kit.icon));
            words.append(icons);
        }
        head.append(face, words);
        if (option.tough) head.append(make('span', 'enemy-tough', 'Tough: take all three'));
        panel.append(head, ...(run.god ? [Kit.traits(enemy.theme)] : []));

        const cards = make('div', 'enemy-part');
        cards.append(make('h4', '', `Its deck · ${readCards(enemy.deck).length}`), Kit.cards(readCards(enemy.deck)));
        panel.append(cards);
        const win = make('div', 'enemy-part enemy-win');
        win.append(make('h4', '', option.tough ? 'Beat it and take all three' : 'Beat it and take two'),
            ...option.rewards.filter(r => r.trinket).map(r => reward(r, 'div')));
        const packs = make('div', 'enemy-packs');
        packs.append(...option.rewards.filter(r => r.cards).map(r => reward(r, 'div')));
        win.append(packs);
        panel.append(win);
        if (option.trinkets.length) {
            const trinkets = make('div', 'enemy-part');
            trinkets.append(make('h4', '', option.trinkets.length === 1 ? 'Its trinket' : 'Its trinkets'), ...option.trinkets.map(id => Kit.full(id)));
            panel.append(trinkets);
        }
        const go = button('Fight', () => { Run.fight(index); startFight(); }, 'primary');
        go.setAttribute('aria-label', `Fight ${enemy.name}`);
        panel.append(go);
        return panel;
    }

    function renderReward(run) {
        const option = run.options[run.picked];
        const left = option.rewards.filter(r => !r.taken);
        const all = run.picks >= left.length;
        const title = left.length < option.rewards.length ? 'Take one more' : all ? 'Take all three' : 'Take two of these';
        top(run, title, `You beat ${ENEMIES[option.enemy].name}.`);
        const list = make('div', 'run-choices');
        option.rewards.forEach((r, i) => {
            if (r.taken) return;
            const el = choice(reward(r), () => { Run.takeReward(i); next(); });
            el.setAttribute('aria-label', `Take ${rewardWords(r)}`);
            list.appendChild(el);
        });
        $('run-body').replaceChildren(list);
        const takeAll = () => { option.rewards.forEach((r, i) => { if (!r.taken) Run.takeReward(i); }); next(); };
        foot(pack(run), button(left.length === option.rewards.length ? 'Take nothing' : 'That is enough', () => { Run.takeReward(null); next(); }),
            ...(all ? [button('Take them all', takeAll, 'primary')] : []));
    }

    function renderDrop(run) {
        const most = Run.drops(run);
        const go = names => { leaving = []; looking = 0; Run.drop(names); next(); };
        if (most === 0) return void go([]);
        top(run, 'Leave weak cards behind?', `A smaller deck shows you your best cards more often. You may leave up to ${plural(most, 'card')}.`);
        const order = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        const deck = [...run.deck].sort((a, b) => order.indexOf(a.slice(0, -1)) - order.indexOf(b.slice(0, -1)));
        const grid = make('div', 'kit-cards run-drop');
        cardsOf(deck).forEach((card, i) => {
            const cell = make('button', 'drop-card');
            cell.type = 'button';
            const on = leaving.includes(i);
            cell.setAttribute('aria-pressed', String(on));
            cell.setAttribute('aria-label', `Leave ${describeCard(card)} behind`);
            cell.disabled = !on && leaving.length === most;
            cell.append(Kit.picture(card));
            cell.addEventListener('click', () => {
                leaving = on ? leaving.filter(n => n !== i) : [...leaving, i];
                render();
                document.querySelectorAll('.drop-card')[i].focus({ preventScroll: true });
            });
            grid.appendChild(cell);
        });
        $('run-body').replaceChildren(grid);
        foot(button(leaving.length ? `Leave ${plural(leaving.length, 'card')}` : 'Keep them all', () => go(leaving.map(i => deck[i])), 'primary'));
    }

    function renderEnd(run) {
        const won = run.stage === 'won';
        const beaten = run.beaten.length;
        top(run, won ? 'You beat the ladder!' : 'The run is over',
            won ? `All ${LADDER.length} enemies, with ${plural(run.lives, run.lives === 1 ? 'life' : 'live')} left.`
                : `You won ${beaten} of ${LADDER.length} fights.${beaten && beaten >= Run.record.best ? ' That is your furthest yet.' : ''}`);
        if (run.helped) $('run-top').append(make('p', 'run-note', 'God mode was on, so this run doesn\'t count.'));
        const record = Run.record;
        const parts = [Recap.figures([[`${record.best}/${LADDER.length}`, 'furthest'], [record.wins, record.wins === 1 ? 'run won' : 'runs won'], [record.runs, record.runs === 1 ? 'run' : 'runs']], 'Your runs')];
        parts.push(...carried(run));
        $('run-body').replaceChildren(...parts);
        foot(button('New run', () => { Run.end(); open(); }, 'primary'), button('Start screen', () => { Run.end(); toHome(); }));
    }

    /** Your trinkets and deck, in full */
    function carried(run) {
        const parts = [];
        if (run.trinkets.length) parts.push(make('h3', '', 'Your trinkets'), ...run.trinkets.map(id => Kit.full(id)));
        parts.push(make('h3', '', `Your deck · ${run.deck.length}`), Kit.cards(cardsOf(run.deck)));
        return parts;
    }

    function renderKit(run) {
        top(run, 'What you carry');
        const body = make('div', 'kit-body');
        body.append(...carried(run));
        const giveUp = make('button', 'text-button', confirming ? 'Press again to give this run up' : 'Give this run up');
        giveUp.type = 'button';
        giveUp.addEventListener('click', () => {
            if (!confirming) { confirming = true; render(); return; }
            Run.end();
            toHome();
        });
        body.append(giveUp);
        $('run-body').replaceChildren(body);
        foot(button('Back', () => { view = null; confirming = false; next(); }, 'primary'));
    }

    const godButton = () => button('God mode', () => { view = 'god'; next(); });

    /** Turn God mode on or off for this run, with what that means for it */
    function renderGod(run) {
        top(run, `God mode is ${run.god ? 'on' : 'off'}`);
        const body = make('div', 'god-body');
        body.append(
            make('p', '', 'Normally you find out by playing what an enemy is good at and where it is weak. God mode tells you. On a computer it also shows its hand and set traps when you hover over them.'),
            make('p', '', run.helped
                ? 'This run has had God mode on, so it no longer counts for your furthest fight or your runs won.'
                : 'A run that has God mode on even once doesn\'t count for your furthest fight or your runs won.'),
            make('p', '', 'Fusions made while it is on don\'t go into the Monster Book.'));
        $('run-body').replaceChildren(body);
        const back = () => { view = null; next(); };
        foot(button('Back', back), button(run.god ? 'Turn off' : 'Turn on', () => { Run.setGod(!run.god); back(); }, 'primary'));
    }

    function render() {
        const run = Run.now;
        if (!run) return;
        $('run-dialog').dataset.step = view || run.stage;
        if (view === 'kit') return void renderKit(run);
        if (view === 'god') return void renderGod(run);
        const draw = { starter: renderStarter, choose: renderChoose, fight: renderChoose, reward: renderReward, drop: renderDrop, won: renderEnd, over: renderEnd };
        draw[run.stage](run);
    }

    const toHome = () => { close(); Home.open(); };
    const home = () => {
        const el = button('Home', toHome);
        el.setAttribute('aria-label', 'Start screen');
        return el;
    };

    // ------------------------------------------------------------------
    // The fight itself
    // ------------------------------------------------------------------

    /** Start the match of the enemy that was picked */
    function startFight() {
        const run = Run.now;
        const { level, sides } = Run.match();
        const { theme } = ENEMIES[run.options[run.picked].enemy];
        close();
        window.game.godMode = !!run.god;
        document.body.classList.toggle('god-mode', window.game.godMode);
        startNewGame(Progress.setup.name || 'Player', level, {
            mode: 'bot', sides, run: true, theme, note: `Fight ${run.fight + 1} · ${THEMES[theme].label}`
        });
    }

    /**
     * A run's match ended
     * @param {'player'|'bot'|'draw'} winner
     * @returns {{title: string, text: string, next: string, furthest: string|null}} what the popup after the match says
     */
    function finish(winner) {
        const before = Run.record.best;
        const enemy = window.game.bot.name;
        const { health } = window.game.player;
        Run.finish(winner);
        const run = Run.now;
        const furthest = Run.record.best > before ? `New furthest fight: ${Run.record.best} of ${LADDER.length}` : null;
        if (winner === 'player') {
            return run.stage === 'won'
                ? { title: 'You won the run!', text: `You beat ${enemy} with ${health} health left.`, next: 'See your run', furthest }
                : { title: 'Victory!', text: `You beat ${enemy} with ${health} health left.`, next: 'Choose your reward', furthest };
        }
        if (winner === 'draw') return { title: 'Draw', text: 'You both fell, so it costs you nothing.', next: 'Choose again', furthest };
        return run.stage === 'over'
            ? { title: 'Defeat', text: `${enemy} ended your run.`, next: 'See your run', furthest }
            : { title: 'Defeat', text: `${enemy} won. You have ${plural(run.lives, run.lives === 1 ? 'life' : 'live')} left.`, next: 'Choose again', furthest };
    }

    return { open, render, finish };
})();
