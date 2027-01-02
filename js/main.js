/**
 * Main entry point for Monster Card Battle game
 */
document.addEventListener('DOMContentLoaded', () => {
    Look.wear();
    // Initialize game components
    initializeGame();
    setupEventListeners();
});

/**
 * Initialize game components
 */
function initializeGame() {
    // Initialize tutorial system
    TutorialManager.initializeTutorial();
    
    // Create game instance
    window.game = new Game();
    
    renderWelcomeMonsters();
    Theme.render();

    // The start screen, set up the way it was last time
    renderModeOptions();
    renderLevelOptions();
    renderEnemyOptions();
    renderNames();
    Home.bind();
    Book.bind();
    Home.open();
}

/**
 * A monster of each suit looks out over the start screen
 */
function renderWelcomeMonsters() {
    const faces = [['hearts', '8'], ['clubs', '9'], ['spades', '9'], ['diamonds', '6']];
    document.getElementById('welcome-monsters').replaceChildren(...faces.map(([suit, value]) => {
        const image = document.createElement('img');
        image.alt = '';
        image.src = CardArt.url(new Card(suit, value));
        return image;
    }));
}

/**
 * Fill the start screen's list of ways to play from MATCH_MODES
 */
function renderModeOptions() {
    const options = document.getElementById('mode-options');
    if (!options) return;
    options.innerHTML = '';
    const last = Progress.setup.mode;
    const picked = last && !(MATCH_MODES[last].needsTablet && !fitsTablet()) ? last : DEFAULT_MATCH_MODE;
    // Playing against the bot has a button of its own on the start screen, so here it stays out of sight
    Object.entries(MATCH_MODES).forEach(([key, mode]) => {
        const label = document.createElement('label');
        label.className = 'mode';
        label.hidden = !mode.twoPlayer;
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'match-mode';
        input.value = key;
        input.checked = key === picked;
        input.disabled = !!mode.needsTablet && !fitsTablet();
        label.classList.toggle('mode-later', input.disabled);
        const body = document.createElement('span');
        body.className = 'mode-body';
        const name = document.createElement('span');
        name.className = 'mode-label';
        name.textContent = mode.label;
        const note = document.createElement('span');
        note.className = 'check-note';
        note.textContent = input.disabled ? `${mode.note} Needs a bigger screen than this one.` : mode.note;
        body.append(name, note);
        label.append(input, body);
        options.appendChild(label);
    });
    options.onchange = showModeFields;
    showModeFields();
}

/**
 * Whether the screen has room for a board that faces two people, whichever way it is turned
 */
function fitsTablet() {
    return Math.max(window.innerWidth, window.innerHeight) > 900 && Math.min(window.innerWidth, window.innerHeight) >= 600;
}

/**
 * Show the names and settings that fit the way to play that is picked
 */
function showModeFields() {
    const { twoPlayer } = MATCH_MODES[chosenMode()];
    document.querySelectorAll('.only-bot').forEach(el => { el.hidden = twoPlayer; });
    document.querySelectorAll('.only-two').forEach(el => { el.hidden = !twoPlayer; });
    document.querySelectorAll('.only-enemy').forEach(el => { el.hidden = twoPlayer || chosen('practice-enemy', 'classic') === 'classic'; });
    document.getElementById('setup-title').textContent = twoPlayer ? 'Two players' : 'Practice match';
    document.getElementById('player-name-title').textContent = twoPlayer ? 'First player' : 'Your name';
    document.getElementById('player-name').placeholder = twoPlayer ? 'Player 1' : 'Player';
}

/**
 * The way to play picked on the start screen
 * @returns {string} key of MATCH_MODES
 */
function chosenMode() {
    const picked = document.querySelector('input[name="match-mode"]:checked');
    return picked ? picked.value : DEFAULT_MATCH_MODE;
}

/**
 * The names typed on the start screen, or stand-ins. Two people need two different names.
 * @returns {[string, string]}
 */
function chosenNames() {
    const typed = id => {
        const input = document.getElementById(id);
        return input ? input.value.trim() : '';
    };
    const { twoPlayer } = MATCH_MODES[chosenMode()];
    const first = typed('player-name') || (twoPlayer ? 'Player 1' : 'Player');
    const second = typed('second-name') || 'Player 2';
    return [first, second.toLowerCase() === first.toLowerCase() ? `${second} (2)` : second];
}

/**
 * Fill the start screen's level picker from BOT_LEVELS
 */
function renderLevelOptions() {
    const options = document.getElementById('level-options');
    if (!options) return;
    options.innerHTML = '';
    const picked = Progress.setup.level || FIRST_BOT_LEVEL;
    Object.entries(BOT_LEVELS).forEach(([key, level]) => {
        const label = document.createElement('label');
        label.className = 'choice';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'bot-level';
        input.value = key;
        input.checked = key === picked;
        const text = document.createElement('span');
        text.textContent = level.label;
        label.append(input, text);
        options.appendChild(label);
    });
    const showNote = () => { document.getElementById('level-note').textContent = BOT_LEVELS[chosenLevel()].note; };
    options.onchange = showNote;
    showNote();
}

/**
 * Fill a row of choices with one radio button each
 * @param {string} id - the element they go in
 * @param {string} name - the name of the radio buttons
 * @param {Array<[string, string]>} choices - value and label
 * @param {string} picked
 */
function renderChoices(id, name, choices, picked) {
    document.getElementById(id).replaceChildren(...choices.map(([value, words]) => {
        const label = document.createElement('label');
        label.className = 'choice';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = name;
        input.value = value;
        input.checked = value === picked;
        const text = document.createElement('span');
        text.textContent = words;
        label.append(input, text);
        return label;
    }));
}

/** The choice picked in a row of them */
function chosen(name, otherwise) {
    const picked = document.querySelector(`input[name="${name}"]:checked`);
    return picked ? picked.value : otherwise;
}

/**
 * Practice: which enemy, how strong its cards are, and which deck you bring. The classic match has one shared deck.
 */
function renderEnemyOptions() {
    const { enemy, tier, deck } = Progress.setup;
    renderChoices('enemy-options', 'practice-enemy',
        [['classic', 'Classic'], ...Object.entries(THEMES).map(([key, theme]) => [key, theme.label])], enemy || 'classic');
    renderChoices('tier-options', 'practice-tier', [['1', 'Weak'], ['2', 'Medium'], ['3', 'Strong']], String(tier || 1));
    renderDeckOptions(deck);
    const show = () => {
        const key = chosen('practice-enemy', 'classic');
        document.getElementById('enemy-note').textContent = key === 'classic'
            ? 'The original match: one shared deck with everything in it, no trinkets.'
            : !document.getElementById('god-mode').checked
                ? 'A deck and trinkets of its own. What it is good at, and where it is weak, is for you to find out.'
                : `${THEMES[key].strength}. Weakness: ${THEMES[key].weakness.charAt(0).toLowerCase()}${THEMES[key].weakness.slice(1)}.`;
        showModeFields();
    };
    document.getElementById('enemy-options').onchange = show;
    document.getElementById('god-mode').onchange = show;
    show();
}

/** Your run's deck is a choice only while there is a run */
function renderDeckOptions(picked = chosen('practice-deck')) {
    const choices = [['starter', 'Starter deck'], ['mirror', 'Same as enemy'], ...(Run.now ? [['run', 'Your run\'s']] : [])];
    renderChoices('deck-options', 'practice-deck', choices, choices.some(([key]) => key === picked) ? picked : 'mirror');
}

/**
 * The names typed last time
 */
function renderNames() {
    const { name, second } = Progress.setup;
    document.getElementById('player-name').value = name || '';
    document.getElementById('second-name').value = second || '';
}

/**
 * The bot level picked on the start screen
 * @returns {string} key of BOT_LEVELS
 */
function chosenLevel() {
    const picked = document.querySelector('input[name="bot-level"]:checked');
    return picked ? picked.value : DEFAULT_BOT_LEVEL;
}

/**
 * Set up global event listeners
 */
function setupEventListeners() {
    // Start Game behind Practice match and Two players
    document.getElementById('start-game').addEventListener('click', startChosenMatch);

    // 'How to Play' uses the inline openTutorialFromWelcome handler in index.html

    // Tutorial Previous/Next/Back buttons use inline onclick handlers in index.html

    // Close tutorial (top-right X)
    const closeTutorialBtn = document.getElementById('close-tutorial');
    if (closeTutorialBtn) {
        closeTutorialBtn.addEventListener('click', () => {
            const tutorialDialog = document.getElementById('tutorial-dialog');
            if (tutorialDialog && typeof tutorialDialog.close === 'function') tutorialDialog.close();
            else if (tutorialDialog) tutorialDialog.classList.remove('visible');
        });
    }

    // End Phase, Help and other game buttons are bound once by UI.setupEventListeners

    // Victory/defeat dialog - use 'new-game' which exists in HTML
    const newGameBtn = document.getElementById('new-game');
    if (newGameBtn) {
        newGameBtn.addEventListener('click', () => {
            if (window.game.match.run) {
                document.getElementById('game-over-pop').hidden = true;
                Ladder.open();
            } else {
                startNewGame(window.game.seats[0].name);
            }
        });
    }

    // Confirm and selection dialogs - guard existence before binding
    const confirmYes = document.getElementById('confirm-yes');
    if (confirmYes) confirmYes.addEventListener('click', () => { if (window.confirmCallback) window.confirmCallback(true); const dlg = document.getElementById('confirm-dialog'); if (dlg && typeof dlg.close === 'function') dlg.close(); });
    const confirmNo = document.getElementById('confirm-no');
    if (confirmNo) confirmNo.addEventListener('click', () => { if (window.confirmCallback) window.confirmCallback(false); const dlg = document.getElementById('confirm-dialog'); if (dlg && typeof dlg.close === 'function') dlg.close(); });

    const selectionCancel = document.getElementById('selection-cancel');
    if (selectionCancel) selectionCancel.addEventListener('click', () => { if (window.selectionCancelCallback) window.selectionCancelCallback(); const dlg = document.getElementById('selection-dialog'); if (dlg && typeof dlg.close === 'function') dlg.close(); });

    const sacrificeDone = document.getElementById('sacrifice-done');
    if (sacrificeDone) sacrificeDone.addEventListener('click', () => { if (window.sacrificeCallback) {
        const selectedCards = Array.from(document.querySelectorAll('#sacrifice-area .card.selected')).map(card => card.cardObject);
        window.sacrificeCallback(selectedCards);
    } const dlg = document.getElementById('sacrifice-dialog'); if (dlg && typeof dlg.close === 'function') dlg.close(); });

    const sacrificeCancel = document.getElementById('sacrifice-cancel');
    if (sacrificeCancel) sacrificeCancel.addEventListener('click', () => { if (window.sacrificeCancelCallback) window.sacrificeCancelCallback(); const dlg = document.getElementById('sacrifice-dialog'); if (dlg && typeof dlg.close === 'function') dlg.close(); });

    const actionBtn = document.getElementById('action-button');
    if (actionBtn) actionBtn.addEventListener('click', () => { if (window.actionButtonCallback) window.actionButtonCallback(); });

    // Setup key shortcuts
    document.addEventListener('keydown', (e) => {
        // Let Space activate a focused button normally instead of also ending the phase
        const active = document.activeElement;
        const typing = active && (['INPUT', 'TEXTAREA', 'BUTTON', 'SELECT'].includes(active.tagName) || active.getAttribute('role') === 'button');
        const dialogOpen = document.querySelector('.dialog.visible, dialog[open]') || ['prompting', 'covered'].some(c => document.body.classList.contains(c));
        if (e.code === 'Space' && !typing && !dialogOpen) {
            e.preventDefault();
            window.game.endCurrentPhase();
        }
        if (e.code === 'KeyH' && !document.body.classList.contains('covered') && document.activeElement && document.activeElement.tagName !== 'INPUT') {
            const tutorialDialog = document.getElementById('tutorial-dialog');
            if (tutorialDialog && typeof tutorialDialog.showModal === 'function') tutorialDialog.showModal();
        }
    });
}

/**
 * Start the match that is set up on the start screen, and remember that setup. God mode is never remembered.
 */
function startChosenMatch() {
    const [playerName, secondName] = chosenNames();
    const mode = chosenMode();
    const typed = id => document.getElementById(id).value.trim();
    Progress.rememberSetup({ name: typed('player-name'), second: typed('second-name'), mode, level: chosenLevel(),
        enemy: chosen('practice-enemy'), tier: Number(chosen('practice-tier')), deck: chosen('practice-deck') });

    window.game.godMode = !MATCH_MODES[mode].twoPlayer && document.getElementById('god-mode').checked;
    document.body.classList.toggle('god-mode', window.game.godMode);

    document.getElementById('welcome-dialog').close();
    startNewGame(playerName, chosenLevel(), { mode, secondName, ...(MATCH_MODES[mode].twoPlayer ? {} : practiceEnemy()) });
}

/**
 * The enemy picked for practice, as part of a match (see Game.setupMatch); nothing for the classic one
 */
function practiceEnemy() {
    const theme = chosen('practice-enemy', 'classic');
    if (theme === 'classic') return {};
    return {
        theme,
        note: `${THEMES[theme].label} · ${BOT_LEVELS[chosenLevel()].label}`,
        sides: Run.practice({ theme, tier: Number(chosen('practice-tier')), deck: chosen('practice-deck') })
    };
}

// Global fallback for inline onclick in welcome dialog
function openTutorialFromWelcome(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    console.log('openTutorialFromWelcome called');

    const welcomeDialog = document.getElementById('welcome-dialog');
    const tutorialDialog = document.getElementById('tutorial-dialog');

    try {
        if (welcomeDialog && typeof welcomeDialog.close === 'function') welcomeDialog.close();
        else if (welcomeDialog) welcomeDialog.style.display = 'none';
    } catch (err) {
        if (welcomeDialog) welcomeDialog.style.display = 'none';
        console.warn('Warning closing welcome dialog (inline fallback)', err);
    }

    if (!tutorialDialog) return console.warn('Tutorial dialog element not found');
    if (typeof tutorialDialog.showModal === 'function') {
        try {
            tutorialDialog.showModal();
        } catch (err) {
            tutorialDialog.setAttribute('open', '');
            tutorialDialog.style.display = 'block';
            tutorialDialog.classList.add('centered-dialog');
        }
    } else {
        tutorialDialog.setAttribute('open', '');
        tutorialDialog.style.display = 'block';
        tutorialDialog.classList.add('centered-dialog');
    }
}

// Inline fallback functions for tutorial controls
function tutorialPrev() {
    console.log('tutorialPrev called');
    TutorialManager.showPreviousPage();
}

function tutorialNext() {
    console.log('tutorialNext called');
    TutorialManager.showNextPage();
}

function backToWelcome() {
    console.log('backToWelcome called');
    const tutorialDialog = document.getElementById('tutorial-dialog');
    const welcomeDialog = document.getElementById('welcome-dialog');
    try {
        if (tutorialDialog && typeof tutorialDialog.close === 'function') tutorialDialog.close();
        else if (tutorialDialog) tutorialDialog.style.display = 'none';
    } catch (err) {
        if (tutorialDialog) tutorialDialog.style.display = 'none';
    }
    setTimeout(() => {
        if (welcomeDialog) {
            if (typeof welcomeDialog.showModal === 'function') welcomeDialog.showModal();
            else { welcomeDialog.style.display = 'block'; welcomeDialog.classList.add('centered-dialog'); }
        }
    }, 40);
}

/**
 * Start a new game with the given settings
 * @param {string} playerName - Name of the human player
 * @param {string} [botLevel] - key of BOT_LEVELS; the current level when left out
 * @param {{mode: string, secondName: string}} [match] - who plays, see Game.setupMatch; the same again when left out
 */
function startNewGame(playerName, botLevel, match) {
    const logContent = document.getElementById('log-content');
    if (logContent) logContent.innerHTML = '';
    const gameOverPop = document.getElementById('game-over-pop');
    if (gameOverPop) gameOverPop.hidden = true;

    // Reuse the same Game; startNewGame resets all match state and starts turn 1
    window.game.startNewGame(playerName, botLevel, match);

    const helpBtn = document.getElementById('help-button');
    if (helpBtn) helpBtn.disabled = false;

}

/**
 * Show a confirmation dialog
 * @param {string} message - Message to display
 * @param {function} callback - Function to call with boolean result
 */
function showConfirmation(message, callback) {
    document.getElementById('confirm-message').textContent = message;
    window.confirmCallback = callback;
    document.getElementById('confirm-dialog').showModal();
}

/**
 * Show a selection dialog with cards
 * @param {string} title - Dialog title
 * @param {Array} cards - Array of card objects to display
 * @param {number} minSelection - Minimum number of cards to select
 * @param {number} maxSelection - Maximum number of cards to select
 * @param {function} callback - Function called with selected cards array
 * @param {function} cancelCallback - Function called if selection is cancelled
 */
function showSelectionDialog(title, cards, minSelection, maxSelection, callback, cancelCallback) {
    const dialog = document.getElementById('selection-dialog');
    const content = document.getElementById('selection-content');
    const titleEl = document.getElementById('selection-title');
    
    titleEl.textContent = title;
    content.innerHTML = '';
    
    // Create card elements
    cards.forEach(card => {
        const cardElement = card.createCardElement();
        cardElement.classList.add('selectable');
        cardElement.addEventListener('click', () => {
            if (cardElement.classList.contains('selected')) {
                cardElement.classList.remove('selected');
            } else {
                const selectedCount = document.querySelectorAll('#selection-content .card.selected').length;
                if (selectedCount < maxSelection) {
                    cardElement.classList.add('selected');
                }
            }
            
            // Update confirm button state
            const selectedCount = document.querySelectorAll('#selection-content .card.selected').length;
            document.getElementById('selection-confirm').disabled = selectedCount < minSelection;
        });
        content.appendChild(cardElement);
    });
    
    // Set button state and callbacks
    document.getElementById('selection-confirm').disabled = minSelection > 0;
    document.getElementById('selection-confirm').textContent = 
        maxSelection === 1 ? 'Select' : 'Select Cards';
        
    document.getElementById('selection-confirm').onclick = () => {
        const selectedCards = Array.from(
            document.querySelectorAll('#selection-content .card.selected')
        ).map(el => {
            const cardId = el.getAttribute('data-card-id');
            return cards.find(c => c.id === cardId);
        });
        
        callback(selectedCards);
        dialog.close();
    };
    
    window.selectionCancelCallback = cancelCallback;
    
    // Show dialog
    dialog.showModal();
}

/**
 * Show sacrifice dialog for sacrificing cards
 * @param {string} title - Dialog title
 * @param {Array} cards - Array of card objects to select from
 * @param {number} requiredValue - Total value required for sacrifice
 * @param {function} callback - Function called with selected cards array
 * @param {function} cancelCallback - Function called if sacrifice is cancelled
 */
function showSacrificeDialog(title, cards, requiredValue, callback, cancelCallback) {
    const dialog = document.getElementById('sacrifice-dialog');
    const area = document.getElementById('sacrifice-area');
    const titleEl = document.getElementById('sacrifice-title');
    const valueEl = document.getElementById('sacrifice-value');
    
    titleEl.textContent = title;
    area.innerHTML = '';
    
    // Initialize sacrifice value
    let currentValue = 0;
    valueEl.textContent = `${currentValue} / ${requiredValue}`;
    document.getElementById('sacrifice-done').disabled = currentValue < requiredValue;
    
    // Create card elements
    cards.forEach(card => {
        const cardElement = card.createCardElement();
        cardElement.classList.add('selectable');
        cardElement.addEventListener('click', () => {
            if (cardElement.classList.contains('selected')) {
                cardElement.classList.remove('selected');
                currentValue -= card.value;
            } else {
                cardElement.classList.add('selected');
                currentValue += card.value;
            }
            
            // Update value display and button state
            valueEl.textContent = `${currentValue} / ${requiredValue}`;
            document.getElementById('sacrifice-done').disabled = currentValue < requiredValue;
        });
        area.appendChild(cardElement);
    });
    
    // Set callbacks
    window.sacrificeCallback = callback;
    window.sacrificeCancelCallback = cancelCallback;
    
    // Show dialog
    dialog.showModal();
}