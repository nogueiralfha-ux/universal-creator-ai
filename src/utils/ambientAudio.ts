import { ProjectSection } from '../types/studio';

export type AmbientPreset = 'lofi' | 'piano' | 'forest' | 'science';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private activePreset: AmbientPreset | null = null;

  public start(preset: AmbientPreset, volume = 0.18): void {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    this.activePreset = preset;

    if (preset === 'forest') {
      // Soft pink-like filtered breeze noise + gentle chime notes
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.98 * b0 + white * 0.04;
        data[i] = b0;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;

      noise.connect(filter);
      filter.connect(master);
      noise.start();
      this.noiseNode = noise;
    }

    const scales: Record<AmbientPreset, number[]> = {
      lofi: [261.63, 311.13, 349.23, 392.0, 466.16],
      piano: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
      forest: [392.0, 440.0, 523.25, 587.33, 659.25],
      science: [220.0, 277.18, 329.63, 440.0, 554.37],
    };

    const notes = scales[preset];
    let step = 0;

    const playChordNote = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      osc.type = preset === 'science' ? 'triangle' : 'sine';
      const freq = notes[step % notes.length];
      osc.frequency.setValueAtTime(freq, now);

      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.28, now + 0.45);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);

      osc.connect(noteGain);
      noteGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.7);
      step += 1 + Math.floor(Math.random() * 2);
    };

    playChordNote();
    this.timerId = window.setInterval(playChordNote, preset === 'science' ? 1400 : 2100);
  }

  public setVolume(vol: number): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.08);
    }
  }

  public getActivePreset(): AmbientPreset | null {
    return this.activePreset;
  }

  public stop(): void {
    if (this.timerId) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
      } catch {
        // ignore
      }
      this.noiseNode = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.activePreset = null;
  }
}

export const ambientEngine = new AmbientSoundEngine();

export function extractSectionNarrationItems(
  section: ProjectSection
): Array<{ blockId: string; text: string; pitch?: number; rate?: number }> {
  const items: Array<{ blockId: string; text: string; pitch?: number; rate?: number }> = [
    {
      blockId: 'section-header',
      text: `${section.title}. ${section.subtitle}.`,
    },
  ];

  for (const b of section.blocks) {
    if (b.type === 'heading' || b.type === 'paragraph') {
      if (b.content.trim()) items.push({ blockId: b.id, text: b.content });
    } else if (b.type === 'callout') {
      items.push({
        blockId: b.id,
        text: `${b.title || 'Destaque'}: ${b.content}`,
      });
    } else if (b.type === 'keypoints' || b.type === 'planner') {
      const joined = [b.title, ...(b.items || [])].filter(Boolean).join('. ');
      if (joined) items.push({ blockId: b.id, text: joined });
    } else if (b.type === 'dialogue') {
      items.push({
        blockId: b.id,
        text: `${b.characterName || 'Personagem'} diz: ${b.content}`,
        pitch: b.characterPitch,
        rate: b.characterRate,
      });
    } else if (b.type === 'exercise' && b.question) {
      items.push({
        blockId: b.id,
        text: `Atividade prática: ${b.question}`,
      });
    }
  }

  return items;
}

export function speakSingleText(
  text: string,
  options?: { pitch?: number; rate?: number; voiceURI?: string; onEnd?: () => void }
): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const chosen =
    (options?.voiceURI && voices.find((v) => v.voiceURI === options.voiceURI)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('pt')) ||
    voices[0];

  if (chosen) {
    utter.voice = chosen;
    utter.lang = chosen.lang;
  } else {
    utter.lang = 'pt-BR';
  }
  utter.pitch = options?.pitch ?? 1.0;
  utter.rate = options?.rate ?? 1.0;
  if (options?.onEnd) utter.onend = options.onEnd;
  window.speechSynthesis.speak(utter);
}
