let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(frequency: number, durationSec: number, startTimeOffset = 0, volume = 0.14, type: OscillatorType = 'sine'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const start = ctx.currentTime + startTimeOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore autoplay lock errors before user interaction
  }
}

export function playSessionStartChime(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.12, 0, 0.1, 'triangle');
  playTone(659.25, 0.16, 0.11, 0.1, 'triangle');
}

export function playSessionExpiredAlert(enabled: boolean): void {
  if (!enabled) return;
  playTone(880, 0.22, 0, 0.16, 'sine');
  playTone(698.46, 0.22, 0.24, 0.16, 'sine');
  playTone(880, 0.35, 0.48, 0.18, 'triangle');
}

export function playReservationAlert(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.15, 0, 0.12, 'sine');
  playTone(783.99, 0.25, 0.16, 0.12, 'sine');
}
