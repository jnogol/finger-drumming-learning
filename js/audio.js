// Motor de audio: todos los sonidos se sintetizan con Web Audio (sin samples).

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.volume = 0.9;
    this.openHat = null;
  }

  ensure() {
    // iOS puede dejar el contexto cerrado o "interrumpido" (tras bloquear la pantalla,
    // cambiar de app o una llamada): en ese caso se crea uno nuevo.
    if (this.ctx && (this.ctx.state === 'closed' || this._stale)) {
      try {
        this.ctx.close();
      } catch (e) {
        /* ya cerrado */
      }
      this.ctx = null;
      this._stale = false;
      this.openHat = null;
    }
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.ctx.onstatechange = () => this.onstatechange?.(this.ctx.state);
      // iOS 17+: que suene aunque el iPad esté en silencio
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
      } catch (e) {
        /* no soportado */
      }
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = this.volume;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 4;
      this.master.connect(comp).connect(c.destination);
      const len = c.sampleRate * 2;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
      this._kick_silent();
    }
    return this.ctx;
  }

  // Llamar dentro de un gesto del usuario (touchend / click): desbloquea el audio de iOS.
  // Si tras el intento sigue sin sonar, se marca para recrear el contexto en el siguiente toque.
  unlock() {
    const c = this.ensure();
    if (c.state !== 'running') {
      setTimeout(() => {
        if (this.ctx === c && c.state !== 'running') this._stale = true;
      }, 400);
    }
  }

  get running() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  // reproducir un búfer silencioso dentro del gesto es el truco clásico para "abrir" el audio en iOS
  _kick_silent() {
    try {
      const b = this.ctx.createBuffer(1, 1, 22050);
      const s = this.ctx.createBufferSource();
      s.buffer = b;
      s.connect(this.ctx.destination);
      s.start(0);
    } catch (e) {
      /* ignorar */
    }
  }

  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  // Latencia de salida estimada (segundos)
  get outLatency() {
    if (!this.ctx) return 0;
    return (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0);
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  // ---------- utilidades ----------
  _gain(t, peak, decay, attack = 0.001) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(this.master);
    return g;
  }
  _osc(type, freq, t, dur, dest) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }
  _noise(t, dur, dest) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    s.connect(dest);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
    return s;
  }
  _filter(type, freq, q, dest) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    if (q != null) f.Q.value = q;
    f.connect(dest);
    return f;
  }

  // ---------- batería ----------
  drum(id, t, vel = 0.8) {
    if (!this.ctx) return;
    const v = 0.25 + vel * 0.75;
    const fn = this['_' + id];
    if (fn) fn.call(this, t, v);
  }

  _kick(t, v) {
    const g = this._gain(t, v, 0.45);
    const o = this._osc('sine', 150, t, 0.5, g);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const cg = this._gain(t, v * 0.3, 0.012);
    this._noise(t, 0.02, this._filter('highpass', 2500, null, cg));
  }
  _kick2(t, v) {
    const g = this._gain(t, v, 0.8);
    const o = this._osc('sine', 110, t, 0.85, g);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.08);
  }
  _snare(t, v) {
    const ng = this._gain(t, v * 0.7, 0.18);
    this._noise(t, 0.2, this._filter('highpass', 1400, null, ng));
    const tg = this._gain(t, v * 0.5, 0.1);
    const o = this._osc('triangle', 200, t, 0.12, tg);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
  }
  _clap(t, v) {
    const g = this.ctx.createGain();
    g.connect(this.master);
    const p = v * 0.9;
    g.gain.setValueAtTime(0.0001, t);
    for (const dt of [0, 0.011, 0.022]) {
      g.gain.setValueAtTime(p, t + dt);
      g.gain.exponentialRampToValueAtTime(p * 0.15, t + dt + 0.009);
    }
    g.gain.setValueAtTime(p * 0.8, t + 0.031);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    this._noise(t, 0.22, this._filter('bandpass', 1150, 1.1, g));
  }
  _hat(t, v) {
    if (this.openHat) {
      try {
        this.openHat.gain.cancelScheduledValues(t);
        this.openHat.gain.setTargetAtTime(0.0001, t, 0.008);
      } catch (e) {
        /* ignorar */
      }
      this.openHat = null;
    }
    const g = this._gain(t, v * 0.45, 0.05);
    this._noise(t, 0.07, this._filter('highpass', 7500, null, g));
  }
  _ohat(t, v) {
    const g = this._gain(t, v * 0.4, 0.42);
    this._noise(t, 0.45, this._filter('highpass', 7000, null, g));
    this.openHat = g;
  }
  _rim(t, v) {
    const g = this._gain(t, v * 0.6, 0.04);
    this._osc('triangle', 1700, t, 0.05, g);
    this._osc('square', 480, t, 0.03, this._gain(t, v * 0.15, 0.02));
  }
  _shaker(t, v) {
    const g = this._gain(t, v * 0.35, 0.07, 0.02);
    this._noise(t, 0.1, this._filter('bandpass', 6000, 0.9, g));
  }
  _tom(t, v, f) {
    const g = this._gain(t, v * 0.9, 0.38);
    const o = this._osc('sine', f, t, 0.4, g);
    o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.3);
    const ng = this._gain(t, v * 0.12, 0.03);
    this._noise(t, 0.04, this._filter('lowpass', 3000, null, ng));
  }
  _toml(t, v) {
    this._tom(t, v, 105);
  }
  _tomm(t, v) {
    this._tom(t, v, 150);
  }
  _tomh(t, v) {
    this._tom(t, v, 205);
  }
  _cowbell(t, v) {
    const g = this._gain(t, v * 0.35, 0.3);
    const f = this._filter('bandpass', 2000, 1.2, g);
    this._osc('square', 587, t, 0.32, f);
    this._osc('square', 845, t, 0.32, f);
  }
  _metal(t, dur, dest) {
    for (const fr of [205.3, 304.4, 369.6, 522.7, 540, 800]) this._osc('square', fr * 1.7, t, dur, dest);
  }
  _crash(t, v) {
    const g = this._gain(t, v * 0.4, 1.5);
    this._noise(t, 1.6, this._filter('highpass', 4000, null, g));
    const mg = this._gain(t, v * 0.08, 1.1);
    this._metal(t, 1.2, this._filter('highpass', 6000, null, mg));
  }
  _ride(t, v) {
    const mg = this._gain(t, v * 0.12, 0.9);
    this._metal(t, 1, this._filter('bandpass', 7500, 0.8, mg));
    const g = this._gain(t, v * 0.12, 0.5);
    this._noise(t, 0.55, this._filter('highpass', 8000, null, g));
  }
  _conga(t, v) {
    const g = this._gain(t, v * 0.8, 0.22);
    const o = this._osc('sine', 330, t, 0.25, g);
    o.frequency.exponentialRampToValueAtTime(285, t + 0.05);
  }
  _zap(t, v) {
    const g = this._gain(t, v * 0.5, 0.16);
    const o = this._osc('sawtooth', 1400, t, 0.18, this._filter('lowpass', 2500, 2, g));
    o.frequency.exponentialRampToValueAtTime(120, t + 0.12);
  }

  // ---------- metrónomo ----------
  click(t, accent) {
    if (!this.ctx) return;
    const g = this._gain(t, accent ? 0.55 : 0.32, 0.03);
    this._osc('sine', accent ? 1650 : 1100, t, 0.04, g);
  }

  // ---------- notas (modo melódico) ----------
  note(midi, t, vel = 0.8) {
    if (!this.ctx) return;
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const v = 0.2 + vel * 0.5;
    const lp = this._filter('lowpass', Math.min(9000, f * 6), 0.5, this.master);
    const g = this.ctx.createGain();
    g.connect(lp);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    this._osc('triangle', f, t, 1.35, g);
    const g2 = this._gain(t, v * 0.25, 0.25);
    this._osc('sine', f * 4, t, 0.3, g2); // brillo de ataque tipo marimba
  }
}
