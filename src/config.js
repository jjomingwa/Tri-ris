export const TRI_SIDE = 30;
export const TRI_WIDTH = TRI_SIDE * Math.sqrt(3) / 2;
export const TRI_STEP_Y = TRI_SIDE / 2;
export const BOARD_ROWS = 38;
export const BOARD_COLS = 12;
export const BOARD_OFFSET_X = 40;
export const BOARD_OFFSET_Y = 36;
export const BOARD_PIXEL_WIDTH = BOARD_COLS * TRI_WIDTH;
export const BOARD_PIXEL_HEIGHT = (BOARD_ROWS - 1) * TRI_STEP_Y + TRI_SIDE;
export const CANVAS_WIDTH = Math.ceil(BOARD_OFFSET_X * 2 + BOARD_PIXEL_WIDTH);
export const CANVAS_HEIGHT = Math.ceil(BOARD_OFFSET_Y * 2 + BOARD_PIXEL_HEIGHT);

export const COLORS = {
  background: 0x080b10,
  board: 0x101620,
  emptyRight: 0x142033,
  emptyLeft: 0x0e1726,
  grid: 0x2f3e56,
  gridSoft: 0x1f2a3b,
  text: 0xf8fafc,
  accent: 0x5eead4,
  accent2: 0xfacc15,
  danger: 0xfb7185,
  ghost: 0xe2e8f0
};

export const MOVE_VECTORS = {
  left: { dr: 0, dc: -2 },
  right: { dr: 0, dc: 2 },
  down: { dr: 2, dc: 0 }
};

export const ROTATION_DIRECTIONS = {
  clockwise: 1,
  counterclockwise: -1
};

export const ROTATION_KICKS = [
  { dr: 0, dc: 0, label: "none" },
  { dr: 0, dc: -2, label: "left" },
  { dr: 0, dc: 2, label: "right" },
  { dr: -2, dc: 0, label: "up" },
  { dr: 2, dc: 0, label: "down" }
];

export const DROP_SPEED_OPTIONS = [
  { id: "slow", label: "느림", interval: 1000 },
  { id: "normal", label: "보통", interval: 800 },
  { id: "fast", label: "빠름", interval: 560 }
];

export const DEFAULT_SETTINGS = {
  bgmVolume: 0.35,
  sfxVolume: 0.65,
  muted: false,
  showGrid: true,
  showGhost: true,
  showHexDebug: false,
  dropSpeed: "normal"
};

export const STORAGE_KEYS = {
  settings: "triRisSettingsV1"
};

export const AUDIO_FORMAT = "wav";

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function writeString(view, offset, value) {
  for (let index = 0; index < value.length; index += 1) {
    view.setUint8(offset + index, value.charCodeAt(index));
  }
}

function encodeWav(samples, sampleRate) {
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, samples.length * bytesPerSample, true);

  samples.forEach((sample, index) => {
    view.setInt16(44 + index * bytesPerSample, clamp(sample, -1, 1) * 0x7fff, true);
  });

  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }

  return `data:audio/wav;base64,${btoa(binary)}`;
}

function createToneDataUri(frequency, durationSeconds, volume = 0.4, wave = "sine") {
  const sampleRate = 22050;
  const sampleCount = Math.floor(sampleRate * durationSeconds);
  const samples = Array.from({ length: sampleCount }, (_, index) => {
    const t = index / sampleRate;
    const progress = index / sampleCount;
    const envelope = Math.sin(Math.PI * progress);
    const phase = t * frequency;
    const raw = wave === "square"
      ? Math.sign(Math.sin(phase * Math.PI * 2))
      : Math.sin(phase * Math.PI * 2);

    return raw * envelope * volume;
  });

  return encodeWav(samples, sampleRate);
}

const NOTE_FREQUENCIES = {
  A4: 440,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G4: 392
};

const KOROBEINIKI_STYLE_MELODY = [
  ["E5", 0.24],
  ["B4", 0.12],
  ["C5", 0.12],
  ["D5", 0.24],
  ["C5", 0.12],
  ["B4", 0.12],
  ["A4", 0.24],
  ["A4", 0.12],
  ["C5", 0.12],
  ["E5", 0.24],
  ["D5", 0.12],
  ["C5", 0.12],
  ["B4", 0.28],
  ["C5", 0.12],
  ["D5", 0.24],
  ["E5", 0.24],
  ["C5", 0.24],
  ["A4", 0.24],
  ["A4", 0.32],
  [null, 0.08],
  ["D5", 0.24],
  ["G4", 0.12],
  ["A4", 0.12],
  ["C5", 0.24],
  ["B4", 0.12],
  ["A4", 0.12],
  ["G4", 0.24],
  ["B4", 0.24],
  ["E5", 0.32],
  [null, 0.08]
];

function getNoteFrequency(noteName) {
  return noteName ? NOTE_FREQUENCIES[noteName] : 0;
}

function createMelodyDataUri(notes, volume = 0.14) {
  const sampleRate = 22050;
  const samples = [];

  notes.forEach(([noteName, durationSeconds]) => {
    const frequency = getNoteFrequency(noteName);
    const sampleCount = Math.floor(sampleRate * durationSeconds);
    const attackSamples = Math.max(1, Math.floor(sampleRate * 0.008));
    const releaseSamples = Math.max(1, Math.floor(sampleRate * 0.025));

    for (let index = 0; index < sampleCount; index += 1) {
      if (frequency === 0) {
        samples.push(0);
        continue;
      }

      const t = index / sampleRate;
      const attack = Math.min(1, index / attackSamples);
      const release = Math.min(1, (sampleCount - index) / releaseSamples);
      const envelope = Math.min(attack, release);
      const square = Math.sign(Math.sin(t * frequency * Math.PI * 2));
      const subSquare = Math.sign(Math.sin(t * (frequency / 2) * Math.PI * 2)) * 0.28;

      samples.push((square * 0.72 + subSquare) * envelope * volume);
    }
  });

  return encodeWav(samples, sampleRate);
}

export const SOUND_ASSETS = {
  move: { key: "sfx-move", format: AUDIO_FORMAT, src: createToneDataUri(420, 0.045, 0.24) },
  rotate: { key: "sfx-rotate", format: AUDIO_FORMAT, src: createToneDataUri(660, 0.075, 0.26) },
  drop: { key: "sfx-drop", format: AUDIO_FORMAT, src: createToneDataUri(210, 0.06, 0.25, "square") },
  lock: { key: "sfx-lock", format: AUDIO_FORMAT, src: createToneDataUri(140, 0.11, 0.3) },
  clear: { key: "sfx-clear", format: AUDIO_FORMAT, src: createToneDataUri(880, 0.18, 0.32) },
  gameOver: { key: "sfx-game-over", format: AUDIO_FORMAT, src: createToneDataUri(90, 0.36, 0.32) },
  bgm: { key: "bgm-loop", format: AUDIO_FORMAT, src: createMelodyDataUri(KOROBEINIKI_STYLE_MELODY) }
};

export function getDropInterval(settings) {
  const option = DROP_SPEED_OPTIONS.find((speed) => speed.id === settings.dropSpeed);
  return option ? option.interval : DROP_SPEED_OPTIONS[1].interval;
}
