/**
 * Game constants
 */
const CARD_TYPES = {
    MONSTER_NORMAL: 'normal',
    MONSTER_BIG: 'big',
    TRAP: 'trap',
    JOKER: 'joker'
};

const CARD_SUITS = {
    HEARTS: 'hearts',
    DIAMONDS: 'diamonds',
    CLUBS: 'clubs',
    SPADES: 'spades',
    JOKER: 'joker'
};

const CARD_VALUES = {
    ACE: 'A',
    TWO: '2',
    THREE: '3',
    FOUR: '4',
    FIVE: '5',
    SIX: '6',
    SEVEN: '7',
    EIGHT: '8',
    NINE: '9',
    TEN: '10',
    JACK: 'J',
    QUEEN: 'Q',
    KING: 'K',
    JOKER: 'JOKER'
};

// Illustrated card faces, keyed by "suit-value". The artwork includes its own corner rank and suit.
const CARD_ART = {
    [`${CARD_SUITS.SPADES}-${CARD_VALUES.ACE}`]: 'assets/cards/ace-of-spades.webp',
    // TODO: Placeholder art for testing. These Aces reuse the Ace of Spades image, which shows a spade
    // in its corners. Replace each with its own suit's artwork (ace-of-hearts.webp, etc.).
    [`${CARD_SUITS.HEARTS}-${CARD_VALUES.ACE}`]: 'assets/cards/ace-of-spades.webp',
    [`${CARD_SUITS.DIAMONDS}-${CARD_VALUES.ACE}`]: 'assets/cards/ace-of-spades.webp',
    [`${CARD_SUITS.CLUBS}-${CARD_VALUES.ACE}`]: 'assets/cards/ace-of-spades.webp'
};

const TRAP_TYPES = {
    ACE: 'End Battle Phase',
    JACK: 'Redirect Attack',
    QUEEN: 'Cancel Trap',
    KING: 'Halve Attack'
};

const PHASES = {
    DRAW: 'Draw',
    SETUP: 'Setup',
    BATTLE: 'Battle',
    END: 'End'
};

// Bot tuning (see tools/simulate.js for how these were chosen)
const BOT_SETTINGS = {
    MISTAKE_RATE: 0.05,   // chance of a blunder: taking the second-best option at a decision
    JUDGEMENT_NOISE: 6,   // random wobble (in health points) on how the bot values each option,
                          // so it misjudges close calls but rarely makes a clearly bad move
    LOW_HP: 15,           // below this, health counts extra (danger and finishing blows)
    JOKER_MARGIN: 5,      // how much better a reset must look before the bot plays the Joker
    PLAN_SHORTLIST: 24    // Setup plans looked ahead in full each turn
};

// The levels offered on the start screen. Win rates are from tools/simulate.js (see README.md).
const BOT_LEVELS = {
    easy: {
        label: 'Easy',
        note: 'Plays for this turn, often misjudges and forgets some of its traps',
        mistakeRate: 0.35,
        noise: 15,
        planShortlist: BOT_SETTINGS.PLAN_SHORTLIST,
        thisTurnOnly: true,  // judges a plan by its own battle, not by your reply
        forgetTrap: 0.4      // chance, each turn, that a trap in its hand is left there
    },
    medium: {
        label: 'Medium',
        note: 'Plans a few turns ahead, with the odd mistake',
        mistakeRate: BOT_SETTINGS.MISTAKE_RATE,
        noise: BOT_SETTINGS.JUDGEMENT_NOISE,
        planShortlist: BOT_SETTINGS.PLAN_SHORTLIST
    },
    hard: {
        label: 'Hard',
        note: 'Weighs every plan and never slips',
        mistakeRate: 0,
        noise: 0,
        planShortlist: 200,
        patience: 6    // turns of its own with no damage to anyone before it starts forcing attacks,
                       // so two careful sides can't wait each other out for the rest of the match
    }
};
const DEFAULT_BOT_LEVEL = 'medium';

// Ways to play, as offered on the start screen
const MATCH_MODES = {
    bot: {
        label: 'Vs Bot',
        note: 'You against the computer',
        twoPlayer: false
    },
    pass: {
        label: 'Pass & Play',
        note: '2 players, one phone. A cover screen hides hands between turns.',
        twoPlayer: true
    },
    tabletop: {
        label: 'Tabletop',
        note: 'Lay a tablet flat. Each side faces its owner.',
        twoPlayer: true,
        needsTablet: true // a phone has no room for two people's sides
    }
};
const DEFAULT_MATCH_MODE = 'bot';

const PLAYER_TYPES = {
    HUMAN: 'human',
    BOT: 'bot'
};

const GAME_SETTINGS = {
    STARTING_HEALTH: 40,
    STARTING_HAND_SIZE: 5,
    MAX_HAND_SIZE: 10,
    MAX_MONSTER_SPACES: 3,
    MAX_TRAP_SPACES: 3,
    JOKER_COUNT: 2, // Jokers shuffled into the deck at the start of a match
    RESHUFFLE_DAMAGE: 0 // Each player takes this much damage whenever the empty deck is rebuilt from the discard pile (0: off)
};

const CARD_STATES = {
    IN_DECK: 'in_deck',
    IN_HAND: 'in_hand',
    ON_FIELD: 'on_field',
    IN_DISCARD: 'in_discard',
    REMOVED: 'removed'
};

const SPACE_TYPES = {
    MONSTER: 'monster',
    TRAP: 'trap'
};

const ANIMATION_DURATION = 500; // milliseconds