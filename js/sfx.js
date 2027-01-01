/**
 * Sound effects. Each look has its own set (see js/looks.js); each event plays one of its files from
 * assets/looks/<look>/sfx. They go through the browser's audio clock, so a sound that belongs to a moment
 * on screen starts at that moment and not whenever the browser gets round to it.
 * A file that is missing or can't be decoded stays silent; the game never waits on a sound.
 */
class Sfx {
    static _muted = Sfx.loadMuted();
    static _files = new Map();    // address -> Promise of its bytes, fetched before there is anywhere to play them
    static _buffers = new Map();  // address -> AudioBuffer
    static _playing = new Set();  // sounds on their way or playing
    static _ladder = { at: -Infinity, step: 0 };

    static loadMuted() {
        try { return localStorage.getItem('sfx-muted') === '1'; } catch (e) { return false; }
    }

    static get muted() { return Sfx._muted; }

    /** Turning the sound off also stops what is playing or already on its way */
    static set muted(muted) {
        Sfx._muted = muted;
        if (muted) Sfx._playing.forEach(source => { try { source.stop(); } catch (e) { /* not started yet */ } });
    }

    static setMuted(muted) {
        Sfx.muted = muted;
        try { localStorage.setItem('sfx-muted', muted ? '1' : '0'); } catch (e) { /* per-viewer convenience only */ }
    }

    /**
     * Fetch the sounds of the look that is on, so the first one is there when it is needed
     */
    static preload() {
        if (typeof fetch !== 'function') return Promise.resolve();
        const names = new Set(Object.values(Look.current.sounds).flatMap(event => event.files));
        return Promise.all([...names].map(name => {
            const url = Look.file(`sfx/${name}.wav`);
            if (!Sfx._files.has(url)) {
                Sfx._files.set(url, fetch(url).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
            }
            return Sfx._decode(url);
        }));
    }

    static _decode(url) {
        return Sfx._files.get(url).then(async bytes => {
            if (!bytes || !Sfx._ctx || Sfx._buffers.has(url)) return;
            try {
                Sfx._buffers.set(url, await Sfx._ctx.decodeAudioData(bytes.slice(0)));
            } catch (e) { /* stays silent */ }
        });
    }

    /**
     * A browser only lets a page make sound after a tap or a key. Also brings the sound back after a
     * phone call or a locked screen.
     */
    static wake() {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        if (!Sfx._ctx) {
            Sfx._ctx = new Context({ latencyHint: 'interactive' });
            // Several sounds at once are held down together instead of crackling
            const limit = Sfx._ctx.createDynamicsCompressor();
            limit.threshold.value = -9;
            limit.ratio.value = 8;
            limit.attack.value = 0.002;
            limit.release.value = 0.12;
            limit.connect(Sfx._ctx.destination);
            Sfx._out = limit;
            Sfx.preload();
        }
        if (Sfx._ctx.state !== 'running') Sfx._ctx.resume().catch(() => { /* not from a tap */ });
    }

    /**
     * @param {string} name - an event in the look's sounds
     * @param {number} [wait] - ms until the moment on screen that the sound belongs to
     * @param {Object} [how]
     * @param {number} [how.weight] - the strength on the card: a 2 sounds small and light, a 10 deep and heavy
     */
    static play(name, wait = 0, { weight } = {}) {
        const event = Look.current.sounds[name];
        if (!event || Sfx.muted || !Sfx._ctx) return;
        const due = performance.now() + wait + (event.wait || 0); // the moment itself
        const url = Look.file(`sfx/${Sfx._pick(event, due)}.wav`);
        const start = () => Sfx._start(url, due, event, weight);
        if (Sfx._ctx.state === 'running' && Sfx._buffers.has(url)) start();
        else if (Sfx._files.has(url)) {
            // The very first sound can come before the browser is ready; one that is late by then is left out
            Promise.all([Sfx._ctx.resume(), Sfx._decode(url)]).then(start).catch(() => { /* stays silent */ });
        }
    }

    /** One of the event's files: any, or the next one up while they follow each other closely */
    static _pick(event, due) {
        const files = event.files;
        if (!event.ladder) return files[Math.floor(Math.random() * files.length)];
        const on = due - Sfx._ladder.at < 400;
        Sfx._ladder = { at: due, step: on ? Sfx._ladder.step + 1 : 0 };
        return files[Sfx._ladder.step % files.length];
    }

    static _start(url, due, event, weight) {
        const buffer = Sfx._buffers.get(url), ctx = Sfx._ctx;
        if (Sfx.muted || !buffer) return;
        const time = (due - performance.now()) / 1000;
        if (time < -0.12) return;
        // Headphones and some phones play everything a little late: start that much sooner, where there is time
        const late = Math.min(0.2, ctx.outputLatency || ctx.baseLatency || 0);
        const runUp = (event.at || 0) / 1000;
        const begin = Math.max(0, time - runUp - late);
        const skip = Math.max(0, runUp - Math.max(0, time)); // the part of the run-up there is no time for

        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        // Weight by pitch and loudness, and never twice exactly the same
        const heavy = weight === undefined ? null : Math.min(1, Math.max(0, (weight - 2) / 12));
        source.playbackRate.value = (heavy === null ? 1 : 1.22 - 0.44 * heavy) * (event.ladder || event.at ? 1 : 0.97 + Math.random() * 0.06);
        gain.gain.value = (event.volume || 1) * (heavy === null ? 1 : 0.78 + 0.34 * heavy);
        source.connect(gain);
        gain.connect(Sfx._out);
        source.onended = () => Sfx._playing.delete(source);
        Sfx._playing.add(source);
        source.start(ctx.currentTime + begin, skip);
    }
}

// Any of these may be the tap that lets sound start, depending on the browser
['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(type =>
    document.addEventListener(type, () => Sfx.wake(), { capture: true, passive: true }));
window.addEventListener('load', () => Sfx.preload());
