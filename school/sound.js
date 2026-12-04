// Short, mono foley buffers. Each is built on first use and reused for the whole game.
const sounds = {
  pickup: [.16, (brush, ring) => {
    brush(0, .065, .80, .64, 3); brush(.050, .105, .68, .47, 4);
    ring(.036, 190, .07, .12);
  }],
  stamp: [.19, (brush, ring) => {
    brush(0, .026, .79, .77, 1); ring(0, 128, .15, .55);
    ring(.004, 328, .07, .26); ring(.083, 176, .10, .12);
  }],
  page: [.28, (brush, ring) => {
    brush(0, .17, .81, .39, 3); brush(.103, .14, .74, .66, 4);
    ring(.204, 208, .07, .18);
  }],
  grade: [.23, (brush, ring) => {
    brush(0, .063, .72, .62, 7); brush(.075, .14, .77, .77, 13);
    ring(.078, 880, .10, .09);
  }],
  wrong: [.24, (brush, ring) => {
    brush(0, .085, .82, .47, 9); brush(.104, .082, .82, .43, 8);
    ring(.168, 186, .07, .27);
  }],
  finish: [.88, (brush, ring) => {
    brush(0, .017, .51, .84, 1);
    ring(0, 740, .88, .37); ring(.001, 1494, .55, .19);
    ring(.002, 2025, .29, .12); ring(.127, 740, .60, .12);
  }]
};

let context, master, enabled = false, effect, voice, voiceTicket = 0;
let shoe, step, stepGain, stepFilter, stepPan;
const cues = new Map(), recordings = new Map();

export function primeSound(on) {
  enabled = Boolean(on);
  if (!enabled) {
    if (master) master.gain.value = 0;
    stopSound();
    return;
  }
  if (!context) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try { context = new Context(); } catch { return; }
    master = context.createGain();
    master.connect(context.destination);
  }
  master.gain.value = .78;
  if (context.state !== 'running') context.resume().catch(() => {});
}

function synthesize([duration, draw]) {
  const rate = 24000, tau = 2 * Math.PI;
  const buffer = context.createBuffer(1, Math.ceil(duration * rate), rate);
  const samples = buffer.getChannelData(0);
  function brush(offset, length, level, brightness, flutters) {
    const start = Math.round(offset * rate), count = Math.round(length * rate);
    let smooth = 0, low = 0;
    for (let i = 0; i < count; i++) {
      const t = i / count, envelope = Math.sin(Math.PI * t);
      smooth += brightness * (1 - .35 * t) * (2 * Math.random() - 1 - smooth);
      low += .07 * (smooth - low);
      const grain = .70 + .30 * Math.sin(tau * flutters * t + Math.sin(9 * t));
      samples[start + i] += level * envelope * grain * (smooth - low);
    }
  }
  function ring(offset, frequency, length, level) {
    const start = Math.round(offset * rate), count = Math.round(length * rate);
    for (let i = 0; i < count; i++) {
      const t = i / rate, decay = Math.exp(-7 * i / count);
      samples[start + i] += level * Math.min(1, t / .002) * decay * Math.sin(tau * frequency * t);
    }
  }
  draw(brush, ring);
  return buffer;
}

function play(buffer, output, rate = 1) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  source.connect(output);
  source.start();
  return source;
}

function fadeEffect() {
  if (!effect) return;
  const now = context.currentTime, end = now + .008;
  effect.gain.gain.cancelScheduledValues(now);
  effect.gain.gain.setValueAtTime(Math.min(1, (now - effect.at) / .008), now);
  effect.gain.gain.linearRampToValueAtTime(0, end);
  effect.source.stop(end);
  effect = null;
}

export function cue(name) {
  if (!enabled || document.hidden || context?.state !== 'running' || !Object.hasOwn(sounds, name)) return;
  if (effect?.name === name && context.currentTime - effect.at < .045) return;
  fadeEffect();
  if (!cues.has(name)) cues.set(name, synthesize(sounds[name]));
  const gain = context.createGain();
  const at = context.currentTime;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(1, at + .008);
  gain.connect(master);
  const source = play(cues.get(name), gain);
  effect = {name, gain, source, at};
  source.onended = () => {
    gain.disconnect();
    if (effect?.source === source) effect = null;
  };
}

function recording(name) {
  if (!recordings.has(name)) {
    const url = new URL(name + '.wav', import.meta.url);
    recordings.set(name, fetch(url).then(response => {
      if (!response.ok) throw Error(response.statusText);
      return response.arrayBuffer();
    }).then(data => context.decodeAudioData(data)).catch(() => {
      recordings.delete(name);
      return null;
    }));
  }
  return recordings.get(name);
}

export function prepareSteps() {
  if (!enabled || !context || shoe) return;
  recording('shoe-step').then(buffer => { shoe = buffer; });
  if (stepGain) return;
  stepGain = context.createGain();
  stepFilter = context.createBiquadFilter();
  stepFilter.type = 'lowpass';
  stepFilter.Q.value = .65;
  stepPan = context.createStereoPanner?.();
  stepFilter.connect(stepGain);
  if (stepPan) { stepGain.connect(stepPan); stepPan.connect(master); }
  else stepGain.connect(master);
}

export function footstep(dx, dy, alternate) {
  if (!enabled || !shoe || voice || document.hidden || context.state !== 'running') return;
  const distance = Math.hypot(dx, dy), proximity = 1 / (1 + distance / 85);
  stepGain.gain.value = .92 * proximity;
  stepFilter.frequency.value = 950 + 6400 * proximity * proximity;
  if (stepPan) stepPan.pan.value = .95 * dx / Math.hypot(dx, dy, 35);
  step?.stop();
  step = play(shoe, stepFilter, alternate ? 1.035 : .952);
}

export async function speak(name) {
  stopSound();
  if (!enabled || !context || document.hidden) return;
  const ticket = voiceTicket, buffer = await recording(name);
  if (buffer && enabled && ticket === voiceTicket && !document.hidden && context.state === 'running') {
    voice = play(buffer, master);
    const current = voice;
    current.onended = () => { if (voice === current) voice = null; };
  }
}

export function stopSound() {
  voiceTicket++;
  voice?.stop(); voice = null;
  step?.stop(); step = null;
  fadeEffect();
}

document.addEventListener('visibilitychange', () => { if (document.hidden) stopSound(); });
