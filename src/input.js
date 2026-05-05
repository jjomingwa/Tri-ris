import { ROTATION_DIRECTIONS } from "./config.js";

export function registerKeyboardInput(scene, handleAction) {
  scene.cursors = scene.input.keyboard.createCursorKeys();
  scene.rotateKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  scene.rotateCcwKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);

  scene.input.keyboard.on("keydown-A", () => handleAction("left"));
  scene.input.keyboard.on("keydown-D", () => handleAction("right"));
  scene.input.keyboard.on("keydown-S", () => handleAction("down"));
  scene.input.keyboard.on("keydown-Q", () => handleAction("rotateCcw"));
  scene.input.keyboard.on("keydown-E", () => handleAction("rotateCw"));
}

export function pollKeyboardInput(scene, handleAction) {
  if (Phaser.Input.Keyboard.JustDown(scene.cursors.left)) {
    handleAction("left");
  }

  if (Phaser.Input.Keyboard.JustDown(scene.cursors.right)) {
    handleAction("right");
  }

  if (Phaser.Input.Keyboard.JustDown(scene.cursors.down)) {
    handleAction("down");
  }

  if (Phaser.Input.Keyboard.JustDown(scene.rotateKey) || Phaser.Input.Keyboard.JustDown(scene.cursors.up)) {
    handleAction("rotateCw");
  }

  if (Phaser.Input.Keyboard.JustDown(scene.rotateCcwKey)) {
    handleAction("rotateCcw");
  }
}

export function registerActionButtons(buttons, handleAction) {
  buttons.forEach((button) => {
    const action = button.dataset.action;

    if (!action) return;
    button.addEventListener("click", () => handleAction(action));
  });
}

export function isRotationAction(action) {
  return action === "rotateCw" || action === "rotateCcw";
}

export function getRotationDirection(action) {
  if (action === "rotateCcw") return "counterclockwise";
  return Object.keys(ROTATION_DIRECTIONS)[0];
}
