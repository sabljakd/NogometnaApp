// Zajedničko za semafor, štopericu i bela blok: zvuk, budan zaslon, cijeli zaslon.
import { useCallback, useEffect, useRef, useState } from 'react';

// Preglednici puštaju zvuk samo ako je pokrenut dodirom, pa se zvuk pripremi
// na "Pokreni", a oglasi se kad vrijeme istekne.
export const useSound = () => {
  const context = useRef(null);
  const prepare = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!context.current) context.current = new AudioContext();
      if (context.current.state === 'suspended') context.current.resume();
    } catch (e) {
      // Bez zvuka sve ostalo radi dalje.
    }
  }, []);
  const sound = useCallback((frequencies, seconds, type) => {
    const ctx = context.current;
    if (!ctx) return;
    const start = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.03);
    gain.gain.setValueAtTime(0.4, start + seconds * 0.76);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    gain.connect(ctx.destination);
    frequencies.forEach((frequency) => {
      const oscillator = ctx.createOscillator();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start(start);
      oscillator.stop(start + seconds);
    });
  }, []);
  const horn = useCallback(() => sound([220, 277], 1.7, 'square'), [sound]);
  const beep = useCallback((frequency = 880, seconds = 0.15) => sound([frequency], seconds, 'sine'), [sound]);
  useEffect(() => () => {
    if (context.current) context.current.close();
  }, []);
  return { prepare, horn, beep };
};

// Dok sat radi ili je prikaz preko cijelog zaslona, uređaj se ne gasi.
export const useWakeLock = (active) => {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined;
    let lock = null;
    let ended = false;
    const request = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen')
        .then((value) => {
          if (ended) value.release();
          else lock = value;
        })
        .catch(() => {});
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      ended = true;
      document.removeEventListener('visibilitychange', request);
      if (lock) lock.release().catch(() => {});
    };
  }, [active]);
};

// iPhone ne podržava pravi cijeli zaslon za dio stranice, pa se ondje prikaz
// samo raširi preko cijele stranice.
export const useFullscreen = (ref) => {
  const [full, setFull] = useState(false);

  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  useEffect(() => {
    if (!full) return undefined;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [full]);

  const toggle = async () => {
    const element = ref.current;
    if (full) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if ((document.fullscreenElement || document.webkitFullscreenElement) && exit) exit.call(document);
      setFull(false);
      return;
    }
    const enter = element.requestFullscreen || element.webkitRequestFullscreen;
    try {
      if (enter) await enter.call(element);
    } catch (e) {
      // Nastavi s raširenim prikazom.
    }
    setFull(true);
  };
  return [full, toggle, setFull];
};
