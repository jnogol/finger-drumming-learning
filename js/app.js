import { AudioEngine } from './audio.js';
import { Sequencer, WINDOWS } from './sequencer.js';
import {
  INTRO,
  UNITS,
  ALL_LESSONS,
  DRUM_PADS,
  SCALES,
  ROOTS,
  LESSON_MELODIC_NOTES,
  scalePadNotes,
  midiName,
  compileLesson,
  fingerName,
} from './lessons.js';

// ---------- utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('fd.' + k);
      return v ? { ...d, ...JSON.parse(v) } : { ...d };
    } catch {
      return { ...d };
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('fd.' + k, JSON.stringify(v));
    } catch {
      /* almacenamiento lleno o privado */
    }
  },
};

const settings = store.get('settings', { offsetMs: 0, volume: 0.9, midiBase: 36, cues: true, guide: false, metronome: true });
const progress = store.get('progress', {});
const log = store.get('log', {});
const saveSettings = () => store.set('settings', settings);

const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- estado ----------
const audio = new AudioEngine();
audio.setVolume(settings.volume);

const state = {
  view: 'home',
  lesson: null,
  pattern: null,
  bpm: 80,
  mode: null, // 'demo' | 'practice' | 'step' | 'metro' | 'calib' | null
  free: { kit: 'drums', root: 0, octave: 4, scale: 'major', bpm: 90, metro: false },
  step: null,
};

const LEFT = 'L';
const HAND_NAME = { L: 'izquierda', R: 'derecha' };

function currentKit() {
  if (state.view === 'lesson' && state.lesson) return state.lesson.kit;
  if (state.view === 'free') return state.free.kit;
  return 'drums';
}
function padNotes() {
  if (state.view === 'free') return scalePadNotes(12 * (state.free.octave + 1) + state.free.root, state.free.scale);
  return LESSON_MELODIC_NOTES;
}
// el kick 2 (pad 5) vale como kick en las lecciones
const padGroup = (p) => (currentKit() === 'drums' && p === 4 ? 0 : p);

// ---------- secuenciador ----------
const seq = new Sequencer(audio, {
  sound(ev, t, scale) {
    playPadSound(ev.pad, t, ev.vel * scale);
  },
  onStep(step, loop) {
    setPlayhead(step);
    if (state.mode === 'practice') showLoop(loop);
    logActivity();
  },
  onNote(ev, mode) {
    if (mode === 'demo') flashPad(ev.pad, 'demo', ev.hand);
    else if (mode === 'practice' && settings.cues) flashPad(ev.pad, 'cue', ev.hand);
  },
  onCount(n) {
    const o = $('#countOverlay');
    o.textContent = n;
    o.classList.remove('show');
    void o.offsetWidth;
    o.classList.add('show');
  },
  onJudge(r) {
    showJudgement(r);
  },
  onMiss() {
    showJudgement({ kind: 'miss' });
  },
  onEnd(stats) {
    if (stats.calib !== undefined) return finishCalibration(stats);
    state.mode = null;
    releaseWakeLock();
    setLastLoop(false);
    renderModeButtons();
    showResults(stats);
  },
  onStop() {
    state.mode = null;
    releaseWakeLock();
  },
});

function stopAll() {
  setLastLoop(false);
  seq.stop(true);
  state.mode = null;
  state.step = null;
  clearTargets();
  setPlayhead(-1);
  releaseWakeLock();
}

// ---------- wake lock (que no se apague la pantalla) ----------
let wakeLock = null;
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    }
  } catch {
    /* no disponible */
  }
}
function releaseWakeLock() {
  wakeLock?.release().catch(() => {});
  wakeLock = null;
}

// ---------- registro de práctica ----------
let lastAct = 0;
let lastSave = 0;
function logActivity() {
  const now = Date.now();
  if (lastAct && now - lastAct < 15000) {
    const k = dayKey();
    log[k] = (log[k] || 0) + (now - lastAct) / 1000;
  }
  lastAct = now;
  if (now - lastSave > 10000) {
    lastSave = now;
    store.set('log', log);
  }
}
function streak() {
  let n = 0;
  const d = new Date();
  if ((log[dayKey(d)] || 0) < 60) d.setDate(d.getDate() - 1);
  while ((log[dayKey(d)] || 0) >= 60) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// ---------- pads ----------
const KEYS = ['z', 'x', 'c', 'v', 'a', 's', 'd', 'f', 'q', 'w', 'e', 'r', '1', '2', '3', '4'];
const padEls = [];

function buildPads() {
  const grid = $('#pads');
  for (let r = 3; r >= 0; r--) {
    for (let c = 0; c < 4; c++) {
      const i = r * 4 + c;
      const el = document.createElement('button');
      el.className = 'pad';
      el.type = 'button';
      el.dataset.i = i;
      el.innerHTML = `<span class="pad-num">${i + 1}</span><span class="pad-name"></span><span class="pad-finger"></span><span class="pad-key">${KEYS[i].toUpperCase()}</span><span class="pad-pop"></span>`;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        hitPad(i, 0.85);
      });
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      grid.appendChild(el);
      padEls[i] = el;
    }
  }
  window.addEventListener('keydown', (e) => {
    if (guide.open || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.matches('input, select, textarea, #help')) return;
    const i = KEYS.indexOf(e.key.toLowerCase());
    if (i >= 0) {
      e.preventDefault();
      hitPad(i, 0.85);
    } else if (e.key === ' ' && state.view === 'lesson') {
      e.preventDefault();
      state.mode ? stopAll() || renderModeButtons() : startPractice();
    }
  });
}

function updatePadLabels() {
  const kit = currentKit();
  const notes = padNotes();
  const lessonPads = new Map();
  if (state.view === 'lesson' && state.pattern) {
    for (const ev of state.pattern.events) {
      const cur = lessonPads.get(ev.pad) || { hands: new Set(), fingers: new Set() };
      if (ev.hand) cur.hands.add(ev.hand);
      if (ev.hand && ev.finger) cur.fingers.add(`${ev.hand === LEFT ? 'izq' : 'der'}·${ev.finger}`);
      lessonPads.set(ev.pad, cur);
    }
  }
  padEls.forEach((el, i) => {
    el.classList.remove('hand-L', 'hand-R', 'hand-both', 'unused', 'melodic', 'root');
    $('.pad-name', el).textContent = kit === 'drums' ? DRUM_PADS[i].name : midiName(notes[i]);
    if (kit === 'melodic') {
      el.classList.add('melodic');
      if (notes[i] % 12 === notes[0] % 12) el.classList.add('root');
    }
    let fingerTxt = '';
    if (lessonPads.size) {
      const info = lessonPads.get(i);
      if (!info) el.classList.add('unused');
      else {
        const hs = [...info.hands];
        if (hs.length === 1) el.classList.add('hand-' + hs[0]);
        else if (hs.length > 1) el.classList.add('hand-both');
        fingerTxt = [...info.fingers].join(' ');
      }
    }
    $('.pad-finger', el).textContent = fingerTxt;
  });
}

function playPadSound(i, t, vel) {
  if (currentKit() === 'drums') audio.drum(DRUM_PADS[i].id, t, vel);
  else audio.note(padNotes()[i], t, vel);
}

function hitPad(i, vel) {
  if (guide.open) return;
  audio.ensure();
  playPadSound(i, audio.now, vel);
  flashPad(i, 'hit');
  logActivity();
  if (state.mode === 'practice' || state.mode === 'calib') {
    const g = padGroup(i);
    seq.judge((ev) => padGroup(ev.pad) === g);
  } else if (state.mode === 'step') {
    stepHit(i);
  }
}

function flashPad(i, kind, hand) {
  const el = padEls[i];
  if (!el) return;
  const colors = { L: 'var(--left)', R: 'var(--right)' };
  const c = kind === 'hit' ? 'var(--hit)' : colors[hand] || 'var(--accent)';
  if (kind === 'cue') {
    el.animate(
      [{ boxShadow: `0 0 0 4px ${c}, 0 0 24px ${c}` }, { boxShadow: '0 0 0 0 transparent' }],
      { duration: 260, easing: 'ease-out' },
    );
    return;
  }
  el.animate([{ background: c, transform: 'scale(0.96)' }, { background: '', transform: 'scale(1)' }], {
    duration: kind === 'hit' ? 180 : 230,
    easing: 'ease-out',
  });
}

function popOnPad(i, text, cls) {
  const pop = $('.pad-pop', padEls[i]);
  if (!pop) return;
  pop.textContent = text;
  pop.className = 'pad-pop ' + cls;
  pop.animate(
    [
      { opacity: 1, transform: 'translate(-50%, 0)' },
      { opacity: 0, transform: 'translate(-50%, -24px)' },
    ],
    { duration: 650, easing: 'ease-out', fill: 'forwards' },
  );
}

function clearTargets() {
  padEls.forEach((el) => el.classList.remove('target', 'done'));
}

// ---------- rejilla de notación ----------
let notationCells = []; // notationCells[step] = [celdas de esa columna]
let lastPlayhead = -1;

function renderNotation(pattern, lesson) {
  const wrap = document.createElement('div');
  wrap.className = 'notation';
  const barSteps = pattern.beats * 4;
  const barsPerLine = Math.max(1, Math.floor(32 / barSteps));
  const lineSteps = barSteps * barsPerLine;
  const melodic = lesson.kit === 'melodic';
  const rowPads = [...new Set(pattern.events.map((e) => e.pad))].sort((a, b) => b - a);
  const byPadStep = new Map();
  for (const ev of pattern.events) {
    byPadStep.set(ev.pad + ':' + ev.step, ev);
    for (let k = 1; k < ev.len; k++) byPadStep.set(ev.pad + ':' + (ev.step + k), { sustain: true, ev });
  }
  notationCells = Array.from({ length: pattern.steps }, () => []);
  const sub = ['', 'e', 'y', 'a'];
  for (let start = 0; start < pattern.steps; start += lineSteps) {
    const n = Math.min(lineSteps, pattern.steps - start);
    const line = document.createElement('div');
    line.className = 'nline';
    line.style.gridTemplateColumns = `5.2em repeat(${n}, minmax(0, 1fr))`;
    let html = '<div class="nlabel"></div>';
    for (let s = start; s < start + n; s++) {
      const b = s % 4 === 0;
      html += `<div class="nhead ${b ? 'beat' : ''} ${s % barSteps === 0 ? 'bar' : ''}" data-s="${s}">${
        b ? ((s / 4) % pattern.beats) + 1 : sub[s % 4]
      }</div>`;
    }
    for (const p of rowPads) {
      const label = melodic ? midiName(LESSON_MELODIC_NOTES[p]) : DRUM_PADS[p].name;
      html += `<div class="nlabel">${esc(label)}</div>`;
      for (let s = start; s < start + n; s++) {
        const it = byPadStep.get(p + ':' + s);
        const cls = ['ncell'];
        if (s % 4 === 0) cls.push('beat');
        if (s % barSteps === 0) cls.push('bar');
        let inner = '';
        if (it?.sustain) cls.push('sustain', 'hand-' + (it.ev.hand || 'none'));
        else if (it) {
          cls.push('on', 'hand-' + (it.hand || 'none'));
          if (it.accent) cls.push('accent');
          if (it.ghost) cls.push('ghost');
          inner = it.finger ? `<i>${esc(it.finger)}</i>` : '';
        }
        html += `<div class="${cls.join(' ')}" data-s="${s}">${inner}</div>`;
      }
    }
    line.innerHTML = html;
    wrap.appendChild(line);
  }
  $$('[data-s]', wrap).forEach((c) => notationCells[+c.dataset.s].push(c));
  lastPlayhead = -1;
  return wrap;
}

function setPlayhead(step) {
  if (lastPlayhead >= 0) notationCells[lastPlayhead]?.forEach((c) => c.classList.remove('now'));
  lastPlayhead = step;
  if (step >= 0) notationCells[step]?.forEach((c) => c.classList.add('now'));
}

// ---------- vistas ----------
function setView(view) {
  stopAll();
  state.view = view;
  document.body.className = 'view-' + view;
  $$('.tabs a').forEach((a) => a.classList.toggle('active', a.dataset.tab === (view === 'lesson' ? 'home' : view)));
}

function lessonStatus(id) {
  return progress[id] || { stars: 0, bestAcc: 0, bestBpm: 0 };
}
function starsHtml(n) {
  return `<span class="stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></span>`;
}
function nextLesson() {
  return ALL_LESSONS.find((l) => lessonStatus(l.id).stars < 2) || ALL_LESSONS[ALL_LESSONS.length - 1];
}

function renderHome() {
  setView('home');
  const today = Math.round((log[dayKey()] || 0) / 60);
  const passed = ALL_LESSONS.filter((l) => lessonStatus(l.id).stars >= 2).length;
  const next = nextLesson();
  const isNew = Object.keys(progress).length === 0;
  $('#panel').innerHTML = `
    <div class="home">
      <div class="hero">
        <div>
          <h1>Aprende finger drumming</h1>
          <p class="muted">Lecciones cortas, de cero a tus primeros grooves y melodías. Lo que practicas aquí usa la misma disposición de pads que tu Maschine Mikro.</p>
          <a class="btn primary big" href="#/leccion/${next.id}">${isNew ? 'Empezar' : 'Continuar'}: ${esc(next.title)} →</a>
        </div>
        <div class="stats">
          <div><b>${today}</b><span>min hoy</span></div>
          <div><b>${streak()}</b><span>días seguidos</span></div>
          <div><b>${passed}/${ALL_LESSONS.length}</b><span>lecciones</span></div>
        </div>
      </div>
      ${UNITS.map(
        (u) => `
        <h2>${esc(u.title)}</h2>
        <div class="lesson-list">
          ${u.lessons
            .map((l) => {
              const st = lessonStatus(l.id);
              const done = st.bestBpm >= l.target && st.stars >= 2;
              return `<a class="lesson-card ${l.id === next.id ? 'next' : ''}" href="#/leccion/${l.id}">
                <div class="lc-top"><b>${esc(l.title)}</b>${starsHtml(st.stars)}</div>
                <div class="muted small">${esc(l.goal)}</div>
                <div class="small lc-bpm">${st.bestBpm ? `Mejor: ${st.bestBpm} BPM · ` : ''}Meta: ${l.target} BPM ${done ? '🏆' : ''}</div>
              </a>`;
            })
            .join('')}
        </div>`,
      ).join('')}
    </div>`;
  updatePadLabels();
}

function renderLesson(id) {
  const lesson = ALL_LESSONS.find((l) => l.id === id);
  if (!lesson) return (location.hash = '#/');
  setView('lesson');
  state.lesson = lesson;
  state.pattern = compileLesson(lesson);
  const st = lessonStatus(id);
  state.bpm = st.bestBpm && st.bestBpm < lesson.target ? st.bestBpm : lesson.bpm;
  const idx = ALL_LESSONS.indexOf(lesson);
  const prev = ALL_LESSONS[idx - 1];
  const next = ALL_LESSONS[idx + 1];
  const hands = new Set(state.pattern.events.map((e) => e.hand).filter(Boolean));
  const fingerLegend = hands.size
    ? `<div class="legend">
        ${hands.has('L') ? '<span><i class="dot L"></i>Mano izquierda</span>' : ''}
        ${hands.has('R') ? '<span><i class="dot R"></i>Mano derecha</span>' : ''}
        <span class="muted">i = índice · m = medio · a = anular · p = pulgar</span>
      </div>
      <ul class="finger-list">${fingerSummary(state.pattern)}</ul>`
    : '';

  $('#panel').innerHTML = `
    <div class="lesson">
      <div class="lesson-head">
        <a class="btn ghost" href="#/">← Lecciones</a>
        <span class="muted small">${esc(lesson.unit)}</span>
      </div>
      <h1>${esc(lesson.title)} ${starsHtml(st.stars)}</h1>
      <p class="goal"><b>Objetivo:</b> ${esc(lesson.goal)}</p>
      <details class="card" ${progress[id] ? '' : 'open'}>
        <summary>Explicación</summary>
        ${lesson.text.map((p) => `<p>${esc(p)}</p>`).join('')}
        ${fingerLegend}
        <ul class="tips">${lesson.tips.map((t) => `<li>💡 ${esc(t)}</li>`).join('')}</ul>
      </details>
      <div id="notation"></div>
      <div class="controls">
        <div class="tempo">
          <button class="btn" data-bpm="-5">−5</button>
          <div class="tempo-val"><b id="bpmVal">${state.bpm}</b> BPM<small>meta ${lesson.target}</small></div>
          <button class="btn" data-bpm="5">+5</button>
          <input id="bpmRange" type="range" min="40" max="180" value="${state.bpm}" aria-label="Tempo">
        </div>
        <div class="modes" id="modes"></div>
        <div class="toggles">
          <label><input type="checkbox" id="tMetro" ${settings.metronome ? 'checked' : ''}> Metrónomo</label>
          <label><input type="checkbox" id="tGuide" ${settings.guide ? 'checked' : ''}> Oír el patrón al practicar</label>
          <label><input type="checkbox" id="tCues" ${settings.cues ? 'checked' : ''}> Iluminar pads al practicar</label>
        </div>
      </div>
      <div class="feedback" id="feedback">
        <div class="fb-text" id="fbText">Elige un modo para empezar</div>
        <div class="meter" title="Desviación del último golpe">
          <span class="meter-zone"></span><span class="meter-center"></span><span class="meter-mark" id="meterMark"></span>
          <em class="l">pronto</em><em class="r">tarde</em>
        </div>
        <div class="counters" id="counters"></div>
        <div class="loop-info" id="loopInfo"></div>
      </div>
      <div class="lesson-nav">
        ${prev ? `<a class="btn ghost" href="#/leccion/${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a class="btn ghost" href="#/leccion/${next.id}">${esc(next.title)} →</a>` : ''}
      </div>
    </div>`;
  $('#notation').appendChild(renderNotation(state.pattern, lesson));
  $$('[data-bpm]').forEach((b) => b.addEventListener('click', () => setBpm(state.bpm + +b.dataset.bpm)));
  $('#bpmRange').addEventListener('input', (e) => setBpm(+e.target.value));
  $('#tMetro').addEventListener('change', (e) => {
    settings.metronome = e.target.checked;
    seq.metronome = e.target.checked;
    saveSettings();
  });
  $('#tGuide').addEventListener('change', (e) => {
    settings.guide = e.target.checked;
    saveSettings();
  });
  $('#tCues').addEventListener('change', (e) => {
    settings.cues = e.target.checked;
    saveSettings();
  });
  renderModeButtons();
  resetCounters();
  updatePadLabels();
}

function fingerSummary(pattern) {
  const seen = new Map();
  for (const ev of pattern.events) {
    if (!ev.hand) continue;
    const k = ev.pad;
    if (!seen.has(k)) seen.set(k, new Set());
    seen.get(k).add(`mano ${HAND_NAME[ev.hand]}, ${fingerName(ev.finger)}`);
  }
  return [...seen.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([pad, s]) => `<li><b>Pad ${pad + 1} · ${esc(DRUM_PADS[pad].name)}:</b> ${esc([...s].join(' / '))}</li>`)
    .join('');
}

function setBpm(v) {
  state.bpm = clamp(Math.round(v), 40, 180);
  const el = $('#bpmVal');
  if (el) el.textContent = state.bpm;
  const r = $('#bpmRange');
  if (r) r.value = state.bpm;
  // reiniciar si está sonando para aplicar el tempo
  if (state.mode === 'demo') startDemo();
}

function renderModeButtons() {
  const m = $('#modes');
  if (!m) return;
  const on = (x) => (state.mode === x ? 'active' : '');
  m.innerHTML = `
    <button class="btn ${on('demo')}" data-mode="demo">▶ Escuchar</button>
    <button class="btn ${on('step')}" data-mode="step">👣 Paso a paso</button>
    <button class="btn primary ${on('practice')}" data-mode="practice">🎯 Practicar</button>
    ${state.mode ? '<button class="btn danger" data-mode="stop">■ Parar</button>' : ''}`;
  $$('[data-mode]', m).forEach((b) =>
    b.addEventListener('click', () => {
      const mode = b.dataset.mode;
      if (mode === 'stop' || state.mode === mode) {
        stopAll();
        $('#fbText').textContent = 'Parado';
      } else if (mode === 'demo') startDemo();
      else if (mode === 'step') startStep();
      else startPractice();
      renderModeButtons();
    }),
  );
}

function startDemo() {
  stopAll();
  state.mode = 'demo';
  seq.start({ mode: 'demo', pattern: state.pattern, bpm: state.bpm, metronome: settings.metronome });
  $('#fbText').textContent = 'Escucha y mira qué pads se encienden y con qué mano.';
  requestWakeLock();
  renderModeButtons();
}

function practiceLoops() {
  return Math.max(1, Math.round(64 / state.pattern.steps));
}

function startPractice() {
  stopAll();
  state.mode = 'practice';
  resetCounters();
  const loops = practiceLoops();
  seq.start({
    mode: 'practice',
    pattern: state.pattern,
    bpm: state.bpm,
    metronome: settings.metronome,
    guide: settings.guide,
    loops,
    countIn: state.pattern.beats,
    offsetMs: settings.offsetMs,
  });
  $('#fbText').textContent = `Prepárate… entra tras la cuenta de ${state.pattern.beats}. ${loops > 1 ? loops + ' vueltas.' : ''}`;
  requestWakeLock();
  renderModeButtons();
}

// ----- modo paso a paso -----
function startStep() {
  stopAll();
  const groups = [];
  for (const ev of state.pattern.events) {
    const last = groups[groups.length - 1];
    if (last && last.step === ev.step) last.events.push(ev);
    else groups.push({ step: ev.step, events: [ev] });
  }
  state.mode = 'step';
  state.step = { groups, idx: 0, hit: new Set(), errors: 0, rounds: 0 };
  $('#fbText').textContent = 'Pulsa los pads que brillan. Si brillan dos, tócalos a la vez (o casi).';
  showStepTargets();
  renderModeButtons();
}

function showStepTargets() {
  const s = state.step;
  clearTargets();
  const g = s.groups[s.idx];
  for (const ev of g.events) {
    const el = padEls[ev.pad];
    el.classList.add('target');
    el.dataset.hand = ev.hand || '';
    if (s.hit.has(padGroup(ev.pad))) el.classList.add('done');
  }
  setPlayhead(g.step);
}

function stepHit(i) {
  const s = state.step;
  const g = s.groups[s.idx];
  const need = g.events.map((e) => padGroup(e.pad));
  const gi = padGroup(i);
  if (!need.includes(gi)) {
    s.errors++;
    padEls[i].animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
      { duration: 180 },
    );
    popOnPad(i, '✕', 'bad');
    return;
  }
  s.hit.add(gi);
  if (need.every((p) => s.hit.has(p))) {
    s.hit.clear();
    s.idx++;
    if (s.idx >= s.groups.length) {
      s.idx = 0;
      s.rounds++;
      $('#fbText').innerHTML = `¡Vuelta ${s.rounds} completada${s.errors ? ` con ${s.errors} error${s.errors > 1 ? 'es' : ''}` : ' sin errores'}! ${
        s.errors === 0 && s.rounds >= 2 ? 'Ya puedes pasar a <b>Practicar</b>.' : 'Otra vez.'
      }`;
      s.errors = 0;
    }
  }
  showStepTargets();
}

// ----- feedback en directo -----
let shownLoop = -1;
function showLoop(loop) {
  if (loop === shownLoop) return;
  shownLoop = loop;
  const total = seq.loops;
  const last = loop === total - 1;
  setLastLoop(last && total > 1);
  const el = $('#loopInfo');
  if (el) {
    el.className = 'loop-info' + (last ? ' last' : '');
    el.textContent = total > 1 ? `Vuelta ${loop + 1} de ${total}${last ? ' · ¡última! Al acabar, para.' : ''}` : last ? 'Vuelta única' : '';
  }
}
function setLastLoop(on) {
  $('#padArea').classList.toggle('last-loop', on);
  $('#notation')?.classList.toggle('last-loop', on);
  if (!on) shownLoop = -1;
}

function resetCounters() {
  const li = $('#loopInfo');
  if (li) li.textContent = '';
  updateCounters({ perfect: 0, good: 0, ok: 0, miss: 0, extra: 0 });
  const mk = $('#meterMark');
  if (mk) mk.style.opacity = 0;
}
function updateCounters(s = seq.stats) {
  const c = $('#counters');
  if (!c) return;
  c.innerHTML = `<span class="c-perfect">Perfecto ${s.perfect}</span><span class="c-good">Bien ${s.good}</span><span class="c-ok">Pronto/tarde ${s.ok}</span><span class="c-miss">Fallos ${s.miss}</span><span class="c-extra">De más ${s.extra}</span>`;
}

const JUDGE_TEXT = {
  perfect: ['¡Perfecto!', 'perfect'],
  good: ['Bien', 'good'],
  early: ['Pronto', 'ok'],
  late: ['Tarde', 'ok'],
  miss: ['Fallo', 'bad'],
  extra: ['De más', 'bad'],
};
function showJudgement(r) {
  const [txt, cls] = JUDGE_TEXT[r.kind];
  const fb = $('#fbText');
  if (fb) {
    const ms = r.off != null ? ` <small>${r.off > 0 ? '+' : ''}${Math.round(r.off * 1000)} ms</small>` : '';
    fb.innerHTML = `<span class="j-${cls}">${txt}</span>${ms}`;
  }
  if (r.ev) popOnPad(r.ev.pad, txt, cls);
  if (r.off != null) {
    const mk = $('#meterMark');
    if (mk) {
      const x = clamp(r.off / WINDOWS.ok, -1, 1);
      mk.style.left = `${50 + x * 50}%`;
      mk.style.opacity = 1;
      mk.className = 'meter-mark j-' + cls;
    }
  }
  updateCounters();
}

function showResults(stats) {
  const lesson = state.lesson;
  if (!lesson || !stats.total) return;
  const acc = Math.max(0, (stats.score - 0.25 * stats.extra) / stats.total);
  const pct = Math.round(acc * 100);
  const stars = acc >= 0.92 ? 3 : acc >= 0.8 ? 2 : acc >= 0.6 ? 1 : 0;
  const avg = stats.offsets.length ? stats.offsets.reduce((a, b) => a + b, 0) / stats.offsets.length : 0;
  const avgMs = Math.round(avg * 1000);

  const st = lessonStatus(lesson.id);
  const newBest = stars > st.stars;
  progress[lesson.id] = {
    stars: Math.max(st.stars, stars),
    bestAcc: Math.max(st.bestAcc, pct),
    bestBpm: stars >= 2 ? Math.max(st.bestBpm, state.bpm) : st.bestBpm,
  };
  store.set('progress', progress);
  store.set('log', log);

  let advice;
  let suggestBpm = state.bpm;
  if (stars === 3) {
    if (state.bpm < lesson.target) {
      suggestBpm = Math.min(lesson.target, state.bpm + 5);
      advice = `¡Clavado! Sube a ${suggestBpm} BPM.`;
    } else {
      advice = '¡Lección dominada a la velocidad meta! Pasa a la siguiente o sigue subiendo el tempo como reto.';
      suggestBpm = state.bpm + 5;
    }
  } else if (stars === 2) advice = 'Muy bien. Repite este tempo hasta sacar 3 estrellas.';
  else if (stars === 1) {
    advice = 'Vas bien, pero aún hay imprecisiones. Repite o baja un poco el tempo.';
    suggestBpm = Math.max(40, state.bpm - 5);
  } else {
    advice = 'Demasiado rápido por ahora. Baja el tempo o vuelve a Paso a paso para memorizar el patrón.';
    suggestBpm = Math.max(40, state.bpm - 10);
  }
  let tendency = '';
  if (stats.offsets.length >= 4 && Math.abs(avgMs) >= 15) {
    tendency =
      avgMs < 0
        ? `Tiendes a adelantarte (${-avgMs} ms de media). Relájate y espera al clic.`
        : `Tiendes a llegar tarde (${avgMs} ms de media). Anticipa un poco el movimiento del dedo.`;
  } else if (stats.offsets.length >= 4) tendency = 'Tu tempo medio está muy centrado. 👌';

  const next = ALL_LESSONS[ALL_LESSONS.indexOf(lesson) + 1];
  openModal(`
    <h2>${pct}% de precisión ${newBest ? '<small class="badge">¡nuevo récord!</small>' : ''}</h2>
    <div class="big-stars">${starsHtml(stars)}</div>
    <p>${advice}</p>
    ${tendency ? `<p class="muted">${tendency}</p>` : ''}
    <p class="small muted">Perfecto ${stats.perfect} · Bien ${stats.good} · Pronto/tarde ${stats.ok} · Fallos ${stats.miss} · De más ${stats.extra} — a ${state.bpm} BPM</p>
    <div class="modal-actions">
      <button class="btn" data-act="again">Repetir a ${state.bpm}</button>
      ${suggestBpm !== state.bpm ? `<button class="btn primary" data-act="bpm" data-v="${suggestBpm}">Repetir a ${suggestBpm} BPM</button>` : ''}
      ${stars >= 2 && next ? `<a class="btn ${suggestBpm === state.bpm ? 'primary' : ''}" href="#/leccion/${next.id}" data-act="close">Siguiente lección →</a>` : ''}
      <button class="btn ghost" data-act="close">Cerrar</button>
    </div>`);
  $$('#modal [data-act]').forEach((b) =>
    b.addEventListener('click', () => {
      const a = b.dataset.act;
      closeModal();
      if (a === 'again') startPractice();
      if (a === 'bpm') {
        setBpm(+b.dataset.v);
        startPractice();
      }
    }),
  );
  const h1 = $('.lesson h1 .stars');
  if (h1) h1.outerHTML = starsHtml(progress[lesson.id].stars);
}

function openModal(html) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-box">${html}</div>`;
  m.hidden = false;
}
function closeModal() {
  $('#modal').hidden = true;
}

// ---------- tocar libre ----------
function renderFree() {
  setView('free');
  const f = state.free;
  $('#panel').innerHTML = `
    <div class="free">
      <h1>Tocar libre</h1>
      <div class="seg" id="kitSeg">
        <button class="btn ${f.kit === 'drums' ? 'active' : ''}" data-kit="drums">🥁 Batería</button>
        <button class="btn ${f.kit === 'melodic' ? 'active' : ''}" data-kit="melodic">🎹 Melódico</button>
      </div>
      <div class="melodic-opts" ${f.kit === 'melodic' ? '' : 'hidden'}>
        <label>Tónica <select id="fRoot">${ROOTS.map((r) => `<option value="${r.value}" ${r.value === f.root ? 'selected' : ''}>${r.name}</option>`).join('')}</select></label>
        <label>Escala <select id="fScale">${Object.entries(SCALES)
          .map(([k, s]) => `<option value="${k}" ${k === f.scale ? 'selected' : ''}>${s.name}</option>`)
          .join('')}</select></label>
        <label>Octava <span class="stepper"><button class="btn" data-oct="-1">−</button><b>${f.octave}</b><button class="btn" data-oct="1">+</button></span></label>
        <p class="small muted">Los pads con borde son la tónica. Con una escala pentatónica todo suena bien: ideal para improvisar.</p>
      </div>
      <div class="metro-box">
        <button class="btn ${state.mode === 'metro' ? 'active' : ''}" id="fMetro">${state.mode === 'metro' ? '■ Parar metrónomo' : '⏱ Metrónomo'}</button>
        <div class="tempo">
          <button class="btn" data-fbpm="-5">−5</button>
          <div class="tempo-val"><b id="fBpm">${f.bpm}</b> BPM</div>
          <button class="btn" data-fbpm="5">+5</button>
        </div>
      </div>
      <div class="card small">
        <b>Ideas para practicar:</b>
        <ul>
          <li>Pon el metrónomo y repite un groove de las lecciones sin mirar la rejilla.</li>
          <li>Inventa variaciones: mueve un kick, añade un clap, cambia hats cerrados por abiertos.</li>
          <li>En melódico con pentatónica menor, improvisa frases cortas encima del metrónomo.</li>
          <li>Teclado físico: filas 1234 / QWER / ASDF / ZXCV = pads de arriba a abajo.</li>
        </ul>
      </div>
    </div>`;
  $$('[data-kit]').forEach((b) =>
    b.addEventListener('click', () => {
      f.kit = b.dataset.kit;
      const wasMetro = state.mode === 'metro';
      renderFree();
      if (wasMetro) startMetro();
    }),
  );
  $('#fRoot')?.addEventListener('change', (e) => {
    f.root = +e.target.value;
    updatePadLabels();
  });
  $('#fScale')?.addEventListener('change', (e) => {
    f.scale = e.target.value;
    updatePadLabels();
  });
  $$('[data-oct]').forEach((b) =>
    b.addEventListener('click', () => {
      f.octave = clamp(f.octave + +b.dataset.oct, 2, 6);
      b.parentElement.querySelector('b').textContent = f.octave;
      updatePadLabels();
    }),
  );
  $('#fMetro').addEventListener('click', () => {
    if (state.mode === 'metro') stopAll();
    else startMetro();
    renderFreeMetroBtn();
  });
  $$('[data-fbpm]').forEach((b) =>
    b.addEventListener('click', () => {
      f.bpm = clamp(f.bpm + +b.dataset.fbpm, 40, 200);
      $('#fBpm').textContent = f.bpm;
      if (state.mode === 'metro') startMetro();
    }),
  );
  updatePadLabels();
}
function startMetro() {
  stopAll();
  state.mode = 'metro';
  seq.start({ mode: 'metro', pattern: { steps: 16, beats: 4, events: [] }, bpm: state.free.bpm, metronome: true });
  renderFreeMetroBtn();
}
function renderFreeMetroBtn() {
  const b = $('#fMetro');
  if (!b) return;
  b.classList.toggle('active', state.mode === 'metro');
  b.textContent = state.mode === 'metro' ? '■ Parar metrónomo' : '⏱ Metrónomo';
}

// ---------- ajustes ----------
let midiAccess = null;
function renderSettings() {
  setView('settings');
  const midiOk = 'requestMIDIAccess' in navigator;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#panel').innerHTML = `
    <div class="settings">
      <h1>Ajustes</h1>
      <div class="card">
        <h3>Volumen</h3>
        <input type="range" id="sVol" min="0" max="1" step="0.05" value="${settings.volume}">
        <p class="small muted">Si no oyes nada en el iPad, sube el volumen y quita el modo silencio.</p>
      </div>
      <div class="card">
        <h3>Calibrar la latencia</h3>
        <p class="small">Los altavoces y la pantalla táctil tienen un pequeño retraso. Calibra para que la evaluación sea justa: pulsa <b>Calibrar</b> y toca el pad grande de abajo justo con cada clic (20 clics).</p>
        <div class="row">
          <button class="btn primary" id="sCalib">Calibrar</button>
          <span>Ajuste actual: <b id="sOffVal">${settings.offsetMs}</b> ms</span>
        </div>
        <input type="range" id="sOff" min="-150" max="250" step="5" value="${settings.offsetMs}">
        <button class="calib-pad" id="calibPad" hidden>Toca aquí con cada clic</button>
        <p class="small muted" id="calibMsg"></p>
      </div>
      <div class="card">
        <h3>Controlador MIDI</h3>
        ${
          midiOk
            ? `<p class="small">Conecta tu Maschine Mikro (en modo MIDI: Shift + Project) u otro controlador. Las notas desde la base hacia arriba se asignan a los pads 1-16.</p>
               <div class="row"><button class="btn" id="sMidi">${midiAccess ? 'MIDI conectado ✓' : 'Conectar MIDI'}</button>
               <label>Nota base <input type="number" id="sMidiBase" min="0" max="112" value="${settings.midiBase}"></label></div>`
            : '<p class="small muted">Safari en iPad no admite Web MIDI, así que en el iPad se toca con la pantalla. En casa puedes abrir esta app en Chrome o Edge de escritorio y usar la Maschine por MIDI.</p>'
        }
      </div>
      <div class="card">
        <h3>Instalar en el iPad</h3>
        <p class="small">${
          standalone
            ? 'Ya la tienes instalada ✓. Funciona sin conexión.'
            : 'En Safari: botón Compartir → «Añadir a pantalla de inicio». Se abrirá a pantalla completa y funcionará sin conexión.'
        }</p>
      </div>
      <div class="card">
        <h3>Progreso</h3>
        <button class="btn danger" id="sReset">Borrar progreso</button>
      </div>
      <p class="small muted">Todos los sonidos se generan en el propio dispositivo. Tu progreso se guarda solo en este iPad.</p>
    </div>`;
  $('#sVol').addEventListener('input', (e) => {
    settings.volume = +e.target.value;
    audio.setVolume(settings.volume);
    saveSettings();
  });
  $('#sOff').addEventListener('input', (e) => {
    settings.offsetMs = +e.target.value;
    $('#sOffVal').textContent = settings.offsetMs;
    saveSettings();
  });
  $('#sCalib').addEventListener('click', startCalibration);
  $('#calibPad').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.ensure();
    audio.drum('rim', audio.now, 0.7);
    seq.judge(() => false);
    e.currentTarget.animate([{ background: 'var(--hit)' }, { background: '' }], { duration: 150 });
  });
  $('#sMidi')?.addEventListener('click', connectMidi);
  $('#sMidiBase')?.addEventListener('change', (e) => {
    settings.midiBase = clamp(+e.target.value || 36, 0, 112);
    saveSettings();
  });
  $('#sReset').addEventListener('click', () => {
    if (!confirm('¿Borrar estrellas, récords y tiempo de práctica?')) return;
    for (const k of Object.keys(progress)) delete progress[k];
    for (const k of Object.keys(log)) delete log[k];
    store.set('progress', progress);
    store.set('log', log);
    $('#sReset').textContent = 'Progreso borrado';
  });
  updatePadLabels();
}

function startCalibration() {
  stopAll();
  state.mode = 'calib';
  $('#calibPad').hidden = false;
  $('#calibMsg').textContent = 'Los 4 primeros clics son para coger el ritmo…';
  seq.start({ mode: 'calib', pattern: { steps: 16, beats: 4, events: [] }, bpm: 90, metronome: true, loops: 5 });
}
function finishCalibration({ calib, count }) {
  state.mode = null;
  const pad = $('#calibPad');
  if (pad) pad.hidden = true;
  const msg = $('#calibMsg');
  if (calib == null || count < 6) {
    if (msg) msg.textContent = 'No he recogido suficientes toques. Inténtalo otra vez.';
    return;
  }
  settings.offsetMs = clamp(Math.round((calib * 1000) / 5) * 5, -150, 250);
  saveSettings();
  if (msg) msg.textContent = `Listo: ${count} toques, ajuste de ${settings.offsetMs} ms.`;
  const v = $('#sOffVal');
  if (v) v.textContent = settings.offsetMs;
  const r = $('#sOff');
  if (r) r.value = settings.offsetMs;
}

async function connectMidi() {
  try {
    midiAccess = await navigator.requestMIDIAccess();
    const bind = () => {
      for (const input of midiAccess.inputs.values()) {
        input.onmidimessage = (e) => {
          const [st, note, vel] = e.data;
          if ((st & 0xf0) === 0x90 && vel > 0) {
            const i = note - settings.midiBase;
            if (i >= 0 && i < 16) hitPad(i, vel / 127);
          }
        };
      }
    };
    bind();
    midiAccess.onstatechange = bind;
    const b = $('#sMidi');
    if (b) b.textContent = `MIDI conectado ✓ (${midiAccess.inputs.size} entrada${midiAccess.inputs.size === 1 ? '' : 's'})`;
  } catch {
    alert('No se pudo acceder a MIDI.');
  }
}

// ---------- router ----------
function route() {
  closeModal();
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  if (a === 'leccion' && b) renderLesson(b);
  else if (a === 'libre') renderFree();
  else if (a === 'ajustes') renderSettings();
  else renderHome();
  $('#panel').scrollTop = 0;
}

// Desbloquear el audio de iOS con el primer toque
// Audio en iOS: desbloquear en cada gesto válido (touchend/click; pointerdown no siempre cuenta)
// y avisar en pantalla si el sonido está parado.
const unlock = () => {
  if (!audio.running) audio.unlock();
  setTimeout(updateAudioBanner, 450);
};
for (const ev of ['touchend', 'click', 'pointerup', 'keydown']) window.addEventListener(ev, unlock, true);
function updateAudioBanner() {
  const b = $('#audioBanner');
  if (b) b.hidden = !audio.ctx || audio.running;
}
audio.onstatechange = updateAudioBanner;
$('#audioBanner').addEventListener('click', () => {
  audio._stale = !audio.running && !!audio.ctx; // forzar contexto nuevo
  audio.unlock();
  audio.drum('rim', audio.now + 0.02, 0.6);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAll();
    renderModeButtons();
    store.set('log', log);
  }
  else setTimeout(updateAudioBanner, 300);
});
// evitar el zoom por gesto en iOS
document.addEventListener('gesturestart', (e) => e.preventDefault());
$('#modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal') closeModal();
});

// ---------- guía de inicio y ayuda ----------
const guide = $('#guide');
const slides = $('#slides');
const tips = $('#tips');
const prevSlide = $('#prevSlide');
const nextSlide = $('#nextSlide');
let slideIndex = 0;

tips.insertAdjacentHTML('beforeend', INTRO.map(({ title, text }) =>
  `<details><summary>${esc(title)}</summary><p>${esc(text)}</p></details>`
).join(''));

const pulse = ALL_LESSONS.find(l => l.id === 'pulso');
const grid = $('.guide-grid');
for (let row = 3; row >= 0; row--) {
  for (let col = 0; col < 4; col++) {
    const i = row * 4 + col;
    const button = document.createElement('button');
    button.dataset.pad = i;
    button.textContent = i + 1;
    button.setAttribute('aria-label', `Pad ${i + 1}, ${DRUM_PADS[i].name}`);
    if (!i) {
      button.className = 'guide-kick';
      button.innerHTML = '1<br>Kick';
    }
    grid.append(button);
  }
}

function flashExample(pad) {
  pad.classList.add('struck');
  clearTimeout(pad.flashTimer);
  pad.flashTimer = setTimeout(() => pad.classList.remove('struck'), 220);
}

const example = new Sequencer(audio, {
  sound(ev, t) { audio.drum('kick', t, 0.85); },
  onNote() { flashExample($('.guide-kick', slides.children[slideIndex])); },
  onCount(n) {
    markBeat(n);
    $('.guide-note', slides.children[slideIndex]).textContent = n === 4 ? '4 · Entra en el siguiente clic' : 'Espera · ' + n + ' de 4';
  },
  onStep(step) {
    if (step % 4) return;
    markBeat(step / 4 + 1);
    if (example.mode === 'practice') $('.guide-note', slides.children[slideIndex]).textContent = '¡Toca!';
  },
  onEnd(stats) {
    stopExample();
    if (example.mode === 'practice') {
      const hits = stats.perfect + stats.good + stats.ok;
      $('.guide-note', slides.children[slideIndex]).textContent = hits === 4
        ? '¡Los cuatro golpes a tiempo!'
        : `${hits} de 4 a tiempo. Prueba otra vez.`;
    }
  },
});

function markBeat(n) {
  $$('.guide-count span', slides.children[slideIndex]).forEach((el, i) => el.classList.toggle('current', i + 1 === n));
}

function stopExample() {
  example.stop(true);
  markBeat(0);
  $$('.play-example').forEach(button => button.textContent = button.dataset.label);
  $('.guide-note', slides.lastElementChild).textContent = 'Cuatro clics de espera y cuatro golpes';
}

$$('.play-example').forEach(button => {
  const stage = button.parentElement;
  const practice = !!$('button.guide-kick', stage);
  $('.guide-count', stage).innerHTML = [1, 2, 3, 4].map(n => `<span>${n}</span>`).join('');
  button.dataset.label = button.textContent;
  button.onclick = () => {
    if (example.running) return stopExample();
    button.textContent = '■ Parar';
    example.start({
      mode: practice ? 'practice' : 'demo', pattern: compileLesson(pulse),
      bpm: pulse.bpm, loops: 1, countIn: practice ? 4 : 0, offsetMs: settings.offsetMs,
    });
  };
});

$$('.guide-grid button, button.guide-kick').forEach(button => {
  function tap() {
    const i = Number(button.dataset.pad || 0);
    audio.ensure();
    audio.drum(DRUM_PADS[i].id, audio.now, 0.85);
    flashExample(button);
    if (grid.contains(button)) {
      $('.guide-note', grid.parentElement).textContent = i
        ? `${DRUM_PADS[i].name} · Ahora prueba el 1` : '¡Ese es el bombo!';
    }
    if (example.running) example.judge(() => true);
  }
  button.onpointerdown = tap;
  button.onclick = e => { if (!e.detail) tap(); };
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && guide.open) stopExample();
});

function updateSlide() {
  stopExample();
  const count = slides.children.length;
  slideIndex = clamp(Math.round(slides.scrollLeft / slides.clientWidth), 0, count - 1);
  prevSlide.disabled = slideIndex === 0;
  nextSlide.textContent = slideIndex === count - 1
    ? (state.view === 'home' ? 'Ir a «El pulso»' : 'Listo') : 'Siguiente';
  $('#slideCount').textContent = `${slideIndex + 1} de ${count}`;
  [...slides.children].forEach((slide, i) => slide.inert = i !== slideIndex);
}

function showGuide(firstVisit) {
  $('.guide-note', grid.parentElement).textContent = 'Toca el pad azul';
  tips.hidden = firstVisit;
  tips.open = false;
  $('#dismissGuide').textContent = firstVisit ? 'Saltar' : 'Cerrar';
  guide.showModal();
  guide.scrollTop = 0;
  slides.scrollTo({ left: 0, behavior: 'instant' });
  updateSlide();
}

function moveSlide(delta) {
  slides.scrollBy({ left: delta * slides.clientWidth });
}

slides.addEventListener('scroll', () => {
  if (guide.open && Math.round(slides.scrollLeft / slides.clientWidth) !== slideIndex) updateSlide();
});
prevSlide.onclick = () => moveSlide(-1);
nextSlide.onclick = () => {
  if (slideIndex < slides.children.length - 1) return moveSlide(1);
  dismissGuide();
  if (state.view === 'home') location.hash = '#/leccion/' + pulse.id;
};
guide.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    moveSlide(e.key === 'ArrowLeft' ? -1 : 1);
  }
});
function dismissGuide() {
  stopExample();
  store.set('guide', { seen: true });
  guide.close();
}
guide.addEventListener('cancel', dismissGuide);
$('#dismissGuide').onclick = dismissGuide;
$('#help').onclick = () => showGuide(false);

buildPads();
window.addEventListener('hashchange', route);
route();
if (!store.get('guide', {}).seen && !Object.keys(progress).length) showGuide(true);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
