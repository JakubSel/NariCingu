import { settingsStore } from './settings';

type Listener = () => void;
const listeners = new Set<Listener>();
let voices: SpeechSynthesisVoice[] = [];
let voicesLoaded = false;

export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

function refreshVoices() {
  if (!ttsSupported) return;
  voices = window.speechSynthesis.getVoices();
  if (voices.length) voicesLoaded = true;
  listeners.forEach((l) => l());
}

if (ttsSupported) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
  // some browsers never fire voiceschanged
  setTimeout(() => {
    voicesLoaded = true;
    refreshVoices();
  }, 1500);
}

export function onVoicesChanged(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function koreanVoices(): SpeechSynthesisVoice[] {
  return voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('ko'));
}

export function voicesReady() {
  return voicesLoaded;
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const ko = koreanVoices();
  const wanted = settingsStore.get().voiceURI;
  return (
    ko.find((v) => v.voiceURI === wanted) ??
    ko.find((v) => /google|natural|neural|online/i.test(v.name)) ??
    ko[0]
  );
}

let currentAudio: HTMLAudioElement | null = null;
/** Every new playback bumps the token, which cancels older playbacks. */
let token = 0;

export function stop() {
  token++;
  currentAudio?.pause();
  currentAudio = null;
  if (ttsSupported) window.speechSynthesis.cancel();
}

export interface PlayOptions {
  text: string;
  audio?: string;
  /** Multiplier of the global speech rate from settings. */
  rate?: number;
}

function resolveAudio(src: string) {
  if (/^(https?:|data:|blob:)/.test(src)) return src;
  return import.meta.env.BASE_URL + src.replace(/^\//, '');
}

function playOne({ text, audio, rate = 1 }: PlayOptions, my: number): Promise<void> {
  const speed = settingsStore.get().rate * rate;
  if (audio) {
    return new Promise((resolve) => {
      const el = new Audio(resolveAudio(audio));
      currentAudio = el;
      el.playbackRate = Math.min(Math.max(speed, 0.5), 2);
      const fallback = () => (my === token ? speak(text, speed, my).then(resolve) : resolve());
      el.onended = () => resolve();
      el.onerror = fallback;
      el.play().catch(fallback);
    });
  }
  return speak(text, speed, my);
}

function speak(text: string, rate: number, my: number): Promise<void> {
  if (!ttsSupported) return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR';
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = Math.min(Math.max(rate, 0.3), 2);
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    u.onend = finish;
    u.onerror = finish;
    // safety net – some browsers never fire onend
    setTimeout(finish, 1500 + (text.length * 500) / u.rate);
    // Chrome needs a short pause after cancel()
    setTimeout(() => {
      if (my === token) window.speechSynthesis.speak(u);
      else finish();
    }, 60);
  });
}

/** Plays the recording (if available) or Korean speech synthesis. */
export function play(opts: PlayOptions): Promise<void> {
  stop();
  return playOne(opts, token);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Plays several items in a row. If another playback starts meanwhile, the sequence stops. */
export async function playSequence(items: PlayOptions[], gapMs = 450): Promise<void> {
  stop();
  const my = token;
  for (let i = 0; i < items.length; i++) {
    if (my !== token) return;
    await playOne(items[i], my);
    if (i < items.length - 1) await wait(gapMs);
  }
}
