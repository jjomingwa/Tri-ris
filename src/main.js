const Phaser = window.Phaser;

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const TILE_SIZE = 28;
const BOARD_OFFSET_X = 40;
const BOARD_OFFSET_Y = 36;
const CANVAS_WIDTH = BOARD_OFFSET_X * 2 + BOARD_WIDTH * TILE_SIZE;
const CANVAS_HEIGHT = BOARD_OFFSET_Y * 2 + BOARD_HEIGHT * TILE_SIZE;
const DROP_INTERVAL = 800;

const COLORS = {
  background: 0x080b10,
  board: 0x101620,
  emptyUp: 0x111827,
  emptyDown: 0x0f172a,
  grid: 0x253244,
  text: 0xf8fafc,
  muted: 0x94a3b8,
  accent: 0x5eead4,
  lineFlash: 0xfacc15,
  danger: 0xfb7185
};

const LOCKED_TILE_COLORS = {
  1: 0x0f766e,
  2: 0x0e7490
};

const PIECE_DEFINITIONS = [
  {
    name: "A",
    color: 0x5eead4,
    rotations: [
      [
        { x: 0, y: 0, dir: "up" },
        { x: 1, y: 0, dir: "down" },
        { x: 0, y: 1, dir: "down" }
      ],
      [
        { x: 0, y: 0, dir: "down" },
        { x: 0, y: 1, dir: "up" },
        { x: 1, y: 1, dir: "down" }
      ],
      [
        { x: 1, y: 0, dir: "up" },
        { x: 0, y: 1, dir: "up" },
        { x: 1, y: 1, dir: "down" }
      ]
    ]
  },
  {
    name: "B",
    color: 0xfacc15,
    rotations: [
      [
        { x: 0, y: 0, dir: "up" },
        { x: 1, y: 0, dir: "down" },
        { x: 2, y: 0, dir: "up" }
      ],
      [
        { x: 0, y: 0, dir: "down" },
        { x: 0, y: 1, dir: "up" },
        { x: 0, y: 2, dir: "down" }
      ]
    ]
  },
  {
    name: "C",
    color: 0x60a5fa,
    rotations: [
      [
        { x: 0, y: 0, dir: "up" },
        { x: 1, y: 0, dir: "down" },
        { x: 0, y: 1, dir: "down" },
        { x: 1, y: 1, dir: "up" }
      ]
    ]
  },
  {
    name: "D",
    color: 0xfb7185,
    rotations: [
      [
        { x: 0, y: 0, dir: "up" },
        { x: 0, y: 1, dir: "down" },
        { x: 1, y: 1, dir: "up" }
      ],
      [
        { x: 0, y: 0, dir: "down" },
        { x: 1, y: 0, dir: "up" },
        { x: 1, y: 1, dir: "down" }
      ]
    ]
  }
];

const dom = {
  gameContainer: document.querySelector("#gameContainer"),
  gameShell: document.querySelector("#gameShell"),
  startOverlay: document.querySelector("#startOverlay"),
  gameOverOverlay: document.querySelector("#gameOverOverlay"),
  startButton: document.querySelector("#startButton"),
  restartButton: document.querySelector("#restartButton"),
  gameOverRestartButton: document.querySelector("#gameOverRestartButton"),
  scoreValue: document.querySelector("#scoreValue"),
  linesValue: document.querySelector("#linesValue"),
  statusText: document.querySelector("#statusText"),
  finalScore: document.querySelector("#finalScore"),
  finalLines: document.querySelector("#finalLines"),
  shapeValue: document.querySelector("#shapeValue")
};

let board = createEmptyBoard();
let currentPiece = spawnPiece();
let score = 0;
let lines = 0;
let dropTimer = 0;
let gameStatus = "ready";
let graphics;

function createEmptyBoard() {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => 0)
  );
}

function getCellDirection(x, y) {
  return (x + y) % 2 === 0 ? "up" : "down";
}

function drawTriangle(graphicsObject, x, y, size, direction, color, strokeColor = COLORS.grid) {
  graphicsObject.fillStyle(color, 1);
  graphicsObject.lineStyle(1, strokeColor, 0.9);
  graphicsObject.beginPath();

  if (direction === "up") {
    graphicsObject.moveTo(x + size / 2, y + 2);
    graphicsObject.lineTo(x + 2, y + size - 2);
    graphicsObject.lineTo(x + size - 2, y + size - 2);
  } else {
    graphicsObject.moveTo(x + 2, y + 2);
    graphicsObject.lineTo(x + size - 2, y + 2);
    graphicsObject.lineTo(x + size / 2, y + size - 2);
  }

  graphicsObject.closePath();
  graphicsObject.fillPath();
  graphicsObject.strokePath();
}

function renderBoard(graphicsObject, boardState) {
  graphicsObject.fillStyle(COLORS.background, 1);
  graphicsObject.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  graphicsObject.fillStyle(COLORS.board, 1);
  graphicsObject.fillRoundedRect(
    BOARD_OFFSET_X - 8,
    BOARD_OFFSET_Y - 8,
    BOARD_WIDTH * TILE_SIZE + 16,
    BOARD_HEIGHT * TILE_SIZE + 16,
    6
  );

  boardState.forEach((row, y) => {
    row.forEach((value, x) => {
      const px = BOARD_OFFSET_X + x * TILE_SIZE;
      const py = BOARD_OFFSET_Y + y * TILE_SIZE;
      const fallbackDir = getCellDirection(x, y);
      const dir = value === 1 ? "up" : value === 2 ? "down" : fallbackDir;
      const color = value === 0
        ? fallbackDir === "up" ? COLORS.emptyUp : COLORS.emptyDown
        : LOCKED_TILE_COLORS[value];

      drawTriangle(graphicsObject, px, py, TILE_SIZE, dir, color);
    });
  });
}

function renderPiece(graphicsObject, piece) {
  piece.tiles.forEach((tile) => {
    const boardX = piece.x + tile.x;
    const boardY = piece.y + tile.y;

    if (boardY < 0) return;

    const px = BOARD_OFFSET_X + boardX * TILE_SIZE;
    const py = BOARD_OFFSET_Y + boardY * TILE_SIZE;

    drawTriangle(graphicsObject, px, py, TILE_SIZE, tile.dir, tile.color, COLORS.text);
  });
}

function render() {
  if (!graphics) return;

  graphics.clear();
  renderBoard(graphics, board);
  renderPiece(graphics, currentPiece);
  syncHud();
}

function cloneTiles(tiles, color) {
  return tiles.map((tile) => ({
    ...tile,
    color
  }));
}

function spawnPiece() {
  const definition = PIECE_DEFINITIONS[Math.floor(Math.random() * PIECE_DEFINITIONS.length)];
  const rotationIndex = 0;
  const tiles = cloneTiles(definition.rotations[rotationIndex], definition.color);

  return {
    x: Math.floor(BOARD_WIDTH / 2) - 1,
    y: 0,
    definition,
    rotationIndex,
    tiles
  };
}

function canMove(piece, dx, dy, boardState) {
  return piece.tiles.every((tile) => {
    const x = piece.x + tile.x + dx;
    const y = piece.y + tile.y + dy;

    if (x < 0 || x >= BOARD_WIDTH) return false;
    if (y >= BOARD_HEIGHT) return false;
    if (y >= 0 && boardState[y][x] !== 0) return false;

    return true;
  });
}

function canPlace(piece, boardState) {
  return canMove(piece, 0, 0, boardState);
}

function tryMovePiece(piece, dx, dy, boardState) {
  if (!canMove(piece, dx, dy, boardState)) return false;

  piece.x += dx;
  piece.y += dy;
  return true;
}

function tryRotatePiece(piece, boardState) {
  const rotations = piece.definition.rotations;
  if (rotations.length <= 1) return false;

  const nextRotationIndex = (piece.rotationIndex + 1) % rotations.length;
  const rotatedPiece = {
    ...piece,
    rotationIndex: nextRotationIndex,
    tiles: cloneTiles(rotations[nextRotationIndex], piece.definition.color)
  };

  if (!canPlace(rotatedPiece, boardState)) return false;

  piece.rotationIndex = nextRotationIndex;
  piece.tiles = rotatedPiece.tiles;
  return true;
}

function lockPiece(piece, boardState) {
  piece.tiles.forEach((tile) => {
    const x = piece.x + tile.x;
    const y = piece.y + tile.y;

    if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
      boardState[y][x] = tile.dir === "up" ? 1 : 2;
    }
  });
}

function clearFullRows(boardState) {
  let cleared = 0;

  for (let y = BOARD_HEIGHT - 1; y >= 0; y -= 1) {
    if (boardState[y].every((cell) => cell !== 0)) {
      boardState.splice(y, 1);
      boardState.unshift(Array.from({ length: BOARD_WIDTH }, () => 0));
      cleared += 1;
      y += 1;
    }
  }

  if (cleared > 0) {
    lines += cleared;
    score += cleared * 100;
  }

  return cleared;
}

function handleLockedPiece() {
  lockPiece(currentPiece, board);
  const cleared = clearFullRows(board);

  if (cleared > 0) {
    playLineClearEffect();
  }

  currentPiece = spawnPiece();

  if (!canPlace(currentPiece, board)) {
    endGame();
    return;
  }

  dropTimer = 0;
}

function stepDown() {
  if (gameStatus !== "playing") return false;

  if (tryMovePiece(currentPiece, 0, 1, board)) {
    return true;
  }

  handleLockedPiece();
  return true;
}

function handleInput(action) {
  if (gameStatus !== "playing") return;

  let changed = false;

  if (action === "left") {
    changed = tryMovePiece(currentPiece, -1, 0, board);
  } else if (action === "right") {
    changed = tryMovePiece(currentPiece, 1, 0, board);
  } else if (action === "down") {
    changed = stepDown();
    dropTimer = 0;
  } else if (action === "rotate") {
    changed = tryRotatePiece(currentPiece, board);
  }

  if (changed) render();
}

function startGame() {
  resetGame();
  gameStatus = "playing";
  hideStartOverlay();
  hideGameOverOverlay();
  syncHud();
  render();
}

function resetGame() {
  board = createEmptyBoard();
  currentPiece = spawnPiece();
  score = 0;
  lines = 0;
  dropTimer = 0;
  gameStatus = "ready";
  syncHud();
  render();
}

function endGame() {
  gameStatus = "gameover";
  dom.finalScore.textContent = String(score);
  dom.finalLines.textContent = String(lines);
  showGameOverOverlay();
  syncHud();
  render();
}

function syncHud() {
  dom.scoreValue.textContent = String(score);
  dom.linesValue.textContent = String(lines);
  dom.statusText.textContent = gameStatus;
  dom.shapeValue.textContent = currentPiece.definition.name;
}

function hideStartOverlay() {
  if (!window.gsap) {
    dom.startOverlay.classList.add("hidden");
    return;
  }

  window.gsap.to(dom.startOverlay, {
    autoAlpha: 0,
    duration: 0.22,
    ease: "power1.out",
    onComplete: () => {
      dom.startOverlay.classList.add("hidden");
    }
  });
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
    { filter: "brightness(1.35)" },
    { filter: "brightness(1)", duration: 0.18, ease: "power1.out" }
  );
}

function registerDomEvents() {
  dom.startButton.addEventListener("click", startGame);
  dom.restartButton.addEventListener("click", startGame);
  dom.gameOverRestartButton.addEventListener("click", startGame);

  if (window.gsap) {
    [dom.startButton, dom.restartButton, dom.gameOverRestartButton].forEach((button) => {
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
}

class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  create() {
    graphics = this.add.graphics();
    this.cursors = this.input.keyboard.createCursorKeys();
    this.rotateKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.input.keyboard.on("keydown-A", () => handleInput("left"));
    this.input.keyboard.on("keydown-D", () => handleInput("right"));
    this.input.keyboard.on("keydown-S", () => handleInput("down"));
    render();
  }

  update(time, delta) {
    if (gameStatus !== "playing") return;

    if (Phaser.Input.Keyboard.JustDown(this.cursors.left)) {
      handleInput("left");
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.right)) {
      handleInput("right");
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
      handleInput("down");
    }

    if (Phaser.Input.Keyboard.JustDown(this.rotateKey) || Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
      handleInput("rotate");
    }

    dropTimer += delta;

    if (dropTimer >= DROP_INTERVAL) {
      stepDown();
      dropTimer = 0;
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
syncHud();
new Phaser.Game(config);
