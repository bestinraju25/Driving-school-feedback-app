// Sounds are made here with Web Audio, except the bee (src/bee.mp3) and any files the family adds on its page.
// They start with the guest's first tap, because phones do not allow sound before that.
export function build(ctx, out) {
  const now = () => ctx.currentTime, G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const room = ctx.createConvolver(), len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
  room.buffer = ir; room.connect(G(.32, out));
  const fx = G(.55, out), music = G(.0001, out); fx.connect(G(.25, room)); music.connect(G(.5, room));
  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const tone = (f, t, dur, vol, to = fx, type = 'sine', slide) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + .02);
  };
  const pluck = (f, t, vol, to = fx) => { tone(f, t, 1.5, vol, to); tone(f * 2, t, .7, vol * .3, to); tone(f * 5.4, t, .09, vol * .18, to); }; // a small thumb piano
  // wings: a real bee, softened a little
  const wing = G(.0001, fx), soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 3600; soft.Q.value = .8;
  soft.connect(wing);
  let reel = null, pitch = 1; // the bee recording, going round
  const bee = buf => { reel?.stop(); reel = ctx.createBufferSource(); reel.buffer = buf; reel.loop = true; reel.playbackRate.value = pitch; reel.connect(soft); reel.start(); };
  const buzz = (dur, vol = .22, bend = 1.2) => { const t = now(), g = wing.gain; g.cancelScheduledValues(t); g.setTargetAtTime(vol * 1.6, t, .12); g.setTargetAtTime(.0001, t + dur * .7, dur * .14); if (reel) { const r = reel.playbackRate; r.cancelScheduledValues(t); r.setTargetAtTime(bend, t, .2); r.setTargetAtTime(1, t + dur * .45, dur * .2); } };
  let hum = 0;
  const S = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99, 880];
  // background: four slow chords and a wandering lullaby on top
  const chords = [[146.83, 220, 369.99], [123.47, 246.94, 369.99], [98, 246.94, 293.66], [110, 220, 329.63]];
  let beat = 0, at = 0, spot = 4;
  const step = until => { while (at < until) {
    if (beat % 8 === 0) for (const f of chords[(beat / 8) % 4]) { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = Math.random() * 8 - 4; l.type = 'lowpass'; l.frequency.value = 620; g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(.15, at + 1.4); g.gain.linearRampToValueAtTime(.0001, at + 4.9); o.connect(l).connect(g).connect(music); o.start(at); o.stop(at + 5); }
    if (beat % 2 === 0 ? Math.random() < .85 : Math.random() < .3) { spot = Math.max(0, Math.min(8, spot + Math.floor(Math.random() * 5) - 2)); pluck(S[spot], at, .2, music); }
    beat++; at += .46;
  } };
  return {
    bee, music,
    play: (v = .5) => { music.gain.setTargetAtTime(v, now(), 1.2); at = Math.max(at, now() + .1); }, step: () => step(now() + 1.2), all: end => { at = .05; step(end); },
    fly: speed => { hum += (Math.min(1, speed) - hum) * .2; if (now() > quiet) wing.gain.setTargetAtTime(.0001 + hum * .12, now(), .12); },
    buzz: (d, v, b) => { quiet = now() + d; buzz(d, v, b); },
    click: () => { const t = now(); tone(620, t, .09, .3, fx, 'triangle', 980); },
    pick: girl => { const t = now(); (girl ? [587.33, 739.99, 880] : [293.66, 369.99, 440]).forEach((f, i) => pluck(f, t + i * .07, .3)); },
    pop: () => { const t = now(); tone(260, t, .13, .4, fx, 'sine', 780); },
    talk: k => tone([420, 560, 700, 640][k] * (.92 + Math.random() * .2), now(), .055, .1, fx, 'triangle'),
    key: () => tone(1100 + Math.random() * 260, now(), .05, .09, fx, 'sine'),
    whoosh: () => { const t = now(), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1500, t + .6); f.frequency.exponentialRampToValueAtTime(320, t + 1.5); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.24, t + .55); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); s.connect(f).connect(g).connect(fx); s.start(t); s.stop(t + 1.6); },
    win: () => { const t = now(); [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => pluck(f, t + i * .085, .32)); [587.33, 739.99, 880].forEach(f => pluck(f, t + .85, .22)); },
    tick: i => tone(520 + i * 40, now(), .06, .14, fx, 'triangle')
  };
}
let quiet = 0;
export function makeSound(muted) {
  let ctx = null, kit = null, off = muted, song = null, songOn = false; const files = {};
  const useBee = () => { if (ctx && files.bee) ctx.decodeAudioData(files.bee.slice(0)).then(b => kit.bee(b)).catch(() => { }); };
  const useSong = () => { // the family's own music takes the place of the lullaby
    if (!ctx || !files.music) return; if (!song) { song = new Audio(URL.createObjectURL(files.music)); song.loop = true; const v = ctx.createGain(); v.gain.value = .4; ctx.createMediaElementSource(song).connect(v).connect(ctx.destination); }
    if (song.paused) song.play().then(() => { songOn = true; kit.music.gain.cancelScheduledValues(0); kit.music.gain.setTargetAtTime(.0001, ctx.currentTime, .4); }).catch(() => { });
  };
  const wake = () => {
    if (off) return;
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { off = true; return; }
      const squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination); kit = build(ctx, squash); kit.play(); useBee(); setInterval(() => ctx.state === 'running' && !songOn && kit.step(), 250); }
    if (ctx.state !== 'running') ctx.resume().then(() => { if (!songOn) kit.play(); }).catch(() => { });
    useSong();
  };
  for (const n of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(n, () => { if (!ctx || ctx.state !== 'running' || (files.music && !songOn)) wake(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) { ctx.suspend(); song?.pause(); } else if (!off) wake(); } });
  return new Proxy({ mute(v) { off = v; if (v) { ctx?.suspend(); song?.pause(); } else wake(); }, file(k, v) { files[k] = v; if (k === 'bee') useBee(); }, get state() { return ctx?.state; } }, { get: (o, k) => k in o ? o[k] : (...a) => { if (!off && ctx?.state === 'running') kit[k](...a); } });
}
