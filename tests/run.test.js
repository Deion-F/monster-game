/**
 * The run: nine fights, what each one offers, and how the deck, trinkets and lives move with the results.
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { createMatch } = require('./helpers/match');

function open(seed = 1, saved = null) {
    const m = createMatch({ seed });
    const store = {};
    if (saved) store.run = saved;
    m.read('window').localStorage = {
        getItem: key => (key in store ? store[key] : null),
        setItem: (key, text) => { store[key] = text; }
    };
    return { m, store, Run: m.read('Run'), ENEMIES: m.read('ENEMIES'), TRINKETS: m.read('TRINKETS'), LADDER: m.read('LADDER') };
}

const list = value => JSON.parse(JSON.stringify(value));

/** Win fights until the given one is to be chosen (counted from 0) */
function climb(Run, fight) {
    Run.start();
    Run.pickStarter(Run.now.starters[0]);
    while (Run.now.fight < fight) {
        Run.fight(0);
        Run.finish('player');
        while (Run.now.stage === 'reward') Run.takeReward(Run.now.options[Run.now.picked].rewards.findIndex(r => !r.taken));
        Run.drop([]);
    }
}

describe('enemies and trinkets', () => {
    test('every theme has an early, a middle and a late enemy, and words for its strength and weakness', () => {
        const { m, ENEMIES } = open();
        Object.entries(m.read('THEMES')).forEach(([id, theme]) => {
            assert.ok(theme.strength && theme.weakness && theme.label, id);
            assert.deepEqual(list(Object.values(ENEMIES).filter(e => e.theme === id).map(e => e.tier).sort()), [1, 2, 3], id);
        });
    });

    test('decks, packs and trinkets of enemies are real', () => {
        const { m, ENEMIES, TRINKETS } = open();
        const readCards = m.read('readCards');
        const real = ({ suit, value }) => ['hearts', 'diamonds', 'clubs', 'spades'].includes(suit) &&
            ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A', 'J', 'Q', 'K'].includes(value);
        Object.entries(ENEMIES).forEach(([id, enemy]) => {
            assert.ok(readCards(enemy.deck).every(real) && readCards(enemy.deck).length >= 15, id);
            assert.ok(enemy.packs.length >= 2 && enemy.packs.every(p => readCards(p).every(real)), id);
            assert.ok(enemy.trinkets.every(t => TRINKETS[t]), id);
            assert.ok(readCards([enemy.face].join(' ')).every(real), id);
        });
        assert.ok(readCards(m.read('STARTER_DECK')).every(real));
        Object.entries(TRINKETS).forEach(([id, t]) => assert.ok(!t.text.includes('{n}') && !t.text.includes('undefined'), id));
    });

    test('later fights are tougher', () => {
        const { LADDER } = open();
        assert.equal(LADDER.length, 9);
        LADDER.slice(1).forEach((fight, i) => assert.ok(fight.health >= LADDER[i].health && fight.tier >= LADDER[i].tier));
    });
});

describe('a run', () => {
    test('starts with the starter deck and one of three trinkets', () => {
        const { m, Run } = open();
        Run.start();
        assert.equal(Run.now.stage, 'starter');
        assert.equal(new Set(Run.now.starters).size, 3);
        Run.pickStarter('nothing');
        assert.equal(Run.now.stage, 'starter');
        const picked = Run.now.starters[1];
        Run.pickStarter(picked);
        assert.deepEqual(list(Run.now.trinkets), [picked]);
        assert.equal(Run.now.deck.length, m.read('readCards')(m.read('STARTER_DECK')).length);
        assert.equal(Run.now.stage, 'choose');
    });

    test('each fight offers three different enemies, each with three rewards you don\'t have yet', () => {
        for (let seed = 1; seed <= 20; seed++) {
            const { Run, ENEMIES, LADDER } = open(seed);
            for (let fight = 0; fight < 9; fight++) {
                climb(Run, fight);
                const { options, trinkets } = Run.now;
                assert.equal(new Set(options.map(o => o.enemy)).size, 3);
                options.forEach(o => {
                    assert.equal(ENEMIES[o.enemy].tier, LADDER[fight].tier);
                    assert.equal(o.rewards.length, 3);
                    assert.ok(o.rewards.some(r => r.cards));
                    assert.ok(o.rewards.every(r => !trinkets.includes(r.trinket)));
                });
                assert.equal(options.filter(o => o.tough).length, fight >= 2 ? 1 : 0);
            }
        }
    });

    test('a win brings two rewards, then room to leave two cards behind, then the next fight', () => {
        const { Run } = open();
        climb(Run, 0);
        Run.fight(1);
        const { sides } = Run.match();
        assert.equal(sides.player.cards.length, Run.now.deck.length);
        assert.equal(sides.bot.health, 18);
        Run.finish('player');
        const before = Run.now.deck.length;
        const at = Run.now.options[1].rewards.findIndex(r => r.cards);
        const won = Run.now.options[1].rewards[at].cards;
        Run.takeReward(at);
        assert.equal(Run.now.stage, 'reward', 'two of the three are yours');
        Run.takeReward(null);
        assert.equal(Run.now.stage, 'drop');
        assert.equal(Run.now.deck.length, before + won.length);
        Run.drop(['2♥', '2♦', '3♥']);
        assert.equal(Run.now.deck.length, before + won.length - 2);
        assert.ok(!Run.now.deck.includes('2♥') && Run.now.deck.includes('3♥'));
        assert.equal(Run.now.fight, 1);
        assert.equal(Run.now.stage, 'choose');
    });

    test('a Tough enemy has more health and a trinket more, and gives all three rewards', () => {
        const { Run, ENEMIES, LADDER } = open(3);
        climb(Run, 3);
        const at = Run.now.options.findIndex(o => o.tough);
        const option = Run.now.options[at];
        assert.equal(Run.healthOf(option, 3), LADDER[3].health + 6);
        assert.equal(option.trinkets.length, ENEMIES[option.enemy].trinkets.length + 1);
        Run.fight(at);
        Run.finish('player');
        Run.takeReward(0);
        assert.equal(Run.now.stage, 'reward');
        Run.takeReward(0); // the same one again is not a second reward
        assert.equal(Run.now.stage, 'reward');
        Run.takeReward(1);
        assert.equal(Run.now.stage, 'reward');
        Run.takeReward(2);
        assert.equal(Run.now.stage, 'drop');
    });

    test('the last fights bring enemies with more trinkets than their own', () => {
        const { Run, ENEMIES, LADDER } = open(5);
        climb(Run, 8);
        assert.equal(LADDER[8].extra, 2);
        Run.now.options.forEach(o => assert.equal(o.trinkets.length, ENEMIES[o.enemy].trinkets.length + 2 + (o.tough ? 1 : 0)));
    });

    test('a loss costs a life and you choose again, a draw costs nothing, the third loss ends it', () => {
        const { Run } = open();
        climb(Run, 1);
        Run.fight(0);
        Run.finish('draw');
        assert.equal(Run.now.lives, 3);
        assert.equal(Run.now.stage, 'choose');
        [2, 1].forEach(lives => {
            Run.fight(0);
            Run.finish('bot');
            assert.equal(Run.now.lives, lives);
            assert.equal(Run.now.stage, 'choose');
            assert.equal(Run.now.fight, 1);
        });
        Run.fight(0);
        Run.finish('bot');
        assert.equal(Run.now.stage, 'over');
        assert.equal(Run.record.best, 1);
    });

    test('the ninth win is the run won', () => {
        const { Run } = open();
        climb(Run, 8);
        Run.fight(2);
        Run.finish('player');
        assert.equal(Run.now.stage, 'won');
        assert.deepEqual(list(Run.record), { runs: 1, wins: 1, best: 9 });
    });

    test('is still there on the next visit, and a damaged one starts afresh with the record kept', () => {
        const first = open();
        climb(first.Run, 2);
        const again = open(9, first.store.run);
        assert.deepEqual(list(again.Run.now), list(first.Run.now));
        const broken = JSON.parse(first.store.run);
        broken.run.deck[0] = '99♥';
        const fixed = open(9, JSON.stringify(broken));
        assert.equal(fixed.Run.now, null);
        assert.equal(fixed.Run.record.best, 2);
        assert.equal(open(9, 'not json').Run.now, null);
    });
});

describe('practice', () => {
    test('any enemy, at any strength, with the deck you pick', () => {
        const { m, Run } = open();
        Object.keys(m.read('THEMES')).forEach(theme => [1, 2, 3].forEach(tier => {
            const mirror = Run.practice({ theme, tier, deck: 'mirror' });
            assert.deepEqual(list(mirror.player.cards), list(mirror.bot.cards));
            assert.ok(mirror.bot.health > 0);
        }));
        const starter = Run.practice({ theme: 'fire', tier: 1, deck: 'starter' });
        assert.equal(starter.player.trinkets.length, 0);
        climb(Run, 3);
        assert.deepEqual(list(Run.practice({ theme: 'sea', tier: 3, deck: 'run' }).player.trinkets), list(Run.now.trinkets));
    });
});
