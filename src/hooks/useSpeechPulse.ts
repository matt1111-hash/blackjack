import { useEffect, useState } from 'react';

/** A beszéd-pulzus alap- és szó-hossza (ms). */
export const SPEECH_PULSE_BASE_MS = 700;
export const SPEECH_PULSE_WORD_MS = 210;
export const SPEECH_PULSE_MIN_MS = 900;
export const SPEECH_PULSE_MAX_MS = 3200;

/** A száj-animáció becsült hossza a mondat szavainak számából (ms). */
export function speechPulseDuration(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const length = SPEECH_PULSE_BASE_MS + words * SPEECH_PULSE_WORD_MS;
  return Math.min(SPEECH_PULSE_MAX_MS, Math.max(SPEECH_PULSE_MIN_MS, length));
}

interface PulseState {
  text: string | null;
  speaking: boolean;
}

/**
 * Jelzi, hogy az osztó épp beszél-e: minden új mondatnál rövid pulzust indít,
 * ami a száj-animációt vezérli. A tényleges hang hosszát nem ismerjük, ezért
 * a szöveg hosszából becsülünk — a buborék és a száj így együtt mozog.
 */
export function useSpeechPulse(text: string | null): boolean {
  const [pulse, setPulse] = useState<PulseState>({ text: null, speaking: false });

  // Új mondat: a render során igazítunk (a React dokumentált mintája), így
  // nincs szinkron setState az effectben.
  if (pulse.text !== text) {
    setPulse({ text, speaking: Boolean(text) });
  }

  useEffect(() => {
    if (!pulse.speaking || !pulse.text) return;

    const timer = window.setTimeout(() => {
      setPulse((prev) => (prev.text === pulse.text ? { ...prev, speaking: false } : prev));
    }, speechPulseDuration(pulse.text));

    return () => window.clearTimeout(timer);
  }, [pulse]);

  return pulse.speaking;
}
