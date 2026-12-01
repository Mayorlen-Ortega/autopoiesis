// Los tiempos incluyen la respiracion inicial de cada toma.
import { FISH_CONTACT_TIME } from '../timeline/TimelineManager.js?v=20261130_fish_impact';

const WHISPERS = [
  { file: '1.meorganizo.mp3', at: 7.95, pan: -0.32, level: 0.26 },
  { file: '2.meconstruyo.mp3', at: 17.75, pan: 0.30, level: 0.45 },
  { file: '8.merenuevoymesostengo.mp3', at: 27.70, pan: -0.14, level: 0.40 },
  { file: '5.cambio.mp3', at: FISH_CONTACT_TIME - 0.27, pan: -0.23, level: 0.38 },
  { file: '9.continuo.mp3', at: 44.73, pan: 0.26, level: 0.22 },
  { file: '7.autopoiesis.mp3', at: 54.15, pan: 0, level: 0.46 }
];

const WHISPER_MIX_LEVEL = 0.50;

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

  async _schedule({ file, at, pan, level }) {
    const { ctx, startTime, masterGain } = this.engine;
    const response = await fetch(new URL(`./voice/${file}`, import.meta.url));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());

    const time = startTime + at;
    if (time <= ctx.currentTime) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;

    const end = time + buffer.duration;
    const mixLevel = level * WHISPER_MIX_LEVEL;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(mixLevel, time + 0.025);
    gain.gain.setValueAtTime(mixLevel, end - 0.08);
    gain.gain.linearRampToValueAtTime(0, end);
    source.connect(gain);
    gain.connect(stereo);
    stereo.connect(masterGain);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
    source.start(time);
  }
}
