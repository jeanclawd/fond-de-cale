/* ---------- SOUND: synthesised, no audio files ---------- */
const Sound = (() => {
  let ac, out, noise, muted = false; try { muted = localStorage.getItem('fdc-mute') === '1'; } catch { }
  function wake() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .7; out.connect(g).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state !== 'running') ac.resume().catch(() => { });
  }
  const on = () => ac && !muted && ac.state === 'running';
  function hiss(t, dur, f0, f1, vol, type = 'bandpass', q = 1) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + dur); }
  function tone(t, dur, f0, f1, vol, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur); }
  const play = fn => (...a) => { if (on()) fn(ac.currentTime, ...a); };
  return {
    wake, get muted() { return muted; }, toggle() { muted = !muted; try { localStorage.setItem('fdc-mute', muted ? '1' : '0'); } catch { } },
    turn: play(t => { tone(t, .5, 587, 584, .2, 'triangle'); tone(t + .16, .7, 880, 876, .16, 'triangle'); }),
    card: play(t => hiss(t, .09, 2400, 900, .35, 'bandpass', 1.5)),
    coin: play((t, n = 1) => { for (let i = 0; i < Math.min(n, 6); i++) { tone(t + i * .07, .16, 2100 + i * 90, 2050, .09, 'square'); tone(t + i * .07, .22, 3150, 3100, .06); } }),
    doubt: play(t => { tone(t, .22, 190, 90, .5, 'sawtooth'); hiss(t, .16, 900, 200, .5, 'lowpass'); }),
    splash: play(t => { tone(t, .18, 240, 60, .35); hiss(t + .08, .9, 2600, 260, .5, 'lowpass'); }),
    win: play(t => [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .13, .5, f, f, .2, 'triangle'))),
  };
})();
