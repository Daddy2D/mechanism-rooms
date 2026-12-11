// ============================================
// МУЗЫКА КОМНАТЫ
// ============================================
// Простая генеративная музыка на WebAudio: без файлов и без сети.

const MUTE_KEY = "mechanismRooms.musicMuted.v1";

const MOODS = {
  calm: {
    notes: [0, 2, 4, 7, 9],
    tempo: 520,
    wave: "sine"
  },
  bright: {
    notes: [0, 2, 4, 7, 11],
    tempo: 420,
    wave: "triangle"
  },
  dark: {
    notes: [0, 1, 5, 7, 8],
    tempo: 600,
    wave: "sawtooth"
  }
};

let context = null;
let interval = null;
let step = 0;
let currentSeed = 1;
let currentMood = "calm";
let random = Math.random;

function mulberry32(seed) {
  let value = seed >>> 0;

  return () => {
    value += 0x6d2b79f5;
    let t = value;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function frequency(note, octave = 0) {
  return 220 * Math.pow(2, (note + octave * 12) / 12);
}

function playNote(note, duration, wave, volume = 0.04) {
  if (!context) {
    return;
  }

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;

  oscillator.type = wave;
  oscillator.frequency.value = frequency(note);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

function schedule() {
  const mood = MOODS[currentMood] || MOODS.calm;
  const note = mood.notes[Math.floor(random() * mood.notes.length)];
  const octave = step % 8 === 0 ? -1 : 0;

  playNote(note + octave * 12, mood.tempo / 1000, mood.wave);

  if (step % 4 === 0) {
    playNote((note + 7) % 12, mood.tempo / 1000, "sine", 0.025);
  }

  step += 1;
}

export function isMusicMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMusicMuted(muted) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // localStorage может быть недоступен.
  }
}

export function stopRoomMusic() {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }

  if (context) {
    context.close().catch(() => {});
    context = null;
  }
}

export function startRoomMusic(seed = 1, mood = "calm") {
  stopRoomMusic();

  if (isMusicMuted() || typeof window === "undefined") {
    return;
  }

  const AudioContext = window.AudioContext || window.webkitAudioContext;

  if (!AudioContext) {
    return;
  }

  currentSeed = Number.isFinite(Number(seed)) ? Number(seed) : 1;
  currentMood = MOODS[mood] ? mood : "calm";
  random = mulberry32(currentSeed);
  step = 0;
  context = new AudioContext();

  if (context.state === "suspended") {
    context.resume().catch(() => {});
  }

  schedule();
  interval = setInterval(schedule, (MOODS[currentMood] || MOODS.calm).tempo);
}
