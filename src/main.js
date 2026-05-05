import {
  BOARD_COLS,
  BOARD_ROWS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLORS,
  getDropInterval,
  MOVE_VECTORS
} from "./config.js";
import {
  canPlace,
  clearFullTriRows,
  compareClearRules,
  createEmptyTriBoard,
  findFullHexPatterns,
  findFullThreeDirectionLines,
  getGhostPiece,
  getOccupiedCellCount,
  getThreeDirectionLineCandidates,
  lockTriPiece,
  occupyCells,
  tryMovePieceTri,
  tryRotatePieceTri
} from "./board.js";
import {
  applyLineClears,
  createGameState,
  finishGameState,
  GAME_STATUS,
  resetGameState,
  startGameState
} from "./gameState.js";
import {
  getRotationDirection,
  isRotationAction,
  pollKeyboardInput,
  registerActionButtons,
  registerKeyboardInput
} from "./input.js";
import {
  cloneRotationTiles,
  createShuffledPieceDefinitions,
  getAbsoluteTriCells,
  PIECE_DEFINITIONS,
  PIECE_SIZE_TYPES,
  spawnPiece,
  validatePieceDefinitions
} from "./pieces.js";
import { renderGame } from "./rendering.js";
import {
  createTriCell,
  getHexPatternCandidates,
  getTriangleVertices,
  getTriNeighbors,
  samePoint
} from "./triGrid.js";
import { createAudioController, preloadAudio } from "./audio.js";
import {
  bindSettingsControls,
  loadSettings,
  saveSettings,
  syncSettingsControls
} from "./settings.js";

const Phaser = window.Phaser;

const dom = {
  gameContainer: document.querySelector("#gameContainer"),
  gameShell: document.querySelector("#gameShell"),
  startOverlay: document.querySelector("#startOverlay"),
  gameOverOverlay: document.querySelector("#gameOverOverlay"),
  startButton: document.querySelector("#startButton"),
  restartButton: document.querySelector("#restartButton"),
  gameOverRestartButton: document.querySelector("#gameOverRestartButton"),
  settingsButton: document.querySelector("#settingsButton"),
  settingsPanel: document.querySelector("#settingsPanel"),
  closeSettingsButton: document.querySelector("#closeSettingsButton"),
  actionButtons: Array.from(document.querySelectorAll("[data-action]")),
  scoreValue: document.querySelector("#scoreValue"),
  linesValue: document.querySelector("#linesValue"),
  statusText: document.querySelector("#statusText"),
  finalScore: document.querySelector("#finalScore"),
  finalLines: document.querySelector("#finalLines"),
  shapeValue: document.querySelector("#shapeValue"),
  dropValue: document.querySelector("#dropValue"),
  clearRuleValue: document.querySelector("#clearRuleValue"),
  bgmVolumeInput: document.querySelector("#bgmVolumeInput"),
  bgmVolumeValue: document.querySelector("#bgmVolumeValue"),
  sfxVolumeInput: document.querySelector("#sfxVolumeInput"),
  sfxVolumeValue: document.querySelector("#sfxVolumeValue"),
  mutedInput: document.querySelector("#mutedInput"),
  showGridInput: document.querySelector("#showGridInput"),
  showGhostInput: document.querySelector("#showGhostInput"),
  showHexDebugInput: document.querySelector("#showHexDebugInput"),
  dropSpeedInput: document.querySelector("#dropSpeedInput")
};

let board = createEmptyTriBoard();
let currentPiece = spawnPiece();
const gameState = createGameState();
const settings = loadSettings();
let graphics;
let audioController;

const STATUS_LABELS = {
  [GAME_STATUS.ready]: "준비",
  [GAME_STATUS.playing]: "진행 중",
  [GAME_STATUS.gameover]: "게임 종료"
};

const PIECE_LABELS = {
  I3: "세칸 일자",
  V3: "세칸 꺾임",
  K4: "네칸 마름",
  S4: "네칸 계단"
};

function getPieceLabel(piece) {
  return PIECE_LABELS[piece.definition.name] ?? piece.definition.name;
}

function getClearRuleLabel() {
  const comparison = compareClearRules(board);

  if (comparison.hexClears > 0) return "육각 후보";
  if (comparison.threeDirectionClears > 0) return "세 방향 후보";
  return "가로줄 규칙";
}

function syncHud() {
  dom.scoreValue.textContent = String(gameState.score);
  dom.linesValue.textContent = String(gameState.lines);
  dom.statusText.textContent = STATUS_LABELS[gameState.status] ?? gameState.status;
  dom.shapeValue.textContent = getPieceLabel(currentPiece);
  dom.dropValue.textContent = `${getDropInterval(settings)}밀리초`;
  dom.clearRuleValue.textContent = getClearRuleLabel();
}

function render() {
  const ghostPiece = settings.showGhost ? getGhostPiece(currentPiece, board) : null;

  renderGame(graphics, {
    board,
    currentPiece,
    ghostPiece,
    settings
  });
  syncHud();
}

function hideStartOverlay() {
  if (!window.gsap) {
    dom.startOverlay.classList.add("hidden");
    return;
  }

  window.gsap.to(dom.startOverlay, {
    autoAlpha: 0,
    duration: 0.2,
    ease: "power1.out",
    onComplete: () => {
      dom.startOverlay.classList.add("hidden");
    }
  });
}

function showStartOverlay() {
  dom.startOverlay.classList.remove("hidden");

  if (window.gsap) {
    window.gsap.set(dom.startOverlay, { autoAlpha: 1 });
  }
}

function showGameOverOverlay() {
  dom.gameOverOverlay.classList.remove("hidden");
  dom.gameOverOverlay.classList.remove("pointer-events-none");
  dom.gameOverOverlay.classList.add("flex", "pointer-events-auto");

  if (window.gsap) {
    window.gsap.fromTo(
      dom.gameOverOverlay,
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, duration: 0.22, ease: "power1.out" }
    );
  }
}

function hideGameOverOverlay() {
  dom.gameOverOverlay.classList.add("hidden");
  dom.gameOverOverlay.classList.remove("flex", "pointer-events-auto");
  dom.gameOverOverlay.classList.add("pointer-events-none");
}

function playLineClearEffect() {
  if (!window.gsap) return;

  window.gsap.fromTo(
    dom.gameShell,
    { filter: "brightness(1.32)" },
    { filter: "brightness(1)", duration: 0.18, ease: "power1.out" }
  );
}

function resetGame() {
  board = createEmptyTriBoard();
  currentPiece = spawnPiece();
  resetGameState(gameState);
  hideGameOverOverlay();
  syncHud();
  render();
}

function startGame() {
  resetGame();
  startGameState(gameState);
  hideStartOverlay();
  hideGameOverOverlay();
  audioController?.startBgm();
  render();
}

function endGame() {
  finishGameState(gameState);
  dom.finalScore.textContent = String(gameState.score);
  dom.finalLines.textContent = String(gameState.lines);
  audioController?.playSfx("gameOver");
  showGameOverOverlay();
  render();
}

function handleLockedPiece() {
  lockTriPiece(currentPiece, board);
  audioController?.playSfx("lock");

  const cleared = clearFullTriRows(board);
  applyLineClears(gameState, cleared);

  if (cleared > 0) {
    audioController?.playSfx("clear");
    playLineClearEffect();
  }

  currentPiece = spawnPiece();

  if (!canPlace(currentPiece, board)) {
    endGame();
    return;
  }

  gameState.dropTimer = 0;
}

function stepDown(fromInput = false) {
  if (gameState.status !== GAME_STATUS.playing) return false;

  if (tryMovePieceTri(currentPiece, MOVE_VECTORS.down, board)) {
    if (fromInput) audioController?.playSfx("drop");
    return true;
  }

  handleLockedPiece();
  return true;
}

function handleInput(action) {
  if (gameState.status !== GAME_STATUS.playing) return;

  let changed = false;

  if (action === "left" || action === "right") {
    changed = tryMovePieceTri(currentPiece, action, board);
    if (changed) audioController?.playSfx("move");
  } else if (action === "down") {
    changed = stepDown(true);
    gameState.dropTimer = 0;
  } else if (isRotationAction(action)) {
    const result = tryRotatePieceTri(currentPiece, board, getRotationDirection(action));
    changed = result.success;
    if (changed) audioController?.playSfx("rotate");
  }

  if (changed) render();
}

function toggleSettingsPanel(forceOpen) {
  const shouldOpen = forceOpen ?? dom.settingsPanel.classList.contains("hidden");

  dom.settingsPanel.classList.toggle("hidden", !shouldOpen);
  dom.settingsButton.setAttribute("aria-expanded", String(shouldOpen));
}

function applySettings(nextSettings) {
  audioController?.applySettings(nextSettings);
  syncSettingsControls(dom, nextSettings);
  render();
}

function registerButtonMotion(buttons) {
  if (!window.gsap) return;

  buttons.forEach((button) => {
    button.addEventListener("mouseenter", () => {
      window.gsap.to(button, { scale: 1.03, duration: 0.12, overwrite: true });
    });
    button.addEventListener("mouseleave", () => {
      window.gsap.to(button, { scale: 1, duration: 0.12, overwrite: true });
    });
    button.addEventListener("mousedown", () => {
      window.gsap.to(button, { scale: 0.98, duration: 0.08, overwrite: true });
    });
    button.addEventListener("mouseup", () => {
      window.gsap.to(button, { scale: 1.03, duration: 0.08, overwrite: true });
    });
  });
}

function registerDomEvents() {
  dom.startButton.addEventListener("click", startGame);
  dom.restartButton.addEventListener("click", startGame);
  dom.gameOverRestartButton.addEventListener("click", startGame);
  dom.settingsButton.addEventListener("click", () => toggleSettingsPanel());
  dom.closeSettingsButton.addEventListener("click", () => toggleSettingsPanel(false));

  registerActionButtons(dom.actionButtons, handleInput);
  bindSettingsControls(dom, settings, applySettings);
  registerButtonMotion([
    dom.startButton,
    dom.restartButton,
    dom.gameOverRestartButton,
    dom.settingsButton,
    dom.closeSettingsButton,
    ...dom.actionButtons
  ]);
}

function makeAssertion(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function getBoardSnapshot() {
  const comparison = compareClearRules(board);

  return {
    rows: BOARD_ROWS,
    cols: BOARD_COLS,
    status: gameState.status,
    score: gameState.score,
    lines: gameState.lines,
    dropInterval: getDropInterval(settings),
    occupiedCells: getOccupiedCellCount(board),
    settings: { ...settings },
    clearRuleComparison: comparison,
    currentPiece: {
      name: currentPiece.definition.name,
      row: currentPiece.row,
      col: currentPiece.col,
      rotationIndex: currentPiece.rotationIndex,
      cells: getAbsoluteTriCells(currentPiece).map((cell) => ({
        row: cell.row,
        col: cell.col,
        orientation: cell.orientation
      }))
    }
  };
}

function runTriGridSelfTest() {
  const testBoard = createEmptyTriBoard();
  const rightCell = createTriCell(0, 2);
  const leftEdgeCell = createTriCell(0, 1);
  const lowerLeftCell = createTriCell(1, 2);
  const straightDropCell = createTriCell(2, 2);
  const rightVertices = getTriangleVertices(rightCell.row, rightCell.col, rightCell.orientation);
  const leftEdgeVertices = getTriangleVertices(
    leftEdgeCell.row,
    leftEdgeCell.col,
    leftEdgeCell.orientation
  );
  const lowerLeftVertices = getTriangleVertices(
    lowerLeftCell.row,
    lowerLeftCell.col,
    lowerLeftCell.orientation
  );
  const pieceValidation = validatePieceDefinitions();
  const spawnedPieceSamples = [spawnPiece(() => 0), spawnPiece(() => 0.999)];
  const queuedPieceNames = createShuffledPieceDefinitions(() => 0.5).map(
    (definition) => definition.name
  );

  makeAssertion(pieceValidation.passed, "Piece rotation tables must validate.");
  makeAssertion(
    spawnedPieceSamples.every((pieceSample) => PIECE_SIZE_TYPES.includes(pieceSample.definition.size)),
    "Spawn candidates must be limited to 3-triangle and 4-triangle pieces."
  );
  makeAssertion(
    new Set(queuedPieceNames).size === PIECE_DEFINITIONS.length,
    "A shuffled spawn queue must include every piece exactly once."
  );
  makeAssertion(rightCell.orientation === "right", "Expected row 0 col 2 to be a right TriCell.");
  makeAssertion(leftEdgeCell.orientation === "left", "Expected row 0 col 1 to be a left TriCell.");
  makeAssertion(lowerLeftCell.orientation === "left", "Expected row 1 col 2 to be a left TriCell.");
  makeAssertion(
    straightDropCell.orientation === rightCell.orientation,
    "A two-row drop must preserve TriCell orientation."
  );
  makeAssertion(
    samePoint(rightVertices[0], leftEdgeVertices[0]) &&
      samePoint(rightVertices[1], leftEdgeVertices[1]),
    "Adjacent horizontal TriCells must share a vertical edge."
  );
  makeAssertion(
    samePoint(rightVertices[2], lowerLeftVertices[0]) &&
      samePoint(rightVertices[1], lowerLeftVertices[2]),
    "Vertical TriCells must share a diagonal edge."
  );

  const neighbors = getTriNeighbors(rightCell);
  makeAssertion(neighbors.length === 3, "A TriCell must expose three edge neighbors.");
  makeAssertion(
    neighbors.some((cell) => cell.row === 1 && cell.col === 2),
    "A right TriCell must include its lower diagonal edge neighbor."
  );

  const fallingPiece = {
    row: 0,
    col: 6,
    definition: PIECE_DEFINITIONS[0],
    rotationIndex: 0,
    tiles: cloneRotationTiles(PIECE_DEFINITIONS[0].rotations[0])
  };
  const beforeDrop = getAbsoluteTriCells(fallingPiece);
  makeAssertion(
    tryMovePieceTri(fallingPiece, MOVE_VECTORS.down, testBoard),
    "Test piece must drop straight down by two TriCell rows."
  );
  const afterDrop = getAbsoluteTriCells(fallingPiece);
  makeAssertion(
    afterDrop.every((cell, index) => (
      cell.row === beforeDrop[index].row + 2 &&
      cell.col === beforeDrop[index].col &&
      cell.orientation === beforeDrop[index].orientation
    )),
    "Gravity must preserve columns and orientations without zigzag drift."
  );

  const piece = {
    row: 0,
    col: 6,
    definition: PIECE_DEFINITIONS[0],
    rotationIndex: 0,
    tiles: cloneRotationTiles(PIECE_DEFINITIONS[0].rotations[0])
  };
  makeAssertion(canPlace(piece, testBoard), "Spawn-like test piece must fit an empty TriBoard.");
  makeAssertion(
    tryMovePieceTri(piece, "left", testBoard),
    "Test piece must move left inside an empty TriBoard."
  );
  makeAssertion(
    tryRotatePieceTri(piece, testBoard, "clockwise").success,
    "Test piece must rotate clockwise inside an empty TriBoard."
  );
  makeAssertion(
    tryRotatePieceTri(piece, testBoard, "counterclockwise").success,
    "Test piece must rotate counterclockwise inside an empty TriBoard."
  );

  const wallKickPiece = {
    row: 0,
    col: 10,
    definition: PIECE_DEFINITIONS[0],
    rotationIndex: 1,
    tiles: cloneRotationTiles(PIECE_DEFINITIONS[0].rotations[1])
  };
  const wallKickResult = tryRotatePieceTri(wallKickPiece, testBoard, "clockwise");
  makeAssertion(
    wallKickResult.success && wallKickResult.kick.label === "left",
    "A near-wall rotation must use the minimal left wall kick."
  );

  const blockedRotationPiece = {
    row: 0,
    col: 6,
    definition: PIECE_DEFINITIONS[0],
    rotationIndex: 0,
    tiles: cloneRotationTiles(PIECE_DEFINITIONS[0].rotations[0])
  };
  const blockedRotationBoard = createEmptyTriBoard();
  blockedRotationBoard.forEach((rowCells) => {
    rowCells.forEach((cell) => {
      cell.occupied = true;
      cell.lockedColor = COLORS.danger;
      cell.pieceId = "blocked-rotation";
    });
  });
  makeAssertion(
    !tryRotatePieceTri(blockedRotationPiece, blockedRotationBoard, "clockwise").success,
    "Rotation must fail safely when every table position is blocked."
  );

  lockTriPiece(piece, testBoard);
  makeAssertion(
    getAbsoluteTriCells(piece).some((cell) => testBoard[cell.row][cell.col].occupied),
    "lockTriPiece must mark occupied TriCells."
  );

  const blockedSpawnBoard = createEmptyTriBoard();
  const blockedPiece = {
    row: 0,
    col: 6,
    definition: PIECE_DEFINITIONS[0],
    rotationIndex: 0,
    tiles: cloneRotationTiles(PIECE_DEFINITIONS[0].rotations[0])
  };
  occupyCells(blockedSpawnBoard, getAbsoluteTriCells(blockedPiece), COLORS.danger, "blocked");
  makeAssertion(
    !canPlace(blockedPiece, blockedSpawnBoard),
    "A blocked spawn position must be rejected by canPlace."
  );

  const rowToClear = BOARD_ROWS - 1;
  occupyCells(testBoard, testBoard[rowToClear], COLORS.accent, "row");
  const cleared = clearFullTriRows(testBoard);
  makeAssertion(cleared === 1, "clearFullTriRows must clear one full TriCell row.");
  makeAssertion(
    testBoard[0].every((cell) => !cell.occupied),
    "clearFullTriRows must insert an empty TriCell row at the top."
  );

  const hexBoard = createEmptyTriBoard();
  const hexCandidate = getHexPatternCandidates(hexBoard).find((candidate) =>
    candidate.cells.every((cell) => cell.row > 0 && cell.row < BOARD_ROWS - 1)
  );
  makeAssertion(Boolean(hexCandidate), "The grid must expose six-triangle hex candidates.");
  occupyCells(hexBoard, hexCandidate.cells, COLORS.accent2, "hex");
  makeAssertion(
    findFullHexPatterns(hexBoard).length === 1,
    "A full six-triangle hex pattern must be detectable."
  );

  const lineBoard = createEmptyTriBoard();
  const lineCandidate = getThreeDirectionLineCandidates(lineBoard).find(
    (candidate) => candidate.axis === "row"
  );
  occupyCells(lineBoard, lineCandidate.cells, COLORS.accent, "line");
  makeAssertion(
    findFullThreeDirectionLines(lineBoard).length >= 1,
    "A full three-direction line candidate must be detectable."
  );
  makeAssertion(
    compareClearRules(lineBoard).rowClears >= 1,
    "Clear-rule comparison must report the MVP row clear candidate."
  );

  return {
    passed: true,
    checked: [
      ...pieceValidation.checked,
      "triangular edge sharing",
      "TriCell neighbors",
      "straight gravity",
      "piece placement",
      "spawn candidate size constraints",
      "spawn queue variety",
      "piece movement",
      "clockwise rotation",
      "counterclockwise rotation",
      "wall kick",
      "blocked rotation rejection",
      "piece locking",
      "blocked spawn rejection",
      "row clear",
      "hex pattern candidate",
      "3-axis line candidate",
      "clear rule comparison"
    ]
  };
}

window.__triRisDebug = {
  getBoardSnapshot,
  runTriGridSelfTest,
  getHexPatternCandidates: () => getHexPatternCandidates(board),
  getClearRuleComparison: () => compareClearRules(board),
  saveSettings: () => saveSettings(settings)
};

class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  preload() {
    preloadAudio(this);
  }

  create() {
    graphics = this.add.graphics();
    audioController = createAudioController(this, settings);
    registerKeyboardInput(this, handleInput);
    applySettings(settings);
    render();
  }

  update(time, delta) {
    if (gameState.status !== GAME_STATUS.playing) return;

    pollKeyboardInput(this, handleInput);
    gameState.dropTimer += delta;

    if (gameState.dropTimer >= getDropInterval(settings)) {
      stepDown(false);
      gameState.dropTimer = 0;
      render();
    }
  }
}

const config = {
  type: Phaser.CANVAS,
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  parent: dom.gameContainer,
  backgroundColor: "#080b10",
  scene: GameScene
};

registerDomEvents();
syncSettingsControls(dom, settings);
syncHud();
showStartOverlay();
new Phaser.Game(config);
