const Phaser = window.Phaser;

const TRI_SIDE = 30;
const TRI_WIDTH = TRI_SIDE * Math.sqrt(3) / 2;
const TRI_STEP_Y = TRI_SIDE / 2;
const BOARD_ROWS = 38;
const BOARD_COLS = 12;
const BOARD_OFFSET_X = 40;
const BOARD_OFFSET_Y = 36;
const BOARD_PIXEL_WIDTH = BOARD_COLS * TRI_WIDTH;
const BOARD_PIXEL_HEIGHT = (BOARD_ROWS - 1) * TRI_STEP_Y + TRI_SIDE;
const CANVAS_WIDTH = Math.ceil(BOARD_OFFSET_X * 2 + BOARD_PIXEL_WIDTH);
const CANVAS_HEIGHT = Math.ceil(BOARD_OFFSET_Y * 2 + BOARD_PIXEL_HEIGHT);
const DROP_INTERVAL = 800;

const COLORS = {
  background: 0x080b10,
  board: 0x101620,
  emptyUp: 0x111827,
  emptyDown: 0x0f172a,
  grid: 0x253244,
  text: 0xf8fafc,
  accent: 0x5eead4,
  lineFlash: 0xfacc15,
  danger: 0xfb7185
};

const MOVE_VECTORS = {
  left: { dr: 0, dc: -2 },
  right: { dr: 0, dc: 2 },
  down: { dr: 2, dc: 0 }
};

const PIECE_DEFINITIONS = [
  {
    name: "I3",
    color: 0x5eead4,
    pivot: { dr: 0, dc: 0 },
    rotations: [
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 0, dc: 2, orientation: "right" }
      ],
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 1, dc: 1, orientation: "right" },
        { dr: 2, dc: 0, orientation: "right" }
      ],
      [
        { dr: 0, dc: 2, orientation: "right" },
        { dr: 1, dc: 1, orientation: "right" },
        { dr: 2, dc: 2, orientation: "right" }
      ]
    ]
  },
  {
    name: "V3",
    color: 0xfacc15,
    pivot: { dr: 0, dc: 0 },
    rotations: [
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 1, dc: 0, orientation: "left" }
      ],
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" }
      ],
      [
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" }
      ]
    ]
  },
  {
    name: "K4",
    color: 0x60a5fa,
    pivot: { dr: 0, dc: 0 },
    rotations: [
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" }
      ],
      [
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 0, dc: 2, orientation: "right" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" }
      ]
    ]
  },
  {
    name: "S4",
    color: 0xfb7185,
    pivot: { dr: 0, dc: 1 },
    rotations: [
      [
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" },
        { dr: 2, dc: 0, orientation: "right" }
      ],
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" },
        { dr: 1, dc: 2, orientation: "left" }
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

let board = createEmptyTriBoard();
let currentPiece = spawnPiece();
let score = 0;
let lines = 0;
let dropTimer = 0;
let gameStatus = "ready";
let graphics;

function getCellOrientation(row, col) {
  return (row + col) % 2 === 0 ? "right" : "left";
}

function createTriCell(row, col) {
  return {
    row,
    col,
    orientation: getCellOrientation(row, col),
    occupied: false,
    lockedColor: null,
    pieceId: null
  };
}

function createEmptyTriRow(row) {
  return Array.from({ length: BOARD_COLS }, (_, col) => createTriCell(row, col));
}

function createEmptyTriBoard() {
  return Array.from({ length: BOARD_ROWS }, (_, row) => createEmptyTriRow(row));
}

function normalizeTriBoard(boardState) {
  boardState.forEach((rowCells, row) => {
    rowCells.forEach((cell, col) => {
      cell.row = row;
      cell.col = col;
      cell.orientation = getCellOrientation(row, col);
    });
  });
}

function triCellToWorld(row, col) {
  return {
    x: BOARD_OFFSET_X + col * TRI_WIDTH,
    y: BOARD_OFFSET_Y + row * TRI_STEP_Y
  };
}

function getTriangleVertices(row, col, orientation = getCellOrientation(row, col)) {
  const { x, y } = triCellToWorld(row, col);

  if (orientation === "right") {
    return [
      { x, y },
      { x, y: y + TRI_SIDE },
      { x: x + TRI_WIDTH, y: y + TRI_SIDE / 2 }
    ];
  }

  return [
    { x: x + TRI_WIDTH, y },
    { x: x + TRI_WIDTH, y: y + TRI_SIDE },
    { x, y: y + TRI_SIDE / 2 }
  ];
}

function drawTriCell(graphicsObject, cell, color, strokeColor = COLORS.grid) {
  const vertices = getTriangleVertices(cell.row, cell.col, cell.orientation);

  graphicsObject.fillStyle(color, 1);
  graphicsObject.lineStyle(1, strokeColor, 0.9);
  graphicsObject.beginPath();
  graphicsObject.moveTo(vertices[0].x, vertices[0].y);
  graphicsObject.lineTo(vertices[1].x, vertices[1].y);
  graphicsObject.lineTo(vertices[2].x, vertices[2].y);
  graphicsObject.closePath();
  graphicsObject.fillPath();
  graphicsObject.strokePath();
}

function getTriNeighbors(cell) {
  if (cell.orientation === "right") {
    return [
      { row: cell.row, col: cell.col - 1 },
      { row: cell.row - 1, col: cell.col },
      { row: cell.row + 1, col: cell.col }
    ];
  }

  return [
    { row: cell.row, col: cell.col + 1 },
    { row: cell.row - 1, col: cell.col },
    { row: cell.row + 1, col: cell.col }
  ];
}

function isInsideTriBoard(cell) {
  return (
    cell.row >= 0 &&
    cell.row < BOARD_ROWS &&
    cell.col >= 0 &&
    cell.col < BOARD_COLS
  );
}

function isTriCellOccupied(cell, boardState) {
  if (!isInsideTriBoard(cell)) return true;
  return boardState[cell.row][cell.col].occupied;
}

function renderTriGrid(graphicsObject, boardState) {
  graphicsObject.fillStyle(COLORS.background, 1);
  graphicsObject.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  graphicsObject.fillStyle(COLORS.board, 1);
  graphicsObject.fillRoundedRect(
    BOARD_OFFSET_X - 8,
    BOARD_OFFSET_Y - 8,
    BOARD_PIXEL_WIDTH + 16,
    BOARD_PIXEL_HEIGHT + 16,
    6
  );

  boardState.forEach((rowCells) => {
    rowCells.forEach((cell) => {
      const color = cell.occupied
        ? cell.lockedColor
        : cell.orientation === "right" ? COLORS.emptyUp : COLORS.emptyDown;

      drawTriCell(graphicsObject, cell, color);
    });
  });
}

function renderPiece(graphicsObject, piece) {
  getAbsoluteTriCells(piece).forEach((cell) => {
    if (!isInsideTriBoard(cell)) return;
    drawTriCell(graphicsObject, cell, cell.color, COLORS.text);
  });
}

function render() {
  if (!graphics) return;

  graphics.clear();
  renderTriGrid(graphics, board);
  renderPiece(graphics, currentPiece);
  syncHud();
}

function cloneRotationTiles(tiles) {
  return tiles.map((tile) => ({ ...tile }));
}

function spawnPiece() {
  const definition = PIECE_DEFINITIONS[Math.floor(Math.random() * PIECE_DEFINITIONS.length)];
  const rotationIndex = 0;
  const col = Math.floor(BOARD_COLS / 2);

  return {
    row: 0,
    col,
    definition,
    rotationIndex,
    tiles: cloneRotationTiles(definition.rotations[rotationIndex])
  };
}

function getAbsoluteTriCells(piece) {
  return piece.tiles.map((tile) => {
    const row = piece.row + tile.dr;
    const col = piece.col + tile.dc;

    return {
      row,
      col,
      orientation: getCellOrientation(row, col),
      expectedOrientation: tile.orientation,
      color: piece.definition.color,
      pieceId: piece.definition.name
    };
  });
}

function canPlaceTriCells(cells, boardState) {
  return cells.every((cell) => {
    if (!isInsideTriBoard(cell)) return false;
    return !isTriCellOccupied(cell, boardState);
  });
}

function canPlace(piece, boardState) {
  return canPlaceTriCells(getAbsoluteTriCells(piece), boardState);
}

function getGravityVector(piece) {
  return MOVE_VECTORS.down;
}

function tryMovePieceTri(piece, direction, boardState) {
  const vector = typeof direction === "string" ? MOVE_VECTORS[direction] : direction;

  if (!vector) return false;

  const movedPiece = {
    ...piece,
    row: piece.row + vector.dr,
    col: piece.col + vector.dc
  };

  if (!canPlace(movedPiece, boardState)) return false;

  piece.row = movedPiece.row;
  piece.col = movedPiece.col;
  return true;
}

function tryRotatePieceTri(piece, boardState) {
  const rotations = piece.definition.rotations;
  if (rotations.length <= 1) return false;

  const nextRotationIndex = (piece.rotationIndex + 1) % rotations.length;
  const rotatedPiece = {
    ...piece,
    rotationIndex: nextRotationIndex,
    tiles: cloneRotationTiles(rotations[nextRotationIndex])
  };

  if (!canPlace(rotatedPiece, boardState)) return false;

  piece.rotationIndex = nextRotationIndex;
  piece.tiles = rotatedPiece.tiles;
  return true;
}

function lockTriPiece(piece, boardState) {
  getAbsoluteTriCells(piece).forEach((cell) => {
    if (!isInsideTriBoard(cell)) return;

    const target = boardState[cell.row][cell.col];
    target.occupied = true;
    target.lockedColor = cell.color;
    target.pieceId = cell.pieceId;
  });
}

function clearFullTriRows(boardState) {
  let cleared = 0;

  for (let row = BOARD_ROWS - 1; row >= 0; row -= 1) {
    if (boardState[row].every((cell) => cell.occupied)) {
      boardState.splice(row, 1);
      boardState.unshift(createEmptyTriRow(0));
      normalizeTriBoard(boardState);
      cleared += 1;
      row += 1;
    }
  }

  if (cleared > 0) {
    lines += cleared;
    score += cleared * 100;
  }

  return cleared;
}

function handleLockedPiece() {
  lockTriPiece(currentPiece, board);
  const cleared = clearFullTriRows(board);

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

  if (tryMovePieceTri(currentPiece, getGravityVector(currentPiece), board)) {
    return true;
  }

  handleLockedPiece();
  return true;
}

function handleInput(action) {
  if (gameStatus !== "playing") return;

  let changed = false;

  if (action === "left") {
    changed = tryMovePieceTri(currentPiece, "left", board);
  } else if (action === "right") {
    changed = tryMovePieceTri(currentPiece, "right", board);
  } else if (action === "down") {
    changed = stepDown();
    dropTimer = 0;
  } else if (action === "rotate") {
    changed = tryRotatePieceTri(currentPiece, board);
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
  board = createEmptyTriBoard();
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

function nearlyEqual(a, b) {
  return Math.abs(a - b) < 0.001;
}

function samePoint(a, b) {
  return nearlyEqual(a.x, b.x) && nearlyEqual(a.y, b.y);
}

function makeAssertion(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function getBoardSnapshot() {
  const occupiedCells = board.flat().filter((cell) => cell.occupied).length;

  return {
    rows: BOARD_ROWS,
    cols: BOARD_COLS,
    triSide: TRI_SIDE,
    triWidth: TRI_WIDTH,
    triStepY: TRI_STEP_Y,
    status: gameStatus,
    score,
    lines,
    occupiedCells,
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
    tryMovePieceTri(fallingPiece, getGravityVector(fallingPiece), testBoard),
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
    tryRotatePieceTri(piece, testBoard),
    "Test piece must rotate inside an empty TriBoard."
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
  getAbsoluteTriCells(blockedPiece).forEach((cell) => {
    blockedSpawnBoard[cell.row][cell.col].occupied = true;
  });
  makeAssertion(
    !canPlace(blockedPiece, blockedSpawnBoard),
    "A blocked spawn position must be rejected by canPlace."
  );

  const previousScore = score;
  const previousLines = lines;
  const rowToClear = BOARD_ROWS - 1;
  testBoard[rowToClear].forEach((cell) => {
    cell.occupied = true;
    cell.lockedColor = COLORS.accent;
    cell.pieceId = "test";
  });
  const cleared = clearFullTriRows(testBoard);
  score = previousScore;
  lines = previousLines;
  makeAssertion(cleared === 1, "clearFullTriRows must clear one full TriCell row.");
  makeAssertion(
    testBoard[0].every((cell) => !cell.occupied),
    "clearFullTriRows must insert an empty TriCell row at the top."
  );

  return {
    passed: true,
    checked: [
      "triangular edge sharing",
      "TriCell neighbors",
      "straight gravity",
      "piece placement",
      "piece movement",
      "piece rotation",
      "piece locking",
      "blocked spawn rejection",
      "row clear"
    ]
  };
}

window.__triRisDebug = {
  getBoardSnapshot,
  runTriGridSelfTest
};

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
