/**
 * The sound that goes with each event: every look has all of them, and each starts when it should.
 * jsdom can't make sound, so a stand-in for the browser's audio notes down what it is asked to play.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, skip } = require('./helpers/screen');

const root = path.join(__dirname, '..');

/** A page whose sound is on and ready, with every start noted */
async function listen({ state = 'running', latency = 0 } = {}) {
    const page = openPage();
    const { window } = page;
    page.started = [];
    page.stopped = 0;
    page.fetched = [];
    const node = () => ({ connect() {}, gain: {}, threshold: {}, ratio: {}, attack: {}, release: {} });
    window.AudioContext = class {
        constructor() { this.state = state; this.outputLatency = latency; page.context = this; }
        get currentTime() { return window.performance.now() / 1000; }
        resume() { this.state = 'running'; return Promise.resolve(); }
        createGain() { return node(); }
        createDynamicsCompressor() { return node(); }
        decodeAudioData(bytes) { return Promise.resolve({ name: bytes.name }); }
        createBufferSource() {
            const source = { playbackRate: {}, connect(to) { source.gain = to; }, stop() { page.stopped++; },
                start(at, skip) { page.started.push({ name: source.buffer.name, wait: at * 1000 - window.performance.now(), skip: skip * 1000, rate: source.playbackRate.value, gain: source.gain.gain.value }); } };
            return source;
        }
    };
    window.fetch = url => {
        page.fetched.push(url);
        const name = url.split('/').pop().replace('.wav', '');
        return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ name, slice() { return { name }; } }) });
    };
    page.Sfx = page.read('Sfx');
    page.Sfx.muted = false;
    window.document.dispatchEvent(new window.Event('pointerdown'));
    await page.until(() => page.Sfx._buffers.size >= new Set(page.fetched).size && page.fetched.length, 'the sounds');
    return page;
}
const near = (a, b, by = 30) => assert.ok(Math.abs(a - b) <= by, `${a} is not about ${b}`);

test('a look has a sound for everything the game plays, and the files are there', { skip }, () => {
    const page = openPage();
    const LOOKS = page.read('LOOKS');
    const asked = ['js/ui.js', 'js/game.js', 'js/bot.js'].flatMap(file =>
        [...fs.readFileSync(path.join(root, file), 'utf8').matchAll(/(?:Sfx\.play|playSound|sounds\.set)\(([^)]*)/g)]
            .flatMap(m => [...m[1].split(/, \d|\{/)[0].matchAll(/'([a-z-]+)'/g)].map(x => x[1])))
        .filter(name => !['player', 'trap-space'].includes(name));
    assert.ok(new Set(asked).size >= 18, `only found ${[...new Set(asked)]}`);
    for (const [look, { sounds }] of Object.entries(LOOKS)) {
        asked.forEach(name => assert.ok(sounds[name], `${look} has no sound for ${name}`));
        Object.values(sounds).flatMap(s => s.files).forEach(file => {
            const bytes = fs.readFileSync(path.join(root, `assets/looks/${look}/sfx/${file}.wav`));
            assert.equal(bytes.toString('latin1', 0, 4), 'RIFF');
        });
    }
    page.close();
});

test('a sound starts so that its moment comes at the moment on screen', { skip }, async () => {
    const page = await listen();
    page.Sfx.play('place', 200);
    near(page.started[0].wait, 200);
    // Two lumps meet 420 ms into the fusion, so it starts that much before they meet
    const { at } = page.read('LOOKS').clay.sounds.fusion;
    page.Sfx.play('fusion', at + 100);
    near(page.started[1].wait, 100);
    // No time for the run-up: it is cut short, and the meeting is still on time
    page.Sfx.play('fusion', 100);
    near(page.started[2].wait, 0);
    near(page.started[2].skip, at - 100);
    page.close();
});

test('on slow headphones a sound that is due later sets off sooner, and no sound loses its start', { skip }, async () => {
    const page = await listen({ latency: 0.15 });
    page.Sfx.play('place', 200);
    near(page.started[0].wait, 50);
    page.Sfx.play('hit');
    near(page.started[1].wait, 0);
    assert.equal(page.started[1].skip, 0);
    page.close();
});

test('dealt cards climb a scale, and the next deal starts from the bottom', { skip }, async () => {
    const page = await listen();
    [0, 150, 300].forEach(wait => page.Sfx.play('draw', wait));
    page.Sfx.play('draw', 2000);
    assert.deepEqual(page.started.map(s => s.name), ['draw-1', 'draw-2', 'draw-3', 'draw-1']);
    page.close();
});

test('a strong monster sounds deeper and louder than a weak one', { skip }, async () => {
    const page = await listen();
    page.Sfx.play('hit', 0, { weight: 2 });
    page.Sfx.play('hit', 0, { weight: 10 });
    const [two, ten] = page.started;
    assert.ok(ten.rate < two.rate - 0.1);
    assert.ok(ten.gain > two.gain);
    page.close();
});

test('the first sound waits for the browser to allow it, and a late one is left out', { skip }, async () => {
    const page = await listen({ state: 'suspended' });
    page.context.state = 'suspended';
    let allow;
    const allowed = new Promise(resolve => { allow = () => { page.context.state = 'running'; resolve(); }; });
    page.context.resume = () => allowed;
    page.Sfx.play('place', 400);
    page.Sfx.play('select', -500);
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(page.started.length, 0);
    allow();
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(page.started.map(s => s.name), ['place']);
    page.close();
});

test('a sound that is off stays off, also one already on its way', { skip }, async () => {
    const page = await listen();
    page.Sfx.play('draw', 200);
    assert.equal(page.started.length, 1);
    page.Sfx.muted = true;
    assert.equal(page.stopped, 1);
    page.Sfx.play('draw', 200);
    assert.equal(page.started.length, 1);
    page.Sfx.muted = false;
    page.Sfx.play('draw', 200);
    assert.equal(page.started.length, 2);
    page.close();
});
