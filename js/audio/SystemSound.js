/**
 * ============================================================================
 * AUTOPOIESIS — Sonido del Sistema / Plano Interior (SystemSound.js)
 * Clausura operacional e identidad viva.
 * Anclado en el centro (0, 0, -0.5). Pulso sub-grave orgánico (latido cardíaco)
 * y pad etéreo generativo suspendido en Fmaj7(add9) / Am9 con filtro resonante.
 * ============================================================================
 */

export class SystemSound {
  get ctx() {
    return this.engine ? this.engine.ctx : null;
  }

  constructor(audioEngine) {
    this.engine = audioEngine;

    this.panner = null;
    this.outputGain = null;

    // Pad Armónico
    this.padFilter = null;
    this.padGain = null;
    this.padOscillators = [];
    this.padChords = {
      fMaj7add9: [87.31, 130.81, 164.81, 196.00, 220.00], // F2, C3, E3, G3, A3
      am9: [110.00, 164.81, 196.00, 246.94, 261.63]       // A2, E3, G3, B3, C4
    };

    // Planificador de Latidos determinista (sin setTimeout/setInterval)
    this.nextHeartbeatTime = 0;
    this.heartbeatInterval = 1.65; // Pulso lento, cercano a 36 BPM
    this.heartbeatGain = null;
    this.heartbeatStopTime = 0;
    this.heartbeatFadeStarted = false;

    this.melodyGain = null;
    this.melodyNotes = [
      { startTime: 17.2, freq: 196.00, duration: 9.5, gain: 0.032 },
      { startTime: 29.8, freq: 220.00, duration: 9.5, gain: 0.060 },
      { startTime: 42.0, freq: 440.00, duration: 5.0, gain: 0.020 },
      { startTime: 51.5, freq: 174.61, duration: 8.5, gain: 0.034 }
    ];
    this.nextMelodyIndex = 0;
    this.melodyFadeStarted = false;


    this.isStarted = false;
  }

  /**
   * Construye el grafo sonoro del Sistema anclado en (0, 0, -0.5).
   */
  start() {
    if (this.isStarted) return;
    const now = this.ctx.currentTime;

    // PannerNode estático central para el Sistema
    this.panner = this.engine.createHRTFPanner(0, 0, -0.5);

    this.outputGain = this.ctx.createGain();
    this.outputGain.gain.setValueAtTime(0.0001, now);
    // Entrada paulatina suave para el sistema
    this.outputGain.gain.exponentialRampToValueAtTime(0.25, now + 3.0);
    this.outputGain.gain.linearRampToValueAtTime(0.85, now + 7.5);

    this.outputGain.connect(this.panner);
    this.panner.connect(this.engine.systemBus);

    // ==========================================
    // 1. PAD ARMÓNICO ETÉREO (Filtro paso bajo resonante)
    // ==========================================
    this.padFilter = this.ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.setValueAtTime(220, now);
    this.padFilter.Q.setValueAtTime(1.8, now);

    this.padGain = this.ctx.createGain();
    this.padGain.gain.setValueAtTime(0.0001, now);
    this.padGain.gain.exponentialRampToValueAtTime(0.025, now + 7.2);

    this.padDryGain = this.ctx.createGain();
    this.padDryGain.gain.setValueAtTime(0.62, now);
    this.padWetGain = this.ctx.createGain();
    this.padWetGain.gain.setValueAtTime(0.42, now);
    this.padReverb = this._createReverbNode(5.2, 2.0);

    // Osciladores iniciales en Fmaj7(add9)
    const freqs = this.padChords.fMaj7add9;
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      // Mezcla de formas de onda cálidas y ricas en armónicos
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      // Micro-desafinación (detune en cents) para textura de coro orgánico vivo
      const detuneValue = (idx - 2) * 5;
      osc.detune.setValueAtTime(detuneValue, now);

      oscGain.gain.setValueAtTime(0.18 / freqs.length, now);

      osc.connect(oscGain);
      oscGain.connect(this.padFilter);
      osc.start(now);

      this.padOscillators.push({ osc, oscGain, baseFreq: freq });
    });

    this.padFilter.connect(this.padDryGain);
    this.padDryGain.connect(this.padGain);
    this.padFilter.connect(this.padReverb);
    this.padReverb.connect(this.padWetGain);
    this.padWetGain.connect(this.padGain);
    this.padGain.connect(this.outputGain);

    // Bus de latidos
    this.heartbeatGain = this.ctx.createGain();
    this.heartbeatGain.gain.setValueAtTime(0.7, now);
    this.heartbeatGain.connect(this.outputGain);
    this.heartbeatStopTime = now + 11.0;

  
    this.melodyGain = this.ctx.createGain();
    this.melodyGain.gain.setValueAtTime(1.0, now);

    this.melodyFilter = this.ctx.createBiquadFilter();
    this.melodyFilter.type = 'lowpass';
    this.melodyFilter.frequency.setValueAtTime(850, now);
    this.melodyFilter.Q.setValueAtTime(1.2, now);

    this.melodyReverb = this._createReverbNode(4.2, 2.0);
    this.melodyWetGain = this.ctx.createGain();
    this.melodyWetGain.gain.setValueAtTime(0.62, now);
    this.melodyDryGain = this.ctx.createGain();
    this.melodyDryGain.gain.setValueAtTime(0.46, now);

    this.melodyGain.connect(this.melodyFilter);
    this.melodyFilter.connect(this.melodyDryGain);
    this.melodyDryGain.connect(this.outputGain);
    this.melodyFilter.connect(this.melodyReverb);
    this.melodyReverb.connect(this.melodyWetGain);
    this.melodyWetGain.connect(this.outputGain);
    

    this.nextHeartbeatTime = now + 0.3;
    this.isStarted = true;
  }

  /**
   * Actualización determinista por frame (llamada desde requestAnimationFrame).
   * Planifica eventos acústicos en base a this.ctx.currentTime.
   */
  update(elapsedTime) {
    if (!this.isStarted) return;
    const now = this.ctx.currentTime;

    // 1. Modulación y expansión de frecuencia de corte del filtro (LFO orgánico y crecimiento armónico)
    // Se expande gradualmente a medida que el organismo crece (0.0s -> 50.0s)
    if (this.padFilter) {
      const lfoSpeed = 0.035;
      const growthFactor = Math.min(1.0, elapsedTime / 46.0);
      const baseCutoff = 220 + growthFactor * 760;
      const cutoffVal = baseCutoff + Math.sin(elapsedTime * lfoSpeed * Math.PI * 2) * (25 + growthFactor * 55);
      this.padFilter.frequency.setTargetAtTime(Math.max(120, cutoffVal), now, 0.8);
    }

    // 2. Transición armónica según los Actos
    // Acto III (30s): Transición sutil hacia Am9
    if (elapsedTime >= 30.0 && elapsedTime < 48.0 && !this._transitionedToAm9) {
      this._transitionChord(this.padChords.am9, 8.0);
      this._transitionedToAm9 = true;
    } else if (elapsedTime >= 48.0 && !this._transitionedToFmaj7) {
      // Acto IV (48s): Retorno en plenitud a Fmaj7(add9)
      this._transitionChord(this.padChords.fMaj7add9, 8.0);
      this._transitionedToFmaj7 = true;
    }

    // 3. Planificador de Latido Cardíaco (Sub-grave orgánico que gana cuerpo con el crecimiento)
    const heartbeatVolume = elapsedTime < 15.0
      ? 0.08 + (elapsedTime / 15.0) * 0.34
      : 0.42 + Math.min(0.12, ((elapsedTime - 15.0) / 33.0) * 0.12);

    if (elapsedTime < 11.0) {
      while (this.nextHeartbeatTime < now + 0.2) {
        this._scheduleHeartbeat(this.nextHeartbeatTime, heartbeatVolume);
        this.nextHeartbeatTime += this.heartbeatInterval;
      }
    }

    if (elapsedTime >= 10.8 && !this.heartbeatFadeStarted && this.heartbeatGain) {
      this.heartbeatFadeStarted = true;
      const fadeDuration = Math.max(0.02, Math.min(0.2, 11.0 - elapsedTime));
      this.heartbeatGain.gain.cancelScheduledValues(now);
      this.heartbeatGain.gain.setValueAtTime(this.heartbeatGain.gain.value, now);
      this.heartbeatGain.gain.linearRampToValueAtTime(0, now + fadeDuration);
    }

   
    while (
      this.nextMelodyIndex < this.melodyNotes.length &&
      elapsedTime >= this.melodyNotes[this.nextMelodyIndex].startTime - 0.05
    ) {
      const note = this.melodyNotes[this.nextMelodyIndex];
      this._synthesizeLongMelodicTone(note, now);
      this.nextMelodyIndex++;
    }

    if (elapsedTime >= 54.0 && !this.melodyFadeStarted && this.melodyGain) {
      this.melodyFadeStarted = true;
      const fadeDuration = Math.max(0.05, 60.0 - elapsedTime);
      this.melodyGain.gain.cancelScheduledValues(now);
      this.melodyGain.gain.setValueAtTime(this.melodyGain.gain.value, now);
      this.melodyGain.gain.linearRampToValueAtTime(0, now + fadeDuration);
    }

    // 4. El pad emerge con la autogénesis y gana cuerpo durante la organización
    if (elapsedTime >= 7.2 && this.padGain) {
      const organizationProgress = Math.min(1.0, (elapsedTime - 7.2) / 40.8);
      const padTarget = 0.025 + organizationProgress * 0.255;
      this.padGain.gain.setTargetAtTime(padTarget, now, 0.8);
    }
  }

  /**
   * Genera el doble pulso del latido ("lub-dub") con ondas senoidales puras
   * moduladas en envolvente y caída de tono orgánico (62Hz -> 42Hz).
   */
  _scheduleHeartbeat(time, volumeMultiplier = 1.0) {
    if (time < this.ctx.currentTime - 0.05 || time >= this.heartbeatStopTime) return;

    // Pulso 1: Sístole principal ("Lub")
    this._synthesizeHeartPulse(time, 58, 42, 0.75 * volumeMultiplier, 0.18);

    // Pulso 2: Diástole secundaria ("Dub" a los 260ms)
    if (time + 0.26 < this.heartbeatStopTime) {
      this._synthesizeHeartPulse(time + 0.26, 52, 40, 0.45 * volumeMultiplier, 0.14);
    }
  }

  _synthesizeHeartPulse(time, startFreq, endFreq, peakGain, duration) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), time + duration);

    // Envolvente de ganancia con ataque suave (0.015s) y caída exponencial
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.heartbeatGain);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  /**
   * Modifica suavemente las frecuencias base del acorde sin interrumpir osciladores.
   */
  _transitionChord(newChordFreqs, duration = 3.0) {
    const now = this.ctx.currentTime;
    this.padOscillators.forEach((item, index) => {
      const targetFreq = newChordFreqs[index % newChordFreqs.length];
      item.osc.frequency.cancelScheduledValues(now);
      item.osc.frequency.setValueAtTime(item.osc.frequency.value, now);
      item.osc.frequency.exponentialRampToValueAtTime(targetFreq, now + duration);
    });
  }

  /**
   * Genera una respuesta de impulso para crear una reverb etérea y profunda en Web Audio.
   */
  _createReverbNode(seconds = 3.0, decay = 2.0) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = i / length;
      const env = Math.exp(-n * decay);
      left[i] = ((Math.random() * 2) - 1) * env;
      right[i] = ((Math.random() * 2) - 1) * env;
    }

    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }


  _synthesizeLongMelodicTone(note, now) {
    if (!this.ctx) return;

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(note.freq, now);

    const osc2 = this.ctx.createOscillator();
    const osc2Gain = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(note.freq * 2, now);
    const isFirstLongTone = note.freq === 196.00;
    osc2Gain.gain.setValueAtTime(isFirstLongTone ? 0.012 : 0.04, now);
    osc2.connect(osc2Gain);

    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    vibrato.frequency.setValueAtTime(0.22, now);
    vibratoGain.gain.setValueAtTime(isFirstLongTone ? 0.18 : 0.55, now);
    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc1.frequency);

    const noteGain = this.ctx.createGain();
    const attack = Math.min(2.4, note.duration * 0.38);
    const hold = Math.max(0.4, note.duration * 0.4);
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(note.gain, now + attack);
    noteGain.gain.setValueAtTime(note.gain * 0.85, now + attack + hold);
    noteGain.gain.exponentialRampToValueAtTime(0.00001, now + note.duration);

    osc1.connect(noteGain);
    osc2Gain.connect(noteGain);
    noteGain.connect(this.melodyGain);

    vibrato.start(now);
    osc1.start(now);
    osc2.start(now);

    const stopTime = now + note.duration + 0.1;
    vibrato.stop(stopTime);
    osc1.stop(stopTime);
    osc2.stop(stopTime);
  }

  /**
   * Disparo acústico de autogénesis:
   * Al agruparse los puntos con fuerza y voluntad (~7.2s), el sistema
   * despierta con un pulso sub-grave firme y un florecimiento armónico resonante.
   */
  triggerSelfAssemblySurge() {
    if (!this.ctx || !this.isStarted) return;
    const now = this.ctx.currentTime;

    // 1. Pulso sub-grave suave, como primer indicio de organización
    this._synthesizeHeartPulse(now, 65, 38, 0.42, 0.48);

    // 2. Acorde armónico ascendente que florece (Fmaj7 add9)
    const freqs = [261.63, 329.63, 392.00, 440.00];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.setValueAtTime(6.0, now);

      const dur = 3.2;
      gain.gain.setValueAtTime(0.0001, now + idx * 0.22);
      gain.gain.linearRampToValueAtTime(0.055, now + idx * 0.22 + 0.9);
      gain.gain.exponentialRampToValueAtTime(0.00001, now + idx * 0.22 + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.outputGain);

      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + dur + 0.1);
    });
  }

  stop() {
    if (!this.isStarted) return;
    const now = this.ctx.currentTime;
    if (this.outputGain) {
      this.outputGain.gain.cancelScheduledValues(now);
      this.outputGain.gain.linearRampToValueAtTime(0, now + 0.2);
    }
  }
}
