"use client";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  duration: number,
  options: {
    type?: OscillatorType;
    gain?: number;
    delay?: number;
    slideTo?: number;
    muted?: boolean;
  } = {}
) {
  if (options.muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + (options.delay ?? 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = options.type ?? "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (options.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(
        options.slideTo,
        now + duration
      );
    }

    const volume = options.gain ?? 0.08;
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore browser autoplay restrictions
  }
}

export function playClick(muted = false) {
  playTone(620, 0.07, {
    type: "triangle",
    gain: 0.06,
    slideTo: 780,
    muted,
  });
}

export function playDrop(muted = false) {
  playTone(340, 0.09, {
    type: "sine",
    gain: 0.08,
    slideTo: 520,
    muted,
  });
}

export function playStepPulse(stepIndex: number, muted = false) {
  const scale = [440, 493.88, 554.37, 659.25, 783.99];
  const freq = scale[stepIndex % scale.length];
  playTone(freq, 0.14, { type: "triangle", gain: 0.07, muted });
}

export function playSuccess(muted = false) {
  playTone(523.25, 0.14, { type: "triangle", gain: 0.08, delay: 0, muted });
  playTone(659.25, 0.14, { type: "triangle", gain: 0.08, delay: 0.09, muted });
  playTone(783.99, 0.22, { type: "triangle", gain: 0.09, delay: 0.18, muted });
}

export function playError(muted = false) {
  playTone(260, 0.14, {
    type: "sawtooth",
    gain: 0.05,
    slideTo: 185,
    delay: 0,
    muted,
  });
  playTone(190, 0.2, {
    type: "sawtooth",
    gain: 0.045,
    slideTo: 140,
    delay: 0.12,
    muted,
  });
}

export function playVictory(muted = false) {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, idx === notes.length - 1 ? 0.38 : 0.14, {
      type: "triangle",
      gain: 0.09,
      delay: idx * 0.09,
      muted,
    });
  });
}

/**
 * Sleek spatial major-9th ascending portal chime for post-login transition.
 */
export function playPortalChime(muted = false) {
  const chord = [
    { freq: 523.25, duration: 0.24, gain: 0.055, delay: 0 },
    { freq: 659.25, duration: 0.26, gain: 0.055, delay: 0.065 },
    { freq: 783.99, duration: 0.28, gain: 0.055, delay: 0.13 },
    { freq: 987.77, duration: 0.32, gain: 0.05, delay: 0.195 },
    { freq: 1174.66, duration: 0.44, gain: 0.045, delay: 0.26 },
  ];

  chord.forEach((tone) => {
    playTone(tone.freq, tone.duration, {
      type: "sine",
      gain: tone.gain,
      delay: tone.delay,
      muted,
    });
  });

  // Gentle shimmering overtone tail
  playTone(1046.5, 0.45, {
    type: "triangle",
    gain: 0.025,
    delay: 0.22,
    slideTo: 1318.51,
    muted,
  });
}
