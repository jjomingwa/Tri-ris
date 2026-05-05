import { DEFAULT_SETTINGS, DROP_SPEED_OPTIONS, STORAGE_KEYS } from "./config.js";

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function normalizeSettings(rawSettings) {
  const dropSpeedIds = new Set(DROP_SPEED_OPTIONS.map((option) => option.id));
  const settings = {
    ...DEFAULT_SETTINGS,
    ...rawSettings
  };

  return {
    bgmVolume: clampNumber(settings.bgmVolume, 0, 1, DEFAULT_SETTINGS.bgmVolume),
    sfxVolume: clampNumber(settings.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
    muted: Boolean(settings.muted),
    showGrid: Boolean(settings.showGrid),
    showGhost: Boolean(settings.showGhost),
    showHexDebug: Boolean(settings.showHexDebug),
    dropSpeed: dropSpeedIds.has(settings.dropSpeed)
      ? settings.dropSpeed
      : DEFAULT_SETTINGS.dropSpeed
  };
}

export function loadSettings() {
  try {
    const storedSettings = localStorage.getItem(STORAGE_KEYS.settings);
    return normalizeSettings(storedSettings ? JSON.parse(storedSettings) : DEFAULT_SETTINGS);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

function setRangeValue(rangeInput, value, outputNode) {
  rangeInput.value = String(Math.round(value * 100));
  outputNode.textContent = `${rangeInput.value}%`;
}

export function syncSettingsControls(dom, settings) {
  setRangeValue(dom.bgmVolumeInput, settings.bgmVolume, dom.bgmVolumeValue);
  setRangeValue(dom.sfxVolumeInput, settings.sfxVolume, dom.sfxVolumeValue);
  dom.mutedInput.checked = settings.muted;
  dom.showGridInput.checked = settings.showGrid;
  dom.showGhostInput.checked = settings.showGhost;
  dom.showHexDebugInput.checked = settings.showHexDebug;
  dom.dropSpeedInput.value = settings.dropSpeed;
}

export function bindSettingsControls(dom, settings, onChange) {
  const commitSettings = () => {
    settings.bgmVolume = clampNumber(dom.bgmVolumeInput.value, 0, 100, 35) / 100;
    settings.sfxVolume = clampNumber(dom.sfxVolumeInput.value, 0, 100, 65) / 100;
    settings.muted = dom.mutedInput.checked;
    settings.showGrid = dom.showGridInput.checked;
    settings.showGhost = dom.showGhostInput.checked;
    settings.showHexDebug = dom.showHexDebugInput.checked;
    settings.dropSpeed = dom.dropSpeedInput.value;

    syncSettingsControls(dom, settings);
    saveSettings(settings);
    onChange(settings);
  };

  [
    dom.bgmVolumeInput,
    dom.sfxVolumeInput,
    dom.mutedInput,
    dom.showGridInput,
    dom.showGhostInput,
    dom.showHexDebugInput,
    dom.dropSpeedInput
  ].forEach((control) => {
    control.addEventListener("input", commitSettings);
    control.addEventListener("change", commitSettings);
  });

  syncSettingsControls(dom, settings);
}
