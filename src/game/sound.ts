// Resilient Web Audio API sound engine for KNOCK KNOCK.
// Includes a synthesized terrifying woman's scream on wrong choice.
// All calls safely no-op if audio context is unavailable or blocked.

class HorrorSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private distortionCurve: Float32Array<ArrayBuffer> | null = null;
  private muted = false;
  private isAmbientRunning = false;

  public unlock(): void {
    try {
      if (typeof window === 'undefined') return;
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.88;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
        this.distortionCurve = this.makeSoftClipCurve(42);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Audio failure must never crash the game
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, this.ctx.currentTime, 0.04);
      }
    } catch {
      // Ignore
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private makeSoftClipCurve(amount: number): Float32Array<ArrayBuffer> {
    const n = 256;
    const buffer = new ArrayBuffer(n * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  public startAmbient(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.isAmbientRunning) return;
    try {
      const ctx = this.ctx;
      const ambGain = ctx.createGain();
      ambGain.gain.value = 0.001;
      ambGain.connect(this.masterGain);
      ambGain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 2.0);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 46;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 48.3;

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 115;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.32;

      osc1.connect(droneFilter);
      osc2.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(ambGain);

      const humOsc = ctx.createOscillator();
      humOsc.type = 'sawtooth';
      humOsc.frequency.value = 120;

      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'bandpass';
      humFilter.frequency.value = 120;
      humFilter.Q.value = 8;

      const humGain = ctx.createGain();
      humGain.gain.value = 0.045;

      humOsc.connect(humFilter);
      humFilter.connect(humGain);
      humGain.connect(ambGain);

      let noiseSource: AudioBufferSourceNode | null = null;
      if (this.noiseBuffer) {
        noiseSource = ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;
        noiseSource.loop = true;

        const airFilter = ctx.createBiquadFilter();
        airFilter.type = 'lowpass';
        airFilter.frequency.value = 260;

        const airGain = ctx.createGain();
        airGain.gain.value = 0.09;

        noiseSource.connect(airFilter);
        airFilter.connect(airGain);
        airGain.connect(ambGain);
        noiseSource.start();
      }

      osc1.start();
      osc2.start();
      humOsc.start();

      this.ambientGain = ambGain;
      this.ambientNodes = [osc1, osc2, humOsc, ...(noiseSource ? [noiseSource] : [])];
      this.isAmbientRunning = true;
    } catch {
      // Ignore
    }
  }

  public stopAmbient(): void {
    try {
      if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.3);
      }
      const nodes = this.ambientNodes;
      this.ambientNodes = [];
      this.isAmbientRunning = false;
      window.setTimeout(() => {
        for (const node of nodes) {
          try {
            if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
              (node as OscillatorNode).stop();
            }
            node.disconnect();
          } catch {
            // Already stopped
          }
        }
      }, 600);
    } catch {
      // Ignore
    }
  }

  private playSingleKnock(delaySec: number, intensity = 1): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delaySec;

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(145 * (0.94 + Math.random() * 0.12), t);
    bodyOsc.frequency.exponentialRampToValueAtTime(48, t + 0.13);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.001, t);
    bodyGain.gain.linearRampToValueAtTime(0.65 * intensity, t + 0.006);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    bodyOsc.start(t);
    bodyOsc.stop(t + 0.22);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 680 + Math.random() * 180;
      filter.Q.value = 2.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.45 * intensity, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);

      n.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      n.start(t);
      n.stop(t + 0.08);
    }
  }

  public playKnockPattern(count = 3, onBeat?: () => void): number[] {
    this.unlock();
    const timers: number[] = [];
    const offsets = count === 2 ? [0, 0.34] : [0, 0.29, 0.61];
    offsets.forEach((off, idx) => {
      this.playSingleKnock(off, idx === 0 ? 1 : idx === 1 ? 0.85 : 0.96);
      if (onBeat) {
        const id = window.setTimeout(onBeat, Math.round(off * 1000));
        timers.push(id);
      }
    });
    return timers;
  }

  public playHeavyStep(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      this.playSingleKnock(0, 0.42);
    } catch {
      // Ignore
    }
  }

  public playNeckCrack(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, t);
      filter.frequency.exponentialRampToValueAtTime(420, t + 0.09);
      filter.Q.value = 3.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      n.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      n.start(t);
      n.stop(t + 0.12);
    } catch {
      // Ignore
    }
  }

  public playPeepTransition(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, t);
      filter.frequency.exponentialRampToValueAtTime(980, t + 0.08);
      filter.Q.value = 1.8;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      n.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      n.start(t);
      n.stop(t + 0.16);
    } catch {
      // Ignore
    }
  }

  public playFlickerBuzz(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.linearRampToValueAtTime(95, t + 0.18);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.015);
      g.gain.setValueAtTime(0.02, t + 0.06);
      g.gain.linearRampToValueAtTime(0.18, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    } catch {
      // Ignore
    }
  }

  public playDoorScratch(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, t);
      filter.frequency.linearRampToValueAtTime(920, t + 0.36);
      filter.Q.value = 6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      n.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      n.start(t);
      n.stop(t + 0.46);

      this.playSingleKnock(0.46, 0.55);
    } catch {
      // Ignore
    }
  }

  public playHeartbeat(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const beat = (offset: number, vol: number, freq: number) => {
        const t = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(28, t + 0.16);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 0.24);
      };
      beat(0, 0.32, 62);
      beat(0.24, 0.2, 52);
    } catch {
      // Ignore
    }
  }

  public playEerieSting(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const freqs = [293.66, 311.13, 622.25];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, t + 1.0);

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = f * 1.4;
        filter.Q.value = 3;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.085, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 1.15);
      });
    } catch {
      // Ignore
    }
  }

  public playDoorLatchSafe(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const click = (off: number, f: number) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + off);
        osc.frequency.exponentialRampToValueAtTime(80, t + off + 0.06);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t + off);
        g.gain.linearRampToValueAtTime(0.18, t + off + 0.005);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.09);

        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(t + off);
        osc.stop(t + off + 0.1);
      };
      click(0, 420);
      click(0.18, 290);
    } catch {
      // Ignore
    }
  }

  public playFootstepsAway(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const steps = [0, 0.42, 0.88, 1.38];
      steps.forEach((off, i) => {
        const vol = 0.24 * Math.pow(0.65, i);
        this.playSingleKnock(off, vol);
      });
    } catch {
      // Ignore
    }
  }

  /**
   * Subtle muffled vocal murmur heard through a heavy apartment steel door
   * while dialogue text appears. Pitch matches character profile; ghosts get a
   * faint hollow dissonance.
   */
  public playMuffledVoice(characterId: string, isEerie = false): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;

      const basePitchMap: Record<string, number> = {
        sato: 142,
        tanaka: 162,
        kobayashi: 118,
        takahashi: 232,
        nakamura: 205,
        yamamoto: 186,
        suzuki: 256,
        watanabe: 218,
        ito: 288,
        kato: 158,
        yoshida: 126,
        yamada: 132,
        sasaki: 242,
        yamaguchi: 148,
        matsumoto: 224,
        inoue: 152,
        kimura: 166,
        hayashi: 212,
        shimizu: 120,
        fujimoto: 160,
        morita: 210,
        okada: 170,
        nakagawa: 128,
        ikeda: 116,
        sakurai: 236,
      };
      const base = basePitchMap[characterId] ?? 180;
      const freq = base * (0.9 + Math.random() * 0.22);

      const osc = ctx.createOscillator();
      osc.type = isEerie ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(
        isEerie ? freq * 0.82 : freq * (0.95 + Math.random() * 0.1),
        t + 0.06
      );

      // Steel-door muffled lowpass filter
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = isEerie ? 460 : 560;
      lp.Q.value = isEerie ? 3.2 : 1.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(isEerie ? 0.075 : 0.06, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.085);
    } catch {
      // Ignore
    }
  }

  /**
   * Realistic synthesized horror woman's scream (女の叫び声)
   * Uses glottal sawtooth/pulse harmonics + vocal vibrato/rasp + 3-band female vowel formants
   * ("KYAAA / IIEEE!") + breathy shriek air noise + brief dark hallway impact thud.
   */
  public playWomanScream(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const dur = 1.28;

      // Impact sub-bass thud to anchor the scare
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(98, t);
      sub.frequency.exponentialRampToValueAtTime(30, t + 0.55);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.001, t);
      subGain.gain.linearRampToValueAtTime(0.62, t + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

      sub.connect(subGain);
      subGain.connect(this.masterGain);
      sub.start(t);
      sub.stop(t + 0.7);

      // Scream master bus with gentle vocal distortion (rasp / strain)
      const screamBus = ctx.createGain();
      screamBus.gain.setValueAtTime(0.001, t);
      screamBus.gain.linearRampToValueAtTime(0.9, t + 0.045);
      screamBus.gain.setValueAtTime(0.92, t + 0.22);
      screamBus.gain.exponentialRampToValueAtTime(0.55, t + 0.72);
      screamBus.gain.exponentialRampToValueAtTime(0.001, t + dur);

      const shaper = ctx.createWaveShaper();
      if (this.distortionCurve) {
        shaper.curve = this.distortionCurve;
      }
      shaper.oversample = '2x';

      // Parallel vocal formant filters for female scream ("EEE-AAA-HHH!")
      const formants = [
        { fStart: 920, fPeak: 1240, fEnd: 880, q: 4.5, gain: 0.78 },
        { fStart: 2450, fPeak: 2950, fEnd: 2150, q: 5.5, gain: 0.62 },
        { fStart: 3350, fPeak: 3850, fEnd: 2900, q: 6.0, gain: 0.36 },
      ];

      const formantSum = ctx.createGain();
      formantSum.gain.value = 0.85;

      formants.forEach((fm) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(fm.fStart, t);
        bp.frequency.exponentialRampToValueAtTime(fm.fPeak, t + 0.16);
        bp.frequency.exponentialRampToValueAtTime(fm.fEnd, t + dur);
        bp.Q.value = fm.q;

        const fg = ctx.createGain();
        fg.gain.value = fm.gain;

        shaper.connect(bp);
        bp.connect(fg);
        fg.connect(formantSum);
      });

      formantSum.connect(screamBus);

      // Subtle short hallway slapback echo
      const delay = ctx.createDelay(0.4);
      delay.delayTime.value = 0.11;
      const delayFb = ctx.createGain();
      delayFb.gain.value = 0.28;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2600;

      screamBus.connect(this.masterGain);
      screamBus.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(delayFb);
      delayFb.connect(delay);
      delayFilter.connect(this.masterGain);

      // Glottal pitch contour: sudden sharp spike up to high shriek, terrified warble & drop
      const voice1 = ctx.createOscillator();
      voice1.type = 'sawtooth';
      voice1.frequency.setValueAtTime(620, t);
      voice1.frequency.exponentialRampToValueAtTime(1180, t + 0.11);
      voice1.frequency.exponentialRampToValueAtTime(1060, t + 0.38);
      voice1.frequency.exponentialRampToValueAtTime(840, t + 0.88);
      voice1.frequency.exponentialRampToValueAtTime(590, t + dur);

      // Slightly detuned octave-ish tension harmonic for raw throat strain
      const voice2 = ctx.createOscillator();
      voice2.type = 'sawtooth';
      voice2.frequency.setValueAtTime(634, t);
      voice2.frequency.exponentialRampToValueAtTime(1212, t + 0.12);
      voice2.frequency.exponentialRampToValueAtTime(1088, t + 0.38);
      voice2.frequency.exponentialRampToValueAtTime(815, t + 0.88);
      voice2.frequency.exponentialRampToValueAtTime(565, t + dur);

      // Terror vocal-cord vibrato / irregular pitch shake
      const vibrato = ctx.createOscillator();
      vibrato.type = 'sine';
      vibrato.frequency.setValueAtTime(22, t);
      vibrato.frequency.linearRampToValueAtTime(34, t + 0.45);
      vibrato.frequency.linearRampToValueAtTime(19, t + dur);

      const vibGain = ctx.createGain();
      vibGain.gain.setValueAtTime(34, t);
      vibGain.gain.linearRampToValueAtTime(68, t + 0.3);
      vibGain.gain.linearRampToValueAtTime(28, t + dur);

      vibrato.connect(vibGain);
      vibGain.connect(voice1.frequency);
      vibGain.connect(voice2.frequency);

      const vGain1 = ctx.createGain();
      vGain1.gain.value = 0.52;
      const vGain2 = ctx.createGain();
      vGain2.gain.value = 0.34;

      voice1.connect(vGain1);
      voice2.connect(vGain2);
      vGain1.connect(shaper);
      vGain2.connect(shaper);

      // Breathy human vocal fry / frantic shriek air noise
      if (this.noiseBuffer) {
        const breath = ctx.createBufferSource();
        breath.buffer = this.noiseBuffer;

        const breathFilter = ctx.createBiquadFilter();
        breathFilter.type = 'bandpass';
        breathFilter.frequency.setValueAtTime(2250, t);
        breathFilter.frequency.exponentialRampToValueAtTime(3100, t + 0.22);
        breathFilter.frequency.exponentialRampToValueAtTime(1750, t + dur);
        breathFilter.Q.value = 2.6;

        const breathGain = ctx.createGain();
        breathGain.gain.setValueAtTime(0.001, t);
        breathGain.gain.linearRampToValueAtTime(0.55, t + 0.05);
        breathGain.gain.exponentialRampToValueAtTime(0.28, t + 0.72);
        breathGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

        breath.connect(breathFilter);
        breathFilter.connect(breathGain);
        breathGain.connect(shaper);
        breath.start(t);
        breath.stop(t + dur + 0.05);
      }

      voice1.start(t);
      voice2.start(t);
      vibrato.start(t);

      voice1.stop(t + dur + 0.05);
      voice2.stop(t + dur + 0.05);
      vibrato.stop(t + dur + 0.05);
    } catch {
      // Ignore
    }
  }

  public playJumpscare(): void {
    this.playWomanScream();
  }

  public playMorningClear(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const notes = [261.63, 329.63, 392.0, 523.25];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t + idx * 0.14);
        g.gain.linearRampToValueAtTime(0.09, t + idx * 0.14 + 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);

        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(t + idx * 0.14);
        osc.stop(t + 3.0);
      });
    } catch {
      // Ignore
    }
  }
}

export const soundEngine = new HorrorSoundEngine();
