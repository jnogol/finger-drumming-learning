// Secuenciador con planificación anticipada ("lookahead") sobre el reloj de Web Audio.
// Modos: 'demo' (suena el patrón en bucle), 'practice' (cuenta + N vueltas evaluadas),
// 'metro' (solo metrónomo) y 'calib' (clics para calibrar la latencia).

export const WINDOWS = { perfect: 0.035, good: 0.075, ok: 0.14 };

export class Sequencer {
  constructor(audio, hooks) {
    this.audio = audio;
    this.hooks = hooks; // {sound(ev,t), onStep(step), onNote(ev), onCount(n), onJudge(res), onMiss(note), onEnd(stats)}
    this.running = false;
    this._timer = null;
    this._raf = null;
  }

  start({ mode, pattern, bpm, metronome = true, guide = false, loops = Infinity, countIn = 0, offsetMs = 0 }) {
    this.stop(true);
    const ctx = this.audio.ensure();
    Object.assign(this, { mode, pattern, bpm, metronome, guide, loops, offsetMs });
    this.sps = 60 / bpm / 4; // segundos por semicorchea
    this.countInSteps = countIn * 4;
    this.t0 = ctx.currentTime + 0.25;
    this.genLoop = 0;
    this.pending = []; // pendientes de programar en audio
    this.visual = []; // pendientes de mostrar
    this.expected = []; // notas a evaluar (modo practice)
    this.taps = []; // tiempos de pulsación (modo calib)
    this.stats = { perfect: 0, good: 0, ok: 0, miss: 0, extra: 0, total: 0, score: 0, offsets: [] };
    this.endTime = loops === Infinity ? Infinity : this.t0 + (this.countInSteps + loops * pattern.steps) * this.sps;

    // cuenta atrás
    const bpb = pattern.beats;
    for (let i = 0; i < countIn; i++) {
      const t = this.t0 + i * 4 * this.sps;
      this.pending.push({ t, kind: 'click', accent: i % bpb === 0, always: true });
      this.pending.push({ t, kind: 'count', n: (i % bpb) + 1 });
    }
    this.running = true;
    this._tick();
    this._timer = setInterval(() => this._tick(), 25);
    const frame = () => {
      this._frame();
      if (this.running) this._raf = requestAnimationFrame(frame);
    };
    this._raf = requestAnimationFrame(frame);
  }

  stop(silent) {
    const was = this.running;
    this.running = false;
    clearInterval(this._timer);
    cancelAnimationFrame(this._raf);
    if (was && !silent) this.hooks.onStop?.();
  }

  loopStart(k) {
    return this.t0 + (this.countInSteps + k * this.pattern.steps) * this.sps;
  }

  _generate(k) {
    const { pattern, sps } = this;
    const base = this.loopStart(k);
    const items = [];
    for (let s = 0; s < pattern.steps; s++) {
      const t = base + s * sps;
      items.push({ t, kind: 'step', step: s, loop: k });
      if (s % 4 === 0) items.push({ t, kind: 'click', accent: (s / 4) % pattern.beats === 0 });
    }
    for (const ev of pattern.events) {
      const t = base + ev.step * sps;
      const it = { t, kind: 'note', ev, loop: k };
      items.push(it);
      if (this.mode === 'practice') {
        const note = { t, ev, judged: false };
        this.expected.push(note);
        this.stats.total++;
      }
    }
    items.sort((a, b) => a.t - b.t);
    this.pending.push(...items);
  }

  _tick() {
    if (!this.running) return;
    const now = this.audio.now;
    const horizon = now + 0.12;
    while (this.genLoop < this.loops && this.loopStart(this.genLoop) < horizon + 0.05) {
      this._generate(this.genLoop++);
    }
    this.pending.sort((a, b) => a.t - b.t);
    while (this.pending.length && this.pending[0].t < horizon) {
      const it = this.pending.shift();
      if (it.kind === 'click' && (this.metronome || it.always)) this.audio.click(it.t, it.accent);
      if (it.kind === 'note' && (this.mode === 'demo' || this.guide)) {
        this.hooks.sound(it.ev, it.t, this.mode === 'demo' ? 1 : 0.55);
      }
      if (it.kind !== 'click') this.visual.push(it);
    }
    if (now > this.endTime + WINDOWS.ok + 0.1) this._finish();
  }

  _frame() {
    const vnow = this.audio.now - this.audio.outLatency;
    while (this.visual.length && this.visual[0].t <= vnow) {
      const it = this.visual.shift();
      if (it.kind === 'step') this.hooks.onStep?.(it.step, it.loop);
      else if (it.kind === 'note') this.hooks.onNote?.(it.ev, this.mode);
      else if (it.kind === 'count') this.hooks.onCount?.(it.n);
    }
    if (this.mode === 'practice') {
      const jnow = this._adjusted(this.audio.now);
      for (const n of this.expected) {
        if (!n.judged && n.t + WINDOWS.ok < jnow) {
          n.judged = true;
          this.stats.miss++;
          this.hooks.onMiss?.(n);
        }
      }
      this.expected = this.expected.filter((n) => !n.judged);
    }
  }

  // tiempo de pulsación corregido por latencia de salida + calibración del usuario
  _adjusted(t) {
    return t - this.audio.outLatency - this.offsetMs / 1000;
  }

  // Evalúa una pulsación. matches(ev) indica si el pad pulsado corresponde a la nota.
  judge(matches) {
    if (!this.running) return null;
    if (this.mode === 'calib') {
      this.taps.push(this.audio.now - this.audio.outLatency);
      return null;
    }
    if (this.mode !== 'practice') return null;
    const t = this._adjusted(this.audio.now);
    let best = null;
    let bd = Infinity;
    for (const n of this.expected) {
      if (n.judged || !matches(n.ev)) continue;
      const d = Math.abs(t - n.t);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    if (!best || bd > WINDOWS.ok) {
      const started = t > this.t0 + this.countInSteps * this.sps - WINDOWS.ok;
      const ended = t > this.endTime - WINDOWS.perfect;
      if (!started || ended) return null; // fuera del ejercicio: ni cuenta ni penaliza
      this.stats.extra++;
      const r = { kind: 'extra' };
      this.hooks.onJudge?.(r);
      return r;
    }
    best.judged = true;
    const off = t - best.t; // >0 tarde, <0 pronto
    let kind;
    if (bd <= WINDOWS.perfect) {
      kind = 'perfect';
      this.stats.score += 1;
    } else if (bd <= WINDOWS.good) {
      kind = 'good';
      this.stats.score += 0.75;
    } else {
      kind = off < 0 ? 'early' : 'late';
      this.stats.score += 0.35;
    }
    this.stats[kind === 'early' || kind === 'late' ? 'ok' : kind]++;
    this.stats.offsets.push(off);
    const r = { kind, off, ev: best.ev };
    this.hooks.onJudge?.(r);
    return r;
  }

  _finish() {
    this.stop(true);
    if (this.mode === 'calib') {
      const beat = 4 * this.sps;
      const offs = this.taps
        .map((tp) => {
          const k = Math.round((tp - this.t0) / beat);
          return k >= 4 ? tp - (this.t0 + k * beat) : null;
        })
        .filter((x) => x !== null && Math.abs(x) < beat / 2);
      offs.sort((a, b) => a - b);
      const med = offs.length ? offs[Math.floor(offs.length / 2)] : null;
      this.hooks.onEnd?.({ calib: med, count: offs.length });
      return;
    }
    this.hooks.onEnd?.(this.stats);
  }
}
