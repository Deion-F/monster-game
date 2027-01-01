/**
 * Open the real page (index.html with its scripts) in jsdom, for tests of the screens.
 * jsdom is not part of the repo. To run these tests: npm install --no-save jsdom
 * Without it they are skipped. jsdom has no layout, so sizes and positions still need a real browser.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');

let JSDOM = null;
for (const from of ['jsdom', process.env.JSDOM_PATH].filter(Boolean)) {
    try { ({ JSDOM } = require(from)); break; } catch (e) { /* not installed */ }
}

/**
 * @param {Object} [options]
 * @param {Object|null} [options.saved] - what this browser has saved, by key; null for a browser that refuses to save
 */
function openPage({ width = 1440, height = 900, touch = false, saved = {} } = {}) {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
    const dom = new JSDOM(html.replace(/<script src=.*<\/script>/g, '').replace(/<link .*>/g, ''),
        { runScripts: 'outside-only', url: 'https://example.test/', pretendToBeVisual: true });
    const { window } = dom;
    Object.defineProperty(window, 'innerWidth', { value: width });
    Object.defineProperty(window, 'innerHeight', { value: height });

    if (saved) Object.entries(saved).forEach(([key, value]) => window.localStorage.setItem(key, value));
    else Object.defineProperty(window, 'localStorage', { get() { throw new window.DOMException('blocked', 'SecurityError'); } });

    // What jsdom leaves out. Waits and animations finish at once
    const { HTMLDialogElement, Element } = window;
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.show = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.close = function () {
        if (!this.open) return;
        this.removeAttribute('open');
        this.dispatchEvent(new window.Event('close'));
    };
    Element.prototype.animate = () => ({
        finished: Promise.resolve(), cancel() {}, finish() {}, addEventListener() {}, set onfinish(fn) { fn(); }
    });
    Element.prototype.scrollIntoView = () => {};
    Element.prototype.setPointerCapture = () => {};
    window.document.getAnimations = () => [];
    window.matchMedia = query => {
        const max = /max-width:\s*(\d+)px/.exec(query);
        const min = /min-height:\s*(\d+)px/.exec(query);
        const matches = query === '(hover: none)' ? touch
            : !!max && width <= Number(max[1]) && (!min || height >= Number(min[1]));
        return { matches, addEventListener() {}, removeEventListener() {} };
    };
    const realTimeout = window.setTimeout.bind(window);
    window.setTimeout = (fn, ms, ...args) => realTimeout(fn, 0, ...args);
    // Pictures fetched ahead of time
    const pictures = new Set();
    window.Image = class { set src(address) { pictures.add(address); } };
    const errors = [];
    window.addEventListener('error', e => errors.push(e.error || e.message));

    // One script, so the classes and constants are shared the way they are in a page
    const source = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n');
    window.eval(`${source}\n;window.read = code => eval(code);`);
    window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
    // jsdom sends its own a moment later, which would set the page up a second time
    window.addEventListener('DOMContentLoaded', e => e.stopImmediatePropagation(), true);

    const $ = selector => window.document.querySelector(selector);
    return {
        window,
        document: window.document,
        read: window.read,
        errors,
        pictures,
        $,
        $$: selector => [...window.document.querySelectorAll(selector)],
        click(target) {
            const el = typeof target === 'string' ? $(target) : target;
            if (!el) throw new Error(`Nothing to click at ${target}`);
            el.click();
        },
        /** Let queued timers and promises run until `done()` holds */
        async until(done, what = 'the page to settle') {
            for (let i = 0; i < 3000; i++) {
                if (done()) return;
                await new Promise(resolve => setTimeout(resolve, 1));
            }
            throw new Error(`Gave up waiting for ${what}`);
        },
        close() { window.close(); }
    };
}

module.exports = { openPage, skip: JSDOM ? false : 'jsdom is not installed (npm install --no-save jsdom)' };
