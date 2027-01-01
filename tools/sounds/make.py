"""
The game's sounds, made from scratch with sines and noise, so there is no licence to track.
One set per look:  python3 tools/sounds/make.py clay   ->  assets/looks/clay/sfx/*.wav  (needs numpy)

The files are plain WAV on purpose: every phone can play it, and it starts on the first sample,
which a compressed file does not. js/looks.js says which event plays which file, and how far into
the file its moment comes (the "at" of fusion and trap).
"""
import os, sys, wave
import numpy as np

SR = 22050
R = np.random.default_rng(7)


def T(d): return np.arange(int(d * SR)) / SR
def env(t, a, d): return np.minimum(t / max(a, 1e-4), 1) * np.exp(-np.maximum(t - a, 0) / d)
def noise(d): return R.standard_normal(int(d * SR))
def st(k): return 2 ** (k / 12)


def band(x, lo, hi, s=1.5):
    X = np.fft.rfft(x, 2 * len(x)); f = np.fft.rfftfreq(2 * len(x), 1 / SR) + 1e-3
    return np.fft.irfft(X / (1 + (lo / f) ** (2 * s)) / (1 + (f / hi) ** (2 * s)))[:len(x)]


def glide(t, a, b, k):
    f = b + (a - b) * np.exp(-t / k)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def sweep(d, pts, width=.5):
    """Noise through a band that moves: pts = [(time, centre Hz)]"""
    n = int(d * SR); x = noise(d); w = 1024; h = 256; win = np.hanning(w); f = np.fft.rfftfreq(w, 1 / SR) + 1
    xp = np.pad(x, w); o = np.zeros(n + 2 * w); tt = [p[0] for p in pts]; lf = [np.log2(p[1]) for p in pts]
    for i in range(0, n + w, h):
        c = np.interp((i - w / 2) / SR, tt, lf)
        o[i:i + w] += np.fft.irfft(np.fft.rfft(xp[i:i + w] * win) * np.exp(-.5 * ((np.log2(f) - c) / width) ** 2)) * win / 1.5
    return o[w:w + n] / (np.std(o) + 1e-9)


def mix(d, *parts):
    """parts: (start s, gain, samples)"""
    y = np.zeros(int(d * SR) + 1)
    for s, g, x in parts:
        i = int(s * SR); x = x[:max(0, len(y) - i)]; y[i:i + len(x)] += g * x
    return y


def nb(d, lo, hi, a=.001, k=.02):
    x = band(noise(d), lo, hi)
    return x / (np.std(x) + 1e-9) * env(T(d), a, k)


def th(d, a, b, k, dec, at=.002):
    """A soft thump: a tone that drops from a to b Hz"""
    return glide(T(d), a, b, k) * env(T(d), at, dec)


def room(x, size, wet, bright):
    """One small room shared by every sound of a look, so they sit together"""
    t = T(size * 3); ir = band(R.standard_normal(len(t)), 180, bright) * np.exp(-t / (size * .55))
    ir /= np.sqrt(np.sum(ir ** 2)); ir[:int(.006 * SR)] = 0
    n = len(x) + len(ir)
    return np.pad(x, (0, len(ir))) + wet * np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)


PENT = [0, 2, 4, 7, 9]


def clay():
    """Thumps with a falling pitch for lumps landing, wobbling filtered noise for squashing"""
    s = {}
    plop = lambda f, g=1, dec=.04: mix(.2, (0, g, th(.2, 1.9 * f, f, .018, dec)), (0, .14 * g, nb(.06, 1.3 * f, 6.5 * f, .001, .01)))

    def squish(d, pts, slow=9, fast=26):
        n = int(d * SR)
        wob = .55 + .45 * np.sin(2 * np.pi * np.cumsum(np.linspace(slow, fast, n)) / SR)
        return sweep(d, pts, .33) * wob
    # A phone's speaker plays next to nothing below 250 Hz, so each deep thump carries a quieter copy an octave up
    deep = lambda d, a, b, k, dec, up=.3: th(d, a, b, k, dec) + up * th(d, 2 * a, 2 * b, k, dec * .8) + .4 * up * th(d, 3 * a, 3 * b, k, dec * .6)
    rise = lambda d, p=1.3: np.linspace(.25, 1, int(d * SR)) ** p

    for i, p in enumerate(PENT):
        s[f'draw-{i + 1}'] = mix(.16, (0, 1, th(.16, 230 * st(p), 120 * st(p), .018, .032)), (0, .16, nb(.06, 300, 1500, .001, .010)), (.012, .05, nb(.05, 1200, 3200, .002, .008)))
    s['select'] = mix(.1, (0, .8, th(.08, 300, 430, .02, .02)), (0, .06, nb(.03, 600, 2400, .001, .006)))
    s['place'] = mix(.28, (0, 1, deep(.28, 170, 82, .03, .06)), (0, .22, nb(.1, 200, 1300, .001, .018)), (.02, .07, nb(.1, 900, 2600, .004, .02)))
    # Pressed flat under a thumb: no ring, a little smear as the thumb lifts
    s['trap-set'] = mix(.34, (0, .8, th(.2, 140, 92, .03, .04)), (0, .3, nb(.12, 180, 900, .003, .03)), (.07, .16, sweep(.16, [(0, 420), (.16, 980)], .35) * env(T(.16), .05, .035)))
    s['fusion'] = mix(.8, (0, 1, squish(.42, [(0, 330), (.25, 760), (.42, 1500)]) * rise(.42) * .26), (.02, .25, glide(T(.38), 90, 190, .25) * np.linspace(0, 1, int(.38 * SR))), (.42, 1.15, th(.3, 120, 70, .03, .08)), (.42, .3, nb(.12, 250, 1600, .001, .02)), (.47, .55, th(.1, 300, 760, .03, .028)))
    # A lump that can't keep its shape: it wobbles up, then pops into something else
    jt = T(.5); jf = 190 + 260 * (jt / .5) ** 1.5 + 46 * np.sin(2 * np.pi * 9 * jt) * (.4 + jt)
    s['joker'] = mix(.95, (0, .42, np.sin(2 * np.pi * np.cumsum(jf) / SR) * np.minimum(jt / .03, 1) * (.35 + .65 * jt / .5)), (0, .12, squish(.5, [(0, 400), (.5, 1700)], 9, 9) * rise(.5)), (.52, 1, th(.22, 210, 92, .03, .07)), (.52, .32, nb(.1, 300, 2200, .001, .018)), (.60, .5, plop(390)), (.69, .5, plop(520)))
    s['shuffle'] = mix(.85, *[(.055 * i + .008 * (i % 3), .45 + .05 * (i % 4), plop(118 * st([0, 7, 4, 9, 2, 7, 0, 9, 4, 12, 7, 14][i]), 1, .024)) for i in range(12)])
    s['attack'] = mix(.36, (0, .34, sweep(.3, [(0, 260), (.3, 1150)], .38) * np.sin(np.pi * np.linspace(0, 1, int(.3 * SR)) ** .7) ** 1.5), (0, .22, glide(T(.3), 95, 240, .3) * np.sin(np.pi * np.linspace(0, 1, int(.3 * SR)) ** .7)))
    s['hit'] = mix(.34, (0, 1.2, deep(.34, 210, 58, .025, .075, .4)), (0, .5, nb(.12, 250, 2600, .0008, .016)), (.03, .16, sweep(.18, [(0, 900), (.18, 350)], .35) * env(T(.18), .01, .05)))
    s['destroy'] = mix(.6, (0, .35, sweep(.3, [(0, 1100), (.3, 260)], .35) * env(T(.3), .02, .1)), *[(.10 + .085 * i, .6 * .72 ** i, th(.12, 190 - 12 * i, 100, .02, .03)) for i in range(5)])
    s['damage'] = mix(.42, (0, 1, deep(.2, 230, 96, .03, .045, .5)), (.13, .8, deep(.24, 180, 74, .035, .06, .5)), (0, .2, nb(.1, 260, 1500, .002, .02)))
    s['trap'] = mix(.75, (0, .5, sweep(.3, [(0, 240), (.3, 1700)], .3) * np.linspace(0, 1, int(.3 * SR)) ** 1.6 * .5), (.05, .3, glide(T(.25), 70, 210, .5) * np.linspace(0, 1, int(.25 * SR))), (.3, 1.2, th(.3, 260, 62, .03, .08)), (.3, .55, nb(.1, 300, 3000, .0008, .018)), (.37, .4, th(.14, 190, 110, .02, .04)))
    # Queen: a palm comes down on it, the air goes out
    s['cancel'] = mix(.6, (0, .9, th(.2, 320, 110, .03, .05)), (0, .4, nb(.1, 300, 2200, .001, .016)), (.06, .26, sweep(.34, [(0, 1500), (.34, 300)], .4) * env(T(.34), .03, .1)), (.06, .3, glide(T(.34), 330, 105, .14) * env(T(.34), .03, .1)))
    # Jack: bent sideways and let go
    bt = T(.44); bf = 210 + 190 * np.exp(-bt / .12) * np.sin(2 * np.pi * 8.5 * bt) + 90 * bt / .44
    s['redirect'] = mix(.6, (0, .55, np.sin(2 * np.pi * np.cumsum(bf) / SR) * env(bt, .012, .17)), (0, .16, squish(.3, [(0, 500), (.3, 1300)], 9, 14) * env(T(.3), .03, .1)), (.34, .7, plop(300)))
    # King: a wire through the lump, and the two halves fall, one after the other
    s['halve'] = mix(.72, (0, .3, sweep(.2, [(0, 2300), (.2, 700)], .28) * env(T(.2), .05, .05)), (.17, 1, plop(190, 1, .05)), (.33, .9, plop(95, 1, .07)), (.33, .2, nb(.1, 200, 1200, .001, .02)))
    # Ace: a full stop
    s['battle-end'] = mix(.8, (0, 1.1, deep(.34, 240, 66, .03, .08, .5)), (0, .5, nb(.14, 250, 2400, .0008, .02)), (.2, 1.1, deep(.5, 150, 55, .04, .13, .6)), (.2, .3, nb(.14, 180, 1100, .001, .03)))
    s['turn'] = mix(.46, (0, .7, plop(196, 1, .05)), (.12, .9, plop(294, 1, .07)))
    s['phase'] = mix(.2, (0, .7, plop(220, 1, .035)))
    s['victory'] = mix(1.9, *[(.11 * i, .55 + .05 * i, plop(147 * st(k), 1, .06)) for i, k in enumerate([0, 4, 7, 12, 16])], (.55, .18, squish(.34, [(0, 400), (.34, 1500)]) * rise(.34)), *[(.9 + .012 * i, .75, mix(.8, (0, 1, th(.8, 2.0 * f, f, .02, .2)), (0, .3, th(.8, 4 * f, 2 * f, .02, .09)))) for i, f in enumerate([147, 185, 220, 294])], (.9, .8, th(.4, 130, 73, .03, .12)), (1.16, .4, plop(440)), (1.27, .4, plop(588)))
    sag = T(.8)
    s['defeat'] = mix(1.9, *[(.2 * i, .8, plop(f, 1, .08)) for i, f in enumerate([220, 185, 147])], (.62, .45, np.sin(2 * np.pi * np.cumsum(150 - 78 * (sag / .8) ** .7 + 5 * np.sin(2 * np.pi * 6 * sag)) / SR) * env(sag, .03, .36)), (.62, .14, sweep(.8, [(0, 900), (.8, 220)], .4) * env(sag, .05, .3)), (1.36, 1, deep(.4, 140, 58, .04, .11, .5)), (1.36, .25, nb(.14, 180, 1000, .002, .03)))
    return {k: room(v, .09, .22, 2600) for k, v in s.items()}


LOOKS = {'clay': clay}
# How loud each sound is next to the others. Often heard means quieter
LEVEL = {'draw': .5, 'select': .34, 'place': .66, 'trap-set': .56, 'fusion': .85, 'joker': .8, 'shuffle': .5, 'attack': .4, 'hit': .9,
         'destroy': .72, 'damage': .66, 'trap': .9, 'cancel': .78, 'redirect': .7, 'halve': .74, 'battle-end': .95, 'turn': .5, 'phase': .34,
         'victory': .8, 'defeat': .74}


def finish(name, x):
    """Cut the silence off the end, set the loudness by the loudest 60 ms, and round off the peaks"""
    i = np.nonzero(np.abs(x) > np.max(np.abs(x)) * .004)[0][-1]
    x = x[:i + 1].copy(); f = min(int(.03 * SR), len(x)); x[-f:] *= np.linspace(1, 0, f)
    w = int(.06 * SR); p = np.convolve(x ** 2, np.ones(w) / w, 'same')
    x = np.tanh(x * .26 * LEVEL['draw' if name.startswith('draw') else name] / np.sqrt(p.max()) * 1.15) / 1.15
    return np.clip(x, -.89, .89)


if __name__ == '__main__':
    for look in sys.argv[1:] or LOOKS:
        out = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'looks', look, 'sfx'); os.makedirs(out, exist_ok=True)
        total = 0
        for name, x in LOOKS[look]().items():
            x = finish(name, x); path = os.path.join(out, f'{name}.wav')
            with wave.open(path, 'wb') as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
            total += os.path.getsize(path)
            X = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
            n = int(.06 * SR); loud = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same').max())
            on = np.nonzero(np.abs(x) > .25 * np.abs(x).max())[0][0] / SR * 1000
            print(f'{name:11s} {len(x) / SR:.2f}s peak {np.abs(x).max():.2f} loud {loud:.2f} first {on:4.0f}ms loudest {np.argmax(np.abs(x)) / SR * 1000:4.0f}ms '
                  f'above 250 Hz {X[f > 250].sum() / X.sum():4.0%}')
        print(look, total // 1024, 'KB')
