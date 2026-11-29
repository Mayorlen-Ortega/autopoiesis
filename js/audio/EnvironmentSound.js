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

    // Vibráfono: motivo y variaciones por acto. Duraciones en pulsos.
    this.emitters.push(this._createEmitter({
      id: 3,
      type: 'marimba', // Conserva el identificador original para la capa visual.
      initialAngle: Math.PI * 0.65,
      angularSpeed: -0.42,
      baseRadius: 2.4,
      elevation: -0.25,
      color: '#38bdf8',
      bpm: 60,
      mixLevel: 0.416,
      noteGain: 0.12,
      phrases: [
        // I: silencio hasta el Acto II
        [{note:null, beats:4}],
        // II: motivo principal
        [{note:'C4', beats:1.5, velocity:0.65}, {note:'G4', beats:0.5, velocity:0.45},
         {note:'Eb5', beats:1, velocity:0.6}, {note:'D5', beats:1, velocity:0.45},
         {note:'G4', beats:2, velocity:0.5}, {note:null, beats:2}],
        // III: variación rítmica y melódica
        [{note:'C4', beats:0.5, velocity:0.65}, {note:'G4', beats:0.5, velocity:0.5},
         {note:'Eb5', beats:1.5, velocity:0.75}, {note:'F5', beats:0.5, velocity:0.4},
         {note:'D5', beats:1, velocity:0.55}, {note:'G4', beats:2, velocity:0.45},
         {note:null, beats:2}],
        // IV: motivo aumentado y reposo
        [{note:'C4', beats:2, velocity:0.55}, {note:'G4', beats:1, velocity:0.4},
         {note:'Eb5', beats:2, velocity:0.5}, {note:'D5', beats:1, velocity:0.35},
         {note:'C5', beats:3, velocity:0.3}, {note:null, beats:3}]
      ],
      phraseIndex: 0,
      currentAct: -1,
      nextBeatTime: 0
    }));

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
  update(elapsedTime) {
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

      if (em.type === 'marimba') {
        this._updateVibraphone(em, elapsedTime, now);
      }

      if (em.type === 'sweep' && em.internalNodes.filter && em.internalNodes.sweepGain) {
        if (elapsedTime < 15.0) {
          // Acto I: Barrido wa-wa activo y caótico
          const sweepFreq = 1200 + Math.sin(elapsedTime * 2.2 + i) * 900;
          em.internalNodes.filter.frequency.setTargetAtTime(sweepFreq, now, 0.05);
          em.internalNodes.sweepGain.gain.setTargetAtTime(0.12, now, 0.1);
        } else {
          // Acto II en adelante: El sonido wa-wa se atenúa drásticamente a un suspiro lejano
          const sweepVol = Math.max(0.012, 0.12 - ((elapsedTime - 15.0) / 8.0) * 0.108);
          em.internalNodes.sweepGain.gain.setTargetAtTime(sweepVol, now, 0.2);
          const slowSweep = 700 + Math.sin(elapsedTime * 0.35 + i) * 180;
          em.internalNodes.filter.frequency.setTargetAtTime(slowSweep, now, 0.1);
        }
      }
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

  _updateVibraphone(em, elapsedTime, now) {
    if (elapsedTime >= 60) return;
    const act = elapsedTime < 15 ? 0 : elapsedTime < 30 ? 1 : elapsedTime < 48 ? 2 : 3;
    if (em.currentAct !== act) {
      em.currentAct = act;
      em.phraseIndex = 0;
      em.nextBeatTime = elapsedTime;
    }
    if (elapsedTime < em.nextBeatTime) return;
    const phrase = em.phrases[act];
    const event = phrase[em.phraseIndex];
    const beatSeconds = 60 / em.bpm;
    const duration = event.beats * beatSeconds;
    if (event.note !== null) {
      const endOfAct = [15, 30, 48, 60][act];
      this._triggerMarimbaNote(em, now, event.note,
        Math.min(duration * 1.2, endOfAct - elapsedTime), event.velocity);
    }
    em.phraseIndex = (em.phraseIndex + 1) % phrase.length;
    em.nextBeatTime += duration;
    // Evita ráfagas de notas si el navegador pierde frames.
    if (em.nextBeatTime <= elapsedTime) em.nextBeatTime = elapsedTime + duration;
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
      gain.gain.linearRampToValueAtTime(
        Math.max(0.000001, emitter.noteGain * velocity * partial.level), time + attack);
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