/**
 * Visual effects layered over the board: banners, attack arrows, card motion and ghosts.
 * Purely cosmetic. Game logic only waits on the promises some of these return.
 */
class Fx {
    static reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    /**
     * Fixed, click-through layer that holds arrows, ghosts and floating text
     */
    static layer() {
        let layer = document.getElementById('fx-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'fx-layer';
            layer.setAttribute('aria-hidden', 'true');
            document.body.appendChild(layer);
        }
        return layer;
    }

    /**
     * Run a Web Animation; resolves when it ends (or right away if unsupported)
     */
    static play(el, keyframes, options) {
        if (!el || typeof el.animate !== 'function') return Promise.resolve();
        return el.animate(keyframes, options).finished.catch(() => {});
    }

    /**
     * Whether something is drawn upside down on this screen: on a tabletop each side faces its owner
     */
    static turned(el) {
        const body = document.body.classList;
        if (!el || !body.contains('mode-tabletop')) return false;
        return body.contains('flipped') !== !!el.closest('.bot-area, .bot-stats, .bot-hand-corner');
    }

    static center(rect) {
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }

    /**
     * Show a short banner over the middle of the board. Each banner stays up for at least
     * Fx.BANNER_MIN_VISIBLE ms before the next one replaces it, so it can be read; banners
     * announced sooner wait their turn.
     * @param {Object} opts
     * @param {string} opts.text - What happened
     * @param {string} [opts.tone] - you | bot | danger | success | react | redirect | neutral
     * @param {Array<Card|{card: Card, faceDown: boolean}|string>} [opts.cards] - mini cards; strings are connectors
     * @param {number} [opts.duration] - ms before it fades
     */
    static announce(opts) {
        Fx._queue.push(opts);
        Fx._showNextBanner();
    }

    /**
     * Resolves once every queued banner has been up long enough to read.
     * The bot waits on this before its next action so the banners keep pace with the game.
     */
    static whenBannersRead() {
        if (!Fx._bannerLocked && Fx._queue.length === 0) return Promise.resolve();
        return new Promise(resolve => Fx._readWaiters.push(resolve));
    }

    /**
     * Drop the banner on screen and any still waiting
     */
    static clearBanners() {
        Fx._queue.length = 0;
        document.querySelector('.fx-banner')?.remove();
    }

    static _showNextBanner() {
        if (Fx._bannerLocked) return;
        const next = Fx._queue.shift();
        if (!next) {
            Fx._readWaiters.splice(0).forEach(resolve => resolve());
            return;
        }
        Fx._renderBanner(next);
        Fx._bannerLocked = true;
        setTimeout(() => {
            Fx._bannerLocked = false;
            Fx._showNextBanner();
        }, Fx.BANNER_MIN_VISIBLE);
    }

    static _renderBanner({ text, tone = 'neutral', cards = [], duration = 1700 }) {
        const host = document.querySelector('.board-panel');
        if (!host) return;
        host.querySelector('.fx-banner')?.remove();

        const banner = document.createElement('div');
        banner.className = `fx-banner tone-${tone}`;
        banner.setAttribute('aria-hidden', 'true');
        if (cards.length) {
            const row = document.createElement('div');
            row.className = 'fx-banner-cards';
            cards.forEach(item => row.appendChild(Fx.chip(item)));
            banner.appendChild(row);
        }
        const label = document.createElement('span');
        label.className = 'fx-banner-text';
        label.textContent = text;
        banner.appendChild(label);
        host.appendChild(banner);

        Fx.play(banner, [
            { opacity: 0, transform: 'translate(-50%, -50%) scale(0.92)' },
            { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }
        ], { duration: 180, easing: 'ease-out' });

        clearTimeout(Fx._bannerTimer);
        Fx._bannerTimer = setTimeout(() => {
            Fx.play(banner, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' })
                .then(() => banner.remove());
        }, duration);
    }

    /**
     * A small card face (or back) for banners
     */
    static chip(item) {
        const el = document.createElement('span');
        if (typeof item === 'string') {
            el.className = 'fx-connector';
            el.textContent = item;
            return el;
        }
        const card = item.card || item;
        el.className = 'fx-chip';
        if (item.faceDown) {
            el.classList.add('fx-chip-back');
        } else {
            el.classList.add('has-art');
            el.style.backgroundImage = CardArt.paint(card);
            // The picture's own rank is too small to read at this size
            const name = document.createElement('span');
            name.className = 'fx-chip-name';
            name.textContent = card.isFusion ? card.fusionStrength
                : card.value === CARD_VALUES.JOKER ? card.getSuitSymbol() : describeCard(card);
            el.appendChild(name);
        }
        return el;
    }

    /**
     * Fit an arrow's picture around its points, which stay in window coordinates. A picture as large as
     * the screen costs a phone a whole extra screen of memory each time an arrow fades or pulses.
     */
    static _frame(svg, points) {
        const room = 24; // for the head, the width of the line and its glow
        const xs = points.map(p => p.x), ys = points.map(p => p.y);
        const x = Math.floor(Math.min(...xs) - room), y = Math.floor(Math.min(...ys) - room);
        const w = Math.ceil(Math.max(...xs) + room) - x, h = Math.ceil(Math.max(...ys) + room) - y;
        svg.setAttribute('width', w);
        svg.setAttribute('height', h);
        svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
        svg.style.left = `${x}px`;
        svg.style.top = `${y}px`;
    }

    /**
     * Draw an arrow between two elements, from edge to edge
     * @returns {SVGElement|null}
     */
    static arrow(fromEl, toEl, tone = 'you', { dashed = false, breathing = false } = {}) {
        if (!fromEl || !toEl) return null;
        const a = fromEl.getBoundingClientRect();
        const b = toEl.getBoundingClientRect();
        const p = Fx.center(a);
        const q = Fx.center(b);
        const len = Math.hypot(q.x - p.x, q.y - p.y);
        if (len < 1) return null;
        const ux = (q.x - p.x) / len;
        const uy = (q.y - p.y) / len;
        // Distance from a rect's center to its edge along the arrow's direction
        const edge = (r) => Math.min(
            ux ? (r.width / 2) / Math.abs(ux) : Infinity,
            uy ? (r.height / 2) / Math.abs(uy) : Infinity
        );
        const start = edge(a) + 6;
        const end = edge(b) + 10;
        if (start + end >= len) return null;
        const x1 = p.x + ux * start, y1 = p.y + uy * start;
        const x2 = q.x - ux * end, y2 = q.y - uy * end;

        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', `fx-arrow tone-${tone}${breathing ? ' breathing' : ''}`);
        Fx._frame(svg, [{ x: x1, y: y1 }, { x: x2, y: y2 }]);

        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        if (dashed) line.setAttribute('stroke-dasharray', '7 6');
        svg.appendChild(line);

        // Arrowhead: a triangle pointing along the line
        const size = 12;
        const px = -uy, py = ux;
        const head = document.createElementNS(ns, 'polygon');
        head.setAttribute('points', [
            `${x2 + ux * 4},${y2 + uy * 4}`,
            `${x2 - ux * size + px * size * 0.6},${y2 - uy * size + py * size * 0.6}`,
            `${x2 - ux * size - px * size * 0.6},${y2 - uy * size - py * size * 0.6}`
        ].join(' '));
        svg.appendChild(head);

        Fx.layer().appendChild(svg);
        (Fx._arrows = Fx._arrows || []).push(svg);

        if (!dashed && !Fx.reducedMotion()) {
            const drawn = Math.hypot(x2 - x1, y2 - y1);
            line.style.strokeDasharray = `${drawn}`;
            Fx.play(line, [{ strokeDashoffset: drawn }, { strokeDashoffset: 0 }], { duration: 260, easing: 'ease-out' });
            Fx.play(head, [{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: 300 });
        }
        return svg;
    }

    /**
     * An arrow arcing over the board from one card to another, so it stays easy to see even
     * between neighbouring cards. It leaves from the upper part of the first card and lands on
     * the upper part of the second, bowing away from the board's middle.
     */
    static curvedArrow(fromEl, toEl, tone = 'redirect', { breathing = false } = {}) {
        if (!fromEl || !toEl) return null;
        const a = fromEl.getBoundingClientRect();
        const b = toEl.getBoundingClientRect();
        const p = { x: a.left + a.width / 2, y: a.top + a.height * 0.3 };
        const q = { x: b.left + b.width / 2, y: b.top + b.height * 0.3 };
        const len = Math.hypot(q.x - p.x, q.y - p.y);
        if (len < 1) return null;
        // Bow perpendicular to the line, toward the top of the screen (or left, for a vertical line)
        let nx = -(q.y - p.y) / len, ny = (q.x - p.x) / len;
        if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
        const bow = Math.max(70, len * 0.45);
        const c = { x: (p.x + q.x) / 2 + nx * bow, y: (p.y + q.y) / 2 + ny * bow };

        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', `fx-arrow tone-${tone}${breathing ? ' breathing' : ''}`);
        Fx._frame(svg, [p, c, q]); // a curve never leaves the triangle of its three points

        // Stop short of the target so the head sits on its edge of the curve
        const tx = q.x - c.x, ty = q.y - c.y, tl = Math.hypot(tx, ty);
        const ux = tx / tl, uy = ty / tl;
        const size = 14;
        const end = { x: q.x - ux * size, y: q.y - uy * size };
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', `M ${p.x} ${p.y} Q ${c.x} ${c.y} ${end.x} ${end.y}`);
        path.setAttribute('fill', 'none');
        svg.appendChild(path);

        const px = -uy, py = ux;
        const head = document.createElementNS(ns, 'polygon');
        head.setAttribute('points', [
            `${q.x},${q.y}`,
            `${end.x + px * size * 0.6},${end.y + py * size * 0.6}`,
            `${end.x - px * size * 0.6},${end.y - py * size * 0.6}`
        ].join(' '));
        svg.appendChild(head);

        Fx.layer().appendChild(svg);
        (Fx._arrows = Fx._arrows || []).push(svg);
        return svg;
    }

    /**
     * Remove one arrow right away
     */
    static removeArrow(svg) {
        if (!svg) return;
        svg.remove();
        Fx._arrows = (Fx._arrows || []).filter(a => a !== svg);
    }

    static clearArrows() {
        (Fx._arrows || []).forEach(svg => {
            Fx.play(svg, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).then(() => svg.remove());
        });
        Fx._arrows = [];
    }

    /**
     * Attacker draws back, lunges part of the way toward its target, flattens against it and springs back
     * @returns {{contact: Promise, done: Promise}} contact: it touches the target, done: it is home again
     */
    static lunge(el, targetEl) {
        if (!el) return { contact: Promise.resolve(), done: Promise.resolve() };
        if (Fx.reducedMotion()) {
            return {
                contact: delay(150),
                done: Fx.play(el, [{ opacity: 1 }, { opacity: 0.6 }, { opacity: 1 }], { duration: 300 })
            };
        }
        let dx = 0, dy = -14;
        if (targetEl) {
            const a = Fx.center(el.getBoundingClientRect());
            const b = Fx.center(targetEl.getBoundingClientRect());
            dx = (b.x - a.x) * 0.42;
            dy = (b.y - a.y) * 0.42;
            if (Fx.turned(el)) { dx = -dx; dy = -dy; } // the card moves in its own upside-down space
        }
        el.classList.add('fx-lifted');
        const { stretch, flatten } = Look.current.motion;
        // Each leg has its own easing. One easing over the whole move would shift the moment of contact
        const done = Fx.play(el, [
            { translate: '0 0', scale: '1 1', offset: 0, easing: 'ease-out' },
            { translate: `${-dx * 0.12}px ${-dy * 0.12}px`, scale: '1.04 0.98', offset: 0.34, easing: 'cubic-bezier(.7, 0, 1, .7)' },
            { translate: `${dx}px ${dy}px`, scale: stretch, offset: Fx.CONTACT, easing: 'ease-out' },
            { translate: `${dx * 0.97}px ${dy * 0.97}px`, scale: flatten, offset: Fx.CONTACT + 0.08, easing: 'ease-in-out' },
            { translate: '0 0', scale: '1 1', offset: 1 }
        ], { duration: Fx.LUNGE_MS }).then(() => el.classList.remove('fx-lifted'));
        return { contact: delay(Fx.LUNGE_MS * Fx.CONTACT), done };
    }

    /**
     * Shake an element with a colored ring, for hits and damage
     * @param {HTMLElement} el
     * @param {string} [tone]
     * @param {Object} [blow] - a card that is struck gives way instead of shaking
     * @param {HTMLElement} [blow.from] - what struck it
     * @param {number} [blow.weight] - the strength behind it
     */
    static impact(el, tone = 'danger', blow = null) {
        if (!el) return Promise.resolve();
        el.classList.add(`fx-ring-${tone}`);
        const done = () => el.classList.remove(`fx-ring-${tone}`);
        if (Fx.reducedMotion()) return delay(350).then(done);
        if (blow && blow.from) {
            // Pushed away from the blow, further the heavier it is, and back
            const a = Fx.center(blow.from.getBoundingClientRect()), b = Fx.center(el.getBoundingClientRect());
            const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            const push = (5 + Fx.heft(blow.weight) * 13) * (Fx.turned(el) ? -1 : 1);
            const land = Look.current.motion.land(0.5 + Fx.heft(blow.weight) * 0.6);
            const at = k => `${((b.x - a.x) / len * push * k).toFixed(1)}px ${((b.y - a.y) / len * push * k).toFixed(1)}px`;
            return Promise.all([
                Fx.play(el, [{ translate: '0 0' }, { translate: at(1), offset: 0.2 }, { translate: at(-0.25), offset: 0.6 }, { translate: '0 0' }],
                    { duration: 360, easing: 'ease-out' }),
                Fx.play(el, land.frames, { duration: land.ms })
            ]).then(done);
        }
        return Fx.play(el, [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(5px)' },
            { transform: 'translateX(-3px)' },
            { transform: 'translateX(0)' }
        ], { duration: 360, easing: 'ease-out' }).then(done);
    }

    /** How big a strength is, from 0 (a 2) to 1 (14 and up) */
    static heft(strength = 6) {
        return Math.min(1, Math.max(0, (strength - 2) / 12));
    }

    /**
     * A brief glow, e.g. on the phase tracker when the phase changes
     */
    static pulse(el, tone = 'you') {
        if (!el) return Promise.resolve();
        el.classList.add(`fx-ring-${tone}`);
        return delay(600).then(() => el.classList.remove(`fx-ring-${tone}`));
    }

    /**
     * Text that rises from an element and fades, such as "-5" over a health total
     */
    static floatText(anchorEl, text, tone = 'danger') {
        if (!anchorEl) return;
        const r = anchorEl.getBoundingClientRect();
        const el = document.createElement('span');
        el.className = `fx-float tone-${tone}`;
        el.textContent = text;
        el.style.left = `${r.left + r.width / 2}px`;
        el.style.top = `${r.top}px`;
        if (Fx.turned(anchorEl)) {
            el.classList.add('turned');
            el.style.top = `${r.bottom}px`;
        }
        Fx.layer().appendChild(el);
        const rise = Fx.reducedMotion() ? 0 : 34;
        Fx.play(el, [
            { opacity: 0, transform: 'translate(-50%, 0) scale(0.9)' },
            { opacity: 1, transform: 'translate(-50%, -8px) scale(1.1)', offset: 0.15 },
            { opacity: 1, transform: `translate(-50%, ${-rise * 0.7}px) scale(1)`, offset: 0.7 },
            { opacity: 0, transform: `translate(-50%, ${-rise}px) scale(1)` }
        ], { duration: 1300, easing: 'ease-out' }).then(() => el.remove());
    }

    /**
     * Animate a card that just left a board slot, using a copy at its old position
     * @param {HTMLElement} cardEl - card element to show (a copy of the old one, or a revealed face)
     * @param {DOMRect} rect - the slot's position
     * @param {string} slotClass - 'monster-space' or 'trap-space', so the card keeps its slot styling
     * @param {'destroy'|'leave'|'reveal'} kind
     * @param {boolean} [turned] - draw it upside down, see Fx.turned
     */
    static ghost(cardEl, rect, slotClass, kind = 'leave', turned = false) {
        if (!cardEl || !rect || rect.width === 0) return Promise.resolve();
        const wrap = document.createElement('div');
        wrap.className = `fx-ghost ${slotClass} fx-${kind}${turned ? ' turned' : ''}`;
        Object.assign(wrap.style, {
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`
        });
        cardEl.classList.remove('selected', 'can-attack', 'disabled', 'fx-lifted');
        if (cardEl.getAnimations) cardEl.getAnimations().forEach(a => a.cancel()); // a lunge or shake it was still in
        wrap.appendChild(cardEl);
        Fx.layer().appendChild(wrap);

        const reduced = Fx.reducedMotion();
        const broken = Look.current.motion.destroy;
        if (kind === 'destroy' && !reduced && broken.pieces) {
            // It comes apart: a copy of the card for each piece, cut to its shape once and then only moved
            broken.pieces.forEach(({ clip, hinge, frames }) => {
                const piece = document.createElement('div');
                piece.className = 'fx-piece';
                piece.style.clipPath = clip;
                piece.style.transformOrigin = hinge;
                piece.appendChild(cardEl.cloneNode(true));
                wrap.appendChild(piece);
                Fx.play(piece, frames, { duration: broken.ms, fill: 'forwards' });
            });
            cardEl.remove();
        }
        const frames = {
            destroy: reduced ? [{ opacity: 1 }, { opacity: 0 }] : broken.frames,
            leave: [
                { opacity: 1, transform: 'scale(1)' },
                { opacity: 0, transform: reduced ? 'scale(1)' : 'scale(0.9) translateY(8px)' }
            ],
            // A trap turns over as it rises, and slams down with its face up
            reveal: reduced
                ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
                : [
                    { transform: 'perspective(600px) rotateY(90deg) scale(1)', opacity: 1, offset: 0, easing: 'ease-out' },
                    { transform: 'perspective(600px) rotateY(0deg) scale(1.3)', opacity: 1, offset: Fx.SLAM_MS * 0.6 / Fx.REVEAL_MS, easing: 'cubic-bezier(.7, 0, 1, .7)' },
                    { transform: 'perspective(600px) rotateY(0deg) scale(1.1)', opacity: 1, offset: Fx.SLAM_MS / Fx.REVEAL_MS },
                    { transform: 'perspective(600px) rotateY(0deg) scale(1.1)', opacity: 1, offset: 0.84 },
                    { transform: 'perspective(600px) translateY(-20px) scale(1)', opacity: 0, offset: 1 }
                ]
        }[kind];
        const duration = { destroy: reduced ? 400 : broken.ms, leave: 380, reveal: Fx.REVEAL_MS }[kind];
        if (kind === 'reveal' && !reduced) {
            const land = Look.current.motion.land(1);
            // `rotate` is what turns it to face its owner on a tabletop, so a landing leaves that alone
            Fx.play(wrap, land.frames.map(({ rotate, ...frame }) => frame), { duration: land.ms, delay: Fx.SLAM_MS });
        }
        return Fx.play(wrap, frames, { duration, easing: kind === 'leave' ? 'ease-in-out' : 'linear', fill: 'forwards' }).then(() => wrap.remove());
    }

    /**
     * A card that just arrived somewhere: it flies in from where it was, and lands
     * @param {HTMLElement} el
     * @param {'place'|'draw'} kind
     * @param {number} [wait] - ms to wait first, for staggering
     * @param {Object} [how]
     * @param {DOMRect} [how.from] - where it was: the deck, a hand. Without it the card drops in from just above
     * @param {number} [how.weight] - its strength: a big monster lands harder
     */
    static enter(el, kind = 'place', wait = 0, { from, weight } = {}) {
        if (!el) return Promise.resolve();
        if (Fx.reducedMotion()) {
            return Fx.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: Fx.ENTER_MS[kind], delay: wait, fill: 'backwards' });
        }
        // Uses the individual translate/scale properties so it composes with any
        // transform the card already has (such as its angle in the hand fan)
        const motion = Look.current.motion;
        let start = { translate: '0 -18px', scale: '1.08 1.08', opacity: 0 };
        const to = el.getBoundingClientRect();
        if (from && from.width && to.width) {
            const a = Fx.center(from), b = Fx.center(to), turn = Fx.turned(el) ? -1 : 1;
            const size = (from.height / to.height).toFixed(3);
            start = { translate: `${((a.x - b.x) * turn).toFixed(1)}px ${((a.y - b.y) * turn).toFixed(1)}px`, scale: `${size} ${size}`, opacity: 1 };
        } else if (kind === 'draw') {
            start = { translate: '0 24px', scale: '0.96 0.96', opacity: 0 };
        }
        const flight = Fx.landsAfter(kind);
        const land = motion.land(kind === 'draw' ? 0.6 : 0.55 + Fx.heft(weight) * 0.55);
        el.classList.add('fx-lifted');
        if (wait > 0) Fx.play(el, [{ opacity: 0 }, { opacity: 0 }], { duration: wait }); // not seen before its turn
        Fx.play(el, land.frames, { duration: land.ms, delay: wait + flight });
        return Fx.play(el, [{ ...start, easing: motion.fly }, { translate: '0 0', scale: '1 1', opacity: 1 }],
            { duration: flight, delay: wait, fill: 'backwards' }).then(() => el.classList.remove('fx-lifted'));
    }

    /**
     * Two monsters become one: both are pulled to the slot, pressed together, and the new one springs out
     * @param {HTMLElement} el - the fusion, already in its slot
     * @param {Array<{el: HTMLElement, from: DOMRect|null}>} parts - the two monsters. One without `from` was in the slot
     * @param {string} slotClass - so the two keep their slot styling
     */
    static fuse(el, parts, slotClass = 'monster-space') {
        if (!el) return Promise.resolve();
        el.classList.add('fx-ring-fusion');
        const settle = () => delay(500).then(() => el.classList.remove('fx-ring-fusion'));
        if (Fx.reducedMotion()) {
            return Fx.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: Fx.MEET_MS, fill: 'backwards' }).then(settle);
        }
        const motion = Look.current.motion, slot = el.getBoundingClientRect(), w = slot.width;
        const turned = Fx.turned(el), home = Fx.center(slot);
        parts.forEach((part, i) => {
            const side = i ? 1 : -1;
            const wrap = document.createElement('div');
            wrap.className = `fx-ghost ${slotClass}${turned ? ' turned' : ''}`;
            Object.assign(wrap.style, { left: `${slot.left}px`, top: `${slot.top}px`, width: `${w}px`, height: `${slot.height}px` });
            wrap.appendChild(part.el);
            Fx.layer().appendChild(wrap);
            const a = part.from && part.from.width ? Fx.center(part.from) : home;
            Fx.play(wrap, [
                { translate: `${a.x - home.x}px ${a.y - home.y}px`, scale: '1 1', offset: 0, easing: 'ease-out' },
                { translate: `${side * w * 0.72}px 0px`, scale: '1 1', offset: 0.5, easing: 'cubic-bezier(.6, 0, .9, .6)' },
                { translate: `${side * w * 0.58}px 0px`, scale: '1.05 0.97', offset: 0.72, easing: 'cubic-bezier(.5, 0, 1, .6)' },
                { translate: `${side * w * 0.25}px 0px`, scale: motion.press.scale, offset: 1 }
            ], { duration: Fx.MEET_MS, fill: 'forwards' }).then(() => wrap.remove());
        });
        Fx.play(el, [{ opacity: 0 }, { opacity: 0 }], { duration: Fx.MEET_MS });
        return Fx.play(el, motion.fused.frames, { duration: motion.fused.ms, delay: Fx.MEET_MS }).then(settle);
    }
}

/**
 * How long after it sets off a card lands
 */
Fx.landsAfter = kind => Fx.FLIGHT_MS[kind];
Fx.FLIGHT_MS = { draw: 270, place: 230 };
Fx.ENTER_MS = { draw: 610, place: 570 }; // with the landing
Fx.DEAL_GAP = 150; // between one dealt card and the next
Fx.MEET_MS = 420; // two monsters are pulled together before they are one
Fx.REVEAL_MS = 1600;
Fx.SLAM_MS = 300; // how far into that a trap slams down
Fx.LUNGE_MS = 560;
Fx.CONTACT = 0.62; // how far into the lunge the attacker touches its target

// The shortest time a banner stays up before the next one may replace it
Fx.BANNER_MIN_VISIBLE = 750;
Fx._queue = [];
Fx._readWaiters = [];
Fx._bannerLocked = false;

window.Fx = Fx;
