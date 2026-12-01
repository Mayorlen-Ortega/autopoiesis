/**
 * ============================================================================
 * AUTOPOIESIS — Sonido del Entorno / Plano Exterior (EnvironmentSound.js)
 * Fuentes sonoras espaciales 8D con algoritmo HRTF en órbita 360°.
 * Texturas granulares de alta frecuencia y barridos filtrados.
 * Sus coordenadas (x, y, z) gobiernan las partículas visuales en pantalla.
 * ============================================================================
 */

export class EnvironmentSound {
  get ctx() {
    return this.engine ? this.engine.ctx : null;
  }

  constructor(audioEngine) {
    this.engine = audioEngine;

    this.emitters = [];
    this.isStarted = false;
    this.fishEncounterSound = null;
    this.leafWindPlayed = false;
    this.fishWaterPlayed = false;
    this.lastBeetleStep = -1;

    // Ruido blanco para síntesis granular
    this.noiseBuffer = null;
  }

  /**
   * Inicializa las fuentes 8D y genera buffers de textura granular.
   */
  start() {
    if (this.isStarted) return;
    const now = this.ctx.currentTime;

    this._generateNoiseBuffer();

    // 3 Emisores 8D espaciales distribuidos en el espacio tridimensional
    this.emitters = [
      // Emisor 0: Textura Granular de Alta Frecuencia (Cian bioluminiscente)
      this._createEmitter({
        id: 0,
        type: 'granular',
        initialAngle: 0,
        angularSpeed: 0.45,
        baseRadius: 2.8,
        elevation: 0.6,
        color: '#22d3ee'
      }),

      // Emisor 1: Barrido Filtrado Resonante (Sweeps en órbita elíptica)
      this._createEmitter({
        id: 1,
        type: 'sweep',
        initialAngle: Math.PI * 1.3,
        angularSpeed: 0.36,
        baseRadius: 2.6,
        elevation: 0.9,
        color: '#a5f3fc'
      }),

      // Emisor 2: Resonador de Perturbación Profunda (Órbita de contraste)
      this._createEmitter({
        id: 2,
        type: 'drone_burst',
        initialAngle: Math.PI * 1.85,
        angularSpeed: -0.32,
        baseRadius: 3.5,
        elevation: -0.4,
        color: '#06b6d4'
      })
    ];

    // Las variaciones conservan el dibujo rítmico del primer motivo.
    const marimba = this._createEmitter({
      id: 3,
      type: 'marimba', // Conserva el identificador original para la capa visual.
      initialAngle: Math.PI * 0.65,
      angularSpeed: -0.42,
      baseRadius: 2.4,
      elevation: -0.25,
      color: '#38bdf8',
      bpm: 60,
      mixLevel: 0.52,
      noteGain: 0.20
    });
    this.emitters.push(marimba);
    // La voz grave queda cerca del centro para conservar el ataque de cada golpe.
    const bassPanner = this.ctx.createStereoPanner();
    bassPanner.pan.value = -0.18;
    bassPanner.connect(this.engine.environmentBus);
    const bassVoice = { gain: bassPanner, noteGain: 0.095 };

    this._scheduleMarimba(marimba, bassVoice);

    this.isStarted = true;
  }

  /**
   * Crea un emisor individual con PannerNode HRTF, fuente de audio dedicada y bus de control.
   */
  _createEmitter(config) {
    const now = this.ctx.currentTime;

    const panner = this.engine.createHRTFPanner(
      Math.cos(config.initialAngle) * config.baseRadius,
      config.elevation,
      Math.sin(config.initialAngle) * config.baseRadius
    );

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.55, now + 1.2);

    gain.connect(panner);
    panner.connect(this.engine.environmentBus);

    // Sintetizadores continuos según tipo
    let internalNodes = {};

    if (config.type === 'sweep') {
      // Oscilador de barrido continuo con filtro pasa-banda resonante
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.Q.setValueAtTime(4.5, now);

      const sweepGain = this.ctx.createGain();
      sweepGain.gain.setValueAtTime(0.12, now);

      osc.connect(filter);
      filter.connect(sweepGain);
      sweepGain.connect(gain);
      osc.start(now);

      internalNodes = { osc, filter, sweepGain };
    }

    return {
      ...config,
      panner,
      gain,
      internalNodes,
      x: 0,
      y: 0,
      z: 0,
      currentAngle: config.initialAngle,
      currentRadius: config.baseRadius,
      lastGrainTime: 0,
    };
  }

  /**
   * Actualización determinista en cada frame basada en el tiempo de la obra.
   */
  update(elapsedTime, morph, screenWidth) {
    if (!this.isStarted) return;
    const now = this.ctx.currentTime;

    // Moduladores por Acto
    // Acto I (0 - 15s): Órbitas caóticas, rápidas, radio oscilante (el caos pre-sistema)
    // Acto II (15 - 30s): Confinadas fuera de la frontera (radio exterior r > 3.0)
    // Acto III (30 - 48s): Acoplamiento estructural: perturbaciones que colisionan
    // Acto IV (48 - 60s): Órbitas serenas y amplias
    let speedMult = 1.0;
    let radiusOffset = 0;
    let erraticJitter = 0;

    // Atenuación gradual del entorno exterior a partir del Acto II (15s)
    // para dar espacio al plano interior del sistema
    let envMasterGain = 0.55;
    if (elapsedTime < 15.0) {
      speedMult = 1.6 + Math.sin(elapsedTime * 0.8) * 0.6;
      erraticJitter = Math.sin(elapsedTime * 3.5) * 0.8;
      envMasterGain = 0.55;
    } else if (elapsedTime < 30.0) {
      speedMult = 1.0;
      radiusOffset = 0.5; // Empujadas afuera de la membrana
      // El volumen baja suavemente de 0.55 a 0.14
      envMasterGain = Math.max(0.14, 0.55 - ((elapsedTime - 15.0) / 12.0) * 0.41);
    } else if (elapsedTime < 48.0) {
      speedMult = 1.2;
      radiusOffset = Math.sin(elapsedTime * 1.8) * 0.7;
      envMasterGain = 0.14;
    } else {
      speedMult = 0.75;
      radiusOffset = 1.2;
      envMasterGain = 0.10;
    }

    for (let i = 0; i < this.emitters.length; i++) {
      const em = this.emitters[i];

      // Aplicar volumen atenuado del entorno con rampa inicial suave
      if (em.gain) {
        // En los primeros 3 segundos el entorno emerge desde muy tenue
        const initialFadeIn = Math.min(1.0, elapsedTime / 3.5);
        const emitterMix = em.mixLevel ?? envMasterGain;
        em.gain.gain.setTargetAtTime(emitterMix * initialFadeIn, now, 0.15);
      }

      // Actualizar ángulo en 360° (sentido horario y antihorario)
      em.currentAngle += em.angularSpeed * speedMult * 0.016;

      // Radio actual en metros virtuales con mayor modulación de proximidad
      const r = Math.max(1.1, em.baseRadius + radiusOffset + erraticJitter * (i % 2 === 0 ? 1.2 : -1.2));
      em.currentRadius = r;

      // Coordenadas 3D de audio HRTF
      // X = horizontal (izquierda/derecha), Y = elevación (arriba/abajo), Z = profundidad (frente/atrás)
      const x = r * Math.cos(em.currentAngle);
      const elevationRange = em.type === 'marimba' ? 1.05 : 0.8;
      const elevationWobble = Math.sin(em.currentAngle * 2.5 + i) * elevationRange;
      const y = em.elevation + elevationWobble;
      const z = r * Math.sin(em.currentAngle);

      em.x = x;
      em.y = y;
      em.z = z;

      // Actualizar PannerNode sin clics
      const panner = em.panner;
      if (panner.positionX) {
        panner.positionX.setTargetAtTime(x, now, 0.02);
        panner.positionY.setTargetAtTime(y, now, 0.02);
        panner.positionZ.setTargetAtTime(z, now, 0.02);
      } else {
        panner.setPosition(x, y, z);
      }

      // Eventos acústicos deterministas por emisor
      // Granos: densos en Acto I, espaciados y sutiles a partir de Acto II
      const grainInterval = elapsedTime < 15.0 ? 0.09 : 0.38;
      if (em.type === 'granular' && now - em.lastGrainTime > grainInterval) {
        const grainVol = elapsedTime < 15.0 ? 1.0 : 0.35;
        this._triggerGrain(em, now, grainVol);
        em.lastGrainTime = now;
      }

      if (em.type === 'sweep' && em.internalNodes.filter && em.internalNodes.sweepGain) {
        if (elapsedTime < 15.0) {
          // Acto I: Barrido wa-wa activo y caótico
          const sweepFreq = 1200 + Math.sin(elapsedTime * 2.2 + i) * 900;
          em.internalNodes.filter.frequency.setTargetAtTime(sweepFreq, now, 0.05);
          const sweepVolume = elapsedTime >= 7.5 && elapsedTime < 13.0 ? 0.045 : 0.12;
          em.internalNodes.sweepGain.gain.setTargetAtTime(sweepVolume, now, 0.1);
        } else {
          // Acto II en adelante: El sonido wa-wa se atenúa drásticamente a un suspiro lejano
          const sweepVol = Math.max(0.012, 0.12 - ((elapsedTime - 15.0) / 8.0) * 0.108);
          em.internalNodes.sweepGain.gain.setTargetAtTime(sweepVol, now, 0.2);
          const slowSweep = 700 + Math.sin(elapsedTime * 0.35 + i) * 180;
          em.internalNodes.filter.frequency.setTargetAtTime(slowSweep, now, 0.1);
        }
      }
    }

    this._updateFoley(elapsedTime, morph, screenWidth, now);
  }

  _updateFoley(elapsedTime, morph, screenWidth, now) {
    if (morph.to === 'PLANT' && elapsedTime >= 25.5 && !this.leafWindPlayed) {
      this.leafWindPlayed = true;
      // Dos ráfagas suaves como el roce de una hoja.
      this._playFoleyNoise(now, {
        duration: 3.4, attack: 1.15, level: 0.026, filterType: 'lowpass',
        frequency: 420, endFrequency: 560, q: 0.15, pan: -0.24, endPan: 0.10
      });
      this._playFoleyNoise(now + 4.6, {
        duration: 3.3, attack: 1.25, level: 0.020, filterType: 'lowpass',
        frequency: 515, endFrequency: 365, q: 0.15, pan: 0.16, endPan: -0.18
      });
    }

    if (morph.to === 'FISH' && morph.departing && !this.fishWaterPlayed) {
      this.fishWaterPlayed = true;
      // Burbujas irregulares de distinto tamaño que siguen la salida del pez.
      const bubbles = [
        { delay: 0.04, frequency: 285, duration: 0.24, level: 0.012, pan: 0.10 },
        { delay: 0.15, frequency: 510, duration: 0.13, level: 0.009, pan: 0.22 },
        { delay: 0.24, frequency: 360, duration: 0.20, level: 0.014, pan: 0.32 },
        { delay: 0.39, frequency: 610, duration: 0.12, level: 0.009, pan: 0.47 },
        { delay: 0.46, frequency: 310, duration: 0.23, level: 0.011, pan: 0.54 },
        { delay: 0.67, frequency: 460, duration: 0.16, level: 0.007, pan: 0.68 }
      ];
      for (const bubble of bubbles) this._playWaterBubble(now + bubble.delay, bubble);
    }

    if (morph.to === 'BEETLE' && morph.step > 0 && morph.visibility > 0) {
      const step = Math.floor(morph.step);
      if (step !== this.lastBeetleStep) {
        this.lastBeetleStep = step;
        const distance = Math.min(1, morph.offsetX / Math.max(1, screenWidth * 0.5));
        const alternation = step % 2 === 0 ? -1 : 1;
        const pan = Math.max(-1, Math.min(1, distance * 0.80 + alternation * 0.08));
        this._playFoleyNoise(now, {
          duration: 0.07,
          attack: 0.006,
          level: (0.039 + alternation * 0.004) * (1 - distance * 0.68),
          frequency: 1250 + alternation * 150,
          endFrequency: 630,
          q: 1.6,
          pan
        });
      }
    }
  }

  _playFoleyNoise(time, { duration, attack, level, frequency, endFrequency, filterType = 'bandpass', q = 0.65, pan, endPan = pan }) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(frequency, time);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(level, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const stereo = this.ctx.createStereoPanner();
    stereo.pan.setValueAtTime(pan, time);
    stereo.pan.linearRampToValueAtTime(endPan, time + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(stereo);
    stereo.connect(this.engine.environmentBus);

    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
    source.start(time, Math.random() * 0.7);
    source.stop(time + duration);
  }

  _playWaterBubble(time, { frequency, duration, level, pan }) {
    const bubble = this.ctx.createOscillator();
    bubble.type = 'sine';
    bubble.frequency.setValueAtTime(frequency, time);
    bubble.frequency.exponentialRampToValueAtTime(frequency * 1.32, time + duration * 0.46);
    bubble.frequency.exponentialRampToValueAtTime(frequency * 1.39, time + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const stereo = this.ctx.createStereoPanner();
    stereo.pan.value = pan;
    bubble.connect(gain);
    gain.connect(stereo);
    stereo.connect(this.engine.environmentBus);

    bubble.onended = () => {
      bubble.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
    bubble.start(time);
    bubble.stop(time + duration);
  }

  updateFishEncounter(x, z, approach, contact) {
    const now = this.ctx.currentTime;
    if (!this.fishEncounterSound) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.1;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;
      const panner = this.engine.createHRTFPanner(x, 0, z);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(this.engine.environmentBus);

      this.fishEncounterSound = { source, filter, gain, panner };
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
        panner.disconnect();
        this.fishEncounterSound = null;
      };
      source.start(now);
      source.stop(now + 3.2);
    }

    const { source, filter, gain, panner } = this.fishEncounterSound;
    panner.positionX.setTargetAtTime(x, now, 0.025);
    panner.positionZ.setTargetAtTime(z, now, 0.025);

    if (contact) {
      const level = gain.gain.value;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(level, now);
      gain.gain.linearRampToValueAtTime(0.30, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
      filter.frequency.cancelScheduledValues(now);
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(720, now + 0.5);
      source.stop(now + 0.62);
    } else {
      gain.gain.setTargetAtTime(0.0001 + 0.17 * approach ** 1.8, now, 0.06);
      filter.frequency.setTargetAtTime(850 + approach * 1250, now, 0.08);
    }
  }

  /**
   * Genera un micro-grano de ruido filtrado de alta frecuencia (textura 8D).
   */
  _triggerGrain(emitter, time, volumeMultiplier = 1.0) {
    if (!this.noiseBuffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200 + Math.random() * 2400, time);
    filter.Q.setValueAtTime(7.0, time);

    const gain = this.ctx.createGain();
    const dur = 0.035 + Math.random() * 0.025;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.18 * volumeMultiplier, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(emitter.gain);

    source.start(time, Math.random() * 0.5, dur);
  }

  // Convierte notación musical a frecuencia (temperamento igual, A4 = 440 Hz).
  _noteToFrequency(note) {
    const match = note.match(/^([A-G])([#b]?)(-?\d+)$/);
    if (!match) throw new Error(`Nota inválida: ${note}`);
    const [, name, accidental, octave] = match;
    const semitones = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
    const alteration = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
    const midi = (Number(octave) + 1) * 12 + semitones[name] + alteration;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _scheduleMarimba(emitter, bassVoice) {
    const rhythm = [
      { beat: 0, length: 1.5, velocity: 0.65 },
      { beat: 1.5, length: 0.5, velocity: 0.45 },
      { beat: 2, length: 1, velocity: 0.60 },
      { beat: 3, length: 1, velocity: 0.45 },
      { beat: 4, length: 2, velocity: 0.50 }
    ];
    const motif = ['C4', 'G4', 'Eb5', 'D5', 'G4'];
    const phrases = [
      { notes: motif, intensity: 1 },
      { notes: motif, intensity: 1 },
      { notes: ['C4', 'G4', 'F5', 'Eb5', 'G4'], intensity: 1.75 },
      { notes: ['C4', 'G4', 'Eb5', 'D5', 'G4'], intensity: 1.72 },
      {
        notes: ['C4', 'G4', 'Eb5', 'D5', 'C5'],
        intensity: 1.75,
        bass: [
          { notes: ['C3', 'G2', 'C3', 'G2'] },
          { notes: ['G2', 'D3', 'G2', 'D3'] },
          { notes: ['C3', 'G2', 'Eb3', 'G2'] },
          { notes: ['G2', 'D3', 'G2', 'D3'] },
          { notes: ['G2', 'D3', 'C2'], lengths: [0.5, 0.5, 1] }
        ]
      },
      { notes: ['C4', 'G4', 'Eb5', 'C4', 'C6'], intensity: 1.18, finalBeats: 1 }
    ];
    const beatSeconds = 60 / emitter.bpm;
    const start = 15;
    const phraseBeats = 8;

    // Programar en el reloj de audio evita cortes al cambiar de acto o perder fotogramas.
    for (const [index, phrase] of phrases.entries()) {
      for (const [noteIndex, pitch] of phrase.notes.entries()) {
        const event = rhythm[noteIndex];
        const elapsed = start + (index * phraseBeats + event.beat) * beatSeconds;
        const isCoda = phrase.finalBeats !== undefined && noteIndex === phrase.notes.length - 1;
        const beats = isCoda ? phrase.finalBeats : event.length * 1.2;
        const duration = Math.min(beats * beatSeconds, 60 - elapsed);
        const noteTime = this.engine.startTime + elapsed;
        const voice = isCoda ? this._createMarimbaCodaVoice(emitter) : emitter;
        this._triggerMarimbaNote(voice, noteTime, pitch, duration, event.velocity * phrase.intensity);

        const bass = phrase.bass?.[noteIndex];
        if (bass) {
          let bassTime = noteTime;
          for (const [bassIndex, pitch] of bass.notes.entries()) {
            const beats = bass.lengths?.[bassIndex] ?? event.length / bass.notes.length;
            const level = pitch === 'C2' ? 0.66 : bassIndex === 0 ? 0.53 : 0.40;
            this._triggerMarimbaNote(bassVoice, bassTime, pitch, beats * beatSeconds, level);
            bassTime += beats * beatSeconds;
          }
        }
      }
    }
  }

  _createMarimbaCodaVoice(emitter) {
    const input = this.ctx.createGain();
    const reverb = this.ctx.createConvolver();
    const wet = this.ctx.createGain();
    const rate = this.ctx.sampleRate;
    const impulse = this.ctx.createBuffer(2, Math.floor(rate * 1.65), rate);
    const preDelay = Math.round(rate * 0.032);

    for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
      const samples = impulse.getChannelData(channel);
      for (let i = preDelay; i < samples.length; i++) {
        const progress = (i - preDelay) / (samples.length - preDelay);
        samples[i] = (Math.random() * 2 - 1) * (1 - progress) ** 2.4;
      }
    }

    reverb.buffer = impulse;
    wet.gain.value = 0.58;
    input.connect(emitter.gain);
    input.connect(reverb);
    reverb.connect(wet);
    wet.connect(emitter.gain);
    return { gain: input, noteGain: emitter.noteGain, ringing: true };
  }

  // Síntesis aditiva inspirada en las barras de un vibráfono.
  _triggerMarimbaNote(emitter, time, note, duration, velocity = 0.5) {
    if (duration < 0.02) return;
    const frequency = this._noteToFrequency(note);
    const partials = [
      { ratio: 1, level: 1, decay: 1 },
      { ratio: 4, level: 0.13, decay: 0.38 },
      { ratio: 9.2, level: 0.025, decay: 0.15 }
    ];
    for (const partial of partials) {
      if (frequency * partial.ratio >= this.ctx.sampleRate / 2) continue;
      const oscillator = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const decay = Math.max(0.015, duration * partial.decay);
      const attack = Math.min(0.008, decay / 3);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency * partial.ratio, time);
      gain.gain.setValueAtTime(0.000001, time);
      const peak = Math.max(0.000001, emitter.noteGain * velocity * partial.level);
      gain.gain.linearRampToValueAtTime(peak, time + attack);
      if (emitter.ringing && partial.ratio === 1) {
        gain.gain.exponentialRampToValueAtTime(peak * 0.22, time + decay * 0.55);
      }
      gain.gain.exponentialRampToValueAtTime(0.000001, time + decay);
      oscillator.connect(gain);
      gain.connect(emitter.gain);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(time);
      oscillator.stop(time + decay + 0.005);
    }
  }

  /**
   * Genera buffer de ruido blanco para síntesis granular sin librerías externas.
   */
  _generateNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.0;
    this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  stop() {
    if (!this.isStarted) return;
    const now = this.ctx.currentTime;
    this.emitters.forEach(em => {
      if (em.gain) {
        em.gain.gain.cancelScheduledValues(now);
        em.gain.gain.linearRampToValueAtTime(0, now + 0.2);
      }
    });
  }
}
