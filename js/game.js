/*
 * game.js
 * Main Game controller: turn flow, phases and attack resolution
 */
class Game {
    constructor() {
        this.setupMatch('Player');
    }

    /**
     * Reset all match state: deck, players, board, bot and UI
     * @param {string} playerName
     * @param {string} [botLevel] - key of BOT_LEVELS
     * @param {{mode: string, secondName?: string, sides?: {player: Kit, bot: Kit}}} [match] - key of MATCH_MODES, and the
     *        second person's name. With sides, each side plays its own deck with its own trinkets; otherwise both share one deck.
     *        A Kit is { cards: {suit, value}[], trinkets: string[], health: number, name?: string, brain?: Object } (brain: see Bot)
     */
    setupMatch(playerName, botLevel = DEFAULT_BOT_LEVEL, match = { mode: DEFAULT_MATCH_MODE }) {
        this.botLevel = botLevel;
        this.match = match;
        this.mode = match.mode;
        this.twoPlayer = MATCH_MODES[match.mode].twoPlayer;
        this.player = new Player(PLAYER_TYPES.HUMAN, playerName || 'Player');
        this.bot = this.twoPlayer
            ? new Player(PLAYER_TYPES.HUMAN, match.secondName || 'Player 2')
            : new Player(PLAYER_TYPES.BOT, 'Bot');
        // Both players in the order they were named. With two people, `player` is whoever is looking
        // at the screen and `bot` is the person across from them, and setViewer swaps the two.
        this.seats = [this.player, this.bot];
        // Against the bot you start; two people flip a coin
        if (this.twoPlayer && Math.random() < 0.5) [this.player, this.bot] = [this.bot, this.player];
        this.dealDecks(match.sides);
        this.board = new Board(this.player, this.bot);
        this.ui = new UI(this);
        this.botPlayer = this.twoPlayer ? null : new Bot(this, botLevel, match.sides && match.sides.bot.brain);

        this.currentPhase = PHASES.DRAW;
        this.currentPlayer = this.player;
        this.firstPlayer = this.player; // track who went first
        this.turnCounter = 1;
        this.gameOver = false;
        this.battleEnded = false; // set when an Ace ends the current Battle phase
        this.attackInProgress = false;
        this.awaitingDiscard = false;
        this.setupSteps = [];
        this.jokersPlayed = 0; // Jokers leave the match once played

        // Deal starting hands
        [this.player, this.bot].forEach(p =>
            p.drawCards(p.deck, GAME_SETTINGS.STARTING_HAND_SIZE + Trinkets.amount(p, 'pocket')));

        this.ui.initialize();
    }

    /**
     * Give each side its deck: the one standard deck for both, or its own with its trinkets and health
     * @param {{player: Kit, bot: Kit}} [sides] - see setupMatch
     */
    dealDecks(sides) {
        this.ownDecks = !!sides;
        if (!sides) {
            this.deck = new Deck();
            this.deck.onReshuffle = () => this.handleDeckReshuffle();
            this.player.deck = this.bot.deck = this.deck;
            return;
        }
        [[this.player, sides.player], [this.bot, sides.bot]].forEach(([p, kit]) => {
            p.trinkets = [...kit.trinkets];
            p.maxHealth = kit.health + Trinkets.amount(p, 'bandage');
            p.health = p.maxHealth;
            if (kit.name) p.name = kit.name;
            p.deck = new Deck(kit.cards, p);
            p.deck.onReshuffle = () => this.handleDeckReshuffle(p);
        });
        this.deck = this.player.deck;
    }

    /**
     * @param {string} playerName
     * @param {string} [botLevel] - key of BOT_LEVELS; the current level when left out
     * @param {{mode: string, secondName?: string}} [match] - see setupMatch; the current one when left out
     */
    startNewGame(playerName, botLevel = this.botLevel, match = this.match) {
        this.started = true; // until then there is only a table behind the start screen
        this.setupMatch(playerName, botLevel, match);
        if (this.twoPlayer) this.openTwoPlayerMatch();
        else this.startTurn();
    }

    /**
     * Two people: say who won the coin flip, then hand them the game
     */
    async openTwoPlayerMatch() {
        const first = this.firstPlayer;
        this.ui.addLogMessage(`${first.name} wins the coin flip and goes first`);
        if (this.mode === 'pass') await this.ui.showCover({ kind: 'start', to: first });
        this.setViewer(first);
        if (this.mode !== 'pass') this.ui.showCoinFlip(first);
        this.startTurn();
    }

    /**
     * Two people: turn the screen over to one of them. Everything drawn for `player` is theirs now.
     * @param {Player} viewer
     */
    setViewer(viewer) {
        if (viewer !== this.player) [this.player, this.bot] = [this.bot, this.player];
        this.ui.viewerChanged();
    }

    /**
     * Two people: give the game to `to`, behind a cover screen when they share one phone.
     * Does nothing against the bot, or when they already have it.
     * @param {Player} to
     * @param {Object} cover - what the cover says, see UI.showCover
     * @returns {Promise<boolean>} false when they chose to let things happen without looking at their traps
     */
    async handTo(to, cover) {
        if (!this.twoPlayer || to === this.player) return true;
        const answer = this.mode === 'pass' ? await this.ui.showCover({ ...cover, to }) : 'open';
        this.setViewer(to);
        return answer !== 'pass';
    }

    /**
     * Two people: whether to ask `player` for a trap even when none of theirs fits. Skipping the question
     * would tell the other person which traps are not set.
     */
    mustAskForTraps(player) {
        return this.twoPlayer && player.trapSpaces.some(s => s.card && s.card.active);
    }

    getOpponent(player) {
        return player === this.player ? this.bot : this.player;
    }

    startTurn() {
        if (this.gameOver) return;

        this.battleEnded = false;
        this.setupSteps = []; // what undoSetup can take back, oldest first
        // The one-trap-of-each-type limit applies per player, per turn
        this.player.newTurn();
        this.bot.newTurn();
        this.currentPlayer.resetForNewTurn();

        this.currentPhase = PHASES.DRAW;
        this.ui.updateTurnAndPhase();
        this.tire();
        if (this.gameOver) return;
        this.handleDrawPhase();
    }

    handleDrawPhase() {
        const player = this.currentPlayer;
        const drawCount = (player.hand.length === 0) ? 5 : 1;
        const drawn = player.drawCards(player.deck, drawCount);
        this.ui.addLogMessage(`${player.name} draws ${countCards(drawn.length)}`);
        this.ui.updateGameState();

        // Drawing can rebuild the deck, which deals damage and may end the match
        if (this.gameOver) return;

        const excess = player.hand.length - GAME_SETTINGS.MAX_HAND_SIZE;
        if (excess > 0) {
            if (player === this.player) {
                // Wait for the player to choose; discardExcessCards continues the turn
                this.awaitingDiscard = true;
                this.ui.showDiscardDialog(excess);
                return;
            }
            const toDiscard = this.botPlayer.selectCardsToDiscard(excess);
            player.discardDownToLimit(toDiscard, player.deck);
            this.ui.addLogMessage(`${player.name} discards ${countCards(excess)}`);
        }

        this.finishDrawPhase();
    }

    /**
     * Discard the cards the human chose after going over the hand limit, then continue the turn
     * @param {Array} cards
     */
    discardExcessCards(cards) {
        if (!this.awaitingDiscard) return false;

        const excess = this.player.hand.length - GAME_SETTINGS.MAX_HAND_SIZE;
        if (!cards || cards.length !== excess) {
            this.ui.showDiscardDialog(excess);
            return false;
        }

        this.player.discardDownToLimit(cards, this.player.deck);
        this.ui.addLogMessage(`${this.player.name} discards ${countCards(excess)}`);
        this.awaitingDiscard = false;
        this.finishDrawPhase();
        return true;
    }

    finishDrawPhase() {
        this.currentPhase = PHASES.SETUP;
        this.ui.updateGameState();

        if (this.currentPlayer === this.bot) {
            const turn = this.turnCounter;
            setTimeout(() => {
                if (!this.gameOver && this.turnCounter === turn) this.botPlayer.takeTurn();
            }, 600);
        }
    }

    /**
     * The empty deck was rebuilt from the discard pile: both players take damage, if that rule is on
     * @param {Player} [owner] - whose deck it is, when each side has its own
     */
    handleDeckReshuffle(owner = null) {
        const damage = GAME_SETTINGS.RESHUFFLE_DAMAGE;
        this.ui.playSound('shuffle');
        if (damage <= 0) {
            this.ui.addLogMessage(`${owner ? `${owner.name}'s` : 'The'} deck ran out and was reshuffled from the discard pile`);
            this.ui.announcePlay(null, owner ? `${owner === this.player ? 'Your' : `${owner.name}'s`} deck reshuffled` : 'Deck reshuffled', [], 'neutral');
            this.ui.updateGameState();
            return;
        }
        this.player.takeDamage(damage);
        this.bot.takeDamage(damage);
        this.ui.addLogMessage(`The deck ran out and was reshuffled. Both players take ${damage} damage`);
        this.ui.announcePlay(null, `Deck reshuffled: both players take ${damage}`, [], 'danger');
        this.ui.updateGameState();
        this.checkForGameOver();
    }

    /**
     * With decks of their own, two careful sides could go on for ever. So late in the match every turn tires
     * the player whose turn it is, more and more.
     */
    tire() {
        const late = this.turnCounter - GAME_SETTINGS.TIRED_AFTER;
        if (!this.ownDecks || late <= 0) return;
        const player = this.currentPlayer;
        const damage = Math.ceil(late / 2);
        player.takeDamage(damage);
        const you = player === this.player;
        this.ui.addLogMessage(`The long match tires ${you ? 'you' : player.name}: ${damage} damage`);
        this.ui.announcePlay(null, `${you ? 'You are' : `${player.name} is`} tired: ${damage} damage`, [], 'danger');
        this.ui.updateGameState();
        this.checkForGameOver();
    }

    /**
     * Advance the human player's phase (End Phase button / Space)
     */
    endCurrentPhase() {
        if (this.gameOver || this.currentPlayer !== this.player) return;
        if (this.attackInProgress || this.awaitingDiscard) return;

        switch (this.currentPhase) {
            case PHASES.SETUP:
                if (!this.isAttackAllowedThisTurn(this.player)) {
                    this.ui.addLogMessage(`${this.player.name}'s Battle phase is skipped: no attacks on the first turn`);
                    this.ui.showFirstTurnSkip();
                    this.endBattlePhase();
                } else if (this.player.skipBattleThisTurn) {
                    this.player.skipBattleThisTurn = false;
                    this.ui.addLogMessage(`${this.player.name}'s Battle phase is skipped due to Joker`);
                    this.endBattlePhase();
                } else {
                    this.enterBattlePhase();
                }
                return;
            case PHASES.BATTLE:
                this.endBattlePhase();
                return;
            case PHASES.END:
                // The End phase finishes on its own once upkeep is settled
                return;
        }
    }

    /**
     * The cards placed this Setup phase can't be taken back any more, so they count (see UI.countCards)
     */
    settleSetup() {
        const steps = this.setupSteps.splice(0);
        if (steps.length > 0) this.ui.countCards(steps);
    }

    enterBattlePhase() {
        this.settleSetup();
        this.currentPhase = PHASES.BATTLE;
        this.ui.updateGameState();
    }

    /**
     * Move the current player into the End phase. Safe to call more than once.
     */
    enterEndPhase() {
        if (this.currentPhase === PHASES.END) return false;

        this.settleSetup();
        this.currentPhase = PHASES.END;
        // King's halving only lasts until the end of battle
        [this.player, this.bot].forEach(p => {
            p.monsterSpaces.forEach(space => {
                if (space.card) space.card.kingWeakened = false;
            });
        });
        this.resetAttackedFlags();
        return true;
    }

    /**
     * End the human player's Battle phase and run their End phase
     */
    endBattlePhase() {
        if (this.enterEndPhase()) this.handleEndPhase();
    }

    /**
     * Human End phase: pay fusion upkeep if needed, then end the turn.
     * The bot runs its own End phase in Bot.takeTurn.
     */
    handleEndPhase() {
        const fusionCount = this.board.countActiveFusions(this.player);
        if (fusionCount > this.freeUpkeep(this.player)) {
            // handleFusionUpkeep ends the turn once the player confirms
            this.ui.showFusionUpkeepDialog(fusionCount);
        } else if (fusionCount > 0) {
            this.handleFusionUpkeep([]); // held by Binding thread
        } else {
            this.ui.updateGameState();
            this.scheduleEndTurn();
        }
    }

    /**
     * How many of a player's fusions need no upkeep card each End phase
     */
    freeUpkeep(player) {
        return Trinkets.amount(player, 'thread');
    }

    /**
     * End the turn after a short pause so the End phase is visible.
     * Guarded so a turn can only be ended once.
     */
    scheduleEndTurn() {
        const turn = this.turnCounter;
        setTimeout(() => {
            if (!this.gameOver && this.turnCounter === turn && this.currentPhase === PHASES.END) {
                this.endTurn();
            }
        }, 800);
    }

    endTurn() {
        if (this.gameOver) return;

        // Traps arm at the end of the turn they were set
        this.activateJustPlacedTraps(this.currentPlayer);

        const ended = this.currentPlayer;
        if (ended.attacks === 0 && this.turnCounter > 1 && ended.health < ended.maxHealth && ended.has('spring')) {
            const before = ended.health;
            ended.heal(Trinkets.amount(ended, 'spring'));
            this.trinketWorks(ended, 'spring', `heals ${ended.health - before}`);
            this.ui.updateGameState();
        }
        this.currentPlayer = this.getOpponent(ended);
        this.turnCounter++;
        if (this.twoPlayer) this.handTo(this.currentPlayer, { kind: 'turn', from: ended }).then(() => this.startTurn());
        else this.startTurn();
    }

    /**
     * Arm the traps a player set this turn
     * @param {Player} player
     */
    activateJustPlacedTraps(player) {
        for (const space of player.trapSpaces) {
            if (space.card && space.card.justPlaced) {
                space.card.justPlaced = false;
                space.card.active = true;
            }
        }
        this.ui.updateGameState();
    }

    /**
     * Pay fusion upkeep: one monster card per fusion kept. The fusions not kept break apart, keeping their stronger card.
     * @param {Array} sacrificeCards - monster cards from hand or field (not fusions)
     * @param {boolean} isBot
     * @param {number[]} [keep] - monster spaces of the fusions to pay for; by default the strongest ones
     */
    handleFusionUpkeep(sacrificeCards, isBot = false, keep = null) {
        const player = isBot ? this.bot : this.player;
        const fusionSpaces = player.monsterSpaces
            .map((space, i) => (space.card && space.card.isFusion ? i : null))
            .filter(i => i !== null);
        const strength = i => calculateMonsterStrength(player.monsterSpaces[i].card);
        let kept = keep
            ? [...new Set(keep)].filter(i => fusionSpaces.includes(i))
            : [...fusionSpaces].sort((a, b) => strength(b) - strength(a));

        const valid = (sacrificeCards || [])
            .filter(card => card && isMonsterCard(card) && !card.isFusion)
            .slice(0, kept.length);
        // Each kept fusion needs its own card, but for the ones a trinket holds
        kept = kept.slice(0, valid.length + this.freeUpkeep(player));

        if (valid.length > 0) player.sacrificeCards(valid, player.deck);
        if (kept.length > valid.length) this.trinketWorks(player, 'thread', 'holds a fusion together');

        // Sacrificing can't remove a fusion, so the spaces still hold them; break apart the ones not kept
        const broken = this.board.breakUnpaidFusions(player, kept);
        if (valid.length > 0 && broken.length > 0) {
            this.ui.addLogMessage(`${player.name} pays fusion upkeep with ${valid.map(describeCard).join(' + ')}`);
        }
        broken.forEach(({ fusion, kept, discarded }) => {
            this.ui.addLogMessage(`${player.name}'s unpaid ${describeCard(fusion)} breaks apart: ${describeCard(kept)} stays, ${describeCard(discarded)} is discarded`);
        });
        if (broken.length > 0) {
            const whose = player === this.player && !this.twoPlayer ? 'Your' : `${player.name}'s`;
            const kept = broken.map(b => describeCard(b.kept)).join(' and ');
            this.ui.announcePlay(null, `${whose} unpaid fusion${broken.length === 1 ? ' breaks' : 's break'} apart: ${kept} stay${broken.length === 1 ? 's' : ''}`,
                broken.map(b => b.kept), 'danger');
        } else if (valid.length > 0) {
            this.ui.addLogMessage(`${player.name} pays fusion upkeep with ${valid.map(describeCard).join(' + ')}`);
        }

        this.ui.updateGameState();
        if (player === this.player) this.scheduleEndTurn();
    }

    /**
     * Check that `player` may take a Setup-phase action right now
     */
    canActInSetup(player) {
        return !this.gameOver && this.currentPlayer === player && this.currentPhase === PHASES.SETUP;
    }

    playMonsterCard(card, spaceIndex, isBot = false) {
        const player = isBot ? this.bot : this.player;
        if (!this.canActInSetup(player) || getCardType(card.value) !== CARD_TYPES.MONSTER_NORMAL) return false;

        const before = this.snapshotSetup(player);
        const res = player.playCard(card, spaceIndex);
        if (res.success) {
            this.setupSteps.push({ ...before, what: describeCard(card), played: card });
            this.ui.addLogMessage(`${player.name} summons ${describeCard(card)}`);
            this.ui.announcePlay(player, `${player.name} summons ${describeCard(card)}`, [card]);
            this.ui.updateGameState();
        }
        return res.success;
    }

    playTrapCard(card, spaceIndex, isBot = false) {
        const player = isBot ? this.bot : this.player;
        if (!this.canActInSetup(player) || getCardType(card.value) !== CARD_TYPES.TRAP) return false;

        const before = this.snapshotSetup(player);
        const res = player.playCard(card, spaceIndex);
        if (res.success) {
            this.setupSteps.push({ ...before, what: 'a trap' });
            this.ui.addLogMessage(`${player.name} sets a trap`);
            this.ui.announcePlay(player, `${player.name} sets a trap`, [{ card, faceDown: true }]);
            this.ui.updateGameState();
        }
        return res.success;
    }

    /**
     * Everything placing a card can change: the player's cards, the discard pile and the cards' own state
     * @param {Player} player
     */
    snapshotSetup(player) {
        const field = [...player.monsterSpaces, ...player.trapSpaces];
        const cards = [...player.hand, ...field.map(s => s.card).filter(Boolean)];
        return {
            player,
            hand: [...player.hand],
            field: field.map(s => s.card),
            discardPile: [...player.deck.discardPile],
            trapsSet: player.trapsSet,
            cards: cards.flatMap(c => [c, ...c.fusionCards]).map(c => [c, { ...c }])
        };
    }

    /**
     * Whether the player has a card from this Setup phase to take back
     */
    canUndo() {
        return this.canActInSetup(this.player) && this.setupSteps.length > 0;
    }

    /**
     * Take back the player's latest card of this Setup phase, with its sacrifices or fusion.
     * Works step by step until the phase ends. A Joker can't be taken back.
     */
    undoSetup() {
        if (!this.canUndo()) return false;
        const { player, hand, field, discardPile, trapsSet, cards, what } = this.setupSteps.pop();
        player.hand = [...hand];
        [...player.monsterSpaces, ...player.trapSpaces].forEach((space, i) => { space.card = field[i]; });
        player.deck.discardPile = [...discardPile];
        player.trapsSet = trapsSet;
        cards.forEach(([card, state]) => Object.assign(card, state));
        this.ui.addLogMessage(`${player.name} takes back ${what}`);
        this.ui.updateGameState();
        return true;
    }

    /**
     * Play Joker: clear the field and both hands, shuffle everything back into the deck,
     * deal fresh hands and skip the Joker player's Battle phase. The Joker is removed
     * from play for the rest of the match. Setup phase only, for players and bot alike.
     * @param {Card} card - Joker card being played
     * @param {boolean} isBot - whether the joker was played by bot
     */
    playJoker(card, isBot = false) {
        const player = isBot ? this.bot : this.player;
        if (!this.canActInSetup(player) || card.value !== CARD_VALUES.JOKER) return false;

        const idx = player.hand.findIndex(c => c.id === card.id);
        if (idx === -1) return false;
        player.hand.splice(idx, 1);

        player.skipBattleThisTurn = true;
        this.board.handleJokerEffect(player, card);
        this.jokersPlayed++;
        this.settleSetup(); // a Joker, and everything before it, stands

        this.ui.addLogMessage(`${player.name} played Joker: board and hands reset, Joker removed from play`);
        this.ui.playSound('joker');
        this.ui.announcePlay(null, `${player === this.player && !this.twoPlayer ? 'You play' : `${player.name} plays`} the Joker: board and hands reset`, [card], player === this.player ? 'you' : 'bot');
        this.ui.updateGameState();
        return true;
    }

    /**
     * Play a big monster using sacrifices
     * @param {Card} card - Big monster card to summon
     * @param {number|null} spaceIndex - Target monster space index (null: first free after sacrificing)
     * @param {Array} sacrifices - Monster cards from hand or field
     * @param {boolean} isBot - Whether the action is for the bot
     * @returns {boolean} - success
     */
    playBigMonster(card, spaceIndex, sacrifices = [], isBot = false) {
        const player = isBot ? this.bot : this.player;
        if (!this.canActInSetup(player) || getCardType(card.value) !== CARD_TYPES.MONSTER_BIG) return false;
        if (!player.hand.some(c => c.id === card.id)) return false;

        // Only monsters the player owns can be sacrificed, and never the summoned card itself
        const owned = c => player.hand.some(h => h.id === c.id) ||
            player.monsterSpaces.some(s => s.card && s.card.id === c.id);
        if (sacrifices.some(c => !c || c.id === card.id || !isMonsterCard(c) || !owned(c))) return false;
        if (getTotalCardValue(sacrifices) < getRequiredSacrificeValue(card)) return false;

        const freesSpace = sacrifices.some(c => player.monsterSpaces.some(s => s.card && s.card.id === c.id));
        if (!player.hasAvailableMonsterSpace() && !freesSpace) return false;

        const before = this.snapshotSetup(player);
        player.sacrificeCards(sacrifices, player.deck);

        let target = spaceIndex;
        if (typeof target !== 'number' || player.monsterSpaces[target].card !== null) {
            target = player.monsterSpaces.findIndex(s => s.card === null);
        }

        const res = player.playCard(card, target);
        if (res.success) {
            this.setupSteps.push({ ...before, what: describeCard(card), played: card });
            this.ui.addLogMessage(`${player.name} summons ${describeCard(card)} (big monster), sacrificing ${sacrifices.map(describeCard).join(' + ')}`);
            this.ui.announcePlay(player, `${player.name} summons big monster ${describeCard(card)}`, [card]);
            if (player.has('marrow')) {
                this.settleSetup(); // the card drawn has been seen, so the summon stands
                this.trinketDraw(player, 'marrow');
            }
            this.ui.updateGameState();
        }
        return res.success;
    }

    /**
     * Create a fusion from two monsters for player or bot
     * @param {Card} monster1 - First monster card
     * @param {Card} monster2 - Second monster card
     * @param {number} targetSpaceIndex - Target space for fusion
     * @param {boolean} isBot - Whether this action is for the bot
     * @returns {Object} - result from player.createFusion
     */
    createFusion(monster1, monster2, targetSpaceIndex, isBot = false) {
        const player = isBot ? this.bot : this.player;
        if (!this.canActInSetup(player)) return { success: false, message: 'Fusions can only be made in your Setup phase' };

        const before = this.snapshotSetup(player);
        const played = [monster1, monster2].find(card => player.hand.includes(card)); // the other is on the field
        const res = player.createFusion(monster1, monster2, targetSpaceIndex);
        if (res.success) {
            this.setupSteps.push({ ...before, what: `the fusion with STR ${res.fusion.fusionStrength}`, played, fusion: res.fusion });
            this.ui.addLogMessage(`${player.name} fuses monsters into a fusion with STR ${res.fusion.fusionStrength}`);
            this.ui.announcePlay(player, `${player.name} fuses ${describeCard(monster1)} + ${describeCard(monster2)} into STR ${res.fusion.fusionStrength}`, [monster1, '+', monster2]);
            this.ui.updateGameState();
        }
        return res;
    }

    /**
     * Resolve one attack, including the chain of trap responses (see runTrapChain).
     * The attack is resolved exactly once.
     * @param {number} attackerIndex - Index of attacker monster
     * @param {number|null} defenderIndex - Index of defender monster or null for direct
     * @param {boolean} isAttackerBot - Whether the attacker is the bot
     * @returns {Object} - attack result
     */
    async processAttack(attackerIndex, defenderIndex, isAttackerBot = false) {
        const attacker = isAttackerBot ? this.bot : this.player;
        const defender = this.getOpponent(attacker);

        if (this.gameOver || this.attackInProgress || this.battleEnded) return { success: false };
        if (this.currentPlayer !== attacker || this.currentPhase !== PHASES.BATTLE) return { success: false };
        if (!this.isAttackAllowedThisTurn(attacker)) return { success: false, message: 'Cannot attack on the first turn' };

        const attackingCard = attacker.monsterSpaces[attackerIndex] && attacker.monsterSpaces[attackerIndex].card;
        if (!attackingCard || !attackingCard.canAttack()) return { success: false, message: 'That monster cannot attack' };
        if (!this.board.getValidAttackTargets(attacker, defender).includes(defenderIndex)) {
            return { success: false, message: 'Invalid attack target' };
        }

        this.attackInProgress = true;
        attackingCard.attackedThisTurn = true;
        attackingCard.charged = getAttackStrength(attackingCard) - calculateMonsterStrength(attackingCard);
        attacker.attacks++;
        if (attackingCard.charged) this.trinketWorks(attacker, 'drum', `adds ${attackingCard.charged} to this attack`);
        let endsBattle = false;

        // Log the attack before any trap response, so the log reads in the order things happen
        const defendingCard = defenderIndex === null ? null : defender.monsterSpaces[defenderIndex].card;
        this.ui.addLogMessage(defendingCard
            ? `${attacker.name}'s ${describeCard(attackingCard)} attacks ${defender.name}'s ${describeCard(defendingCard)}`
            : `${attacker.name}'s ${describeCard(attackingCard)} attacks ${defender.name} directly`);

        try {
            this.ui.showAttackHighlight(attackerIndex, attacker, defenderIndex, defender);

            const attack = { attacker, attackerIndex, attackingCard, defender, targetPlayer: defender, targetIndex: defenderIndex, kingEffect: 0 };
            const stopped = await this.runTrapChain(attack);
            await this.handTo(attacker, { kind: 'back' });
            if (stopped) {
                endsBattle = true;
                return { success: true, trapActivated: true, battleEnded: true };
            }
            const { targetPlayer, targetIndex } = attack;
            const options = { kingEffect: attack.kingEffect };

            // Traps have had their say, so this strike lands. What it does shows at the moment of contact
            await this.ui.animateAttack(attackerIndex, attacker, targetIndex, targetPlayer);
            const targetCard = targetIndex === null ? null : targetPlayer.monsterSpaces[targetIndex].card;
            const result = this.board.handleAttack(attacker, attackerIndex, targetPlayer, targetIndex, options);

            if (result.direct) {
                this.ui.addLogMessage(`${targetPlayer.name} takes ${result.damage} damage`);
            } else if (result.success) {
                if (result.attackerDestroyed) this.ui.addLogMessage(`${attacker.name}'s ${describeCard(attackingCard)} was destroyed`);
                if (result.defenderDestroyed) this.ui.addLogMessage(`${targetPlayer.name}'s ${describeCard(targetCard)} was destroyed`);
                if (result.damage > 0) {
                    const loser = result.attackerDestroyed ? attacker : targetPlayer;
                    this.ui.addLogMessage(`${loser.name} takes ${result.damage} damage`);
                }
            }
            if (result.success) this.ui.showAttackResult(attacker, attackingCard, targetPlayer, targetCard, result);
            if (attacker.health > 0 && targetPlayer.health > 0) this.trinketsAfterAttack(attacker, attackingCard, targetPlayer, targetCard, result);
            this.ui.updateGameState();
            await this.ui.attackSettled();

            this.checkForGameOver();
            return result;
        } finally {
            this.attackInProgress = false;
            attackingCard.charged = 0;
            this.ui.releaseTraps();
            this.ui.clearAttackHighlights();
            this.ui.updateGameState();
            // A human attacker whose battle was ended by an Ace moves straight to their End phase
            if (endsBattle && attacker === this.player && !this.gameOver) this.endBattlePhase();
        }
    }

    /**
     * Trap responses to an attack. The player the attack is aimed at answers first; after each trap
     * the other player may answer it, then the trap's owner may add another, and so on until both
     * players pass in a row. Every trap also opens a cancel chain of Queens (see activateTrapChain).
     * Which traps a player may use depends on where the attack is aimed (see getTrapResponse), and
     * one trap of each type per player per turn keeps the exchange short.
     * @param {Object} attack - { attacker, attackerIndex, attackingCard, defender, targetPlayer, targetIndex, kingEffect, redirected }; updated in place
     * @returns {Promise<boolean>} true when an Ace stopped the attack and ended the Battle phase
     */
    async runTrapChain(attack) {
        const { attacker, attackerIndex, attackingCard } = attack;
        // A direct attack is aimed at the defender
        let responder = attack.targetIndex === null ? attack.defender : attack.targetPlayer;
        let anyTrap = false;
        let passes = 0;
        for (;;) {
            const reaction = await this.getTrapResponse(attack, responder);
            if (!reaction) {
                passes++;
                // Unanswered, or both players passed in a row: the attack goes through
                if (!anyTrap || passes >= 2) {
                    // The traps shown in their slots leave the field
                    this.ui.releaseTraps();
                    return false;
                }
                responder = this.getOpponent(responder);
                continue;
            }
            passes = 0;
            anyTrap = true;

            const activation = await this.activateTrapChain(responder, reaction.trap, attack, reaction.target);
            if (this.gameOver) {
                this.ui.releaseTraps();
                return true;
            }
            if (activation.activated && activation.effective) {
                switch (reaction.trap.value) {
                    case CARD_VALUES.ACE:
                        this.ui.addLogMessage(`Ace ends ${attacker.name}'s Battle phase`);
                        this.battleEnded = true;
                        this.ui.releaseTraps();
                        await this.ui.showBattleEnded(attacker);
                        return true;
                    case CARD_VALUES.KING:
                        // Kings stack: each one halves the attack again
                        attack.kingEffect += 1;
                        attackingCard.kingWeakened = attack.kingEffect;
                        this.ui.addLogMessage(`King halves ${describeCard(attackingCard)} to ${applyKingHalvings(getAttackStrength(attackingCard), attack.kingEffect)}`);
                        await this.ui.showKingHalved(attacker, attackerIndex, attackingCard);
                        break;
                    case CARD_VALUES.JACK: {
                        const from = { player: attack.targetPlayer, index: attack.targetIndex };
                        attack.targetPlayer = reaction.target.player;
                        attack.targetIndex = reaction.target.index;
                        attack.redirected = true;
                        this.ui.addLogMessage(`Jack redirects the attack to ${attack.targetPlayer.name}'s ${describeCard(attack.targetPlayer.monsterSpaces[attack.targetIndex].card)}`);
                        this.ui.updateGameState();
                        await this.ui.showRedirect(attacker, attackerIndex, from.player, from.index, attack.targetPlayer, attack.targetIndex);
                        break;
                    }
                }
            }
            responder = this.getOpponent(responder);
        }
    }

    /**
     * Ask a player (human UI or bot) whether to answer the attack with a trap. Any trap goes unless
     * it would make no sense: a King only for the player the attack is aimed at, an Ace for the
     * attacker only once their own attack has been turned on them, a Jack only with somewhere to send it.
     * @param {Object} attack - see runTrapChain
     * @param {Player} responder
     * @returns {Promise<{trap: Card, target?: {player: Player, index: number}}|null>}
     */
    async getTrapResponse(attack, responder) {
        const type = attack.targetIndex === null ? 'battle-phase' : 'attack';
        const defender = attack.targetIndex === null ? attack.defender : attack.targetPlayer;
        const aimedAtResponder = defender === responder;
        const redirectTargets = this.board.getValidRedirectTargets(attack.attackerIndex, attack.attacker, attack.targetIndex, defender);
        const traps = responder.getActivatableTraps({ type }).filter(t => {
            switch (t.value) {
                case CARD_VALUES.KING: return aimedAtResponder;
                case CARD_VALUES.ACE: return responder !== attack.attacker || aimedAtResponder;
                case CARD_VALUES.JACK: return redirectTargets.length > 0;
                default: return true;
            }
        });
        if (traps.length === 0 && !this.mustAskForTraps(responder)) return null;

        // The context names whoever the attack is aimed at as the defender; the responder may be the other player
        const context = {
            attacker: attack.attacker,
            attackerIndex: attack.attackerIndex,
            defender,
            responder,
            defenderIndex: attack.targetIndex,
            halved: attack.kingEffect,
            redirected: !!attack.redirected
        };
        if (!await this.handTo(responder, { kind: 'attack', attack: context })) return null;
        const choice = responder === this.player
            ? await this.ui.promptTrapResponse({ ...context, traps })
            : await this.botPlayer.chooseDefensiveTrap(context, traps);

        // Validate the choice against the rules before using it
        if (!choice || !choice.trap || !traps.some(t => t.id === choice.trap.id)) return null;
        if (choice.trap.value === CARD_VALUES.JACK) {
            if (!choice.target || !redirectTargets.some(t => t.player === choice.target.player && t.index === choice.target.index)) return null;
        }
        return choice;
    }

    /**
     * Activate a trap, then let the players take turns cancelling the latest trap with a Queen,
     * starting with the trap owner's opponent. A Queen can cancel a Queen; each player has at most
     * one Queen a turn, so the chain is at most two Queens long.
     * @param {Player} owner
     * @param {Card} trap
     * @param {Object} attack - see runTrapChain
     * @param {{player: Player, index: number}} [target] - a Jack's redirect target
     * @returns {Promise<{activated: boolean, effective: boolean}>}
     */
    async activateTrapChain(owner, trap, attack, target = null) {
        if (!this.springTrap(owner, trap)) return { activated: false, effective: false };

        this.ui.addLogMessage(`${owner.name} activates ${describeCard(trap)} (${getTrapName(trap.value)})`);
        this.ui.updateGameState();
        await this.ui.showTrapActivated(owner, trap);
        if (this.trinketsAfterTrap(owner)) return { activated: true, effective: false };

        let latest = trap;
        let latestOwner = owner;
        let effective = true;
        for (;;) {
            const opponent = this.getOpponent(latestOwner);
            const queens = opponent.getActivatableTraps({ type: 'trap', trapValue: latest.value })
                .filter(t => t.value === CARD_VALUES.QUEEN);
            const mayHaveQueen = this.mustAskForTraps(opponent) && !opponent.usedTrapTypes.has(CARD_VALUES.QUEEN);
            if (queens.length === 0 && !mayHaveQueen) break;

            // What the deciding player needs to weigh: the trap at the bottom and whether it stands if they pass
            const chain = { trap, owner, target, effective, latest, latestOwner, attack };
            if (!await this.handTo(opponent, { kind: 'trap', from: latestOwner, trap: latest })) break;
            const queen = opponent === this.player
                ? await this.ui.promptCancelTrap(latest, queens, chain)
                : this.botPlayer.chooseQueenCancel(latest, queens, chain);
            if (!queen || !queens.some(q => q.id === queen.id)) break;

            if (!this.springTrap(opponent, queen)) break;
            this.ui.addLogMessage(latest === trap
                ? `${opponent.name} activates Queen and cancels the ${getTrapName(trap.value)}`
                : `${opponent.name} activates Queen and cancels ${latestOwner.name}'s Queen`);
            this.ui.updateGameState();
            await this.ui.showTrapCancelled(opponent, queen, latestOwner, latest);
            if (this.trinketsAfterTrap(opponent)) return { activated: true, effective: false };
            effective = !effective;
            latest = queen;
            latestOwner = opponent;
        }
        // A cancelled cancel puts the trap back in play
        if (latest !== trap && effective) this.ui.addLogMessage(`${owner.name}'s ${getTrapName(trap.value)} goes through`);
        return { activated: true, effective };
    }

    /**
     * Activate a trap. It stays face up in its slot until a trap answers it or the attack goes
     * through, so any traps shown before it (the ones it answers) leave the field now.
     * @param {Player} owner
     * @param {Card} trap
     * @returns {boolean} whether it was activated
     */
    springTrap(owner, trap) {
        const slot = owner.trapSpaces.findIndex(s => s.card && s.card.id === trap.id);
        this.ui.fxHint(trap.id, 'reveal');
        if (!owner.activateTrap(trap, owner.deck).success) return false;
        this.ui.holdTrap(owner, slot, trap);
        return true;
    }

    // ------------------------------------------------------------------
    // Trinkets that do something at a moment (the ones that only add strength are in utils.js)
    // ------------------------------------------------------------------

    /**
     * Tell what a trinket just did
     * @param {Player} player
     * @param {string} id - key of TRINKETS
     * @param {string} what - e.g. "heals 3"
     */
    trinketWorks(player, id, what) {
        this.ui.addLogMessage(`${player.name}'s ${TRINKETS[id].name} ${what}`);
        this.ui.showTrinket(player, id);
    }

    /**
     * Draw what a trinket gives (one card, or its amount), if the player has it and it hasn't worked yet this turn. A full hand draws nothing.
     */
    trinketDraw(player, id) {
        if (!player.has(id) || player.fired.has(id) || player.hand.length >= GAME_SETTINGS.MAX_HAND_SIZE) return;
        if (id !== 'marrow') player.fired.add(id); // Marrow bone works for every big monster
        const room = GAME_SETTINGS.MAX_HAND_SIZE - player.hand.length;
        const drawn = player.drawCards(player.deck, Math.min(room, TRINKETS[id].amount || 1)).length;
        if (drawn > 0) this.trinketWorks(player, id, `draws ${drawn === 1 ? 'a card' : countCards(drawn)}`);
    }

    trinketsAfterAttack(attacker, attackingCard, targetPlayer, targetCard, result) {
        if (result.defenderDestroyed && targetPlayer !== attacker) this.trinketDraw(attacker, 'streak');
        const lost = [[result.attackerDestroyed, attacker, attackingCard], [result.defenderDestroyed, targetPlayer, targetCard]];
        lost.filter(([destroyed]) => destroyed).forEach(([, owner, card]) => {
            if (!card.isFusion && Trinkets.isRunt(card)) this.trinketDraw(owner, 'nest');
            if (card.isFusion && owner.has('regrowth') && owner.hand.length < GAME_SETTINGS.MAX_HAND_SIZE) {
                const weaker = [...card.fusionCards].sort((a, b) => getCardNumericValue(a.value) - getCardNumericValue(b.value))[0];
                owner.deck.discardPile = owner.deck.discardPile.filter(c => c !== weaker);
                owner.addCardsToHand([weaker]);
                this.trinketWorks(owner, 'regrowth', `brings back ${describeCard(weaker)}`);
            }
        });
    }

    /**
     * @param {Player} owner - who just used a trap
     * @returns {boolean} whether that ended the match
     */
    trinketsAfterTrap(owner) {
        this.trinketDraw(owner, 'salvage');
        if (owner.has('barb')) {
            const damage = Trinkets.amount(owner, 'barb');
            this.getOpponent(owner).takeDamage(damage);
            this.trinketWorks(owner, 'barb', `deals ${damage} damage`);
            this.ui.updateGameState();
            this.checkForGameOver();
        }
        return this.gameOver;
    }

    /**
     * Check both players' healths for game over and end the game if necessary
     */
    checkForGameOver() {
        if (this.gameOver) return;
        const playerOut = this.player.health <= 0;
        const botOut = this.bot.health <= 0;
        if (playerOut && botOut) this.endGame('draw');
        else if (playerOut) this.endGame('bot');
        else if (botOut) this.endGame('player');
    }

    /**
     * End the game and show the game over dialog
     * @param {'player'|'bot'|'draw'} winner
     */
    endGame(winner) {
        this.gameOver = true;
        this.settleSetup(); // conceding ends the Setup phase too
        this.ui.showGameOverDialog(winner);
    }

    /**
     * Find owner of a trap card by scanning both players' trap spaces
     * @param {Card} trap
     * @returns {Player|null}
     */
    findTrapOwner(trap) {
        for (const p of [this.player, this.bot]) {
            if (p.trapSpaces.some(space => space.card && space.card.id === trap.id)) return p;
        }
        return null;
    }

    /**
     * Reset attackedThisTurn flags for all monsters (called at end of battle phase)
     */
    resetAttackedFlags() {
        [this.player, this.bot].forEach(p => {
            for (const space of p.monsterSpaces) {
                if (space.card) space.card.attackedThisTurn = false;
            }
        });
        this.ui.updateGameState();
    }

    /**
     * Determine whether the given player can attack this overall turn.
     * First player (who started the game) cannot attack on overall turn 1. Second player can attack on turn 2.
     * @param {Player} player
     * @returns {boolean}
     */
    isAttackAllowedThisTurn(player) {
        return !(this.turnCounter === 1 && player === this.firstPlayer);
    }

    /**
     * Whether the player's Battle phase this turn will be skipped (first turn or Joker)
     * @param {Player} player
     * @returns {boolean}
     */
    willSkipBattle(player) {
        return !this.isAttackAllowedThisTurn(player) || !!player.skipBattleThisTurn;
    }
}

// Expose for debugging
window.Game = Game;
