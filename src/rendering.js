import {
  BOARD_OFFSET_X,
  BOARD_OFFSET_Y,
  BOARD_PIXEL_HEIGHT,
  BOARD_PIXEL_WIDTH,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLORS
} from "./config.js";
import { getAbsoluteTriCells } from "./pieces.js";
import { getHexPatternCandidates, getTriangleVertices, isInsideTriBoard } from "./triGrid.js";
import { findFullHexPatterns } from "./board.js";

function drawTriCell(
  graphicsObject,
  cell,
  color,
  {
    fillAlpha = 1,
    strokeColor = COLORS.grid,
    strokeAlpha = 0.85,
    strokeWidth = 1
  } = {}
) {
  const vertices = getTriangleVertices(cell.row, cell.col, cell.orientation);

  graphicsObject.fillStyle(color, fillAlpha);
  graphicsObject.lineStyle(strokeWidth, strokeColor, strokeAlpha);
  graphicsObject.beginPath();
  graphicsObject.moveTo(vertices[0].x, vertices[0].y);
  graphicsObject.lineTo(vertices[1].x, vertices[1].y);
  graphicsObject.lineTo(vertices[2].x, vertices[2].y);
  graphicsObject.closePath();
  graphicsObject.fillPath();
  graphicsObject.strokePath();
}

function strokeTriCell(graphicsObject, cell, color, alpha = 1, width = 2) {
  const vertices = getTriangleVertices(cell.row, cell.col, cell.orientation);

  graphicsObject.lineStyle(width, color, alpha);
  graphicsObject.beginPath();
  graphicsObject.moveTo(vertices[0].x, vertices[0].y);
  graphicsObject.lineTo(vertices[1].x, vertices[1].y);
  graphicsObject.lineTo(vertices[2].x, vertices[2].y);
  graphicsObject.closePath();
  graphicsObject.strokePath();
}

export function renderTriGrid(graphicsObject, boardState, settings) {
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
      const fillColor = cell.occupied
        ? cell.lockedColor
        : cell.orientation === "right" ? COLORS.emptyRight : COLORS.emptyLeft;
      const strokeAlpha = settings.showGrid ? 0.8 : 0.08;

      drawTriCell(graphicsObject, cell, fillColor, {
        fillAlpha: cell.occupied ? 0.82 : 0.72,
        strokeColor: cell.occupied ? COLORS.gridSoft : COLORS.grid,
        strokeAlpha
      });
    });
  });
}

export function renderGhostPiece(graphicsObject, ghostPiece, currentPiece) {
  if (!ghostPiece) return;
  if (ghostPiece.row === currentPiece.row && ghostPiece.col === currentPiece.col) return;

  getAbsoluteTriCells(ghostPiece).forEach((cell) => {
    if (!isInsideTriBoard(cell)) return;

    drawTriCell(graphicsObject, cell, COLORS.ghost, {
      fillAlpha: 0.12,
      strokeColor: COLORS.ghost,
      strokeAlpha: 0.35,
      strokeWidth: 1
    });
  });
}

export function renderPiece(graphicsObject, piece) {
  getAbsoluteTriCells(piece).forEach((cell) => {
    if (!isInsideTriBoard(cell)) return;

    drawTriCell(graphicsObject, cell, cell.color, {
      fillAlpha: 1,
      strokeColor: COLORS.text,
      strokeAlpha: 0.95,
      strokeWidth: 1.5
    });
  });
}

export function renderHexDebugOverlay(graphicsObject, boardState) {
  const hexCandidates = getHexPatternCandidates(boardState);
  const fullPatterns = findFullHexPatterns(boardState);

  hexCandidates.forEach((candidate) => {
    graphicsObject.fillStyle(COLORS.accent, 0.28);
    graphicsObject.fillCircle(candidate.center.x, candidate.center.y, 2);
  });

  fullPatterns.forEach((pattern) => {
    pattern.cells.forEach((cell) => {
      strokeTriCell(graphicsObject, boardState[cell.row][cell.col], COLORS.accent2, 0.95, 2);
    });
  });
}

export function renderGame(graphicsObject, { board, currentPiece, ghostPiece, settings }) {
  if (!graphicsObject) return;

  graphicsObject.clear();
  renderTriGrid(graphicsObject, board, settings);

  if (settings.showGhost) {
    renderGhostPiece(graphicsObject, ghostPiece, currentPiece);
  }

  renderPiece(graphicsObject, currentPiece);

  if (settings.showHexDebug) {
    renderHexDebugOverlay(graphicsObject, board);
  }
}
