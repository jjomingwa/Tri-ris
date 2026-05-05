import { BOARD_COLS, BOARD_ROWS, COLORS, MOVE_VECTORS } from "./config.js";
import { getAbsoluteTriCells, getRotationAttempts } from "./pieces.js";
import {
  createTriCell,
  getCellOrientation,
  getHexPatternCandidates,
  isInsideTriBoard
} from "./triGrid.js";

export function createEmptyTriRow(row) {
  return Array.from({ length: BOARD_COLS }, (_, col) => createTriCell(row, col));
}

export function createEmptyTriBoard() {
  return Array.from({ length: BOARD_ROWS }, (_, row) => createEmptyTriRow(row));
}

export function normalizeTriBoard(boardState) {
  boardState.forEach((rowCells, row) => {
    rowCells.forEach((cell, col) => {
      cell.row = row;
      cell.col = col;
      cell.orientation = getCellOrientation(row, col);
    });
  });
}

export function isTriCellOccupied(cell, boardState) {
  if (!isInsideTriBoard(cell)) return true;
  return boardState[cell.row][cell.col].occupied;
}

export function canPlaceTriCells(cells, boardState) {
  return cells.every((cell) => {
    if (!isInsideTriBoard(cell)) return false;
    if (cell.expectedOrientation && cell.expectedOrientation !== cell.orientation) return false;
    return !isTriCellOccupied(cell, boardState);
  });
}

export function canPlace(piece, boardState) {
  return canPlaceTriCells(getAbsoluteTriCells(piece), boardState);
}

export function tryMovePieceTri(piece, direction, boardState) {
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

export function tryRotatePieceTri(piece, boardState, direction = "clockwise") {
  if (piece.definition.rotations.length <= 1) {
    return { success: false, kick: null, reason: "single-rotation" };
  }

  const attempts = getRotationAttempts(piece, direction);
  const successfulAttempt = attempts.find((attempt) => canPlace(attempt.piece, boardState));

  if (!successfulAttempt) {
    return { success: false, kick: null, reason: "blocked" };
  }

  piece.row = successfulAttempt.piece.row;
  piece.col = successfulAttempt.piece.col;
  piece.rotationIndex = successfulAttempt.piece.rotationIndex;
  piece.tiles = successfulAttempt.piece.tiles;

  return {
    success: true,
    kick: successfulAttempt.kick,
    reason: successfulAttempt.kick.label === "none" ? "rotated" : "wall-kick"
  };
}

export function lockTriPiece(piece, boardState) {
  getAbsoluteTriCells(piece).forEach((cell) => {
    if (!isInsideTriBoard(cell)) return;

    const target = boardState[cell.row][cell.col];
    target.occupied = true;
    target.lockedColor = cell.color;
    target.pieceId = cell.pieceId;
  });
}

export function clearFullTriRows(boardState) {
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

  return cleared;
}

export function getGhostPiece(piece, boardState) {
  const ghostPiece = {
    ...piece,
    tiles: piece.tiles.map((tile) => ({ ...tile }))
  };

  while (tryMovePieceTri(ghostPiece, "down", boardState)) {
    // Keep stepping until the first blocked row; boardState is not mutated.
  }

  return ghostPiece;
}

export function getOccupiedCellCount(boardState) {
  return boardState.flat().filter((cell) => cell.occupied).length;
}

export function findFullTriRows(boardState) {
  return boardState
    .map((rowCells, row) => ({ axis: "row", key: String(row), cells: rowCells }))
    .filter((candidate) => candidate.cells.every((cell) => cell.occupied));
}

export function findFullHexPatterns(boardState) {
  return getHexPatternCandidates(boardState).filter((candidate) =>
    candidate.cells.every((cell) => boardState[cell.row][cell.col].occupied)
  );
}

export function getThreeDirectionLineCandidates(boardState) {
  const groups = new Map();
  const addCell = (axis, key, cell) => {
    const groupKey = `${axis}:${key}`;
    const group = groups.get(groupKey) ?? { axis, key: String(key), cells: [] };

    group.cells.push(cell);
    groups.set(groupKey, group);
  };

  boardState.forEach((rowCells) => {
    rowCells.forEach((cell) => {
      addCell("row", cell.row, cell);
      addCell("diagDown", cell.row - cell.col, cell);
      addCell("diagUp", cell.row + cell.col, cell);
    });
  });

  return Array.from(groups.values()).filter((group) => group.cells.length >= 6);
}

export function findFullThreeDirectionLines(boardState) {
  return getThreeDirectionLineCandidates(boardState).filter((candidate) =>
    candidate.cells.every((cell) => cell.occupied)
  );
}

export function compareClearRules(boardState) {
  const rowClears = findFullTriRows(boardState).length;
  const hexClears = findFullHexPatterns(boardState).length;
  const threeDirectionClears = findFullThreeDirectionLines(boardState).length;

  return {
    rowClears,
    hexClears,
    threeDirectionClears,
    recommendation:
      hexClears > rowClears ? "hex-clear-candidate" : "row-clear-mvp"
  };
}

export function occupyCells(boardState, cells, color = COLORS.accent, pieceId = "debug") {
  cells.forEach((cell) => {
    if (!isInsideTriBoard(cell)) return;

    const target = boardState[cell.row][cell.col];
    target.occupied = true;
    target.lockedColor = color;
    target.pieceId = pieceId;
  });
}
