import { SOUND_ASSETS } from "./config.js";

const SFX_NAMES = ["move", "rotate", "drop", "lock", "clear", "gameOver"];

export function preloadAudio(scene) {
  Object.values(SOUND_ASSETS).forEach((asset) => {
    scene.load.audio(asset.key, asset.src);
  });
}

export function createAudioController(scene, initialSettings) {
  const sfx = Object.fromEntries(
    SFX_NAMES.map((name) => [name, scene.sound.add(SOUND_ASSETS[name].key)])
  );
  const bgm = scene.sound.add(SOUND_ASSETS.bgm.key, { loop: true });
  let settings = initialSettings;

  const getBgmVolume = () => settings.bgmVolume * (settings.muted ? 0 : 1);
  const getSfxVolume = () => settings.sfxVolume * (settings.muted ? 0 : 1);

  function applySettings(nextSettings) {
    settings = nextSettings;
    bgm.setVolume(getBgmVolume());

    if (settings.muted && bgm.isPlaying) {
      bgm.pause();
    }
  }

  function startBgm() {
    if (settings.muted || settings.bgmVolume <= 0) return;

    if (bgm.isPaused) {
      bgm.resume();
      return;
    }

    if (!bgm.isPlaying) {
      bgm.play({ loop: true, volume: getBgmVolume() });
    }
  }

  function stopBgm() {
    if (bgm.isPlaying || bgm.isPaused) {
      bgm.stop();
    }
  }

  function playSfx(name) {
    const sound = sfx[name];

    if (!sound || settings.muted || settings.sfxVolume <= 0) return;
    sound.play({ volume: getSfxVolume() });
  }

  applySettings(settings);

  return {
    applySettings,
    startBgm,
    stopBgm,
    playSfx
  };
}
