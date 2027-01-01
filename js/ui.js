/**
 * UI class for handling game interface
 */
class UI {
    static CARDS_AHEAD = 6; // pictures fetched before their cards are drawn

    /**
     * Create UI manager
     * @param {Game} game - Game instance
     */
    constructor(game) {
        this.game = game;
        this.selectedCard = null;
        this.selectedSpace = null;
        this.sacrificeCards = [];
        this.fusionCards = [];
        this.fusionTargetSpace = null;
        this.redirectTargets = [];
        this._postSacrificeCallback = null; // optional callback to run after sacrifice dialog confirm
        this._reaction = null; // pending trap-response prompt {context, resolve, jackTrap, targets, selectedTarget}
        this._queenPrompt = null; // pending Queen-cancel prompt {queens, selected, resolve}
        this.attackTarget = null; // chosen target while previewing an attack: {index} (index null = direct)
        this._phaseKey = null; // turn+phase last rendered, to drop stale attack selections
        this._fxHints = new Map(); // card id -> how to animate it leaving the board ('destroy' | 'reveal')
        this._boardCards = new Map(); // card id -> card, as of the last board render
        this._handIds = new Set(); // card ids in hand as of the last render, to animate new draws
        this._nextDeal = 0; // when the next dealt card may set off
        this._leftHand = new Map(); // card id -> where it was in the hand, for cards that just left it
        this._lastHealth = null; // health as of the last render, to show damage taken
        this._previewArrow = null; // dashed arrow while previewing an attack
        this._zoomTimer = null; // pending field-card zoom
        this._zoomSource = null; // card element being zoomed (or about to be)
        this.prompt = null; // open board prompt (sacrifice, trap response, upkeep...), see startPrompt
        this._heldTraps = new Map(); // trap space id -> sprung trap still shown there, see holdTrap
        this._shownAttack = null; // the attack being resolved, to mark it again when the screen changes hands
        this._events = []; // every log message with its turn, for the cover screen's recap
        this._attackStart = 0; // index in _events of the latest attack
        this._cover = null; // open cover screen {resolve}, see showCover
        this._redrawing = false; // drawing the other person's view: nothing moved, so animate nothing
        this._mineShown = false; // Tabletop: the hand and traps nearest the player are face up
        this._touch = false; // the last press was a finger, not a mouse or key
        this._found = []; // what this match changed in the Monster Book, see countCards
        this._tappedTarget = null; // attack target tapped once, showing its damage; a second tap attacks

        // A new UI is created for every match, but the page's elements persist.
        // Bind listeners once and route them to whichever UI is current.
        UI.active = this;
        if (!UI.listenersBound) {
            UI.listenersBound = true;
            this.setupEventListeners();
        }
    }

    /**
     * Set up event listeners
     */
    setupEventListeners() {
        const ui = () => UI.active;
        const on = (id, handler) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', handler);
        };

        on('end-phase-btn', () => ui().game.endCurrentPhase());
        on('undo-btn', () => {
            ui().selectedCard = null;
            if (ui().game.undoSetup()) Sfx.play('select');
        });

        // Battle log drawer
        on('log-btn', () => ui().toggleLog());

        // Sound on/off, remembered in this browser
        const soundBtn = document.getElementById('sound-btn');
        const showSound = () => {
            soundBtn.textContent = `Sound: ${Sfx.muted ? 'off' : 'on'}`;
            soundBtn.setAttribute('aria-pressed', String(!Sfx.muted));
        };
        showSound();
        soundBtn.addEventListener('click', () => {
            Sfx.setMuted(!Sfx.muted);
            showSound();
            Sfx.play('select');
        });

        // Theme: picked on a small screen of its own, which any tap outside closes
        const themeDialog = document.getElementById('theme-dialog');
        on('theme-btn', () => { if (!themeDialog.open) themeDialog.showModal(); });
        on('theme-done', () => themeDialog.close());
        themeDialog.addEventListener('click', (e) => { if (e.target === themeDialog) themeDialog.close(); });

        on('book-btn', () => Book.open());
        on('game-over-book', () => Book.open());
        on('player-trinkets', () => Kit.open(ui().game, ui().game.player));
        on('bot-trinkets', () => Kit.open(ui().game, ui().game.bot));
        on('kit-close', () => document.getElementById('kit-dialog').close());
        on('game-over-setup', () => {
            const { twoPlayer, match } = ui().game;
            Home.open(match.run ? 'home' : twoPlayer ? 'two' : 'practice');
        });
        // The recap's panels open the book too, at the page they are about
        on('recap', (e) => {
            const panel = e.target.closest('[data-book]');
            if (panel) Book.open(panel.dataset.book || null);
        });

        on('log-close', () => ui().toggleLog(false));
        on('game-over-log', () => ui().toggleLog(true));

        // Tabletop: hands lie face down until their owner looks
        this.bindPeek(document.getElementById('show-hand'), shown => ui().showMine(shown));
        this.bindPeek(document.getElementById('peek-hand'), shown => ui().showTheirs(shown));

        // Cover screen between two people sharing a phone
        this.bindHold(document.getElementById('cover-open'), () => ui().answerCover('open'));
        on('cover-look', () => ui().answerCover('open'));
        on('cover-pass', () => ui().answerCover('pass'));

        // Menu (rules, new game, concede). Choosing an item closes it; so does clicking elsewhere.
        on('menu-btn', () => ui().toggleMenu());
        on('game-menu', () => ui().toggleMenu(false));
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.menu-wrap')) ui().toggleMenu(false);
        });

        // Touch and mouse work differently in a few places (see isTouching)
        document.addEventListener('pointerdown', (e) => { ui()._touch = e.pointerType === 'touch'; }, true);
        document.addEventListener('keydown', () => { ui()._touch = false; }, true);

        // Fans, arrows and popups are placed in window coordinates, so redo them when the window changes
        let wasPhone = ui().isPhone();
        window.addEventListener('resize', () => {
            if (wasPhone !== ui().isPhone()) {
                wasPhone = !wasPhone;
                if (ui().prompt) ui().renderPrompt();
                ui().updateGameState();
            }
            ui().layoutHand();
            ui().renderBotHand();
            ui().hideAttackPreview();
            ui().cancelZoom();
            Fx.clearArrows();
        });

        // Esc backs out of whatever is open or selected
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') ui().handleEscape();
        });

        // Hovering or focusing the board: damage preview while choosing a target, card zoom otherwise
        const panel = document.querySelector('.board-panel');
        const onPoint = (e) => ui().handleBoardPointer(e.target);
        panel.addEventListener('mouseover', onPoint);
        panel.addEventListener('focusin', onPoint);
        panel.addEventListener('mouseleave', () => ui().handleBoardPointer(null));
        panel.addEventListener('focusout', (e) => {
            if (!panel.contains(e.relatedTarget)) ui().handleBoardPointer(null);
        });

        // Enter or Space on a highlighted space acts like a click
        panel.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const space = e.target.closest('.monster-space[tabindex], .trap-space[tabindex]');
            if (!space) return;
            e.preventDefault();
            space.click();
        });

        // A direct attack can be launched by clicking anywhere on the bot's side
        document.querySelector('.bot-area').addEventListener('click', (e) => {
            if (!e.target.closest('.monster-space')) ui().handleBotAreaClick();
        });

        // God mode: hovering the bot's face-down hand shows the card
        const botFan = document.getElementById('bot-hand-fan');
        botFan.addEventListener('mouseover', (e) => ui().peekBotCard(e.target.closest('.card')));
        botFan.addEventListener('mouseleave', () => ui().peekBotCard(null));

        // Card selection in hand
        const handEl = document.getElementById('player-hand');
        // Hover follows the fan slot under the pointer, not the zoomed card, which covers its neighbours
        handEl.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'touch') ui().hoverHandCard(e.clientX, e.clientY);
        });
        handEl.addEventListener('pointerleave', () => ui().hoverHandCard(null, null));
        handEl.addEventListener('click', (e) => {
            const cardElement = e.target.closest('.card');
            if (!cardElement) return;
            ui().handleCardSelection(cardElement.dataset.cardId);
        });
        handEl.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const cardElement = e.target.closest('.card');
            if (!cardElement) return;
            e.preventDefault();
            ui().handleCardSelection(cardElement.dataset.cardId);
        });

        // Delegated listener for monster and trap spaces (robust when innerHTML changes)
        const boardEl = document.querySelector('.game-board') || document.body;
        boardEl.addEventListener('click', (e) => {
            const spaceEl = e.target.closest('.monster-space, .trap-space');
            if (!spaceEl || !boardEl.contains(spaceEl)) return;
            const isPlayer = spaceEl.id.startsWith('player');
            const spaceIndex = parseInt(spaceEl.dataset.index);
            if (spaceEl.classList.contains('monster-space')) {
                if (isPlayer) ui().handlePlayerMonsterSpaceClick(spaceIndex);
                else ui().handleBotMonsterSpaceClick(spaceIndex);
            } else if (isPlayer) {
                ui().handlePlayerTrapSpaceClick(spaceIndex);
            }
        });

        // New game goes back to the start screen; concede ends the match as a loss
        on('new-game-btn', () => Home.open());
        on('concede-btn', () => {
            const game = ui().game;
            if (game.gameOver) return;
            const question = game.twoPlayer
                ? `${game.player.name}, concede this duel? ${game.bot.name} wins.`
                : game.match.run ? 'Concede this fight? It costs you a life.'
                : 'Concede this duel? It counts as a loss.';
            if (confirm(question)) game.endGame('bot');
        });

        // Rules button opens the tutorial
        on('help-button', () => {
            const tutorialDialog = document.getElementById('tutorial-dialog');
            if (!tutorialDialog || tutorialDialog.open) return;
            if (typeof tutorialDialog.showModal === 'function') tutorialDialog.showModal();
            else tutorialDialog.classList.add('visible');
        });

        // Deck and discard pile click handlers (open listing dialogs)
        on('deck', () => ui().showDeckListDialog());
        on('discard-pile', () => ui().showDiscardListDialog());
        on('close-deck-list', () => document.getElementById('deck-list-dialog').classList.remove('visible'));
        on('close-discard-list', () => document.getElementById('discard-list-dialog').classList.remove('visible'));
    }

    /**
     * The one-screen layout for phones and tall narrow windows (same query as in css/styles.css)
     * @returns {boolean}
     */
    isPhone() {
        return window.matchMedia(UI.PHONE).matches;
    }

    /**
     * Fingers can't hover: the damage preview opens on a first tap, and the zoom stays away
     * @returns {boolean}
     */
    isTouching() {
        return this._touch || window.matchMedia('(hover: none)').matches;
    }

    /**
     * "Click" for a mouse, "Tap" for a finger
     */
    pressWords(text) {
        return this.isTouching() ? text.replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap') : text;
    }

    /**
     * Show what is left in the deck, as card faces grouped by suit
     */
    showDeckListDialog() {
        const dialog = document.getElementById('deck-list-dialog');
        const { cards } = this.game.player.deck;
        document.getElementById('deck-list-title').textContent = `${this.game.ownDecks ? 'Your deck' : 'Deck'} · ${cards.length} card${cards.length === 1 ? '' : 's'}`;
        this.renderCardGrid(document.getElementById('deck-list'), cards, 'The deck is empty.');
        dialog.classList.add('visible');
    }

    /**
     * Show the discard pile, as card faces grouped by suit, with the latest discard outlined
     */
    showDiscardListDialog() {
        const dialog = document.getElementById('discard-list-dialog');
        const pile = this.game.player.deck.discardPile;
        const latest = pile[pile.length - 1] || null;
        document.getElementById('discard-list-title').textContent = `${this.game.ownDecks ? 'Your discard pile' : 'Discard pile'} · ${pile.length} card${pile.length === 1 ? '' : 's'}`;
        document.getElementById('discard-list-note').textContent = latest
            ? `Grouped by suit, high to low. Last discarded: ${describeCard(latest)}, outlined.`
            : '';
        // The phone layout has no room for the Joker pile
        if (this.isPhone() && !this.game.ownDecks) {
            document.getElementById('discard-list-note').textContent += ` Jokers played: ${this.game.jokersPlayed || 0} of ${GAME_SETTINGS.JOKER_COUNT}.`;
        }
        this.renderCardGrid(document.getElementById('discard-list'), pile, 'The discard pile is empty.', latest);
        dialog.classList.add('visible');
    }

    /**
     * Fill a viewer with one row of card faces per suit
     * @param {HTMLElement} container
     * @param {Card[]} cards
     * @param {string} emptyText
     * @param {Card|null} outlined - card to mark, if any
     */
    renderCardGrid(container, cards, emptyText, outlined = null) {
        container.innerHTML = '';
        if (cards.length === 0) {
            const empty = document.createElement('p');
            empty.textContent = emptyText;
            container.appendChild(empty);
            return;
        }
        const suits = [
            [CARD_SUITS.SPADES, 'Spades'], [CARD_SUITS.HEARTS, 'Hearts'],
            [CARD_SUITS.DIAMONDS, 'Diamonds'], [CARD_SUITS.CLUBS, 'Clubs'], [CARD_SUITS.JOKER, 'Jokers']
        ];
        const rankOrder = ['JOKER', 'A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];
        suits.forEach(([suit, label]) => {
            const group = cards.filter(c => c.suit === suit)
                .sort((a, b) => rankOrder.indexOf(a.value) - rankOrder.indexOf(b.value));
            if (group.length === 0) return;
            const row = document.createElement('div');
            row.className = 'card-grid-row';
            const name = document.createElement('span');
            name.className = 'card-grid-label';
            name.textContent = label;
            const faces = document.createElement('div');
            faces.className = 'card-grid-cards';
            group.forEach(card => {
                const view = card.clone();
                view.flipFaceUp();
                const el = view.getElement(true);
                if (outlined && card.id === outlined.id) el.classList.add('is-latest');
                faces.appendChild(el);
            });
            row.append(name, faces);
            container.appendChild(row);
        });
    }

    /**
     * Initialize the UI
     */
    initialize() {
        this.renderPrompt(); // clears any prompt left over from a previous match
        this.hideCover();
        document.body.classList.remove('flipped');
        this.showMine(false);
        Object.keys(MATCH_MODES).forEach(mode => document.body.classList.toggle(`mode-${mode}`, mode === this.game.mode));
        this.updateGameState();
        TutorialManager.initializeTutorial();
    }

    /**
     * Update the entire game display
     */
    updateGameState() {
        this.updatePlayerHealth();
        this.updatePlayerHand();
        this.updateBoard();
        this.updateDeckAndDiscard();
        this.updateTurnAndPhase();
        this.updateHandCounts();
        this.updateSidePanels();
        this.expectCards();
    }

    /**
     * Fetch the pictures of the cards that may turn up next: both hands, and the next few of each deck
     */
    expectCards() {
        if (!this.game.started) return;
        const { player, bot } = this.game;
        const decks = [...new Set([player.deck, bot.deck])];
        CardArt.expect([...player.hand, ...bot.hand, ...decks.flatMap(deck => deck.cards.slice(-UI.CARDS_AHEAD))]);
    }

    /**
     * Update player names and the health crests
     */
    updatePlayerHealth() {
        const { player, bot } = this.game;
        document.getElementById('player-name-label').textContent = player.name;
        document.getElementById('bot-name').textContent = bot.name;

        const circumference = 2 * Math.PI * 54; // the ring's radius in the crest SVG
        [[player, 'player'], [bot, 'bot']].forEach(([p, prefix]) => {
            const hpEl = document.getElementById(`${prefix}-health`);
            hpEl.textContent = p.health;
            const fraction = Math.max(0, Math.min(1, p.health / p.maxHealth));
            document.querySelector(`.${prefix}-stats .crest-max`).textContent = `/ ${p.maxHealth} HP`;
            document.querySelector(`.${prefix}-stats`).style.setProperty('--health', fraction); // the phone layout's bar
            const ring = document.getElementById(`${prefix}-health-ring`);
            ring.style.strokeDasharray = `${(fraction * circumference).toFixed(1)} ${circumference.toFixed(1)}`;
            ring.style.opacity = fraction > 0 ? '1' : '0';

            // A quarter of health or less turns the crest red
            const low = p.health > 0 && fraction <= 0.25;
            document.querySelector(`.${prefix}-stats`).classList.toggle('low', low);
            if (prefix === 'player') document.getElementById('player-low').hidden = !low;

            const before = this._lastHealth ? this._lastHealth[prefix] : p.health;
            if (p.health < before) {
                Fx.floatText(hpEl, `-${before - p.health}`, 'danger');
                Fx.impact(document.querySelector(`.${prefix}-stats .crest`), 'danger');
                Sfx.play('damage');
            } else if (p.health > before) {
                Fx.floatText(hpEl, `+${p.health - before}`, 'react');
            }
        });
        this._lastHealth = { player: player.health, bot: bot.health };
    }

    /**
     * Update player hand display
     */
    updatePlayerHand() {
        const handContainer = document.getElementById('player-hand');
        const hand = this.game.player.hand;
        const handIds = new Set(hand.map(c => c.id));

        // Update cards in place rather than rebuilding the hand: a freshly inserted element
        // loses its hover state until the pointer moves, so the zoomed card would snap back
        // into the fan and zoom again every time the hand changed
        const existing = new Map();
        [...handContainer.children].forEach(el => {
            if (handIds.has(el.dataset.cardId)) existing.set(el.dataset.cardId, el);
            else {
                this._leftHand.set(el.dataset.cardId, el.getBoundingClientRect());
                el.remove();
            }
        });

        const now = performance.now(), dealt = [];
        hand.forEach((card, i) => {
            let cardElement = existing.get(card.id);
            if (!cardElement) {
                cardElement = card.getElement(true);
                cardElement.tabIndex = 0;
                cardElement.setAttribute('role', 'button');
                cardElement.setAttribute('aria-label', `${describeCard(card)}, ${this.describeCardRole(card)}`);
                if (!this._handIds.has(card.id)) {
                    // One card after another, each with its own sound as it lands. The card drawn for the
                    // first turn comes in a later update, and still waits for the opening hand
                    const wait = Math.max(0, this._nextDeal - now);
                    this._nextDeal = now + wait + Fx.DEAL_GAP;
                    dealt.push({ cardElement, wait });
                    Sfx.play('draw', wait + Fx.landsAfter('draw'));
                }
            }

            const playable = this.game.currentPhase === PHASES.SETUP && canPlayCard(card, this.game);
            const selected = !!this.selectedCard && this.selectedCard.id === card.id;
            cardElement.classList.toggle('disabled', !playable);
            cardElement.classList.toggle('selected', selected);
            cardElement.setAttribute('aria-pressed', String(selected));

            // Only move an element when it is out of place, for the same hover reason
            if (handContainer.children[i] !== cardElement) {
                handContainer.insertBefore(cardElement, handContainer.children[i] || null);
            }
        });
        this._handIds = handIds;
        this.layoutHand();
        // They fly from the deck to their own place, so the places have to be known first
        const deck = dealt.length ? document.getElementById('deck-stack').getBoundingClientRect() : null;
        dealt.forEach(({ cardElement, wait }) => Fx.enter(cardElement, 'draw', wait, { from: deck }));
        if (this.prompt) this.applyPromptMarks();
    }

    /**
     * Spread the hand into a fan that fits its corner: overlap grows with the number of cards
     */
    layoutHand(hand = document.getElementById('player-hand')) {
        const cards = [...hand.querySelectorAll('.card')];
        const n = cards.length;
        if (n === 0) return;
        const width = cards[0].offsetWidth;
        // On a phone the hand is a flat strip, overlapping only when it has to
        const flat = this.isPhone();
        const room = Math.max(0, hand.clientWidth - width * (flat ? 1 : 1.45)); // a fan's last card tilts outward
        const step = n > 1 ? Math.min(flat ? width + 6 : width * 0.6, room / (n - 1)) : 0;
        const spread = flat ? 0 : Math.min(36, 7 * (n - 1)); // total angle across the fan, in degrees
        cards.forEach((card, i) => {
            const t = n > 1 ? i / (n - 1) - 0.5 : 0; // -0.5 (left) to 0.5 (right)
            card.style.setProperty('--fan-x', `${(i * step).toFixed(1)}px`);
            card.style.setProperty('--fan-rot', `${(t * spread).toFixed(1)}deg`);
            card.style.setProperty('--fan-y', `${(flat ? 0 : t * t * width * 0.5).toFixed(1)}px`);
            card.style.setProperty('--fan-z', String(i + 1));
        });
    }

    /**
     * Update the board display
     */
    updateBoard() {
        const before = this.snapshotBoard();

        // Update player monster spaces
        for (let i = 0; i < this.game.player.monsterSpaces.length; i++) {
            const space = document.getElementById(`player-monster-${i}`);
            const card = this.game.player.monsterSpaces[i].card;
            if (card) {
                const cardElement = card.getElement();
                
                this.decorateFusion(cardElement, card);

                // Highlight monsters that can attack in battle phase
                if (this.game.currentPhase === PHASES.BATTLE && 
                    this.game.currentPlayer === this.game.player &&
                    card.canAttack() &&
                    this.game.isAttackAllowedThisTurn(this.game.player)) {
                    cardElement.classList.add('can-attack');
                }
                
                // Mark visually if this monster already attacked this turn
                if (card.attackedThisTurn) {
                    cardElement.classList.add('attacked');
                } else {
                    cardElement.classList.remove('attacked');
                }
                
                this.showInSpace(space, cardElement);
            } else {
                this.showInSpace(space, null);
            }
        }
        
        // Update player trap spaces
        for (let i = 0; i < this.game.player.trapSpaces.length; i++) {
            const space = document.getElementById(`player-trap-${i}`);
            const card = this.game.player.trapSpaces[i].card;
            if (card) {
                // Traps are set face-down; render a face-up copy so the owner can see their own trap
                const view = card.clone();
                view.flipFaceUp();
                const cardElement = view.getElement();
                cardElement.classList.add('set-face-down');

                // Apply trap-specific classes based on active flag
                if (card.active) {
                    cardElement.classList.add('trap-active');
                    cardElement.classList.remove('trap-disabled');
                } else {
                    cardElement.classList.add('trap-disabled');
                    cardElement.classList.remove('trap-active');
                }

                this.showInSpace(space, cardElement);
            } else {
                this.renderHeldTrap(space);
            }
        }
        
        // Update bot monster spaces
        for (let i = 0; i < this.game.bot.monsterSpaces.length; i++) {
            const space = document.getElementById(`bot-monster-${i}`);
            const card = this.game.bot.monsterSpaces[i].card;
            if (card) {
                // Always face-down for bot unless it's a monster
                if (isMonsterCard(card)) {
                    card.flipFaceUp();
                }
                const cardElement = card.getElement();
                this.decorateFusion(cardElement, card);
                    // Visual attacked state for bot monsters as well
                    if (card.attackedThisTurn) {
                        cardElement.classList.add('attacked');
                    }
                this.showInSpace(space, cardElement);
            } else {
                this.showInSpace(space, null);
            }
        }
        
        // Update bot trap spaces
        for (let i = 0; i < this.game.bot.trapSpaces.length; i++) {
            const space = document.getElementById(`bot-trap-${i}`);
            const card = this.game.bot.trapSpaces[i].card;
            if (card) {
                // Bot traps remain face-down for player; only whether they are armed is shown
                const cardElement = card.getElement();
                if (!card.faceUp) {
                    cardElement.classList.add('face-down');
                    cardElement.classList.toggle('armed', !!card.active);
                    const label = document.createElement('div');
                    label.classList.add('trap-face-label');
                    label.textContent = card.active ? 'Armed' : 'Set';
                    cardElement.appendChild(label);
                }
                this.showInSpace(space, cardElement);
            } else {
                this.renderHeldTrap(space);
            }
        }
        
        this.updateField();
        this.animateBoardChanges(before);
        this.hideZoomIfDetached();

        // Highlight spaces based on current phase
        this.highlightSpacesForCurrentPhase();
    }

    /**
     * Put a card's element in a board slot, or empty the slot. The element already there stays when it
     * shows the same card with the same face, and only takes on the new one's classes: putting every card
     * in anew on each update made the browser paint the whole board again, which is hard on a phone.
     * @param {HTMLElement} space
     * @param {HTMLElement|null} fresh - a newly made element, see Card.getElement
     */
    showInSpace(space, fresh) {
        const shown = space.firstElementChild;
        const same = fresh && shown && space.childNodes.length === 1 && shown.dataset.cardId === fresh.dataset.cardId &&
            shown.innerHTML === fresh.innerHTML && shown.style.backgroundImage === fresh.style.backgroundImage;
        if (!same) {
            space.replaceChildren(...(fresh ? [fresh] : []));
            // A monster's clicks go to its slot
            if (fresh && space.classList.contains('monster-space')) {
                fresh.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    space.click();
                });
            }
            return;
        }
        const effects = [...shown.classList].filter(name => name.startsWith('fx-')); // still playing (js/fx.js)
        const classes = [fresh.className, ...effects].join(' ');
        if (shown.className !== classes) shown.className = classes;
    }

    /**
     * The ground on each side takes after the monsters on it (js/field.js)
     */
    updateField() {
        const still = this._redrawing;
        Field.update(document.querySelector('.player-area-human'), this.game.player.monsterSpaces.map(s => s.card), still);
        Field.update(document.querySelector('.bot-area'), this.game.bot.monsterSpaces.map(s => s.card), still);
    }

    /**
     * Fusions owe one monster card of upkeep each End phase; say so on the card
     */
    decorateFusion(cardElement, card) {
        if (!card.isFusion) return;
        const badge = document.createElement('span');
        badge.className = 'upkeep-badge';
        badge.textContent = 'UPKEEP 1';
        cardElement.appendChild(badge);
    }

    /**
     * Record which card each board slot shows, and where the slot is, before a re-render
     */
    snapshotBoard() {
        const snap = new Map();
        document.querySelectorAll('.board-panel .monster-space, .board-panel .trap-space').forEach(space => {
            const el = space.querySelector('.card');
            let rect = space.getBoundingClientRect();
            if (el && el.classList.contains('fx-lifted')) {
                // An attacker that is away from its slot: if it breaks, it breaks where it is
                const slot = Fx.center(rect), card = Fx.center(el.getBoundingClientRect());
                rect = { left: rect.left + card.x - slot.x, top: rect.top + card.y - slot.y, width: rect.width, height: rect.height };
            }
            snap.set(space.id, { cardId: el ? el.dataset.cardId : null, el, rect });
        });
        return snap;
    }

    /**
     * Where a card that is now on the board came from: its place in the hand, or the other side's hand.
     * A fusion undone puts a card back that was in nobody's hand
     * @returns {DOMRect|null}
     */
    whereItWas(card, space) {
        if (!card) return null;
        const own = this._leftHand.get(card.id);
        if (own) return own;
        if (!space.closest('.bot-area')) return null;
        const last = document.getElementById('bot-hand-fan').lastElementChild;
        return last ? last.getBoundingClientRect() : null;
    }

    /**
     * Ask for a card's next exit from the board to use a specific animation
     * @param {string} cardId
     * @param {'destroy'|'reveal'} kind
     */
    fxHint(cardId, kind) {
        this._fxHints.set(cardId, kind);
    }

    /**
     * Animate cards that arrived in or left a slot since the snapshot
     */
    animateBoardChanges(before) {
        const now = new Map();
        [this.game.player, this.game.bot].forEach(p => {
            [...p.monsterSpaces, ...p.trapSpaces].forEach(s => { if (s.card) now.set(s.card.id, s.card); });
        });
        if (this._redrawing) {
            this._boardCards = now;
            return;
        }

        const sounds = new Map(); // one of each per render, however many slots changed
        before.forEach((old, spaceId) => {
            const space = document.getElementById(spaceId);
            const el = space.querySelector('.card');
            const newId = el ? el.dataset.cardId : null;
            if (old.cardId === newId) return;
            const slotClass = space.classList.contains('trap-space') ? 'trap-space' : 'monster-space';

            if (old.cardId && old.el) {
                const kind = this._fxHints.get(old.cardId) || 'leave';
                this._fxHints.delete(old.cardId);
                let ghostEl = old.el;
                const card = this._boardCards.get(old.cardId);
                if (kind === 'reveal' && card) {
                    // Show the trap's face as it springs, even if it was face-down
                    const view = card.clone();
                    view.flipFaceUp();
                    view.active = true;
                    ghostEl = view.getElement();
                }
                Fx.ghost(ghostEl, old.rect, slotClass, kind, Fx.turned(space));
                if (kind === 'destroy') sounds.set('destroy', { wait: 0, weight: card ? calculateMonsterStrength(card) : undefined });
            }
            if (el) {
                const card = now.get(newId);
                const weight = card && slotClass === 'monster-space' ? calculateMonsterStrength(card) : undefined;
                if (card && card.isFusion) {
                    // The one that was in the slot is pulled out of it, the other comes from the hand
                    const parts = card.fusionCards.map(part => {
                        const face = part.clone();
                        face.flipFaceUp();
                        return { el: face.getElement(), from: part.id === old.cardId ? null : this.whereItWas(part, space) };
                    });
                    Fx.fuse(el, parts.sort((a, b) => (a.from ? 1 : 0) - (b.from ? 1 : 0)), slotClass);
                    sounds.set('fusion', { wait: Fx.MEET_MS });
                } else {
                    Fx.enter(el, 'place', 0, { from: this.whereItWas(card, space), weight });
                    // A card that is put down sounds as it lands
                    sounds.set(slotClass === 'trap-space' ? 'trap-set' : 'place', { wait: Fx.landsAfter('place'), weight });
                }
            }
        });
        sounds.forEach(({ wait, weight }, name) => Sfx.play(name, wait, { weight }));
        this._leftHand.clear();
        this._boardCards = now;
    }

    /**
     * Highlight board spaces based on the current phase
     */
    highlightSpacesForCurrentPhase() {
        document.querySelectorAll('.monster-space, .trap-space').forEach(space => {
            space.classList.remove('highlight', 'phase-highlight');
        });
        const g = this.game;

        if (g.currentPlayer === g.player && g.currentPhase === PHASES.SETUP) {
            // Highlight empty player spaces for card placement
            g.player.monsterSpaces.forEach((space, i) => {
                if (!space.card) document.getElementById(`player-monster-${i}`).classList.add('phase-highlight');
            });
            g.player.trapSpaces.forEach((space, i) => {
                if (!space.card) document.getElementById(`player-trap-${i}`).classList.add('phase-highlight');
            });
        } else if (g.currentPlayer === g.player && g.currentPhase === PHASES.BATTLE && g.isAttackAllowedThisTurn(g.player)) {
            // Highlight monsters that can still attack
            g.player.monsterSpaces.forEach((space, i) => {
                if (space.card && space.card.canAttack()) {
                    document.getElementById(`player-monster-${i}`).classList.add('phase-highlight');
                }
            });
        }
        this.applyAttackSelectionHighlights();
        if (this.prompt) this.applyPromptMarks();
    }

    /**
     * Whether the player is choosing an attacker or target right now
     */
    isPickingAttack() {
        const g = this.game;
        return g.currentPlayer === g.player && g.currentPhase === PHASES.BATTLE &&
            !g.gameOver && !g.attackInProgress && !g.battleEnded && this.selectedSpace !== null;
    }

    /**
     * Whether the selected attacker can only hit the bot directly (the bot has no monsters)
     */
    isDirectOnly() {
        const valid = this.game.board.getValidAttackTargets(this.game.player, this.game.bot);
        return valid.length === 1 && valid[0] === null;
    }

    /**
     * Re-apply the selected attacker, its valid targets and the target under the pointer
     */
    applyAttackSelectionHighlights() {
        document.querySelectorAll('.monster-space.targeted').forEach(el => el.classList.remove('targeted'));
        document.querySelector('.bot-area')?.classList.remove('direct-target');
        if (this._previewArrow) {
            this._previewArrow.remove();
            this._previewArrow = null;
        }

        if (this.isPickingAttack()) {
            document.getElementById(`player-monster-${this.selectedSpace}`)?.classList.add('highlight');
            if (this.isDirectOnly()) {
                document.querySelector('.bot-area')?.classList.add('direct-target');
            } else {
                this.game.board.getValidAttackTargets(this.game.player, this.game.bot).forEach(index => {
                    if (index !== null) document.getElementById(`bot-monster-${index}`)?.classList.add('highlight');
                });
            }
            if (this.attackTarget) {
                if (this.attackTarget.index !== null) {
                    document.getElementById(`bot-monster-${this.attackTarget.index}`)?.classList.add('targeted');
                }
                const { from, to } = this.attackEls(this.selectedSpace, this.game.player, this.attackTarget.index, this.game.bot);
                this._previewArrow = Fx.arrow(from, to, 'you', { dashed: true });
            }
        } else {
            this.hideAttackPreview();
        }
        this.makeSpacesFocusable();
    }

    /**
     * Spaces you can act on right now take keyboard focus and announce what they hold
     */
    makeSpacesFocusable() {
        const direct = this.isPickingAttack() && this.isDirectOnly();
        document.querySelectorAll('.board-panel .monster-space, .board-panel .trap-space').forEach(space => {
            const active = space.classList.contains('pickable') ||
                (!this.prompt && (space.classList.contains('highlight') || space.classList.contains('phase-highlight') ||
                    (direct && space.id.startsWith('bot-monster'))));
            if (active) {
                space.tabIndex = 0;
                space.setAttribute('role', 'button');
                space.setAttribute('aria-label', this.describeSpace(space));
            } else {
                space.removeAttribute('tabindex');
                space.removeAttribute('role');
                space.removeAttribute('aria-label');
            }
        });
    }

    /**
     * "Your monster space 2: 4♦" (only used for spaces whose contents are public)
     */
    describeSpace(space) {
        const [owner, type, index] = space.id.split('-');
        const player = owner === 'player' ? this.game.player : this.game.bot;
        const card = (type === 'monster' ? player.monsterSpaces : player.trapSpaces)[Number(index)].card;
        const whose = owner === 'player' ? 'Your' : `${player.name}'s`;
        return `${whose} ${type} space ${Number(index) + 1}: ${card ? describeCard(card) : 'empty'}`;
    }

    /**
     * The attacker's slot and what it is aiming at (a slot, or the defender's side for a direct attack)
     */
    attackEls(attackerIndex, attacker, defenderIndex, defender) {
        const prefix = p => (p === this.game.player ? 'player' : 'bot');
        const from = document.getElementById(`${prefix(attacker)}-monster-${attackerIndex}`);
        const to = defenderIndex === null
            ? document.querySelector(defender === this.game.player ? '.player-area-human' : '.bot-area')
            : document.getElementById(`${prefix(defender)}-monster-${defenderIndex}`);
        return { from, to };
    }

    /**
     * Whether to call a player "you". Two people sharing a screen both read it, so they go by name.
     */
    isYou(player) {
        return !this.game.twoPlayer && player === this.game.player;
    }

    /**
     * "Your turn" or "Bot's turn"
     */
    turnLabel(player) {
        return this.isYou(player) ? 'Your turn' : `${player.name}'s turn`;
    }

    /**
     * "Your 4♦" or "Bot's 4♦"
     */
    ownerLabel(player, card, capitalize = false) {
        if (this.isYou(player)) return `${capitalize ? 'Your' : 'your'} ${describeCard(card)}`;
        return `${player.name}'s ${describeCard(card)}`;
    }

    /**
     * Update the deck, discard and Joker piles
     */
    updateDeckAndDiscard() {
        const { deck } = this.game.player;

        // Deck: card backs stacked thicker or thinner with the count
        const deckCount = deck.getDeckCount();
        document.getElementById('deck-count').textContent = deckCount;
        document.getElementById('deck').setAttribute('aria-label', `Deck, ${deckCount} card${deckCount === 1 ? '' : 's'}: view contents`);
        const deckStack = document.getElementById('deck-stack');
        const backs = [];
        const layers = deckCount === 0 ? 0 : Math.min(6, 1 + Math.floor(deckCount / 10));
        if (layers === 0) backs.push(this.pileSlot());
        for (let i = layers - 1; i >= 0; i--) {
            const layer = document.createElement('span');
            layer.className = i === 0 ? 'pile-layer top' : 'pile-layer';
            layer.style.left = `${i * 2}px`;
            layer.style.top = `${i * 2}px`;
            backs.push(layer);
        }
        this.fillPile(deckStack, backs);

        // Discard: the last three cards face up, slightly fanned
        const pile = deck.discardPile;
        document.getElementById('discard-count').textContent = pile.length;
        document.getElementById('discard-pile').setAttribute('aria-label', `Discard pile, ${pile.length} card${pile.length === 1 ? '' : 's'}: view contents`);
        const discardStack = document.getElementById('discard-stack');
        const recent = pile.slice(-3);
        const angles = [-8, -2, 5].slice(3 - recent.length);
        const faces = recent.map((card, i) => {
            const view = card.clone();
            view.flipFaceUp();
            const el = view.getElement(true);
            el.style.left = `calc(var(--card-width) * ${(i * 0.2).toFixed(2)})`;
            el.style.top = `${(recent.length - 1 - i) * 3}px`;
            el.style.transform = `rotate(${angles[i]}deg)`;
            return el;
        });
        this.fillPile(discardStack, faces.length ? faces : [this.pileSlot()]);

        // Jokers: played ones face up in front, the rest as empty outlines. Decks of your own hold none
        document.getElementById('joker-pile').hidden = this.game.ownDecks;
        const total = GAME_SETTINGS.JOKER_COUNT;
        const used = Math.min(total, this.game.jokersPlayed || 0);
        document.getElementById('joker-count').textContent = `${used} / ${total}`;
        document.getElementById('joker-pile').setAttribute('aria-label', `Jokers played: ${used} of ${total}`);
        const jokerStack = document.getElementById('joker-stack');
        const jokers = [];
        for (let i = total - 1; i >= 0; i--) {
            let el;
            if (i < used) {
                const joker = new Card(CARD_SUITS.JOKER, CARD_VALUES.JOKER);
                joker.flipFaceUp();
                el = joker.getElement(true);
            } else {
                el = this.pileSlot('★');
            }
            el.style.left = `calc(var(--card-width) * ${(i * 0.28).toFixed(2)})`;
            el.style.top = i === 0 ? '8px' : '0px';
            el.style.transform = `rotate(${i === 0 ? -4 : 6}deg)`;
            jokers.push(el);
        }
        this.fillPile(jokerStack, jokers);
    }

    /**
     * Show these elements in a pile, unless it shows the same already (see showInSpace)
     */
    fillPile(stack, elements) {
        const next = document.createElement('div');
        next.append(...elements);
        if (next.innerHTML !== stack.innerHTML) stack.replaceChildren(...elements);
    }

    /**
     * An empty card outline for a pile
     */
    pileSlot(symbol = '') {
        const slot = document.createElement('span');
        slot.className = 'pile-slot';
        slot.textContent = symbol;
        return slot;
    }

    /**
     * Update turn and phase indicators
     */
    updateTurnAndPhase() {
        const isPlayerTurn = this.game.currentPlayer === this.game.player;
        const phase = this.game.currentPhase;

        // A new phase drops any half-made attack selection from the last one
        const phaseKey = `${this.game.turnCounter}-${phase}`;
        const previousKey = this._phaseKey;
        const phaseChanged = phaseKey !== previousKey;
        if (phaseChanged) {
            this._phaseKey = phaseKey;
            if (phase !== PHASES.SETUP) this.selectedCard = null;
            this.attackTarget = null;
            if (phase === PHASES.BATTLE) this.selectedSpace = null;
        }

        const turnIndicator = document.getElementById('turn-indicator');
        if (turnIndicator) turnIndicator.textContent = `Turn ${this.game.turnCounter}`;

        const phaseIndicator = document.getElementById('phase-indicator');
        if (phaseIndicator) {
            phaseIndicator.textContent = this.game.gameOver ? 'Duel over' : this.turnLabel(this.game.currentPlayer);
            phaseIndicator.classList.toggle('bot-turn', !isPlayerTurn);
        }

        const steps = document.getElementById('phase-steps');
        if (steps) {
            steps.classList.toggle('bot-turn', !isPlayerTurn);
            const skipBattle = !this.game.gameOver && this.game.willSkipBattle(this.game.currentPlayer);
            steps.querySelectorAll('li').forEach(li => {
                if (li.dataset.phase === PHASES.BATTLE) {
                    li.classList.toggle('skipped', skipBattle);
                    li.title = skipBattle ? 'Skipped this turn' : '';
                }
                if (li.dataset.phase === phase) {
                    li.setAttribute('aria-current', 'step');
                    if (phaseChanged) Fx.pulse(li, isPlayerTurn ? 'you' : 'bot');
                } else {
                    li.removeAttribute('aria-current');
                }
            });
        }

        // Each new turn opens with a banner and its own section of the battle log
        const turnChanged = !previousKey || previousKey.split('-')[0] !== String(this.game.turnCounter);
        if (turnChanged && !this.game.gameOver) Sfx.play('turn');
        else if (phaseChanged && !this.game.gameOver) Sfx.play('phase');
        if (phaseChanged && phase !== PHASES.SETUP && this._mineShown) this.showMine(false); // Setup is over: cards down
        if (turnChanged && !this.game.gameOver) {
            Fx.announce({
                text: this.turnLabel(this.game.currentPlayer),
                tone: isPlayerTurn ? 'you' : 'bot',
                duration: 1100
            });
        }
        this.ensureLogTurn();

        // Update end phase button
        const endPhaseBtn = document.getElementById('end-phase-btn');
        const endPhaseLabel = document.getElementById('end-phase-label');

        if (isPlayerTurn && !this.game.gameOver) {
            endPhaseBtn.disabled = false;
            const endsTurn = phase === PHASES.END || (phase === PHASES.SETUP && this.game.willSkipBattle(this.game.player));
            endPhaseLabel.textContent = endsTurn ? 'End turn'
                : phase === PHASES.SETUP && this.isPhone() ? 'Go to Battle' : `End ${phase}`;
        } else {
            endPhaseBtn.disabled = true;
            endPhaseLabel.textContent = this.game.gameOver ? 'Game over' : `${this.game.bot.name}'s turn`;
        }

        const concedeBtn = document.getElementById('concede-btn');
        if (concedeBtn) concedeBtn.disabled = this.game.gameOver;
        // Update board background/area classes based on current player and phase
        try {
            const boardEl = document.querySelector('.game-board');
            if (boardEl) {
                // Remove any existing phase-player/bot classes
                boardEl.classList.remove(
                    'phase-player-SETUP','phase-player-BATTLE','phase-player-END',
                    'phase-bot-SETUP','phase-bot-BATTLE','phase-bot-END'
                );
                const owner = this.game.currentPlayer === this.game.player ? 'player' : 'bot';
                boardEl.classList.add(`phase-${owner}-${this.game.currentPhase}`);
            }

            // Add subtle accent to the active player's stats card
            const playerStats = document.querySelector('.player-stats');
            const botStats = document.querySelector('.bot-stats');
            if (playerStats) playerStats.classList.toggle('phase-active', isPlayerTurn);
            if (botStats) botStats.classList.toggle('phase-active', !isPlayerTurn);
        } catch (e) { /* non-fatal UI update failure */ }
    }

    /**
     * Update the bot's face-down fan
     */
    updateHandCounts() {
        this.renderBotHand();
    }

    /**
     * A breathing arrow from the attacker to the monster a Jack sends the attack to
     */
    showRedirectTarget(attacker, attackerIndex, targetPlayer, targetIndex) {
        this.clearRedirectTarget();
        const { from, to } = this.attackEls(attackerIndex, attacker, targetIndex, targetPlayer);
        this._redirectArrow = Fx.curvedArrow(from, to, 'redirect', { breathing: true });
        if (to) to.classList.add('redirect-target');
    }

    clearRedirectTarget() {
        Fx.removeArrow(this._redirectArrow);
        this._redirectArrow = null;
        document.querySelectorAll('.redirect-target').forEach(el => el.classList.remove('redirect-target'));
    }

    /**
     * Play a sound for something the game did (see SFX_EVENTS)
     * @param {string} name
     */
    playSound(name) {
        Sfx.play(name);
    }

    /**
     * Keep a sprung trap face up in its (now empty) slot while the players answer it. It replaces
     * the traps shown before it (the ones it answers) in the same render, so its slot never
     * flashes empty and isn't mistaken for a newly set trap.
     * @param {Player} owner
     * @param {number} index - its trap space
     * @param {Card} card
     */
    holdTrap(owner, index, card) {
        this._heldTraps.clear();
        if (index < 0) return;
        this._heldTraps.set(`${owner === this.game.player ? 'player' : 'bot'}-trap-${index}`, card);
    }

    /**
     * The sprung traps shown in their slots leave the field
     */
    releaseTraps() {
        if (this._heldTraps.size === 0) return;
        this._heldTraps.clear();
        this.updateBoard();
    }

    renderHeldTrap(space) {
        const card = this._heldTraps.get(space.id);
        if (!card) return this.showInSpace(space, null);
        const view = card.clone();
        view.flipFaceUp();
        view.active = true; // the card itself was disarmed when it was discarded
        const el = view.getElement();
        el.classList.add('trap-sprung');
        const badge = el.querySelector('.trap-status-badge');
        if (badge) badge.textContent = 'Sprung';
        this.showInSpace(space, el);
    }

    /**
     * Lift the hand card whose resting spot in the fan is under the pointer. Later cards lie on top.
     * Above the fan the lifted card keeps the hover, so its zoomed copy can be clicked.
     * @param {number|null} x
     * @param {number|null} y
     */
    hoverHandCard(x, y) {
        const hand = document.getElementById('player-hand');
        const cards = [...hand.querySelectorAll('.card')];
        const current = hand.querySelector('.card.hovered');
        let next = null;
        if (x !== null) {
            const box = hand.getBoundingClientRect();
            const turned = Fx.turned(hand);
            const px = turned ? box.left + box.right - x : x;
            const py = turned ? box.top + box.bottom - y : y;
            // Resting spots, ignoring the fan's slight tilt (see .player-hand .card for the offsets)
            for (let i = cards.length - 1; i >= 0 && !next; i--) {
                const card = cards[i];
                const left = box.left + (parseFloat(card.style.getPropertyValue('--fan-x')) || 0);
                const bottom = box.bottom + card.offsetHeight * 0.16 + (parseFloat(card.style.getPropertyValue('--fan-y')) || 0);
                if (px >= left && px <= left + card.offsetWidth && py >= bottom - card.offsetHeight && py <= bottom) next = card;
            }
            if (!next && current) {
                const r = current.getBoundingClientRect();
                if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) next = current;
            }
        }
        if (next === current) return;
        if (current) current.classList.remove('hovered');
        if (next) next.classList.add('hovered');
    }

    /**
     * God mode: show the bot's hand card under the pointer, face up, beside the fan
     * @param {HTMLElement|null} back - a card back in the bot's fan
     */
    peekBotCard(back) {
        const card = back && this.game.godMode ? this.game.bot.hand[Number(back.dataset.index)] : null;
        if (!card) {
            if (this._zoomSource && this._zoomSource.closest('#bot-hand-fan')) this.cancelZoom();
            return;
        }
        if (this._zoomSource === back) return;
        const face = card.clone();
        face.flipFaceUp();
        this.cancelZoom();
        this._zoomSource = back;
        this.showZoom(back, face.getElement());
    }

    /**
     * The bot's hand as card backs hanging from the top-right corner
     */
    renderBotHand() {
        const fan = document.getElementById('bot-hand-fan');
        const n = this.game.bot.hand.length;
        document.getElementById('bot-hand-count').textContent = String(n);
        if (this.isTabletop()) {
            // The other person's own hand, facing them: face down (css) until they look
            fan.replaceChildren(...this.game.bot.hand.map(card => card.getElement(true)));
            this.layoutHand(fan);
            return;
        }
        if (fan.children.length !== n) {
            fan.innerHTML = '';
            for (let i = 0; i < n; i++) {
                const back = document.createElement('div');
                back.className = 'card face-down';
                back.dataset.index = String(i);
                fan.appendChild(back);
            }
        }
        const cards = [...fan.children];
        if (n === 0) return;
        const width = cards[0].offsetWidth;
        const room = Math.max(0, fan.clientWidth - width);
        const step = n > 1 ? Math.min(width * 0.5, room / (n - 1)) : 0;
        const spread = Math.min(32, 6 * (n - 1));
        cards.forEach((card, i) => {
            const t = n > 1 ? i / (n - 1) - 0.5 : 0; // first card hangs at the far right
            card.style.setProperty('--fan-x', `${(i * step).toFixed(1)}px`);
            card.style.setProperty('--fan-rot', `${(t * spread).toFixed(1)}deg`);
            card.style.setProperty('--fan-y', `${(-t * t * width * 0.4).toFixed(1)}px`);
        });
    }

    /**
     * Short description of what a card does, for labels and the inspector
     * @param {Card} card
     * @returns {string}
     */
    describeCardRole(card) {
        if (card.isFusion) return `fusion, strength ${getCardPower(card)}`;
        switch (getCardType(card.value)) {
            case CARD_TYPES.MONSTER_NORMAL: return `monster, strength ${getCardPower(card)}`;
            case CARD_TYPES.MONSTER_BIG: return `big monster, needs ${getRequiredSacrificeValue(card)} in sacrifices`;
            case CARD_TYPES.TRAP: return `trap: ${getTrapName(card.value)}`;
            default: return 'Joker: resets the board and both hands';
        }
    }

    /**
     * Update the hint line, the upkeep sub-label on the End button and the crest sub-label
     */
    updateSidePanels() {
        const g = this.game;
        document.getElementById('hint-line').textContent = this.hintText();

        const fusions = g.board.countActiveFusions(g.player);
        const upkeep = Math.max(0, fusions - g.freeUpkeep(g.player));
        const sub = document.getElementById('end-phase-sub');
        sub.hidden = !(upkeep > 0 && g.currentPlayer === g.player && !g.gameOver &&
            (g.currentPhase === PHASES.BATTLE || g.currentPhase === PHASES.END));
        sub.textContent = `Upkeep: ${upkeep} card${upkeep === 1 ? '' : 's'}`;
        document.getElementById('player-sub').textContent = upkeep > 0 ? `Fusion upkeep ${upkeep}` : '';
        const held = g.bot.hand.length;
        document.getElementById('undo-btn').disabled = !g.canUndo();
        const mine = g.player.hand.length;
        document.getElementById('show-hand').textContent = `${this._mineShown ? 'Hide' : 'Show'} hand (${mine})`;
        document.getElementById('peek-hand').textContent = `Hold to peek at hand (${held})`;
        document.getElementById('bot-sub').textContent = this.isTabletop()
            ? (g.currentPlayer === g.player ? this.turnLabel(g.player) : `Waiting for ${g.player.name}`)
            : g.twoPlayer ? `${held} card${held === 1 ? '' : 's'} in hand`
            : g.match.note || `${BOT_LEVELS[g.botLevel].label} difficulty`;
        this.updateTrinkets();
    }

    /**
     * The trinkets beside each side's name. An enemy's are always there: they open its cards too
     */
    updateTrinkets() {
        const { player, bot, ownDecks } = this.game;
        [[player, 'player'], [bot, 'bot']].forEach(([p, prefix]) => {
            const strip = document.getElementById(`${prefix}-trinkets`);
            strip.hidden = !ownDecks || (p === player && p.trinkets.length === 0);
            Kit.renderStrip(strip, p);
            const names = p.trinkets.map(id => TRINKETS[id].name).join(', ') || 'none';
            strip.setAttribute('aria-label', p === player ? `Your trinkets: ${names}` : `${p.name}'s trinkets: ${names}. View its cards`);
        });
    }

    /**
     * A trinket just did something: its icon jumps and says its name
     * @param {Player} player
     * @param {string} id - key of TRINKETS
     */
    showTrinket(player, id) {
        const icon = document.querySelector(`#${player === this.game.player ? 'player' : 'bot'}-trinkets [data-trinket="${id}"]`);
        if (!icon) return;
        Fx.impact(icon, 'react');
        Fx.floatText(icon, TRINKETS[id].name, 'react');
    }

    /**
     * One line telling the player what they can do right now
     */
    hintText() {
        const g = this.game;
        const bot = g.bot.name;
        if (g.gameOver) return 'The duel is over. Read the battle log or start a new game.';
        if (g.currentPlayer !== g.player) return `${bot}'s turn. You may be asked to answer an attack with a trap.`;

        switch (g.currentPhase) {
            case PHASES.SETUP: {
                if (this.isHiding()) return 'Show your hand to play a card, or end the phase.';
                if (this.selectedCard && this.isTabletop()) return 'Tap a glowing space, or the card again to place it.';
                if (this.selectedCard) {
                    return `${describeCard(this.selectedCard)}: ${this.describeCardRole(this.selectedCard)}. ${this.pressWords('Click')} a glowing space, or the card again to place it.`;
                }
                const setupHint = this.pressWords('Pick a card, then a glowing space. Click a monster on your field to fuse it.');
                if (this.isTabletop() && !g.isAttackAllowedThisTurn(g.player)) return 'No attacks this turn. Pick a card, then a glowing space.';
                if (this.isPhone() && !g.isAttackAllowedThisTurn(g.player)) return `No attacks this turn. ${setupHint}`;
                return g.isAttackAllowedThisTurn(g.player)
                    ? setupHint
                    : `No attacks on the first turn: your Battle phase is skipped. ${setupHint}`;
            }
            case PHASES.BATTLE: {
                if (g.battleEnded) return 'An Ace ended your Battle phase.';
                if (!g.isAttackAllowedThisTurn(g.player)) return 'The first player can\u2019t attack on turn 1.';
                if (g.attackInProgress) return 'Attacking\u2026';
                if (this.selectedSpace === null) {
                    return g.player.monsterSpaces.some(s => s.card && s.card.canAttack())
                        ? 'Pick a glowing monster to attack with.'
                        : 'No monsters can attack. End the Battle phase.';
                }
                if (this.isTouching()) {
                    return this.isDirectOnly()
                        ? `Tap ${bot}'s side to attack directly, or your monster to cancel.`
                        : `Tap a ${bot} monster to see the damage, then again to attack.`;
                }
                return this.isDirectOnly()
                    ? `Click ${bot}'s side to attack directly. Esc cancels.`
                    : `Hover a ${bot} monster to see the damage. Click it to attack. Esc cancels.`;
            }
            case PHASES.DRAW:
                return 'Drawing\u2026';
            default:
                return 'Ending your turn. Traps you set this turn arm now.';
        }
    }

    /**
     * Predict an attack's damage with the same rules as Board.handleAttack (traps not included)
     * @param {Card} attacker
     * @param {Card|null} target - Defending monster, or null for a direct attack
     * @returns {{damage: string, result: string, tone: string}}
     */
    predictAttack(attacker, target) {
        const botName = this.game.bot.name;
        const { damage, attackerDestroyed, defenderDestroyed } = weighAttack(attacker, target);
        if (!target) return { damage: `${botName} \u2212${damage}`, result: 'Direct hit', tone: 'good' };
        if (!attackerDestroyed) return { damage: `${botName} \u2212${damage}`, result: `${describeCard(target)} is destroyed`, tone: 'good' };
        if (!defenderDestroyed) return { damage: `You \u2212${damage}`, result: 'Your monster is destroyed', tone: 'bad' };
        return { damage: 'No damage', result: 'Both monsters are destroyed', tone: '' };
    }

    /**
     * Show the damage preview next to the target under the pointer (or the bot's side for a direct attack)
     */
    showAttackPreview() {
        const tip = document.getElementById('attack-preview');
        if (!this.isPickingAttack() || !this.attackTarget) {
            tip.hidden = true;
            return;
        }
        const g = this.game;
        const attacker = g.player.monsterSpaces[this.selectedSpace].card;
        const index = this.attackTarget.index;
        const target = index === null ? null : g.bot.monsterSpaces[index].card;
        const outcome = this.predictAttack(attacker, target);

        tip.className = `attack-preview ${outcome.tone}`;
        tip.innerHTML = '';
        const line = (cls, text) => {
            const el = document.createElement('div');
            el.className = cls;
            el.textContent = text;
            tip.appendChild(el);
            return el;
        };
        line('preview-kicker', 'If you attack');
        const matchup = line('preview-matchup', '');
        const mine = document.createElement('span');
        mine.className = 'you';
        mine.textContent = attacker.isFusion ? `Fusion ${getAttackStrength(attacker)}` : describeCard(attacker);
        matchup.append(mine, ` vs ${target ? describeCard(target) : `${g.bot.name} directly`}`);
        line('preview-damage', outcome.damage);
        line('preview-result', outcome.result);
        line('preview-action', this.pressWords(target
            ? (this.isTouching() ? 'Tap again to attack' : 'Click to attack')
            : `Click ${g.bot.name}'s side to attack`));
        tip.hidden = false;

        // On a phone, over the hint under your health, so every card on the board stays in view
        if (this.isPhone()) {
            const row = document.getElementById('hint-line').getBoundingClientRect();
            tip.style.left = '12px';
            tip.style.top = `${row.top}px`;
            return;
        }

        // Just outside the board on the target's side, level with it, so it never covers another card
        const anchor = target ? document.getElementById(`bot-monster-${index}`) : document.querySelector('.bot-area .monster-row');
        const r = anchor.getBoundingClientRect();
        const board = document.querySelector('.board-panel').getBoundingClientRect();
        const w = tip.offsetWidth;
        const h = tip.offsetHeight;
        const leftHalf = r.left + r.width / 2 < board.left + board.width / 2 && target !== null;
        let left = leftHalf ? board.left - 16 - w : board.right + 16;
        if (left < 8 || left + w > window.innerWidth - 8) left = r.right + 16; // no room beside the board (narrow windows)
        if (left + w > window.innerWidth - 8) left = r.left - 16 - w;
        const top = Math.min(Math.max(8, r.top + 12), window.innerHeight - h - 8);
        tip.style.left = `${Math.max(8, left)}px`;
        tip.style.top = `${top}px`;
    }

    hideAttackPreview() {
        const tip = document.getElementById('attack-preview');
        if (tip) tip.hidden = true;
    }

    /**
     * Pointer or focus moved on the board: update the damage preview, or zoom a face-up card
     * @param {Element|null} target
     */
    handleBoardPointer(target) {
        const space = target && target.closest ? target.closest('.monster-space, .trap-space') : null;

        if (this.isPickingAttack()) {
            this.cancelZoom();
            if (this.isTouching()) return; // taps choose the target, see handleBotMonsterSpaceClick
            if (this.isDirectOnly()) return; // the direct-attack preview stays up until you act
            const index = space && space.id.startsWith('bot-monster') && space.classList.contains('highlight')
                ? Number(space.dataset.index) : null;
            const current = this.attackTarget ? this.attackTarget.index : null;
            if (index === current) return;
            this.attackTarget = index === null ? null : { index };
            this.applyAttackSelectionHighlights();
            this.showAttackPreview();
            return;
        }

        // God mode: the bot's face-down traps show their face at once
        const back = space && this.game.godMode && space.id.startsWith('bot-trap') && space.querySelector('.card.face-down');
        if (back) {
            const trap = this.game.bot.trapSpaces[Number(space.dataset.index)].card;
            if (trap && this._zoomSource !== back) {
                const face = trap.clone();
                face.flipFaceUp();
                this.cancelZoom();
                this._zoomSource = back;
                this.showZoom(back, face.getElement());
            }
            return;
        }

        if (this.isTouching()) return this.cancelZoom();

        // Tabletop: a trap lying face down stays that way
        if (space && space.id.startsWith('player-trap') && this.isTabletop()) return this.cancelZoom();

        // A short pause over a face-up card shows it larger
        const card = space && space.querySelector('.card:not(.face-down)');
        if (card && (card.contains(target) || target === space)) this.scheduleZoom(card);
        else this.cancelZoom();
    }

    scheduleZoom(cardEl) {
        if (this._zoomSource === cardEl) return;
        this.cancelZoom();
        this._zoomSource = cardEl;
        this._zoomTimer = setTimeout(() => this.showZoom(cardEl), 450);
    }

    cancelZoom() {
        clearTimeout(this._zoomTimer);
        this._zoomSource = null;
        const zoom = document.getElementById('card-zoom');
        if (!zoom) return;
        zoom.hidden = true;
        zoom.innerHTML = '';
    }

    hideZoomIfDetached() {
        if (this._zoomSource && !document.body.contains(this._zoomSource)) this.cancelZoom();
    }

    /**
     * Show a large copy of a board card beside it
     * @param {HTMLElement} cardEl - the card to place the copy beside
     * @param {HTMLElement} [face] - what to show, if not a copy of cardEl (god mode's bot hand)
     */
    showZoom(cardEl, face = null) {
        if (!document.body.contains(cardEl) || document.querySelector('.dialog.visible, dialog[open]')) return;
        const zoom = document.getElementById('card-zoom');
        const copy = face || cardEl.cloneNode(true);
        copy.classList.remove('selected', 'can-attack', 'attacked', 'disabled');
        copy.removeAttribute('tabindex');
        zoom.innerHTML = '';
        zoom.appendChild(copy);
        zoom.hidden = false;

        const r = cardEl.getBoundingClientRect();
        const w = zoom.offsetWidth;
        const h = zoom.offsetHeight;
        let left = r.right + 18;
        if (left + w > window.innerWidth - 8) left = r.left - 18 - w;
        const top = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), window.innerHeight - h - 8);
        zoom.style.left = `${Math.max(8, left)}px`;
        zoom.style.top = `${top}px`;
        Fx.play(zoom, [{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'ease-out' });
    }

    /**
     * Redraw attack highlights, the preview and the hint after the selection changes
     */
    refreshAttackSelection() {
        this.highlightSpacesForCurrentPhase();
        this.showAttackPreview();
        this.updateSidePanels();
    }

    cancelAttackSelection() {
        this.selectedSpace = null;
        this.attackTarget = null;
        this.clearAttackHighlights();
        this.refreshAttackSelection();
    }

    /**
     * Launch the attack on the target under the pointer
     */
    confirmAttack() {
        if (!this.isPickingAttack() || !this.attackTarget) return;
        const attackerIndex = this.selectedSpace;
        const targetIndex = this.attackTarget.index;
        this.selectedSpace = null;
        this.attackTarget = null;
        this._tappedTarget = null;
        this.hideAttackPreview();
        // The game handles the bot's trap response and resolves the attack
        this.game.processAttack(attackerIndex, targetIndex);
        this.updateSidePanels();
    }

    /**
     * A click on the bot's side outside its monster spaces: launches a direct attack when that's the only option
     */
    handleBotAreaClick() {
        if (!this.isPickingAttack() || !this.isDirectOnly()) return;
        this.attackTarget = { index: null };
        this.confirmAttack();
    }

    /**
     * Open or close the battle log drawer
     * @param {boolean} [open] - omit to toggle
     */
    toggleLog(open) {
        const drawer = document.getElementById('game-log');
        const button = document.getElementById('log-btn');
        const show = open === undefined ? drawer.hidden : open;
        if (show === !drawer.hidden) return;
        const focusWasInside = drawer.contains(document.activeElement);
        drawer.hidden = !show;
        // The log covers the left side, where choices are asked: move the prompt to your corner meanwhile
        const panel = document.getElementById('prompt-panel');
        if (show) document.querySelector('.player-corner').prepend(panel);
        else document.querySelector('.hand-corner').prepend(panel);
        button.setAttribute('aria-expanded', String(show));
        if (show) {
            button.classList.remove('has-unread');
            document.getElementById('log-content').scrollTop = 0;
            Fx.play(drawer, [{ transform: 'translateX(-100%)' }, { transform: 'none' }],
                { duration: Fx.reducedMotion() ? 0 : 220, easing: 'ease-out' });
            document.getElementById('log-close').focus();
        } else if (focusWasInside) {
            button.focus();
        }
    }

    /**
     * Open or close the game menu
     * @param {boolean} [open] - omit to toggle
     */
    toggleMenu(open) {
        const menu = document.getElementById('game-menu');
        const button = document.getElementById('menu-btn');
        if (!menu || !button) return;
        const show = open === undefined ? menu.hidden : open;
        if (show === !menu.hidden) return;
        menu.hidden = !show;
        button.setAttribute('aria-expanded', String(show));
        if (show) menu.querySelector('button:not(:disabled)')?.focus();
    }

    /**
     * Esc closes the menu or log, or drops the current selection
     */
    handleEscape() {
        if (!document.getElementById('game-menu').hidden) {
            this.toggleMenu(false);
            document.getElementById('menu-btn').focus();
            return;
        }
        if (!document.getElementById('game-log').hidden) {
            this.toggleLog(false);
            return;
        }
        if (this.prompt) {
            if (this.prompt.cancel) this.prompt.cancel();
            return;
        }
        if (this.isPickingAttack()) {
            this.cancelAttackSelection();
            return;
        }
        if (this.selectedCard && this.game.currentPhase === PHASES.SETUP && !document.querySelector('.dialog.visible')) {
            this.selectedCard = null;
            this.updatePlayerHand();
            this.highlightSpacesForCurrentPhase();
            this.updateSidePanels();
        }
    }

    /**
     * Handle card selection in hand
     * @param {string} cardId - Selected card ID
     */
    handleCardSelection(cardId) {
        if (this.isHiding()) return this.showMine(true);
        if (this.prompt) {
            const card = this.game.player.hand.find(c => c.id === cardId);
            this.promptPick(card, { zone: 'hand', owner: this.game.player, index: null });
            return;
        }
        // Only allow selection during player's setup phase
        if (this.game.currentPhase !== PHASES.SETUP || this.game.currentPlayer !== this.game.player) {
            return;
        }
        
        const card = this.game.player.hand.find(c => c.id === cardId);
        if (!card) return;
        Sfx.play('select');
        
        // Check if card can be played
        if (!canPlayCard(card, this.game)) {
            this.addLogMessage('Cannot play this card');
            return;
        }
        
        // Special case for Joker - confirm and play immediately
        if (card.value === CARD_VALUES.JOKER) {
            this.promptJoker(card);
            return;
        }
        // If already selected and clicked again -> attempt to play
        if (this.selectedCard && this.selectedCard.id === card.id) {
            // Attempt to play based on card type
            const cardType = getCardType(card.value);
            console.log('Attempting to play card:', card.value, 'type:', cardType);
            console.log('Game methods:', {
                playMonsterCard: typeof this.game.playMonsterCard,
                playTrapCard: typeof this.game.playTrapCard,
                playBigMonster: typeof this.game.playBigMonster,
                playJoker: typeof this.game.playJoker
            });
            if (cardType === CARD_TYPES.MONSTER_NORMAL) {
                // Find first empty monster space
                for (let i = 0; i < this.game.player.monsterSpaces.length; i++) {
                    if (!this.game.player.monsterSpaces[i].card) {
                        const res = this.game.playMonsterCard(card, i);
                        if (res) {
                            this.selectedCard = null;
                            this.updatePlayerHand();
                            this.game.ui.updateGameState();
                        }
                        break;
                    }
                }
            } else if (cardType === CARD_TYPES.MONSTER_BIG) {
                // Open sacrifice dialog for the first empty monster space; if none are free, require a field-sacrifice
                let placed = false;
                for (let i = 0; i < this.game.player.monsterSpaces.length; i++) {
                    if (!this.game.player.monsterSpaces[i].card) {
                        this.showSacrificeDialog(card, i);
                        placed = true;
                        break;
                    }
                }
                if (!placed) {
                    // No free space: require at least one field sacrifice to free a space
                    this.showSacrificeDialog(card, null, null, true);
                }
            } else if (cardType === CARD_TYPES.TRAP) {
                // Place on first empty trap space
                for (let i = 0; i < this.game.player.trapSpaces.length; i++) {
                    if (!this.game.player.trapSpaces[i].card) {
                        const res = this.game.playTrapCard(card, i);
                        if (res) {
                            this.selectedCard = null;
                            this.updatePlayerHand();
                            this.game.ui.updateGameState();
                        }
                        break;
                    }
                }
            }
            return;
        }

        // Otherwise select the card (highlight)
        this.selectedCard = card;
        this.updatePlayerHand();
        this.updateSidePanels();
    }

    /**
     * Handle click on player's monster space
     * @param {number} spaceIndex - Space index
     */
    handlePlayerMonsterSpaceClick(spaceIndex) {
        if (this.prompt) {
            this.promptPick(this.game.player.monsterSpaces[spaceIndex].card, { zone: 'field', owner: this.game.player, index: spaceIndex });
            return;
        }
        // If it's not player's turn, do nothing
        if (this.game.currentPlayer !== this.game.player || this.game.gameOver) {
            return;
        }
        
        const space = this.game.player.monsterSpaces[spaceIndex];
        
        // Setup phase - place monster
        if (this.game.currentPhase === PHASES.SETUP) {
            if (this.selectedCard) {
                const cardType = getCardType(this.selectedCard.value);
                
                if (cardType === CARD_TYPES.MONSTER_NORMAL) {
                    // Normal monster - place directly if space empty
                    if (!space.card) {
                        const res = this.game.playMonsterCard(this.selectedCard, spaceIndex);
                        if (res) {
                            this.selectedCard = null;
                            this.updateGameState();
                        }
                    }
                } else if (cardType === CARD_TYPES.MONSTER_BIG) {
                    // Big monster - require sacrifice
                    if (!space.card) {
                        this.showSacrificeDialog(this.selectedCard, spaceIndex);
                    } else {
                        // No free space here; allow showing sacrifice dialog that forces at least one field sacrifice
                        this.showSacrificeDialog(this.selectedCard, null, null, true);
                    }
                }
            } else if (space.card) {
                // Check for potential fusion
                this.handlePotentialFusion(spaceIndex);
            }
        }
        // Battle phase - select attacker
        else if (this.game.currentPhase === PHASES.BATTLE) {
            if (this.game.attackInProgress || this.game.battleEnded) return;

            if (!this.game.isAttackAllowedThisTurn(this.game.player)) {
                this.addLogMessage('Cannot attack on the first turn');
                return;
            }
            
            if (!space.card || !space.card.canAttack()) {
                return;
            }

            // Clicking the selected attacker again deselects it
            if (this.selectedSpace === spaceIndex) {
                this.cancelAttackSelection();
                return;
            }

            this.selectedSpace = spaceIndex;
            this.attackTarget = null;
            this._tappedTarget = null;

            // With no monsters in the way, the only target is the bot itself: preview it straight away
            if (this.isDirectOnly()) this.attackTarget = { index: null };

            this.clearAttackHighlights();
            this.refreshAttackSelection();
        }
    }

    /**
     * Click on one of the bot's monster spaces while choosing a target: attack it
     * @param {number} spaceIndex - Space index
     */
    handleBotMonsterSpaceClick(spaceIndex) {
        if (this.prompt) {
            this.promptPick(this.game.bot.monsterSpaces[spaceIndex].card, { zone: 'field', owner: this.game.bot, index: spaceIndex });
            return;
        }
        if (!this.isPickingAttack()) return;
        if (this.isDirectOnly()) {
            this.attackTarget = { index: null };
        } else {
            if (!this.game.board.getValidAttackTargets(this.game.player, this.game.bot).includes(spaceIndex)) return;
            this.attackTarget = { index: spaceIndex };
            const tapped = `${this.selectedSpace}>${spaceIndex}`;
            if (this.isTouching() && this._tappedTarget !== tapped) {
                this._tappedTarget = tapped;
                this.applyAttackSelectionHighlights();
                this.showAttackPreview();
                return;
            }
        }
        this.confirmAttack();
    }

    /**
     * Handle direct attack on bot
     */
    handleBotDirectAttack() {
        if (this.game.currentPhase !== PHASES.BATTLE ||
            this.game.currentPlayer !== this.game.player ||
            this.selectedSpace === null) return;

        if (!this.game.board.getValidAttackTargets(this.game.player, this.game.bot).includes(null)) return;

        const attackerIndex = this.selectedSpace;
        this.selectedSpace = null;
        this.game.processAttack(attackerIndex, null);
    }

    /**
     * Highlight an attacker and its target while an attack resolves
     */
    showAttackHighlight(attackerIndex, attacker, defenderIndex, defender) {
        this._attackStart = Math.max(0, this._events.length - 1); // the attack itself was just logged
        this.markAttack(attackerIndex, attacker, defenderIndex, defender);

        // Banner so the attack reads at a glance
        const tone = attacker === this.game.player ? 'you' : 'bot';
        const attackingCard = attacker.monsterSpaces[attackerIndex].card;
        const targetCard = defenderIndex === null ? null : defender.monsterSpaces[defenderIndex].card;
        if (attackingCard) {
            Fx.announce({
                text: targetCard
                    ? `${this.ownerLabel(attacker, attackingCard, true)} attacks ${this.ownerLabel(defender, targetCard)}`
                    : `${this.ownerLabel(attacker, attackingCard, true)} attacks ${this.isYou(defender) ? 'you' : defender.name} directly`,
                tone,
                cards: targetCard ? [attackingCard, '→', targetCard] : [attackingCard],
                duration: 1400
            });
        }
    }

    /**
     * Mark the attacker and its target, with an arrow between them
     */
    markAttack(attackerIndex, attacker, defenderIndex, defender) {
        this.clearAttackHighlights();
        this._shownAttack = { attackerIndex, attacker, defenderIndex, defender };
        const { from, to } = this.attackEls(attackerIndex, attacker, defenderIndex, defender);
        from?.classList.add('attack-source');
        to?.classList.add(defenderIndex === null ? 'direct-attack-target' : 'attack-target');
        Fx.arrow(from, to, attacker === this.game.player ? 'you' : 'bot');
    }

    /**
     * Clear all attack target highlights
     */
    clearAttackHighlights() {
        this._shownAttack = null;
        document.querySelectorAll('.monster-space').forEach(element => {
            element.classList.remove('attack-target', 'attack-source', 'highlight', 'targeted');
        });
        document.querySelectorAll('.player-area').forEach(element => {
            element.classList.remove('direct-attack-target', 'highlight', 'direct-target');
        });
        this.hideAttackPreview();
        this._previewArrow = null;
        Fx.clearArrows();
    }

    /**
     * Handle click on player's trap space
     * @param {number} spaceIndex - Space index
     */
    handlePlayerTrapSpaceClick(spaceIndex) {
        if (this.prompt) {
            if (this.isHiding() && this.game.player.trapSpaces[spaceIndex].card) return this.showMine(true);
            this.promptPick(this.game.player.trapSpaces[spaceIndex].card, { zone: 'trap', owner: this.game.player, index: spaceIndex });
            return;
        }
        // If it's not player's turn or not setup phase, do nothing
        if (this.game.currentPlayer !== this.game.player || 
            this.game.currentPhase !== PHASES.SETUP) {
            return;
        }
        
        const space = this.game.player.trapSpaces[spaceIndex];
        
        // Place trap card if selected
        if (this.selectedCard) {
            const cardType = getCardType(this.selectedCard.value);
            
            if (cardType === CARD_TYPES.TRAP) {
                if (!space.card) {
                    const res = this.game.playTrapCard(this.selectedCard, spaceIndex);
                    if (res) {
                        this.selectedCard = null;
                        this.updatePlayerHand();
                        this.game.ui.updateGameState();
                    }
                }
            }
        }
    }

    // ------------------------------------------------------------------
    // Board prompts. Choices such as sacrifices, traps, upkeep and discards are
    // made by clicking cards on the board or in the hand while the whole field
    // stays visible. The prompt panel in your corner explains the choice, keeps
    // a running total and holds the buttons.
    // ------------------------------------------------------------------

    /**
     * Start a board prompt, replacing any current one
     * @param {Object} prompt
     * @param {string} prompt.kind - sacrifice | fusion | upkeep | discard | trap | redirect | queen | joker
     * @param {string} prompt.tone - danger | fusion | react | redirect | you
     * @param {string} prompt.kicker - short heading
     * @param {string} prompt.text - what to do
     * @param {string} [prompt.phoneText] - the same in one short line, where a phone asks it on the board
     * @param {string} [prompt.sheetText] - the same for a phone's sheet
     * @param {(card: Card, where: {zone: string, owner: Player, index: number|null}) => boolean} prompt.canPick
     * @param {(card: Card, where: Object) => void} prompt.onPick
     * @param {() => Array<{label: string, primary?: boolean, disabled?: boolean, run: Function}>} prompt.actions
     * @param {() => string} [prompt.status] - running total or summary
     * @param {() => Set<string>} [prompt.picked] - ids of cards marked as chosen
     * @param {string} [prompt.pickLabel] - tag shown on chosen cards
     * @param {Function} [prompt.cancel] - what Esc does; omit when a choice is required
     */
    startPrompt(prompt) {
        this.prompt = prompt;
        this.cancelZoom();
        this.renderPrompt();
    }

    endPrompt() {
        this.prompt = null;
        this.renderPrompt();
    }

    /**
     * Draw the prompt panel and mark what can be picked
     */
    renderPrompt() {
        const p = this.prompt;
        document.body.classList.toggle('prompting', !!p);
        ['danger', 'fusion', 'react', 'redirect', 'you'].forEach(tone => {
            document.body.classList.toggle(`prompt-${tone}`, !!p && p.tone === tone);
        });

        // On a phone, choices between a few cards open as a sheet that lists them
        const sheet = !!p && this.isPhone() && !!(p.choices || p.tray);
        document.body.classList.toggle('sheet-open', sheet);

        const panel = document.getElementById('prompt-panel');
        if (panel) {
            panel.hidden = !p;
            panel.classList.toggle('sheet', sheet);
            panel.innerHTML = '';
            if (p) {
                const make = (tag, cls, text) => {
                    const el = document.createElement(tag);
                    el.className = cls;
                    if (text) el.textContent = text;
                    return el;
                };
                const text = sheet ? p.sheetText : this.isPhone() && p.phoneText;
                const head = make('div', 'prompt-head');
                head.append(make('div', 'prompt-kicker', p.kicker), make('p', 'prompt-text', this.pressWords(text || p.text)));
                panel.appendChild(head);
                if (sheet && p.choices) panel.appendChild(this.renderChoices(p.choices()));
                if (sheet && p.tray) panel.append(...this.renderTray(p));
                const row = make('div', 'prompt-row');
                row.appendChild(make('span', 'prompt-status', p.status ? p.status() : ''));
                const actions = make('div', 'prompt-actions');
                p.actions().forEach(action => {
                    const button = make('button', action.primary ? 'prompt-button primary' : 'prompt-button', action.label);
                    button.type = 'button';
                    button.disabled = !!action.disabled;
                    button.addEventListener('click', () => action.run());
                    actions.appendChild(button);
                });
                row.appendChild(actions);
                panel.appendChild(row);
            }
        }
        this.applyPromptMarks();
    }

    /**
     * Mark pickable and picked cards in the hand and on both sides of the board
     */
    applyPromptMarks() {
        const p = this.prompt;
        const picked = p && p.picked ? p.picked() : new Set();
        const mark = (el, card, where) => {
            const can = !!p && !!card && p.canPick(card, where);
            const isPicked = !!p && !!card && picked.has(card.id);
            el.classList.toggle('pickable', can);
            el.classList.toggle('picked', isPicked);
            const label = isPicked && (typeof p.pickLabel === 'function' ? p.pickLabel(card) : p.pickLabel);
            if (label) el.dataset.pickLabel = label;
            else delete el.dataset.pickLabel;
        };

        document.querySelectorAll('#player-hand .card').forEach(el => {
            const card = this.game.player.hand.find(c => c.id === el.dataset.cardId);
            mark(el, card, { zone: 'hand', owner: this.game.player, index: null });
        });
        document.querySelectorAll('.board-panel .monster-space, .board-panel .trap-space').forEach(space => {
            const where = this.spaceInfo(space);
            mark(space, where.card, where);
        });
        this.makeSpacesFocusable();
    }

    /**
     * Which player, zone and slot a board space is, and the card in it
     */
    spaceInfo(space) {
        const [owner, type, index] = space.id.split('-');
        const player = owner === 'player' ? this.game.player : this.game.bot;
        const i = Number(index);
        const card = (type === 'monster' ? player.monsterSpaces : player.trapSpaces)[i].card;
        return { zone: type === 'monster' ? 'field' : 'trap', owner: player, index: i, card };
    }

    /**
     * A sheet's list of cards to answer with, each with what it would do
     * @param {{card: Card, title: string, note: string, run: Function}[]} choices
     * @returns {HTMLElement}
     */
    renderChoices(choices) {
        const list = document.createElement('div');
        list.className = 'sheet-choices';
        choices.forEach(choice => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'sheet-choice';
            const words = document.createElement('span');
            words.className = 'sheet-words';
            const title = document.createElement('span');
            title.className = 'sheet-title';
            title.textContent = choice.title;
            const note = document.createElement('span');
            note.className = 'sheet-note';
            note.textContent = choice.note;
            words.append(title, note);
            const chip = Fx.chip(choice.card);
            chip.setAttribute('aria-hidden', 'true');
            button.append(chip, words);
            button.addEventListener('click', () => choice.run());
            list.appendChild(button);
        });
        return list;
    }

    /**
     * A sheet's cards to pick several from, with a meter of their value so far
     * @param {Object} p - the open prompt; its tray() gives {total, needed, groups: {label, zone, cards}[]}
     * @returns {HTMLElement[]}
     */
    renderTray(p) {
        const { total, needed, groups } = p.tray();
        const picked = p.picked();
        const meter = document.createElement('div');
        meter.className = 'tray-meter';
        meter.setAttribute('role', 'meter');
        meter.setAttribute('aria-label', 'Sacrifice value');
        meter.setAttribute('aria-valuemin', '0');
        meter.setAttribute('aria-valuemax', String(needed));
        meter.setAttribute('aria-valuenow', String(Math.min(total, needed)));
        meter.classList.toggle('full', total >= needed);
        meter.style.setProperty('--filled', String(Math.min(1, total / needed)));

        const rows = groups.filter(group => group.cards.length > 0).map(group => {
            const section = document.createElement('div');
            section.className = 'tray-group';
            const label = document.createElement('p');
            label.className = 'tray-label';
            label.textContent = group.label;
            const row = document.createElement('div');
            row.className = 'tray-cards';
            group.cards.forEach(card => {
                const value = getTotalCardValue([card]);
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'tray-card';
                button.setAttribute('aria-pressed', String(picked.has(card.id)));
                button.setAttribute('aria-label', `${describeCard(card)}, worth ${value}`);
                const face = card.getElement(true);
                face.setAttribute('aria-hidden', 'true');
                const worth = document.createElement('span');
                worth.className = 'tray-worth';
                worth.textContent = `+${value}`;
                button.append(face, worth);
                button.addEventListener('click', () => this.promptPick(card, group.where(card)));
                row.appendChild(button);
            });
            section.append(label, row);
            return section;
        });
        return [meter, ...rows];
    }

    /**
     * A click (or Enter) on a card while a prompt is open
     * @returns {boolean} - true when a prompt is open, so the normal click handling should stop
     */
    promptPick(card, where) {
        const p = this.prompt;
        if (!p) return false;
        if (card && p.canPick(card, where)) {
            p.onPick(card, where);
            if (this.prompt === p) this.renderPrompt(); // onPick may have ended or replaced the prompt
        }
        return true;
    }

    // ------------------------------------------------------------------
    // Two people at a tablet lying flat. Each side is drawn facing its owner, and the whole
    // board turns with `game.player` (body class `flipped`), so nothing changes place on the
    // table. Hands and set traps lie face down (css) until their owner looks.
    // ------------------------------------------------------------------

    isTabletop() {
        return this.game.mode === 'tabletop';
    }

    /**
     * Whether the player's own cards are lying face down right now
     */
    isHiding() {
        return this.isTabletop() && !this._mineShown;
    }

    /**
     * Turn the player's hand and traps face up or down
     */
    showMine(shown) {
        this._mineShown = shown;
        document.body.classList.toggle('show-mine', shown);
        if (!shown) {
            this.hoverHandCard(null, null);
            if (this.isTabletop() && this.selectedCard && !this.prompt) {
                this.selectedCard = null;
                this.updatePlayerHand();
            }
        }
        if (this.game.player && this.game.seats) this.updateSidePanels();
    }

    /**
     * Turn the hand across the table face up or down, for the person sitting there
     */
    showTheirs(shown) {
        document.body.classList.toggle('show-theirs', shown);
    }

    /**
     * Hold a button to look, let go to hide. A quick tap on your own keeps your cards up until
     * the next tap, to leave a hand free for playing them.
     * @param {HTMLElement} button
     * @param {(shown: boolean) => void} show
     */
    bindPeek(button, show) {
        const canStay = button.id === 'show-hand';
        let shown = false;
        let since = 0;
        let pressed = false;
        const isShown = () => (canStay ? UI.active._mineShown : shown);
        const set = (value) => { shown = value; show(value); };
        button.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            if (isShown()) return set(false);
            pressed = true;
            since = Date.now();
            set(true);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(name => button.addEventListener(name, () => {
            if (!pressed) return;
            pressed = false;
            if (!canStay || Date.now() - since > UI.PEEK_MS) set(false);
        }));
        button.addEventListener('contextmenu', e => e.preventDefault());
        button.addEventListener('click', (e) => { if (e.detail === 0) set(!isShown()); }); // keyboard
    }

    /**
     * Two people at a table: say who won the coin flip
     */
    showCoinFlip(first) {
        Fx.announce({ text: `Coin flip: ${first.name} goes first`, tone: 'you', duration: 2200 });
    }

    // ------------------------------------------------------------------
    // Two people on one phone. A cover screen hides the board while the phone changes
    // hands, so neither sees the other's cards.
    // ------------------------------------------------------------------

    /**
     * Cover everything until the person named takes the phone
     * @param {Object} cover
     * @param {'start'|'turn'|'attack'|'trap'|'back'} cover.kind
     * @param {Player} cover.to - who should take the phone
     * @param {Player} [cover.from] - whose turn just ended, or who sprang the trap
     * @param {Object} [cover.attack] - for 'attack', see Game.getTrapResponse
     * @param {Card} [cover.trap] - for 'trap', the trap just sprung
     * @returns {Promise<'open'|'pass'>} 'pass' lets the attack or trap happen without looking at their traps
     */
    showCover(cover) {
        const { to } = cover;
        const other = this.game.getOpponent(to);
        const say = this.coverWords(cover, other);
        const asks = cover.kind === 'attack' || cover.kind === 'trap';
        const set = (id, text) => {
            const el = document.getElementById(id);
            el.textContent = text || '';
            el.hidden = !text;
        };
        set('cover-kicker', say.kicker);
        set('cover-title', say.title);
        set('cover-text', say.text);

        // What happened while they weren't looking, and where both stand
        document.getElementById('cover-recap').hidden = !say.recap;
        if (say.recap) {
            set('cover-recap-title', say.recapTitle);
            document.getElementById('cover-events').replaceChildren(...say.recap.map(message => {
                const item = document.createElement('li');
                item.textContent = message;
                return item;
            }));
            this.game.seats.forEach((p, i) => {
                document.getElementById(`cover-name-${i}`).textContent = p.name;
                document.getElementById(`cover-health-${i}`).textContent = p.health;
            });
        }

        // Taking the phone needs a deliberate press; a question about your traps is one tap
        const open = document.getElementById(asks ? 'cover-look' : 'cover-open');
        document.getElementById('cover-open').hidden = asks;
        document.getElementById('cover-hold-note').hidden = asks;
        document.getElementById('cover-look').hidden = !asks;
        document.getElementById(asks ? 'cover-look' : 'cover-open-label').textContent =
            `I'm ${to.name}: ${asks ? 'open traps' : 'show my hand'}`;
        set('cover-pass', say.pass);

        this.cancelZoom();
        this.toggleMenu(false);
        this.toggleLog(false);
        document.getElementById('cover').hidden = false;
        document.querySelector('.game-container').inert = true;
        document.body.classList.add('covered');
        open.focus({ preventScroll: true });
        return new Promise(resolve => { this._cover = { resolve }; });
    }

    /**
     * The cover's words for each moment the phone changes hands
     */
    coverWords({ kind, to, from, attack, trap }, other) {
        const names = list => list.map(e => e.message);
        switch (kind) {
            case 'start':
                return {
                    kicker: 'Coin flip',
                    title: `${to.name} goes first`,
                    text: `Pass the phone to ${to.name}. ${other.name}, look away: the next screen shows ${to.name}'s hand.`
                };
            case 'attack': {
                const attackingCard = attack.attacker.monsterSpaces[attack.attackerIndex].card;
                const target = attack.defenderIndex === null ? null : attack.defender.monsterSpaces[attack.defenderIndex].card;
                const mine = (p, card) => (p === to ? `your ${describeCard(card)}` : `${p.name}'s ${describeCard(card)}`);
                return {
                    kicker: attack.redirected ? 'Attack redirected' : 'Attack',
                    title: `${to.name}, ${mine(attack.attacker, attackingCard)} attacks ${target ? mine(attack.defender, target)
                        : attack.defender === to ? 'you directly' : `${attack.defender.name} directly`}`,
                    text: `Attacking with strength ${applyKingHalvings(getAttackStrength(attackingCard), attack.halved)}` +
                        `${target ? ` against ${getDefenseStrength(target)}` : ''}. You have a set trap: open your traps to answer, or let it through.`,
                    pass: `${to.name}: let it through`
                };
            }
            case 'trap':
                return {
                    kicker: 'Trap sprung',
                    title: `${to.name}, ${from.name} springs ${describeCard(trap)}: ${getTrapName(trap.value)}`,
                    text: 'You have a set trap: open your traps to answer, or let it happen.',
                    pass: `${to.name}: let it happen`
                };
            case 'back':
                return {
                    kicker: 'Attack answered',
                    title: `Pass back to ${to.name}`,
                    text: `${other.name}, look away: the next screen shows ${to.name}'s hand.`,
                    recapTitle: 'What happened',
                    recap: names(this._events.slice(this._attackStart))
                };
            default: {
                const turn = this.game.turnCounter - 1;
                return {
                    kicker: `End of turn ${turn}`,
                    title: `Pass to ${to.name}`,
                    text: `${from.name}, look away: the next screen shows ${to.name}'s hand.`,
                    recapTitle: `What ${from.name} did`,
                    recap: names(this._events.filter(e => e.turn === turn))
                };
            }
        }
    }

    answerCover(answer) {
        const cover = this._cover;
        this._cover = null;
        if (cover) cover.resolve(answer);
    }

    hideCover() {
        document.getElementById('cover').hidden = true;
        document.querySelector('.game-container').inert = false;
        document.body.classList.remove('covered');
    }

    /**
     * Run `done` once a button has been held down for a moment, by finger, mouse or key.
     * Screen readers press without holding, and that counts too.
     */
    bindHold(button, done) {
        let timer = null;
        const stop = () => {
            clearTimeout(timer);
            timer = null;
            button.classList.remove('holding');
        };
        const start = () => {
            if (timer) return;
            button.classList.add('holding');
            timer = setTimeout(() => { stop(); done(); }, UI.HOLD_MS);
        };
        const isKey = e => e.key === 'Enter' || e.key === ' ';
        button.addEventListener('pointerdown', (e) => { if (e.button === 0) start(); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(name => button.addEventListener(name, stop));
        button.addEventListener('contextmenu', e => e.preventDefault()); // a long press opens a menu on phones
        button.addEventListener('keydown', (e) => {
            if (!isKey(e)) return;
            e.preventDefault();
            start();
        });
        button.addEventListener('keyup', (e) => {
            if (!isKey(e)) return;
            e.preventDefault();
            stop();
        });
        button.addEventListener('click', (e) => { if (e.detail === 0 && !timer) done(); });
    }

    /**
     * The other person has the screen now: draw their view, then lift the cover
     */
    viewerChanged() {
        const attack = this._shownAttack;
        this.selectedCard = null;
        this.selectedSpace = null;
        this.attackTarget = null;
        this.cancelZoom();
        this.clearRedirectTarget();
        this.clearAttackHighlights();
        if (this.isTabletop()) document.body.classList.toggle('flipped', this.game.player === this.game.seats[1]);
        else Fx.clearBanners(); // the cover screen tells what happened
        this.showTheirs(false);
        this.showMine(false);
        // A sprung trap keeps its slot, which is now on the other side of the screen
        this._heldTraps = new Map([...this._heldTraps].map(([id, card]) => [
            id.startsWith('player') ? id.replace('player', 'bot') : id.replace('bot', 'player'), card]));
        this._lastHealth = null;
        this._handIds = new Set(this.game.player.hand.map(c => c.id));

        this._redrawing = true;
        this.updateGameState();
        this._redrawing = false;
        if (attack) this.markAttack(attack.attackerIndex, attack.attacker, attack.defenderIndex, attack.defender);
        this.hideCover();
    }

    /**
     * Summon a big monster: pick sacrifices on the field or in the hand
     * @param {Card} card - the big monster being summoned
     * @param {number|null} targetSpace - preferred space (null when none is free)
     * @param {Function|null} postCallback - run after the sacrifices instead of summoning (used by fusions)
     * @param {boolean} requireFieldSacrifice - at least one sacrifice must come from the field
     */
    showSacrificeDialog(card, targetSpace, postCallback = null, requireFieldSacrifice = false) {
        this.sacrificeCards = [];
        this.selectedCard = card;
        this.selectedSpace = targetSpace;
        this._postSacrificeCallback = postCallback;
        this._requireFieldSacrifice = !!requireFieldSacrifice;

        const player = this.game.player;
        const required = getRequiredSacrificeValue(card);
        // After a fusion, the field monster being fused can't also be sacrificed
        const fusing = postCallback && typeof targetSpace === 'number' ? player.monsterSpaces[targetSpace].card : null;
        const inHand = c => player.hand.some(h => h.id === c.id);
        const ready = () => getTotalCardValue(this.sacrificeCards) >= required &&
            (!this._requireFieldSacrifice || this.sacrificeCards.some(c => !inHand(c)));

        this.updatePlayerHand();
        this.startPrompt({
            kind: 'sacrifice',
            tone: 'danger',
            pickLabel: 'SACRIFICE',
            kicker: postCallback ? `Fuse with ${describeCard(card)}` : `Summon ${describeCard(card)}`,
            text: `Pick monsters worth ${required} or more to sacrifice, on your field or in your hand.` +
                (this._requireFieldSacrifice ? ' Your field is full, so at least one must be on the field.' : ''),
            canPick: (c, where) => isMonsterCard(c) && c.id !== card.id &&
                (where.zone === 'hand' || (where.zone === 'field' && where.owner === player && !(fusing && c.id === fusing.id))),
            onPick: (c) => this.toggleSacrificeCard(c.id),
            tray: () => ({
                total: getTotalCardValue(this.sacrificeCards),
                needed: required,
                groups: [
                    {
                        label: 'From your field, frees its space',
                        cards: player.monsterSpaces.map(s => s.card).filter(c => c && !(fusing && c.id === fusing.id)),
                        where: c => ({ zone: 'field', owner: player, index: player.monsterSpaces.findIndex(s => s.card === c) })
                    },
                    {
                        label: 'From your hand',
                        cards: player.hand.filter(c => isMonsterCard(c) && c.id !== card.id),
                        where: () => ({ zone: 'hand', owner: player, index: null })
                    }
                ]
            }),
            sheetText: `Pick monsters worth ${required} or more.` +
                (this._requireFieldSacrifice ? ' Your field is full, so at least one must be on the field.' : ''),
            picked: () => new Set(this.sacrificeCards.map(c => c.id)),
            status: () => `${getTotalCardValue(this.sacrificeCards)} / ${required}`,
            actions: () => [
                { label: 'Cancel', run: () => this.closeSacrificeDialog() },
                { label: postCallback ? 'Sacrifice and fuse' : 'Summon', primary: true, disabled: !ready(), run: () => this.confirmSacrifice() }
            ],
            cancel: () => this.closeSacrificeDialog()
        });
    }

    /**
     * Add or remove a card from the sacrifices
     * @param {string} cardId
     */
    toggleSacrificeCard(cardId) {
        const player = this.game.player;
        const card = player.hand.find(c => c.id === cardId) ||
            player.monsterSpaces.map(s => s.card).find(c => c && c.id === cardId);
        if (!card) return;
        const existingIndex = this.sacrificeCards.findIndex(c => c.id === cardId);
        if (existingIndex !== -1) this.sacrificeCards.splice(existingIndex, 1);
        else this.sacrificeCards.push(card);
    }

    /**
     * Leave the sacrifice prompt. Backing out of a fusion's sacrifices returns to that fusion.
     */
    closeSacrificeDialog() {
        const wasPostFusion = !!this._postSacrificeCallback;
        const returnHandCardId = this.selectedCard ? this.selectedCard.id : null;
        const returnFieldIndex = (typeof this.fusionFieldIndex === 'number') ? this.fusionFieldIndex : null;

        this.sacrificeCards = [];
        this.selectedCard = null;
        this.selectedSpace = null;
        this._postSacrificeCallback = null;
        this.endPrompt();
        this.updatePlayerHand();
        this.highlightSpacesForCurrentPhase();
        this.updateSidePanels();

        if (wasPostFusion && returnFieldIndex !== null && this.game.player.monsterSpaces[returnFieldIndex].card) {
            this.showFusionDialog(returnFieldIndex);
            const handCard = this.game.player.hand.find(c => c.id === returnHandCardId);
            if (handCard) {
                this.selectFusionCard(handCard);
                this.renderPrompt();
            }
        }
    }

    /**
     * Confirm sacrifice and play big monster
     */
    confirmSacrifice() {
        const totalValue = getTotalCardValue(this.sacrificeCards);
        const requiredValue = getRequiredSacrificeValue(this.selectedCard);

        if (totalValue >= requiredValue) {
            // If a field-sacrifice was required, ensure at least one of the sacrifices was a field monster
            if (this._requireFieldSacrifice) {
                const hasField = this.sacrificeCards.some(c => !this.game.player.hand.find(h => h.id === c.id));
                if (!hasField) {
                    this.addLogMessage('You must sacrifice at least one monster on the field to summon when no spaces are free');
                    return;
                }
                // If selectedSpace is not set, pick the first sacrificed field monster's space as the placement target
                if (this.selectedSpace === null || typeof this.selectedSpace === 'undefined') {
                    for (let i = 0; i < this.game.player.monsterSpaces.length; i++) {
                        const s = this.game.player.monsterSpaces[i];
                        if (s.card && this.sacrificeCards.find(sc => sc.id === s.card.id)) {
                            this.selectedSpace = i;
                            break;
                        }
                    }
                }
            }

            if (this._postSacrificeCallback) {
                // consume sacrifices (remove and discard) then run callback
                if (typeof this.game.player.sacrificeCards === 'function') {
                    this.game.player.sacrificeCards(this.sacrificeCards, this.game.player.deck);
                }
                try { this._postSacrificeCallback(this.sacrificeCards); } catch (e) {}
                this._postSacrificeCallback = null;
                this.closeSacrificeDialog();
            } else {
                this.game.playBigMonster(
                    this.selectedCard,
                    this.selectedSpace,
                    this.sacrificeCards
                );
                this.closeSacrificeDialog();
            }
        }
    }

    /**
     * Handle potential fusion
     * @param {number} spaceIndex - Space index
     */
    handlePotentialFusion(spaceIndex) {
        // Only in setup phase
        if (this.game.currentPhase !== PHASES.SETUP) return;

        const initialMonster = this.game.player.monsterSpaces[spaceIndex].card;
        if (!initialMonster || !isMonsterCard(initialMonster) || initialMonster.isFusion) return;

        this.showFusionDialog(spaceIndex);
    }

    /**
     * Fuse a field monster: pick a lower monster from the hand
     * @param {number} fieldIndex - index of the field monster to fuse
     */
    showFusionDialog(fieldIndex) {
        const player = this.game.player;
        const base = player.monsterSpaces[fieldIndex].card;
        if (!base) return;

        this.fusionFieldIndex = fieldIndex;
        this.fusionSelectedHandCardId = null;

        // Only strictly lower monsters from the hand can join it, or equal ones too with Twin seeds
        const isCandidate = c => isMonsterCard(c) && !c.isFusion && canJoinFusion(c, base);
        const lower = player.has('twins') ? 'lower or equal' : 'lower';
        const chosen = () => player.hand.find(c => c.id === this.fusionSelectedHandCardId) || null;
        const candidates = player.hand.filter(isCandidate);
        const anyCandidate = candidates.length > 0;
        CardArt.expect(candidates.map(c => Card.createFusion(base, c)));

        this.startPrompt({
            kind: 'fusion',
            tone: 'fusion',
            pickLabel: 'FUSE',
            kicker: `Fuse ${describeCard(base)}`,
            text: anyCandidate
                ? `Pick a ${lower} monster from your hand to fuse with it. Click another of your monsters to fuse that one instead.`
                : `No monster in your hand is lower than ${describeCard(base)}${player.has('twins') ? ' or equal to it' : ''}, so it can't fuse right now.`,
            phoneText: anyCandidate ? `Pick a ${lower} monster from your hand.` : `No monster in your hand is ${lower}.`,
            canPick: (c, where) => (where.zone === 'hand' && isCandidate(c)) ||
                (where.zone === 'field' && where.owner === player && isMonsterCard(c) && !c.isFusion),
            onPick: (c, where) => {
                if (where.zone === 'field') {
                    // The same monster again backs out; another one switches the fusion to it
                    if (where.index === this.fusionFieldIndex) this.closeFusionDialog();
                    else this.showFusionDialog(where.index);
                    return;
                }
                this.selectFusionCard(c);
            },
            picked: () => new Set([base.id, this.fusionSelectedHandCardId].filter(Boolean)),
            status: () => {
                const c = chosen();
                return c ? `${describeCard(base)} + ${describeCard(c)} = STR ${getFusionStrength(base, c)}` : '';
            },
            actions: () => [
                { label: 'Cancel', run: () => this.closeFusionDialog() },
                { label: 'Fuse', primary: true, disabled: !chosen(), run: () => this.confirmFusion() }
            ],
            cancel: () => this.closeFusionDialog()
        });
    }

    /**
     * Choose (or un-choose) the hand card to fuse with
     * @param {Card} card
     */
    selectFusionCard(card) {
        if (!card) return;
        this.fusionSelectedHandCardId = this.fusionSelectedHandCardId === card.id ? null : card.id;
    }

    /**
     * Leave the fusion prompt
     */
    closeFusionDialog() {
        this.fusionCards = [];
        this.fusionTargetSpace = null;
        this.fusionSelectedHandCardId = null;
        // A fusion that needs sacrifices hands over to the sacrifice prompt; leave that one open
        if (this.prompt && this.prompt.kind === 'fusion') this.endPrompt();
    }

    /**
     * Confirm fusion
     */
    confirmFusion() {
        // New flow: field monster at fusionFieldIndex must be present, and a single hand candidate must be selected
        if (typeof this.fusionFieldIndex !== 'number') return;
        if (!this.fusionSelectedHandCardId) return;

        const initialMonster = this.game.player.monsterSpaces[this.fusionFieldIndex].card;
        if (!initialMonster) return;

        // Find the selected hand card object
        const handCard = this.game.player.hand.find(c => c.id === this.fusionSelectedHandCardId);
        if (!handCard) return;

        // Validate different values (defensive)
        if (!canFuseNumbers(initialMonster, handCard)) {
            this.addLogMessage('Cannot fuse monsters of equal strength');
            return;
        }

        // Use the field index as the target space for the fusion
        // If the chosen hand card is a Big Monster, it needs sacrifices first (same as summoning that monster)
        const handCardType = getCardType(handCard.value);
        if (handCardType === CARD_TYPES.MONSTER_BIG) {
            this.closeFusionDialog();
            // After confirming sacrifices, create the fusion
            this.showSacrificeDialog(handCard, this.fusionFieldIndex, (sacrifices) => {
                // game.createFusion will remove the hand card if necessary and place fusion in the target
                this.game.createFusion(initialMonster, handCard, this.fusionFieldIndex);
                this.closeFusionDialog();
            });
        } else {
            this.game.createFusion(initialMonster, handCard, this.fusionFieldIndex);
            this.closeFusionDialog();
        }
    }

    /**
     * Ask the human defender whether to respond to an attack with a trap.
     * There is no time limit: the attack waits for the player's choice.
     * @param {Object} context - { attacker, attackerIndex, defender, defenderIndex, traps }
     * @returns {Promise<{trap: Card, target?: {player: Player, index: number}}|null>}
     */
    promptTrapResponse(context) {
        return new Promise((resolve) => {
            this._reaction = { context, resolve, jackTrap: null, targets: [] };
            this._showReactionOptions();
        });
    }

    /**
     * Your traps that can answer the attack glow in their slots; click one or let the attack through
     */
    _showReactionOptions() {
        const { context } = this._reaction;
        // After a Jack, the attack now heads for this monster: the redirect arrows give way to one breathing arrow
        if (context.redirected) {
            Fx.clearArrows();
            this.showRedirectTarget(context.attacker, context.attackerIndex, context.defender, context.defenderIndex);
        }
        const player = this.game.player;
        const attackingCard = context.attacker.monsterSpaces[context.attackerIndex].card;
        const targetCard = context.defenderIndex === null ? null : context.defender.monsterSpaces[context.defenderIndex].card;
        const names = context.traps.map(t => `${getTrapName(t.value)} (${describeCard(t)})`).join(', ');
        // After a redirect the attack can be aimed at you while it's your own monster attacking
        const attackerLabel = this.isYou(context.attacker) ? `Your ${describeCard(attackingCard)}` : `${context.attacker.name}'s ${describeCard(attackingCard)}`;
        const halved = context.halved ? ` (halved${context.halved > 1 ? ` ×${context.halved}` : ''})` : '';
        // You can be asked while the attack is aimed at the bot's monster, e.g. to redirect it after its King
        const targetLabel = targetCard ? this.ownerLabel(context.defender, targetCard)
            : this.isYou(context.defender) ? 'you directly' : `${context.defender.name} directly`;

        this.startPrompt({
            kind: 'trap',
            tone: 'react',
            kicker: `${attackerLabel}${halved} attacks ${targetLabel}`,
            text: this.isTabletop()
                ? 'Show your cards: a trap that can answer glows. Tap it, or let the attack through.'
                : context.traps.length
                ? `Click a glowing trap to respond: ${names}. Or let the attack through.`
                : 'None of your set traps can answer this attack.',
            canPick: (c, where) => where.zone === 'trap' && where.owner === player && context.traps.some(t => t.id === c.id),
            onPick: (c) => this._chooseReactionTrap(context.traps.find(t => t.id === c.id)),
            choices: () => context.traps.map(trap => ({
                card: trap,
                title: this.trapTitle(trap),
                note: this.trapOutcome(trap, context),
                run: () => this._chooseReactionTrap(trap)
            })),
            sheetText: `If you let it through: ${this.attackOutcome(context, context.halved || 0)}.`,
            actions: () => [{ label: 'Let it through', run: () => this._finishReaction(null) }]
        });
    }

    /**
     * e.g. "King: Halve Attack"
     */
    trapTitle(trap) {
        const names = { [CARD_VALUES.ACE]: 'Ace', [CARD_VALUES.JACK]: 'Jack', [CARD_VALUES.QUEEN]: 'Queen', [CARD_VALUES.KING]: 'King' };
        return `${names[trap.value]}: ${getTrapName(trap.value)}`;
    }

    /**
     * What an attack does if no other trap answers it, by the same rules as Board.handleAttack
     * @param {Object} context - see promptTrapResponse
     * @param {number} kings - how many Kings halve it
     * @returns {string} - e.g. "your 6♥ is destroyed, you take 3"
     */
    attackOutcome({ attacker, attackerIndex, defender, defenderIndex }, kings) {
        const attacking = attacker.monsterSpaces[attackerIndex].card;
        const defending = defenderIndex === null ? null : defender.monsterSpaces[defenderIndex].card;
        const { damage, attackerDestroyed, defenderDestroyed } = weighAttack(attacking, defending, kings);
        const takes = (player, damage) => this.isYou(player) ? `you take ${damage}` : `${player.name} takes ${damage}`;
        const whose = (player, card) => `${this.isYou(player) ? 'your' : `${player.name}'s`} ${describeCard(card)}`;
        if (!defending) return takes(defender, damage);
        if (!attackerDestroyed) return `${whose(defender, defending)} is destroyed, ${takes(defender, damage)}`;
        if (!defenderDestroyed) return `${whose(attacker, attacking)} is destroyed, ${takes(attacker, damage)}`;
        return `${whose(attacker, attacking)} and ${whose(defender, defending)} are both destroyed`;
    }

    /**
     * What answering an attack with this trap would do
     */
    trapOutcome(trap, context) {
        const attacking = context.attacker.monsterSpaces[context.attackerIndex].card;
        const kings = context.halved || 0;
        switch (trap.value) {
            case CARD_VALUES.KING: {
                const now = applyKingHalvings(getAttackStrength(attacking), kings);
                return `${now} becomes ${applyKingHalvings(getAttackStrength(attacking), kings + 1)}: ${this.attackOutcome(context, kings + 1)}.`;
            }
            case CARD_VALUES.JACK:
                return `Pick another monster for ${describeCard(attacking)} to hit.`;
            default: {
                const more = context.attacker.monsterSpaces.filter((s, i) => i !== context.attackerIndex && s.card && s.card.canAttack()).length;
                return more > 0 ? `Stops this attack and the ${more} that could follow.` : 'Stops this attack and ends the Battle phase.';
            }
        }
    }

    /**
     * A trap was chosen. Most resolve at once; a Jack first needs the monster to redirect the attack to.
     * @param {Card} trap
     */
    _chooseReactionTrap(trap) {
        if (!this._reaction || !trap) return;
        if (trap.value !== CARD_VALUES.JACK) {
            this._finishReaction({ trap });
            return;
        }

        const { context } = this._reaction;
        const targets = this.game.board.getValidRedirectTargets(
            context.attackerIndex, context.attacker, context.defenderIndex, context.defender);
        if (targets.length === 0) {
            this.addLogMessage('No valid redirect targets for Jack');
            return;
        }
        this._reaction.jackTrap = trap;
        this._reaction.targets = targets;
        const targetAt = where => targets.find(t => t.player === where.owner && t.index === where.index);

        this.startPrompt({
            kind: 'redirect',
            tone: 'redirect',
            pickLabel: 'JACK',
            kicker: 'Jack: redirect the attack',
            text: 'Click the monster that should take the attack instead. It can be on either side of the board.',
            phoneText: 'Pick the monster that takes the attack, on either side.',
            canPick: (c, where) => where.zone === 'field' && !!targetAt(where),
            onPick: (c, where) => this._finishReaction({ trap, target: targetAt(where) }),
            picked: () => new Set([trap.id]),
            actions: () => [{ label: 'Back', run: () => this._cancelRedirect() }],
            cancel: () => this._cancelRedirect()
        });
    }

    /**
     * Back out of the Jack's target choice to the list of traps
     */
    _cancelRedirect() {
        if (!this._reaction) return;
        this._reaction.jackTrap = null;
        this._reaction.targets = [];
        this._showReactionOptions();
    }

    _finishReaction(choice) {
        this.clearRedirectTarget();
        this.endPrompt();
        const reaction = this._reaction;
        this._reaction = null;
        if (reaction) reaction.resolve(choice);
    }

    /**
     * Ask the human whether to cancel the opponent's latest trap with one of their Queens
     * @param {Card} trap - The opponent's trap being activated (a Queen when they cancelled your trap)
     * @param {Array} queens - Player Queens that can respond
     * @param {Object} [chain] - see Game.activateTrapChain: the trap at the bottom of the chain and its owner
     * @returns {Promise<Card|null>} - Queen to use, or null
     */
    promptCancelTrap(trap, queens, chain = null) {
        return new Promise((resolve) => {
            this._queenPrompt = { queens, resolve };
            const player = this.game.player;
            const bot = this.game.bot.name;
            const base = chain && chain.trap !== trap ? chain.trap : null;
            // A Jack in the chain: show where it would send the attack while you decide
            if (chain && chain.trap.value === CARD_VALUES.JACK && chain.target) {
                this.showRedirectTarget(chain.attack.attacker, chain.attack.attackerIndex, chain.target.player, chain.target.index);
            }
            this.startPrompt({
                kind: 'queen',
                tone: 'react',
                kicker: base
                    ? `${bot}'s Queen cancels your ${getTrapName(base.value)}`
                    : `${bot} springs ${describeCard(trap)}: ${getTrapName(trap.value)}`,
                text: this.isTabletop()
                    ? 'Show your cards: a Queen that can cancel it glows. Tap it, or let it happen.'
                    : queens.length === 0
                    ? 'You have no armed Queen to cancel it with.'
                    : base
                    ? `Click your glowing Queen to cancel their Queen, so your ${getTrapName(base.value)} goes through. Or let it be cancelled.`
                    : 'Click your glowing Queen to cancel it, or let it happen.',
                canPick: (c, where) => where.zone === 'trap' && where.owner === player && queens.some(q => q.id === c.id),
                onPick: (c) => this._finishQueenPrompt(queens.find(q => q.id === c.id)),
                choices: () => queens.map(queen => ({
                    card: queen,
                    title: this.trapTitle(queen),
                    note: base
                        ? `Cancels their Queen, so your ${getTrapName(base.value)} goes through.`
                        : `Cancels ${describeCard(trap)}.`,
                    run: () => this._finishQueenPrompt(queen)
                })),
                sheetText: queens.length ? 'Cancel it with a Queen?' : 'You have no armed Queen to cancel it with.',
                actions: () => [{ label: 'Don’t cancel', run: () => this._finishQueenPrompt(null) }]
            });
        });
    }

    /**
     * @param {Card|null} queen - the Queen to use, or null to let the trap happen
     */
    _finishQueenPrompt(queen) {
        this.clearRedirectTarget();
        this.endPrompt();
        const prompt = this._queenPrompt;
        this._queenPrompt = null;
        if (prompt) prompt.resolve(queen || null);
    }

    /**
     * End phase: pick monster cards on the field or in the hand to pay for each fusion
     * @param {Array|number} fusions - Active fusions, or how many there are
     */
    showFusionUpkeepDialog(fusions) {
        const player = this.game.player;
        const fusionCards = () => player.monsterSpaces.map(s => s.card).filter(c => c && c.isFusion);
        const total = fusionCards().length || (Array.isArray(fusions) ? fusions.length : Number(fusions) || 0);
        this.sacrificeCards = [];
        // Every fusion starts out kept; click one to let it break (or keep it again)
        this.upkeepKeep = new Set(fusionCards().map(c => c.id));
        const several = total > 1;
        const free = this.game.freeUpkeep(player); // fusions that Binding thread holds

        this.startPrompt({
            kind: 'upkeep',
            tone: 'danger',
            pickLabel: c => (c.isFusion ? 'KEEP' : 'PAY'),
            kicker: 'Fusion upkeep',
            text: free
                ? `Binding thread holds ${free === 1 ? 'one fusion' : `${free} fusions`} for free. Each other fusion you keep costs one monster card. Click a fusion to keep it or let it break, then pick the cards to pay.`
                : several
                ? 'Each fusion you keep costs one monster card from your field or hand. Click a fusion to keep it or let it break, then pick the cards to pay. A broken fusion keeps only its stronger card.'
                : 'Pick a monster card from your field or hand to keep your fusion. Unpaid, it breaks apart and only its stronger card stays.',
            phoneText: several
                ? 'Tap a fusion to keep or break it, then cards to pay.'
                : 'Pick a monster to pay, or only its stronger card stays.',
            // Fusions toggle kept or breaking; upkeep is paid with monster cards, never with a fusion
            canPick: (c, where) => where.zone === 'field' && where.owner === player && c.isFusion
                ? several
                : isMonsterCard(c) && !c.isFusion && (where.zone === 'hand' || (where.zone === 'field' && where.owner === player)),
            onPick: (c) => (c.isFusion ? this.toggleUpkeepFusion(c.id) : this.toggleUpkeepCard(c.id)),
            picked: () => new Set([...this.upkeepKeep, ...this.sacrificeCards.map(c => c.id)]),
            status: () => `Paid ${this.sacrificeCards.length} / ${this.upkeepOwed()}`,
            actions: () => {
                const keep = this.upkeepKeep.size;
                const paid = this.sacrificeCards.length;
                const owed = this.upkeepOwed();
                const breaking = total - keep;
                let label = 'Pay upkeep';
                if (keep === 0) label = 'Pick a fusion to keep';
                else if (paid < owed) label = `Pick ${owed - paid} more`;
                else if (breaking > 0) label = owed === 0 ? `Break ${breaking}` : `Pay, break ${breaking}`;
                return [
                    { label: total > 1 ? 'Break all' : 'Break fusion', run: () => this.skipFusionUpkeep() },
                    { label, primary: true, disabled: keep === 0 || paid !== owed, run: () => this.confirmFusionUpkeep() }
                ];
            }
        });
    }

    /**
     * How many cards the fusions being kept cost
     */
    upkeepOwed() {
        return Math.max(0, this.upkeepKeep.size - this.game.freeUpkeep(this.game.player));
    }

    /**
     * Keep a fusion (it needs a card) or let it break; extra payment cards are let go
     * @param {string} cardId - the fusion
     */
    toggleUpkeepFusion(cardId) {
        if (this.upkeepKeep.has(cardId)) this.upkeepKeep.delete(cardId);
        else this.upkeepKeep.add(cardId);
        this.sacrificeCards = this.sacrificeCards.slice(0, this.upkeepOwed());
    }

    /**
     * Pay no upkeep: every fusion breaks apart, keeping its stronger card
     */
    skipFusionUpkeep() {
        this.endPrompt();
        this.sacrificeCards = [];
        this.game.handleFusionUpkeep([], false, []); // not even the one that Binding thread would hold
    }

    /**
     * Add or remove a card from the upkeep payment
     * @param {string} cardId - Card ID
     */
    toggleUpkeepCard(cardId) {
        const player = this.game.player;
        const card = player.hand.find(c => c.id === cardId) ||
            player.monsterSpaces.map(s => s.card).find(c => c && !c.isFusion && c.id === cardId);
        if (!card || !isMonsterCard(card)) return;

        // One card per fusion being kept, but for the ones held for free
        const existingIndex = this.sacrificeCards.findIndex(c => c.id === cardId);
        if (existingIndex !== -1) {
            this.sacrificeCards.splice(existingIndex, 1);
        } else if (this.sacrificeCards.length < this.upkeepOwed()) {
            this.sacrificeCards.push(card);
        }
    }

    /**
     * Pay upkeep with the chosen cards; the game breaks apart any fusion left unpaid
     */
    confirmFusionUpkeep() {
        const cards = this.sacrificeCards;
        const keep = this.game.player.monsterSpaces
            .map((s, i) => (s.card && this.upkeepKeep.has(s.card.id) ? i : null))
            .filter(i => i !== null);
        this.sacrificeCards = [];
        this.upkeepKeep = new Set();
        this.endPrompt();
        this.game.handleFusionUpkeep(cards, false, keep);
    }

    /**
     * Over the hand limit: pick cards in the hand to discard
     * @param {number} excess - Number of cards to discard
     */
    showDiscardDialog(excess) {
        this.sacrificeCards = []; // Reuse for discard selection
        const s = excess === 1 ? '' : 's';

        this.startPrompt({
            kind: 'discard',
            tone: 'danger',
            pickLabel: 'DISCARD',
            kicker: 'Hand limit',
            text: `You hold ${this.game.player.hand.length} cards and the limit is ${GAME_SETTINGS.MAX_HAND_SIZE}. Pick ${excess} card${s} in your hand to discard.`,
            phoneText: `Pick ${excess} card${s} to discard. The limit is ${GAME_SETTINGS.MAX_HAND_SIZE}.`,
            canPick: (c, where) => where.zone === 'hand',
            onPick: (c) => this.toggleDiscardCard(c.id),
            picked: () => new Set(this.sacrificeCards.map(c => c.id)),
            status: () => `${this.sacrificeCards.length} / ${excess}`,
            actions: () => [{
                label: `Discard ${excess}`,
                primary: true,
                disabled: this.sacrificeCards.length !== excess,
                run: () => this.confirmDiscard()
            }]
        });
    }

    /**
     * Add or remove a card from the discards
     * @param {string} cardId - Card ID
     */
    toggleDiscardCard(cardId) {
        const card = this.game.player.hand.find(c => c.id === cardId);
        if (!card) return;
        const excess = Math.max(0, this.game.player.hand.length - GAME_SETTINGS.MAX_HAND_SIZE);
        const existingIndex = this.sacrificeCards.findIndex(c => c.id === cardId);
        if (existingIndex !== -1) {
            this.sacrificeCards.splice(existingIndex, 1);
        } else if (this.sacrificeCards.length < excess) {
            this.sacrificeCards.push(card);
        }
    }

    /**
     * Confirm discard
     */
    confirmDiscard() {
        const cards = this.sacrificeCards;
        this.sacrificeCards = [];
        this.endPrompt();
        this.game.discardExcessCards(cards);
    }

    /**
     * Ask before playing the Joker, on the board rather than in a browser popup
     * @param {Card} card - the Joker
     */
    promptJoker(card) {
        const cancel = () => {
            this.endPrompt();
            this.selectedCard = null;
            this.updatePlayerHand();
            this.updateSidePanels();
        };
        this.selectedCard = card;
        this.updatePlayerHand();
        this.startPrompt({
            kind: 'joker',
            tone: 'you',
            kicker: 'Play the Joker?',
            text: 'The whole board and both hands are reset, the Joker leaves the match, and your Battle phase is skipped.',
            phoneText: 'Resets the board and both hands, and skips your Battle.',
            canPick: () => false,
            onPick: () => {},
            actions: () => [
                { label: 'Cancel', run: cancel },
                {
                    label: 'Play Joker',
                    primary: true,
                    run: () => {
                        this.endPrompt();
                        this.selectedCard = null;
                        this.game.playJoker(card);
                    }
                }
            ],
            cancel
        });
    }

    /**
     * Cards placed in a Setup phase that is over: they stand, so they count for the Monster Book and for the
     * favorite card. God mode counts for nothing. With two people on one device, both of them are "you".
     * @param {{player: Player, played?: Card, fusion?: Card}[]} steps - see Game.setupSteps
     */
    countCards(steps) {
        if (this.game.godMode) return;
        const isMine = player => player.type === PLAYER_TYPES.HUMAN;
        Progress.addPlays(steps.filter(s => s.played && isMine(s.player)).map(s => s.played));
        const changes = Progress.addFusions(steps.filter(s => s.fusion).map(s => ({ fusion: s.fusion, mine: isMine(s.player) })));
        changes.forEach(change => {
            // Seen earlier in this match and now made: one line in the recap, as new
            const earlier = this._found.find(f => f.pair === change.pair);
            if (earlier) earlier.made = change.made;
            else this._found.push(change);
        });
    }

    /**
     * Count the finished match and show what it brought
     * @param {string} winner - 'player', 'bot' or 'draw'
     * @param {string|null} furthest - what a run has to say about how far it got
     */
    showRecap(winner, furthest = null) {
        const { twoPlayer, godMode, botLevel, ownDecks } = this.game;
        const counts = !godMode || twoPlayer;
        // The record against each level is for the classic match, where both sides have the same cards
        const level = twoPlayer || ownDecks ? null : botLevel;
        const before = Progress.furthest();
        if (level && counts) Progress.addMatch(level, winner);
        const after = Progress.furthest();
        const news = after !== before ? `New best: you beat ${BOT_LEVELS[level].label}` : furthest;
        Recap.render({ found: this._found, level, counts, news });
    }

    /**
     * Show game over dialog
     * @param {string} winner - 'player' or 'bot'
     */
    showGameOverDialog(winner) {
        const pop = document.getElementById('game-over-pop');
        if (!this.game.twoPlayer || winner === 'draw') Sfx.play(winner === 'player' ? 'victory' : 'defeat');
        const resultElement = document.getElementById('game-result');
        const messageElement = document.getElementById('game-over-message');
        const level = BOT_LEVELS[this.game.botLevel].label;
        const run = this.game.match.run ? Ladder.finish(winner) : null;
        document.getElementById('new-game').textContent = run ? run.next : 'Rematch';
        document.getElementById('game-over-setup').textContent = run ? 'Start screen' : 'Change setup';

        if (run) {
            resultElement.textContent = run.title;
            messageElement.textContent = run.text;
        } else if (this.game.twoPlayer && winner !== 'draw') {
            const [won, lost] = winner === 'player' ? [this.game.player, this.game.bot] : [this.game.bot, this.game.player];
            Sfx.play('victory');
            resultElement.textContent = `${won.name} wins!`;
            messageElement.textContent = `${won.health} health left to ${lost.name}'s ${lost.health}.`;
        } else if (winner === 'player') {
            resultElement.textContent = 'Victory!';
            messageElement.textContent = `${this.game.player.health} health left on ${level}`;
        } else if (winner === 'draw') {
            resultElement.textContent = 'Draw';
            messageElement.textContent = 'Both players fell at the same time.';
        } else {
            resultElement.textContent = 'Defeat';
            messageElement.textContent = this.game.player.health > 0
                ? `You conceded on ${level}`
                : `${this.game.ownDecks ? this.game.bot.name : 'The bot'} had ${this.game.bot.health} health left on ${level}`;
        }

        this.showRecap(winner, run && run.furthest);
        pop.hidden = false;
        pop.scrollTop = 0;
    }

    /**
     * Add message to game log
     * @param {string} message - Log message
     */
    addLogMessage(message) {
        const group = this.ensureLogTurn();
        const logEntry = document.createElement('li');
        logEntry.classList.add('log-entry');
        // Color the entry's dot by who it is about
        const [first, second] = this.game.seats || [this.game.player, this.game.bot];
        const isAbout = p => message.startsWith(`${p.name} `) || message.startsWith(`${p.name}'`);
        if (isAbout(first)) logEntry.classList.add('log-you');
        else if (isAbout(second)) logEntry.classList.add('log-bot');
        // Refused moves stay out of the recap: they hint at the hand
        if (!/^(Cannot|You must|No valid)/.test(message)) this._events.push({ turn: this.game.turnCounter, message });
        logEntry.textContent = message;

        // Newest first
        const entries = group.querySelector('.log-entries');
        entries.prepend(logEntry);
        const count = entries.children.length;
        group.querySelector('.log-count').textContent = `${count} action${count === 1 ? '' : 's'}`;

        // A dot on the log button says there is something new to read
        if (document.getElementById('game-log').hidden) document.getElementById('log-btn').classList.add('has-unread');
    }

    /**
     * Get (or start) the battle log section for the current turn
     * @returns {HTMLElement}
     */
    ensureLogTurn() {
        const content = document.getElementById('log-content');
        const turn = String(this.game.turnCounter);
        let group = content.querySelector(`.log-turn[data-turn="${turn}"]`);
        if (!group) {
            group = document.createElement('li');
            group.className = 'log-turn';
            group.dataset.turn = turn;
            group.dataset.label = `Turn ${turn} · ${this.isYou(this.game.currentPlayer) ? 'You' : this.game.currentPlayer.name}`;
            const details = document.createElement('details');
            const summary = document.createElement('summary');
            const title = document.createElement('span');
            title.className = 'log-turn-title';
            const count = document.createElement('span');
            count.className = 'log-count';
            count.textContent = '0 actions';
            summary.append(title, count);
            const entries = document.createElement('ol');
            entries.className = 'log-entries';
            details.append(summary, entries);
            group.appendChild(details);
            content.prepend(group);
            // Keep the log bounded
            while (content.children.length > 40) content.lastElementChild.remove();
        }
        if (!group.classList.contains('is-current')) {
            // The current turn and the one before it start open; older turns collapse
            [...content.children].forEach((g, i) => {
                const current = g === group;
                g.classList.toggle('is-current', current);
                g.querySelector('details').open = i < 2;
                g.querySelector('.log-turn-title').textContent = current ? `This turn · ${g.dataset.label}` : g.dataset.label;
            });
        }
        return group;
    }

    /**
     * Animate an attack up to the moment it lands, when the game shows what it did.
     * The attacker's way home and the target's shake go on after that, see attackSettled.
     * @param {number} attackerIndex - Attacker index
     * @param {Player} attackerPlayer - Attacking player
     * @param {number|null} defenderIndex - Defender index
     * @param {Player} defenderPlayer - Defending player
     * @returns {Promise} - resolves at contact
     */
    async animateAttack(attackerIndex, attackerPlayer, defenderIndex, defenderPlayer) {
        const { from, to } = this.attackEls(attackerIndex, attackerPlayer, defenderIndex, defenderPlayer);
        if (!from) return;

        // Attacker lunges at its target, then the target takes the hit. The arrow would lie over the moving card
        Fx.clearArrows();
        Sfx.play('attack');
        const lunge = Fx.lunge(from.querySelector('.card') || from, to);
        const card = from.querySelector('.card');
        const hit = defenderIndex === null ? to : (to && to.querySelector('.card')) || to;
        const attacker = attackerPlayer.monsterSpaces[attackerIndex].card;
        const weight = attacker ? getAttackStrength(attacker) : undefined;
        await lunge.contact;
        Sfx.play('hit', 0, { weight });
        this._attackMotion = Promise.all([lunge.done, Fx.impact(hit, 'danger', defenderIndex === null ? null : { from: card, weight })]);
    }

    /**
     * Resolves once the last attack has stopped moving
     */
    async attackSettled() {
        await this._attackMotion;
    }

    /**
     * A trap was just sprung: its face flips up on the board (see animateBoardChanges) and a banner names it
     */
    async showTrapActivated(owner, trap) {
        Sfx.play('trap', Fx.SLAM_MS);
        Fx.announce({
            text: `${this.isYou(owner) ? 'You spring' : `${owner.name} springs`} ${describeCard(trap)}: ${getTrapName(trap.value)}`,
            tone: 'react',
            cards: [trap],
            duration: 1500
        });
        await delay(900);
    }

    /**
     * A Queen cancelled a trap as it activated
     */
    async showTrapCancelled(canceller, queen, owner, trap) {
        Sfx.play('cancel');
        const whose = this.isYou(owner) ? 'your' : `${owner.name}'s`;
        Fx.announce({
            text: `${this.isYou(canceller) ? 'Your Queen cancels' : `${canceller.name}'s Queen cancels`} ${whose} ${getTrapName(trap.value)}`,
            tone: 'react',
            cards: [queen, '×', trap],
            duration: 1700
        });
        await delay(1000);
    }

    /**
     * The first player's Battle phase is skipped on turn 1
     */
    showFirstTurnSkip() {
        Fx.announce({
            text: 'No attacks on the first turn: Battle phase skipped',
            tone: 'neutral',
            duration: 1800
        });
        Fx.pulse(document.querySelector('#phase-steps li[data-phase="Battle"]'), 'danger');
    }

    /**
     * An Ace stopped the attacker's Battle phase
     */
    async showBattleEnded(attacker) {
        Sfx.play('battle-end');
        Fx.clearArrows();
        Fx.announce({
            text: `Ace: ${this.isYou(attacker) ? 'your' : `${attacker.name}'s`} Battle phase is over`,
            tone: 'danger',
            duration: 1600
        });
        Fx.pulse(document.querySelector('#phase-steps li[data-phase="Battle"]'), 'danger');
        await delay(900);
    }

    /**
     * A King halved the attacker's strength
     */
    async showKingHalved(attacker, attackerIndex, card) {
        Sfx.play('halve');
        this.updateBoard();
        const halved = applyKingHalvings(getAttackStrength(card), Number(card.kingWeakened) || 1);
        const prefix = attacker === this.game.player ? 'player' : 'bot';
        const space = document.getElementById(`${prefix}-monster-${attackerIndex}`);
        Fx.floatText(space, `÷2 → ${halved}`, 'react');
        Fx.impact(space && space.querySelector('.card'), 'react');
        Fx.announce({
            text: `King halves ${this.ownerLabel(attacker, card)} to ${halved}`,
            tone: 'react',
            cards: [card],
            duration: 1500
        });
        await delay(800);
    }

    /**
     * A Jack sent the attack somewhere else: re-aim the arrow and mark the new target
     */
    async showRedirect(attacker, attackerIndex, oldDefender, oldIndex, newDefender, newIndex) {
        Sfx.play('redirect');
        Fx.clearArrows();
        this._shownAttack = { attackerIndex, attacker, defenderIndex: newIndex, defender: newDefender };
        const { from, to } = this.attackEls(attackerIndex, attacker, newIndex, newDefender);
        const oldTarget = this.attackEls(attackerIndex, attacker, oldIndex, oldDefender).to;
        document.querySelectorAll('.monster-space.attack-target').forEach(el => el.classList.remove('attack-target'));
        document.querySelectorAll('.player-area.direct-attack-target').forEach(el => el.classList.remove('direct-attack-target'));
        to?.classList.add('attack-target');

        if (oldTarget && oldTarget !== to) Fx.arrow(oldTarget, to, 'redirect', { dashed: true });
        Fx.arrow(from, to, 'redirect');
        Fx.impact(to && to.querySelector('.card'), 'redirect');
        const card = newDefender.monsterSpaces[newIndex].card;
        Fx.announce({
            text: `Jack redirects the attack to ${this.ownerLabel(newDefender, card)}`,
            tone: 'redirect',
            cards: [card],
            duration: 1600
        });
        await delay(800);
    }

    /**
     * Banner for how an attack ended; destroyed monsters shatter on the next board render
     */
    showAttackResult(attacker, attackingCard, targetPlayer, targetCard, result) {
        const you = this.game.player;
        const name = p => (this.isYou(p) ? 'You' : p.name);
        const takes = p => `${name(p)} ${this.isYou(p) ? 'take' : 'takes'} ${result.damage}`;

        if (result.direct) {
            Fx.announce({ text: `Direct hit: ${takes(targetPlayer)}`, tone: targetPlayer === you ? 'danger' : 'success' });
            return;
        }
        if (result.attackerDestroyed) this.fxHint(attackingCard.id, 'destroy');
        if (result.defenderDestroyed && targetCard) this.fxHint(targetCard.id, 'destroy');

        let text;
        let hurt = null;
        if (result.attackerDestroyed && result.defenderDestroyed) {
            text = 'Both monsters destroyed. No damage';
        } else if (result.defenderDestroyed) {
            hurt = targetPlayer;
            text = `${this.ownerLabel(targetPlayer, targetCard, true)} is destroyed. ${takes(targetPlayer)}`;
        } else {
            hurt = attacker;
            text = `${this.ownerLabel(attacker, attackingCard, true)} is destroyed. ${takes(attacker)}`;
        }
        Fx.announce({
            text,
            tone: hurt === you ? 'danger' : hurt ? 'success' : 'neutral',
            cards: [attackingCard, '×', targetCard].filter(Boolean),
            duration: 1900
        });
    }

    /**
     * Resolves once the action banners on screen have been up long enough to read (see Fx.whenBannersRead)
     */
    whenBannersRead() {
        return Fx.whenBannersRead();
    }

    /**
     * Banner for a play. Your own summons and traps get only the card animation, since you just made them.
     * @param {Player|null} player - who played it; null for events that always show
     */
    announcePlay(player, text, cards = [], tone) {
        if (player === this.game.player) return;
        Fx.announce({ text, cards, tone: tone || (player ? 'bot' : 'neutral'), duration: player ? 1300 : 1900 });
    }

    /**
     * Animate a card being destroyed
     * @param {number} spaceIndex - Space index
     * @param {string} spaceType - 'monster' or 'trap'
     * @param {Player} player - Card owner
     * @returns {Promise} - Animation completion promise
     */
    async animateDestroy(spaceIndex, spaceType, player) {
        const playerPrefix = player === this.game.player ? 'player' : 'bot';
        const elementSelector = `#${playerPrefix}-${spaceType}-${spaceIndex}`;
        const element = document.querySelector(elementSelector);
        
        if (!element) return Promise.resolve();
        
        const cardElement = element.querySelector('.card');
        if (!cardElement) return Promise.resolve();
        
        cardElement.classList.add('destroyed');
        
        return delay(ANIMATION_DURATION);
    }
}

// How long to hold the cover screen's button before it opens
UI.HOLD_MS = 600;

// Tabletop: a press on "Show hand" longer than this only shows it while held
UI.PEEK_MS = 350;

// When the phone layout is on; keep it the same as the media query in css/styles.css
UI.PHONE = '(max-width: 900px) and (min-height: 540px)';
