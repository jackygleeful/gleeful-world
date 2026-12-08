import { AudioSettings, RegionId, VehicleType, WeatherType } from '../types/game';
import { GRAPHICS_PRESETS } from './graphicsConfig';

interface DrivingTrackDef {
  id: string;
  title: string;
  mood: 'city' | 'coastal' | 'sunset' | 'fast' | 'countryside' | 'night';
  stepMs: number;
  bassLine: number[]; // 16 steps (Hz)
  chords: number[][]; // 4 bars of chords (Hz)
  melody: Array<number | null>; // 16 steps (Hz or rest)
  padWave: OscillatorType;
  leadWave: OscillatorType;
}

// 6 original instrumental procedural driving tracks crafted for Gleeful World
const DRIVING_TRACKS: DrivingTrackDef[] = [
  {
    id: 'sunlit_boulevard',
    title: 'Sunlit Boulevard',
    mood: 'city',
    stepMs: 310,
    // Fmaj7 -> Em7 -> Dm7 -> Cmaj7 (warm sunlit cruising)
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 164.81, 196.0, 246.94],
    ],
    bassLine: [
      87.31, 87.31, 130.81, 87.31,
      82.41, 82.41, 123.47, 82.41,
      73.42, 73.42, 110.0, 73.42,
      65.41, 65.41, 98.0, 110.0,
    ],
    melody: [
      523.25, null, 659.25, 587.33,
      493.88, null, 587.33, 523.25,
      440.0, null, 523.25, 493.88,
      392.0, 440.0, 523.25, null,
    ],
    padWave: 'sine',
    leadWave: 'triangle',
  },
  {
    id: 'coastal_horizon',
    title: 'Coastal Horizon',
    mood: 'coastal',
    stepMs: 295,
    // Gmaj7 -> Em9 -> Cmaj7 -> D6 (breezy ocean road)
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 329.63],
      [130.81, 164.81, 196.0, 246.94],
      [146.83, 185.0, 220.0, 246.94],
    ],
    bassLine: [
      98.0, 98.0, 146.83, 98.0,
      82.41, 82.41, 123.47, 82.41,
      65.41, 65.41, 98.0, 65.41,
      73.42, 73.42, 110.0, 123.47,
    ],
    melody: [
      587.33, 659.25, null, 739.99,
      659.25, null, 587.33, 493.88,
      523.25, 587.33, 659.25, null,
      587.33, null, 493.88, 440.0,
    ],
    padWave: 'sine',
    leadWave: 'sine',
  },
  {
    id: 'golden_hour_cruise',
    title: 'Golden Hour Cruise',
    mood: 'sunset',
    stepMs: 335,
    // Ebmaj7 -> Cm9 -> Abmaj7 -> Bb6 (cinematic golden sunset)
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 155.56, 196.0, 233.08],
      [207.65, 261.63, 311.13, 392.0],
      [233.08, 293.66, 349.23, 392.0],
    ],
    bassLine: [
      77.78, 77.78, 116.54, 77.78,
      65.41, 65.41, 98.0, 65.41,
      103.83, 103.83, 155.56, 103.83,
      116.54, 116.54, 174.61, 155.56,
    ],
    melody: [
      466.16, null, 587.33, 622.25,
      587.33, null, 466.16, 392.0,
      523.25, null, 622.25, 587.33,
      466.16, null, 392.0, null,
    ],
    padWave: 'triangle',
    leadWave: 'sine',
  },
  {
    id: 'velocity_pulse',
    title: 'Velocity Pulse',
    mood: 'fast',
    stepMs: 248,
    // Am9 -> Fmaj7 -> G6 -> Em7 (energetic highway glide)
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
      [164.81, 196.0, 246.94, 293.66],
    ],
    bassLine: [
      110.0, 110.0, 164.81, 110.0,
      87.31, 87.31, 130.81, 87.31,
      98.0, 98.0, 146.83, 98.0,
      82.41, 98.0, 110.0, 123.47,
    ],
    melody: [
      523.25, 659.25, 783.99, 659.25,
      587.33, 523.25, 440.0, 523.25,
      587.33, 659.25, 783.99, null,
      659.25, 587.33, 523.25, 493.88,
    ],
    padWave: 'triangle',
    leadWave: 'triangle',
  },
  {
    id: 'emerald_valley_drift',
    title: 'Emerald Valley Drift',
    mood: 'countryside',
    stepMs: 355,
    // Dmaj7 -> Bm7 -> Gmaj7 -> A6 (peaceful countryside road)
    chords: [
      [146.83, 185.0, 220.0, 277.18],
      [123.47, 146.83, 185.0, 220.0],
      [196.0, 246.94, 293.66, 369.99],
      [220.0, 277.18, 329.63, 369.99],
    ],
    bassLine: [
      73.42, 73.42, 110.0, 73.42,
      61.74, 61.74, 92.5, 61.74,
      98.0, 98.0, 146.83, 98.0,
      110.0, 110.0, 164.81, 146.83,
    ],
    melody: [
      587.33, null, 554.37, 493.88,
      440.0, null, 493.88, 554.37,
      587.33, 659.25, null, 587.33,
      554.37, null, 440.0, null,
    ],
    padWave: 'sine',
    leadWave: 'sine',
  },
  {
    id: 'midnight_skyline',
    title: 'Midnight Skyline',
    mood: 'night',
    stepMs: 325,
    // Dm9 -> Bbmaj7 -> Gm7 -> A7sus4 (velvet nighttime city lights)
    chords: [
      [146.83, 174.61, 220.0, 261.63],
      [233.08, 293.66, 349.23, 440.0],
      [196.0, 233.08, 293.66, 349.23],
      [220.0, 293.66, 329.63, 392.0],
    ],
    bassLine: [
      73.42, 73.42, 110.0, 73.42,
      116.54, 116.54, 174.61, 116.54,
      98.0, 98.0, 146.83, 98.0,
      110.0, 110.0, 164.81, 130.81,
    ],
    melody: [
      440.0, null, 523.25, 587.33,
      523.25, null, 466.16, 440.0,
      392.0, null, 466.16, 440.0,
      349.23, null, 392.0, null,
    ],
    padWave: 'sine',
    leadWave: 'triangle',
  },
];

class GleefulAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private drivingGain: GainNode | null = null;
  private drivingFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;

  // Engine sound oscillator (subtle balanced vehicle purr)
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  // Environmental & weather ambience bus (rain, coastal ocean breeze, alpine wind)
  private envNoiseNode: AudioBufferSourceNode | null = null;
  private envFilter: BiquadFilterNode | null = null;
  private envGain: GainNode | null = null;
  private envTargetIntensity = 0.14;

  private settings: AudioSettings = {
    musicVolume: 0.45,
    drivingMusicVolume: 0.4,
    drivingMusicMuted: false,
    ambienceVolume: 0.45,
    sfxVolume: 0.7,
    muted: false,
    quality: 'high',
    graphics: { ...GRAPHICS_PRESETS.high },
    showTouchControls: 'auto',
    cameraSensitivity: 1.0,
  };

  private ambientTimer: number | null = null;
  private drivingTimer: number | null = null;
  private currentAmbientMood: 'city' | 'valley' | 'coastal' | 'enchanted' | 'shadow' | 'night' | 'creative_world' = 'city';
  private ambientStepIdx = 0;

  // Driving music state
  private inVehicle = false;
  private drivingTrackIdx = 0;
  private drivingStepIdx = 0;
  private drivingBarsPlayed = 0;
  private lastVehicleExitAt = 0;
  private lastContextRegion: RegionId = 'gleeful_city';
  private lastContextTime = 12;
  private lastContextSpeedRatio = 0;
  private inInterior = false;

  private unlocked = false;

  public unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Ambient on-foot music bus
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.ctx.destination);

      // Dedicated Driving Music bus with gentle warm low-pass filter so SFX & engine stay crystal clear
      this.drivingFilter = this.ctx.createBiquadFilter();
      this.drivingFilter.type = 'lowpass';
      this.drivingFilter.frequency.value = 2100;
      this.drivingFilter.Q.value = 0.7;

      this.drivingGain = this.ctx.createGain();
      this.drivingGain.gain.value = 0;
      this.drivingFilter.connect(this.drivingGain);
      this.drivingGain.connect(this.ctx.destination);

      // SFX bus
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);

      // Subtle continuous vehicle engine purr (starts silent)
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'triangle';
      this.engineOsc.frequency.value = 65;
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 220;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);
      this.engineOsc.start();

      // Continuous gentle environmental/weather soundscape (filtered pink-ish noise)
      const noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.65;
      }
      this.envNoiseNode = this.ctx.createBufferSource();
      this.envNoiseNode.buffer = noiseBuf;
      this.envNoiseNode.loop = true;
      this.envFilter = this.ctx.createBiquadFilter();
      this.envFilter.type = 'bandpass';
      this.envFilter.frequency.value = 520;
      this.envFilter.Q.value = 0.7;
      this.envGain = this.ctx.createGain();
      this.envGain.gain.value = 0;
      this.envNoiseNode.connect(this.envFilter);
      this.envFilter.connect(this.envGain);
      this.envGain.connect(this.ctx.destination);
      this.envNoiseNode.start();

      this.unlocked = true;
      this.applyVolumes(0.4);
      this.startAmbientLoop();
      this.startDrivingLoop();
    } catch {
      // Browser audio disabled
    }
  }

  public updateSettings(next: AudioSettings) {
    this.settings = { ...next };
    this.applyVolumes(0.18);
  }

  private getTargetAmbientGain(): number {
    if (this.settings.muted || this.inVehicle) return 0;
    return this.settings.musicVolume * 0.22;
  }

  private getTargetDrivingGain(): number {
    if (this.settings.muted || this.settings.drivingMusicMuted || !this.inVehicle) return 0;
    // Low-to-medium balanced level so horns, engine, and world audio stay clear
    return this.settings.drivingMusicVolume * 0.26;
  }

  private applyVolumes(fadeSec = 0.25) {
    if (!this.ctx || !this.ambientGain || !this.drivingGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const ambTarget = this.getTargetAmbientGain();
    const drvTarget = this.getTargetDrivingGain();
    const sVol = this.settings.muted ? 0 : this.settings.sfxVolume * 0.48;

    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
    this.ambientGain.gain.linearRampToValueAtTime(ambTarget, now + fadeSec);

    this.drivingGain.gain.cancelScheduledValues(now);
    this.drivingGain.gain.setValueAtTime(this.drivingGain.gain.value, now);
    this.drivingGain.gain.linearRampToValueAtTime(drvTarget, now + fadeSec);

    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.05);

    if (this.envGain) {
      const envVol = this.settings.muted ? 0 : this.settings.ambienceVolume * this.envTargetIntensity;
      this.envGain.gain.setTargetAtTime(envVol, now, 0.25);
    }
  }

  public updateEnvironmentAmbience(weather: WeatherType, region: RegionId) {
    if (!this.ctx || !this.envFilter || !this.envGain) return;
    const now = this.ctx.currentTime;
    let freq = 420;
    let intensity = 0.04;

    if (weather === 'storm') {
      freq = 920;
      intensity = 0.24;
    } else if (weather === 'rain') {
      freq = 1250;
      intensity = 0.17;
    } else if (weather === 'snow' || region === 'mountain_region') {
      freq = 360;
      intensity = 0.11;
    } else if (region === 'coastal_town') {
      freq = 480;
      intensity = 0.12;
    } else if (region === 'enchanted_forest' || region === 'shadow_forest') {
      freq = 560;
      intensity = 0.07;
    }

    this.envTargetIntensity = intensity;
    this.envFilter.frequency.setTargetAtTime(freq, now, 0.4);
    const interiorScale = this.inInterior ? 0.22 : 1.0;
    const envVol = this.settings.muted ? 0 : this.settings.ambienceVolume * intensity * interiorScale;
    this.envGain.gain.setTargetAtTime(envVol, now, 0.4);
  }

  public setInteriorMode(inside: boolean) {
    this.inInterior = inside;
    if (!this.ctx || !this.envGain) return;
    const now = this.ctx.currentTime;
    const interiorScale = inside ? 0.22 : 1.0;
    const envVol = this.settings.muted ? 0 : this.settings.ambienceVolume * this.envTargetIntensity * interiorScale;
    this.envGain.gain.setTargetAtTime(envVol, now, 0.35);
  }

  public playFootstep(surface: 'road' | 'grass' | 'sand' | 'water') {
    if (!this.ctx || !this.sfxGain || this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const jitter = 0.92 + Math.random() * 0.16;

    if (surface === 'water') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    } else if (surface === 'road') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.045);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    } else if (surface === 'sand') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.06);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.05);
      g.gain.setValueAtTime(0.052, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    }

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public enterVehicle(region: RegionId, timeOfDay: number, speedRatio = 0) {
    this.lastContextRegion = region;
    this.lastContextTime = timeOfDay;
    this.lastContextSpeedRatio = speedRatio;

    const wasAlreadyDriving = this.inVehicle;
    const quickReentry = Date.now() - this.lastVehicleExitAt < 18000;
    this.inVehicle = true;

    // Do not restart or skip the current song when switching vehicles or re-entering quickly
    if (!wasAlreadyDriving && !quickReentry) {
      this.drivingTrackIdx = this.pickSuitableTrack(region, timeOfDay, speedRatio, this.drivingTrackIdx);
      this.drivingStepIdx = 0;
      this.drivingBarsPlayed = 0;
    }

    // Smooth fade-in of driving music & smooth fade-out of ambient walking music
    this.applyVolumes(1.1);
  }

  public exitVehicle() {
    if (!this.inVehicle) return;
    this.inVehicle = false;
    this.lastVehicleExitAt = Date.now();
    this.updateEngineSound(false, 0, 'sedan');
    // Smooth fade-out of driving music & smooth fade-in of ambient walking music
    this.applyVolumes(1.2);
  }

  public nextDrivingTrack(): string {
    const prev = this.drivingTrackIdx;
    this.drivingTrackIdx = (prev + 1) % DRIVING_TRACKS.length;
    this.drivingStepIdx = 0;
    this.drivingBarsPlayed = 0;
    return DRIVING_TRACKS[this.drivingTrackIdx].title;
  }

  public getCurrentDrivingTrackName(): string | null {
    if (!this.inVehicle) return null;
    if (this.settings.muted || this.settings.drivingMusicMuted || this.settings.drivingMusicVolume <= 0.01) {
      return `${DRIVING_TRACKS[this.drivingTrackIdx].title} (Muted)`;
    }
    return DRIVING_TRACKS[this.drivingTrackIdx].title;
  }

  private pickSuitableTrack(region: RegionId, timeOfDay: number, speedRatio: number, avoidIndex: number): number {
    const preferredMoods: Array<DrivingTrackDef['mood']> = [];
    if (timeOfDay >= 17.2 && timeOfDay <= 20.5) preferredMoods.push('sunset');
    else if (timeOfDay < 5.8 || timeOfDay > 20.5) preferredMoods.push('night');
    if (speedRatio > 0.72) preferredMoods.push('fast');
    if (region === 'coastal_town') preferredMoods.push('coastal');
    else if (region === 'green_valley' || region === 'mountain_region') preferredMoods.push('countryside');
    else preferredMoods.push('city');

    for (const mood of preferredMoods) {
      const idx = DRIVING_TRACKS.findIndex((t, i) => t.mood === mood && i !== avoidIndex);
      if (idx >= 0) return idx;
    }
    // Natural rotation without repeating the same track
    const candidates = DRIVING_TRACKS.map((_, i) => i).filter((i) => i !== avoidIndex);
    return candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
  }

  public setMoodFromWorld(region: RegionId, timeOfDay: number, inVehicle: boolean, speedRatio = 0, inCreativeWorld = false) {
    this.lastContextRegion = region;
    this.lastContextTime = timeOfDay;
    this.lastContextSpeedRatio = speedRatio;

    if (inVehicle && !this.inVehicle) {
      this.enterVehicle(region, timeOfDay, speedRatio);
    } else if (!inVehicle && this.inVehicle) {
      this.exitVehicle();
    }

    if (inCreativeWorld) {
      this.currentAmbientMood = 'creative_world';
      return;
    }
    if (region === 'shadow_forest') {
      this.currentAmbientMood = 'shadow';
      return;
    }
    if (timeOfDay < 6 || timeOfDay > 20) {
      this.currentAmbientMood = 'night';
      return;
    }
    if (region === 'enchanted_forest') this.currentAmbientMood = 'enchanted';
    else if (region === 'coastal_town') this.currentAmbientMood = 'coastal';
    else if (region === 'green_valley' || region === 'mountain_region') this.currentAmbientMood = 'valley';
    else this.currentAmbientMood = 'city';
  }

  public previewRecordTrack(trackIndex: number) {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const track = DRIVING_TRACKS[trackIndex % DRIVING_TRACKS.length];
    const now = this.ctx.currentTime;
    // Play a lush 8-note musical preview phrase from the chosen Gleeful Records track
    const chord = track.chords[0];
    chord.forEach((f, i) => {
      this.playBusTone(this.sfxGain!, f, 1.8, 'sine', 0.08, now + i * 0.03);
    });
    const notes = track.melody.filter((n): n is number => n !== null).slice(0, 6);
    notes.forEach((f, idx) => {
      this.playBusTone(this.sfxGain!, f, 0.38, track.leadWave, 0.14, now + 0.12 + idx * 0.24);
    });
  }

  public updateEngineSound(active: boolean, speedRatio: number, vehicleType: VehicleType) {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.engineFilter) return;
    const now = this.ctx.currentTime;
    const clampedSpeed = Math.max(0, Math.min(1.2, Math.abs(speedRatio)));

    if (!active || vehicleType === 'bicycle' || this.settings.muted || this.settings.sfxVolume <= 0.01) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }

    const basePitch =
      vehicleType === 'bus' ||
      vehicleType === 'truck' ||
      vehicleType === 'tractor' ||
      vehicleType === 'fire_truck' ||
      vehicleType === 'excavator'
        ? 45
        : vehicleType === 'supercar' || vehicleType === 'sports' || vehicleType === 'motorcycle'
          ? 82
          : vehicleType === 'luxury'
            ? 56
            : vehicleType === 'hatchback' || vehicleType === 'scooter'
              ? 115
              : 64;

    const targetFreq = basePitch + clampedSpeed * (vehicleType === 'bus' || vehicleType === 'fire_truck' ? 48 : 96);
    const targetVol = 0.055 + clampedSpeed * 0.065;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.09);
    this.engineFilter.frequency.setTargetAtTime(180 + clampedSpeed * 340, now, 0.1);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.12);
  }

  private startAmbientLoop() {
    if (this.ambientTimer !== null) return;
    const scales: Record<typeof this.currentAmbientMood, number[]> = {
      city: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
      valley: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
      coastal: [246.94, 293.66, 329.63, 392.0, 440.0, 493.88],
      enchanted: [329.63, 369.99, 415.3, 493.88, 554.37, 659.25],
      shadow: [146.83, 164.81, 174.61, 220.0, 233.08, 293.66],
      night: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
      creative_world: [277.18, 329.63, 369.99, 440.0, 523.25, 659.25], // Warm uplifting A/C# creative studio harmony
    };

    const tick = () => {
      if (
        this.ctx &&
        this.ambientGain &&
        this.ctx.state === 'running' &&
        !this.settings.muted &&
        !this.inVehicle &&
        this.settings.musicVolume > 0.01
      ) {
        const scale = scales[this.currentAmbientMood];
        const now = this.ctx.currentTime;

        if (this.ambientStepIdx % 4 === 0) {
          const root = scale[(this.ambientStepIdx / 4) % 3 === 0 ? 0 : 2] * 0.5;
          this.playBusTone(this.ambientGain, root, 1.85, 'sine', 0.24, now);
          this.playBusTone(this.ambientGain, root * 1.5, 1.7, 'triangle', 0.11, now);
        }

        const pattern = [0, 2, 4, 3, 5, 4, 2, 1];
        const note = scale[pattern[this.ambientStepIdx % pattern.length]];
        this.playBusTone(this.ambientGain, note, 0.54, 'sine', 0.19, now);

        // Subtle sunlit daytime songbird chirp outdoors
        if (
          !this.inInterior &&
          this.settings.ambienceVolume > 0.08 &&
          this.lastContextTime >= 6.5 &&
          this.lastContextTime <= 18.2 &&
          this.ambientStepIdx % 13 === 5 &&
          this.sfxGain
        ) {
          this.playBusTone(this.sfxGain, 2180, 0.08, 'sine', 0.035 * this.settings.ambienceVolume, now + 0.05);
          this.playBusTone(this.sfxGain, 2640, 0.11, 'sine', 0.03 * this.settings.ambienceVolume, now + 0.14);
        }
        this.ambientStepIdx++;
      }
      this.ambientTimer = window.setTimeout(tick, 620);
    };
    tick();
  }

  private startDrivingLoop() {
    if (this.drivingTimer !== null) return;

    const tick = () => {
      const track = DRIVING_TRACKS[this.drivingTrackIdx];
      if (
        this.ctx &&
        this.drivingFilter &&
        this.ctx.state === 'running' &&
        this.inVehicle &&
        !this.settings.muted &&
        !this.settings.drivingMusicMuted &&
        this.settings.drivingMusicVolume > 0.01
      ) {
        const now = this.ctx.currentTime;
        const step = this.drivingStepIdx % 16;
        const barIdx = Math.floor(step / 4);
        const stepSec = track.stepMs / 1000;

        // 1. Lush warm electric-piano chord on the downbeat of each bar
        if (step % 4 === 0) {
          const chord = track.chords[barIdx];
          for (let i = 0; i < chord.length; i++) {
            this.playBusTone(
              this.drivingFilter,
              chord[i],
              stepSec * 3.85,
              track.padWave,
              0.11 / Math.sqrt(chord.length),
              now + i * 0.018
            );
          }
        }

        // 2. Smooth warm driving bassline
        const bassNote = track.bassLine[step];
        if (bassNote) {
          this.playBusTone(this.drivingFilter, bassNote, stepSec * 0.88, 'triangle', 0.21, now);
        }

        // 3. Flowing melody motif (alternates octave subtly on second pass for freshness)
        const melodyNote = track.melody[step];
        if (melodyNote) {
          const octaveLift = this.drivingBarsPlayed >= 4 && step % 4 === 2 ? 1.0 : 1.0;
          this.playBusTone(this.drivingFilter, melodyNote * octaveLift, stepSec * 1.35, track.leadWave, 0.145, now);
        }

        // 4. Soft road-pulse percussion tick (kick on 0, 8; gentle hi-hat pulse on offbeats)
        if (step % 4 === 0) {
          this.playSoftKick(now);
        } else if (step % 2 === 1) {
          this.playSoftHat(now);
        }

        this.drivingStepIdx++;
        if (this.drivingStepIdx % 4 === 0) {
          this.drivingBarsPlayed++;
        }

        // Rotate naturally to a different track after 8 bars (~30-40 seconds)
        if (this.drivingBarsPlayed >= 8) {
          this.drivingTrackIdx = this.pickSuitableTrack(
            this.lastContextRegion,
            this.lastContextTime,
            this.lastContextSpeedRatio,
            this.drivingTrackIdx
          );
          this.drivingStepIdx = 0;
          this.drivingBarsPlayed = 0;
        }
      }

      this.drivingTimer = window.setTimeout(tick, track.stepMs);
    };
    tick();
  }

  private playBusTone(
    dest: AudioNode,
    freq: number,
    duration: number,
    type: OscillatorType,
    amp: number,
    startTime: number
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(amp, startTime + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  private playSoftKick(startTime: number) {
    if (!this.ctx || !this.drivingFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);
    g.gain.setValueAtTime(0.16, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);
    osc.connect(g);
    g.connect(this.drivingFilter);
    osc.start(startTime);
    osc.stop(startTime + 0.16);
  }

  private playSoftHat(startTime: number) {
    if (!this.ctx || !this.drivingFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1750, startTime);
    g.gain.setValueAtTime(0.022, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.035);
    osc.connect(g);
    g.connect(this.drivingFilter);
    osc.start(startTime);
    osc.stop(startTime + 0.04);
  }

  public playSfx(
    kind:
      | 'click'
      | 'dash'
      | 'chop'
      | 'slime_hit'
      | 'slime_defeat'
      | 'spark'
      | 'celebrate'
      | 'hurt'
      | 'horn'
      | 'enter_car'
      | 'engine_start'
      | 'engine_stop'
      | 'lock'
      | 'repair'
      | 'brake'
      | 'build'
      | 'splash'
      | 'thunder'
      | 'befriend'
      | 'npc_greet'
      | 'door'
      | 'camera'
      | 'basketball'
      | 'social'
      | 'sit'
  ) {
    if (!this.ctx || !this.sfxGain || this.settings.muted || this.settings.sfxVolume <= 0.01) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;

    const tone = (f1: number, f2: number, dur: number, type: OscillatorType, vol = 0.3, delay = 0) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, now + delay);
      if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + delay + dur);
      g.gain.setValueAtTime(0.001, now + delay);
      g.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    switch (kind) {
      case 'click':
        tone(540, 720, 0.06, 'sine', 0.16);
        break;
      case 'dash':
        tone(420, 140, 0.18, 'triangle', 0.28);
        tone(680, 260, 0.14, 'sine', 0.16, 0.02);
        break;
      case 'chop':
        tone(170, 75, 0.11, 'square', 0.22);
        tone(290, 120, 0.07, 'triangle', 0.16, 0.03);
        break;
      case 'slime_hit':
        tone(310, 520, 0.1, 'sine', 0.26);
        break;
      case 'slime_defeat':
        tone(340, 680, 0.14, 'triangle', 0.25);
        tone(540, 960, 0.16, 'sine', 0.22, 0.07);
        break;
      case 'spark':
        tone(784, 1046, 0.11, 'sine', 0.2);
        tone(1046, 1318, 0.14, 'sine', 0.18, 0.07);
        break;
      case 'celebrate':
        tone(523.25, 523.25, 0.14, 'triangle', 0.24, 0);
        tone(659.25, 659.25, 0.14, 'triangle', 0.24, 0.1);
        tone(783.99, 783.99, 0.16, 'triangle', 0.24, 0.2);
        tone(1046.5, 1046.5, 0.34, 'sine', 0.26, 0.32);
        break;
      case 'hurt':
        tone(190, 90, 0.22, 'sawtooth', 0.26);
        break;
      case 'horn':
        tone(370, 370, 0.26, 'sawtooth', 0.18, 0);
        tone(466, 466, 0.26, 'sawtooth', 0.18, 0);
        break;
      case 'enter_car':
        tone(140, 210, 0.14, 'triangle', 0.22);
        tone(210, 170, 0.1, 'sine', 0.15, 0.09);
        break;
      case 'engine_start':
        tone(75, 165, 0.24, 'sawtooth', 0.18, 0);
        tone(165, 110, 0.18, 'triangle', 0.16, 0.22);
        break;
      case 'engine_stop':
        tone(130, 52, 0.24, 'triangle', 0.18, 0);
        break;
      case 'lock':
        tone(920, 920, 0.055, 'sine', 0.18, 0);
        tone(1180, 1180, 0.065, 'sine', 0.16, 0.08);
        break;
      case 'repair':
        tone(440, 620, 0.1, 'triangle', 0.22, 0);
        tone(620, 880, 0.14, 'sine', 0.2, 0.11);
        break;
      case 'brake':
        tone(620, 310, 0.14, 'sawtooth', 0.09, 0);
        break;
      case 'build':
        tone(240, 360, 0.1, 'triangle', 0.24, 0);
        tone(360, 520, 0.14, 'triangle', 0.22, 0.09);
        break;
      case 'splash':
        tone(320, 120, 0.2, 'sine', 0.18);
        break;
      case 'thunder':
        tone(95, 34, 0.75, 'sawtooth', 0.25);
        break;
      case 'befriend':
        tone(587, 880, 0.16, 'sine', 0.24, 0);
        tone(880, 1174, 0.24, 'sine', 0.22, 0.12);
        break;
      case 'npc_greet':
        tone(440, 554.37, 0.09, 'sine', 0.16, 0);
        tone(554.37, 659.25, 0.11, 'sine', 0.14, 0.07);
        break;
      case 'door':
        tone(180, 120, 0.12, 'triangle', 0.2, 0);
        tone(280, 320, 0.09, 'sine', 0.14, 0.08);
        break;
      case 'camera':
        tone(1280, 740, 0.045, 'triangle', 0.22, 0);
        tone(960, 1420, 0.06, 'sine', 0.14, 0.05);
        break;
      case 'basketball':
        tone(195, 92, 0.11, 'sine', 0.24, 0);
        tone(340, 240, 0.08, 'triangle', 0.14, 0.06);
        break;
      case 'social':
        tone(523.25, 659.25, 0.11, 'sine', 0.18, 0);
        tone(659.25, 783.99, 0.14, 'sine', 0.16, 0.08);
        break;
      case 'sit':
        tone(260, 195, 0.09, 'sine', 0.14, 0);
        break;
    }
  }

  public dispose() {
    if (this.ambientTimer !== null) {
      clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.drivingTimer !== null) {
      clearTimeout(this.drivingTimer);
      this.drivingTimer = null;
    }
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
      } catch {
        // Already stopped
      }
      this.engineOsc = null;
    }
    if (this.envNoiseNode) {
      try {
        this.envNoiseNode.stop();
      } catch {
        // Already stopped
      }
      this.envNoiseNode = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const audioEngine = new GleefulAudioEngine();
