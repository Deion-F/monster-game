// How much each trinket, and each build, is worth: late decks against the six late enemies, with and without them.
//   node tools/trinket-sim.js alone [games per enemy] [--part=1/4]   every trinket on its own, in a deck of its theme
//   node tools/trinket-sim.js builds [games per enemy] [--part=1/4] [--only=Rush]  the builds below, whole and with one trinket less
// Parts can run side by side; add up their lines.
const { load } = require('./run-sim.js');

const BUILDS = {
    'Little giants': { trinkets: ['runts', 'twins', 'thread'], deck: '2♣ 2♥ 3♣ 3♦ 3♥ 3♠ 4♣ 4♣ 4♦ 4♥ 4♠ 4♠ 5♣ 5♦ 5♥ 6♣ 6♥ 7♣ K♠ J♥ K♦ J♣' },
    'One suit': { trinkets: ['petal', 'strain', 'regrowth'], deck: '3♣ 4♣ 4♣ 5♣ 5♣ 6♣ 6♣ 6♣ 7♣ 7♣ 7♣ 8♣ 3♦ 5♥ 4♠ J♣ J♣ K♦ K♠ Q♣' },
    'Trap engine': { trinkets: ['trigger', 'salvage', 'barb', 'double'], deck: '3♠ 4♠ 5♠ 6♠ 6♠ 7♠ 7♠ 5♦ 6♦ 4♥ 5♥ 6♥ J♠ J♠ K♠ K♠ K♦ Q♠ J♣ A♣' },
    'The wall': { trinkets: ['bedrock', 'skin', 'thorns', 'spring'], deck: '3♦ 4♦ 5♦ 6♦ 6♦ 7♦ 7♦ 7♦ 8♦ 4♣ 5♣ 6♥ 5♠ K♦ K♦ K♠ A♦ J♠' },
    'Rush': { trinkets: ['ember', 'drum', 'streak', 'fang'], deck: '3♥ 4♥ 5♥ 5♥ 6♥ 6♥ 6♥ 7♥ 7♥ 7♥ 8♥ 5♣ 4♦ 5♠ J♥ J♠ K♦' },
    'Full house': { trinkets: ['pack', 'nest', 'runts'], deck: '3♣ 3♥ 4♣ 4♣ 4♥ 4♥ 4♦ 4♦ 4♠ 4♠ 5♣ 5♥ 6♦ 6♠ 6♥ 7♣ 7♥ J♦ K♠ J♥' },
    'Giant feast': { trinkets: ['altar', 'marrow', 'tread'], deck: '3♦ 4♥ 4♣ 5♦ 5♥ 5♣ 5♠ 6♥ 6♣ 6♠ 8♠ 8♣ 9♦ 9♥ 10♠ 7♦ K♦ K♠ J♠' }
};

(async () => {
    const args = process.argv.slice(2);
    const games = Number(args.find(a => /^\d+$/.test(a))) || 4;
    const [part, parts] = ((args.find(a => a.startsWith('--part=')) || '--part=1/1').slice(7)).split('/').map(Number);
    const option = name => (args.find(a => a.startsWith(`--${name}=`)) || '').slice(name.length + 3);
    const box = load(100 + part);
    box.read(option('try') || '0'); // other numbers, as in run-sim.js
    const readCards = box.read('readCards');
    const { TRINKETS, ENEMIES, STYLES } = Object.fromEntries(['TRINKETS', 'ENEMIES', 'STYLES'].map(n => [n, box.read(n)]));
    const late = Object.values(ENEMIES).filter(e => e.tier === 3);
    const rung = box.read('LADDER')[6];
    const tell = async (name, deck, trinkets) => {
        let won = 0;
        for (const e of late) for (let i = 0; i < games; i++) {
            const { winner } = await box.playMatch(rung.level, {
                player: { cards: readCards(deck), trinkets, health: 40 },
                bot: { name: e.name, cards: readCards(e.deck), trinkets: e.trinkets, health: rung.health, brain: { ...rung.brain, style: STYLES[e.theme] } }
            }, 'expert');
            if (winner === 'player') won++;
        }
        console.log(`${name}\t${won}\t${late.length * games}`);
    };
    const jobs = [];
    if (args[0] === 'builds') {
        Object.entries(BUILDS).filter(([name]) => name.includes(option('only'))).forEach(([name, b]) => {
            jobs.push([`${name}\twhole`, b.deck, b.trinkets], [`${name}\tno trinkets`, b.deck, []]);
            b.trinkets.forEach(id => jobs.push([`${name}\twithout ${TRINKETS[id].name}`, b.deck, b.trinkets.filter(t => t !== id)]));
        });
    } else {
        late.forEach(e => {
            jobs.push([`${e.theme}\tnone`, e.deck, []]);
            Object.keys(TRINKETS).filter(id => TRINKETS[id].theme === e.theme || TRINKETS[id].theme === null)
                .forEach(id => jobs.push([`${e.theme}\t${TRINKETS[id].name}`, e.deck, [id]]));
        });
    }
    for (const job of jobs.filter((_, i) => i % parts === part - 1)) await tell(...job);
})();
