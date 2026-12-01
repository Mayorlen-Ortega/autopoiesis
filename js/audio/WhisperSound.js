// Los tiempos incluyen la respiracion inicial de cada toma.
import { FISH_CONTACT_TIME } from '../timeline/TimelineManager.js?v=20261130_fish_impact';

const WHISPERS = [
  { file: '1.meorganizo.mp3', at: 7.95, pan: -0.32, level: 0.40, wetLevel: 0.12 },
  { file: '2.meconstruyo.mp3', at: 17.75, pan: 0.30, level: 0.45 },
  { file: '8.merenuevoymesostengo.mp3', at: 27.70, pan: -0.14, level: 0.40 },
  { file: '5.cambio.mp3', at: FISH_CONTACT_TIME - 0.27, pan: -0.23, level: 0.38 },
  { file: '9.continuo.mp3', at: 49.0, pan: 0.26, level: 0.22 },
  { file: '7.autopoiesis.mp3', at: 54.15, pan: 0, level: 0.55 }
];

const WHISPER_MIX_LEVEL = 0.65;

export class WhisperSound {
  constructor(engine) {
    this.engine = engine;
    this.started = false;
  }

  start() {
    if (this.started) return;
    this.started = true;
    for (const whisper of WHISPERS) {
      this._schedule(whisper).catch(error => {
        console.warn(`No se pudo reproducir el susurro ${whisper.file}:`, error);
      });
    }
  }

  async _schedule({ file, at, pan, level, wetLevel = 0.22 }) {
    const { ctx, startTime, masterGain } = this.engine;
    const response = await fetch(new URL(`./voice/${file}`, import.meta.url));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());

    const time = startTime + at;
    if (time <= ctx.currentTime) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();

    // Caracter etéreo suave: filtro vocal discreto, HRTF binaural y reverb breve.
    const highPass = ctx.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.value = 85;
    highPass.Q.value = 0.55;

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 3200;
    presence.Q.value = 0.75;
    presence.gain.value = 1.2;

    const lowPass = ctx.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.value = 9200;
    lowPass.Q.value = 0.35;

    const spatial = this.engine.createHRTFPanner(pan * 1.8, 0.08, -1.15);

    const convolver = ctx.createConvolver();
    convolver.buffer = this._createWhisperImpulse(1.65);
    const dry = ctx.createGain();
    const wet = ctx.createGain();
    dry.gain.value = 0.82;
    wet.gain.value = wetLevel;

    const end = time + buffer.duration;
    const mixLevel = level * WHISPER_MIX_LEVEL;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(mixLevel, time + 0.025);
    gain.gain.setValueAtTime(mixLevel, end - 0.08);
    gain.gain.linearRampToValueAtTime(0, end);
    source.connect(gain);
    gain.connect(highPass);
    highPass.connect(presence);
    presence.connect(lowPass);
    lowPass.connect(spatial);
    spatial.connect(dry);
    spatial.connect(convolver);
    convolver.connect(wet);
    dry.connect(masterGain);
    wet.connect(masterGain);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      highPass.disconnect();
      presence.disconnect();
      lowPass.disconnect();
      spatial.disconnect();
      convolver.disconnect();
      dry.disconnect();
      wet.disconnect();
    };
    source.start(time);
  }

  _createWhisperImpulse(durationSeconds) {
    const { ctx } = this.engine;
    const length = Math.floor(ctx.sampleRate * durationSeconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const samples = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.45);
        const earlyReflection = i > ctx.sampleRate * 0.018 && i < ctx.sampleRate * 0.065 ? 0.12 : 0;
        samples[i] = (Math.random() * 2 - 1) * decay * 0.16 + earlyReflection * (Math.random() * 2 - 1);
      }
    }

    return impulse;
  }
}
