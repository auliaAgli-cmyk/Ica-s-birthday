(function () {
  const STATE_KEY = 'birthdayMusicState';
  const melody = [
    ['G4', .35], ['G4', .35], ['A4', .7], ['G4', .7], ['C5', .7], ['B4', 1.4],
    ['G4', .35], ['G4', .35], ['A4', .7], ['G4', .7], ['D5', .7], ['C5', 1.4],
    ['G4', .35], ['G4', .35], ['G5', .7], ['E5', .7], ['C5', .7], ['B4', .7], ['A4', 1.4],
    ['F5', .35], ['F5', .35], ['E5', .7], ['C5', .7], ['D5', .7], ['C5', 1.4]
  ];
  const frequencies = { G4:392, A4:440, B4:493.9, C5:523.3, D5:587.3, E5:659.3, F5:698.5, G5:784 };
  const cycleDuration = melody.reduce((sum, [, duration]) => sum + duration, 0);
  let context = null;
  let startedThisPage = false;
  let instrument = sessionStorage.getItem('birthdayInstrument') || 'triangle';

  function getState() {
    try { return JSON.parse(sessionStorage.getItem(STATE_KEY)) || {}; }
    catch (_) { return {}; }
  }

  function setState(state) {
    sessionStorage.setItem(STATE_KEY, JSON.stringify(state));
  }

  async function ensureContext() {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') await context.resume();
  }

  function playTone(frequency, startTime, duration) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = instrument;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(.12, startTime + .02);
    gain.gain.exponentialRampToValueAtTime(.0001, startTime + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + .05);
  }

  async function start() {
    await ensureContext();
    if (startedThisPage) {
      if (context.state === 'running') return;
      startedThisPage = false;
    }
    if (context.state !== 'running') return;
    startedThisPage = true;
    let state = getState();
    if (!state.startedAt) {
      state.startedAt = Date.now();
      setState(state);
    }

    const elapsed = (Date.now() - state.startedAt) / 1000;
    if (elapsed >= cycleDuration * 2) {
      state.finished = true;
      setState(state);
      return;
    }

    const timelineStart = context.currentTime + .05;
    for (let cycle = 0; cycle < 2; cycle++) {
      const cycleStartTime = cycleDuration * cycle;
      let noteOffset = 0;
      melody.forEach(([note, duration]) => {
        const noteStart = cycleStartTime + noteOffset;
        const noteEnd = noteStart + duration;
        const resumeAt = elapsed;
        if (noteEnd > resumeAt) {
          const startInNote = Math.max(0, resumeAt - noteStart);
          const remainingDuration = duration - startInNote;
          const scheduledDelay = Math.max(0, noteStart - resumeAt);
          playTone(
            frequencies[note],
            timelineStart + scheduledDelay,
            Math.max(.04, remainingDuration * .9)
          );
        }
        noteOffset += duration;
      });
    }
  }

  function injectPanel() {
    if (document.getElementById('birthday-music-panel')) return;
    const panel = document.createElement('div');
    panel.id = 'birthday-music-panel';
    panel.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:30000;display:flex;gap:6px;padding:7px;border-radius:999px;background:rgba(255,255,255,.92);box-shadow:0 8px 24px rgba(53,21,104,.18)';
    panel.innerHTML = '<select id="birthday-instrument" aria-label="Instrumen" style="border:0;border-radius:999px;padding:.45rem;background:#f5efff"><option value="triangle">Triangle</option><option value="sine">Sine</option><option value="square">Square</option></select>';
    document.body.appendChild(panel);
    const select = panel.querySelector('select');
    select.value = instrument;
    select.addEventListener('change', () => {
      instrument = select.value;
      sessionStorage.setItem('birthdayInstrument', instrument);
    });
  }

  window.BirthdayMusic = { start };

  document.addEventListener('DOMContentLoaded', () => {
    injectPanel();
    start();
  });
  document.addEventListener('pointerdown', start);
})();
