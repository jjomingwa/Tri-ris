import {
  BOARD_COLS,
  BOARD_OFFSET_X,
  BOARD_OFFSET_Y,
  BOARD_ROWS,
  TRI_SIDE,
  TRI_STEP_Y,
  TRI_WIDTH
} from "./config.js";

export function getCellOrientation(row, col) {
  return (row + col) % 2 === 0 ? "right" : "left";
}

export function createTriCell(row, col) {
  return {
    row,
    col,
    orientation: getCellOrientation(row, col),
    occupied: false,
    lockedColor: null,
    pieceId: null
  };
}

export function triCellToWorld(row, col) {
  return {
    x: BOARD_OFFSET_X + col * TRI_WIDTH,
    y: BOARD_OFFSET_Y + row * TRI_STEP_Y
  };
}

export function getTriangleVertices(row, col, orientation = getCellOrientation(row, col)) {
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

export function getTriNeighbors(cell) {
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

export function isInsideTriBoard(cell) {
  return (
    cell.row >= 0 &&
    cell.row < BOARD_ROWS &&
    cell.col >= 0 &&
    cell.col < BOARD_COLS
  );
}

export function nearlyEqual(a, b) {
  return Math.abs(a - b) < 0.001;
}

export function samePoint(a, b) {
  return nearlyEqual(a.x, b.x) && nearlyEqual(a.y, b.y);
}

function getVertexKey(point) {
  return `${point.x.toFixed(3)}:${point.y.toFixed(3)}`;
}

function getCellKey(cell) {
  return `${cell.row}:${cell.col}`;
}

export function getHexPatternCandidates(boardState) {
  const vertexGroups = new Map();

  boardState.forEach((rowCells) => {
    rowCells.forEach((cell) => {
      getTriangleVertices(cell.row, cell.col, cell.orientation).forEach((vertex) => {
        const key = getVertexKey(vertex);
        const group = vertexGroups.get(key) ?? {
          key,
          center: vertex,
          cells: [],
          seenCells: new Set()
        };
        const cellKey = getCellKey(cell);

        if (!group.seenCells.has(cellKey)) {
          group.cells.push({ row: cell.row, col: cell.col });
          group.seenCells.add(cellKey);
        }

        vertexGroups.set(key, group);
      });
    });
  });

  return Array.from(vertexGroups.values())
    .filter((group) => group.cells.length === 6)
    .map((group) => ({
      key: group.key,
      center: group.center,
      cells: group.cells.sort((a, b) => a.row - b.row || a.col - b.col)
    }));
}
