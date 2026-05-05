import { BOARD_COLS, ROTATION_DIRECTIONS, ROTATION_KICKS } from "./config.js";
import { getCellOrientation, getTriNeighbors } from "./triGrid.js";

export const PIECE_SIZE_TYPES = [3, 4];

export const PIECE_DEFINITIONS = [
  {
    name: "I3",
    size: 3,
    color: 0x5eead4,
    rotationSystem: "table-v1",
    rotationStepDegrees: 60,
    pivot: { dr: 0, dc: 0 },
    rotations: [
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 2, dc: 0, orientation: "right" }
      ],
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" }
      ],
      [
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 0, dc: 2, orientation: "right" },
        { dr: 1, dc: 1, orientation: "right" }
      ]
    ]
  },
  {
    name: "V3",
    size: 3,
    color: 0xfacc15,
    rotationSystem: "table-v1",
    rotationStepDegrees: 60,
    pivot: { dr: 0, dc: 0 },
    rotations: [
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" }
      ],
      [
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" },
        { dr: 2, dc: 1, orientation: "left" }
      ],
      [
        { dr: 0, dc: 0, orientation: "right" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 2, dc: 0, orientation: "right" }
      ]
    ]
  },
  {
    name: "K4",
    size: 4,
    color: 0x60a5fa,
    rotationSystem: "table-v1",
    rotationStepDegrees: 60,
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
    size: 4,
    color: 0xfb7185,
    rotationSystem: "table-v1",
    rotationStepDegrees: 60,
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
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" },
        { dr: 2, dc: 1, orientation: "left" }
      ],
      [
        { dr: 0, dc: 1, orientation: "left" },
        { dr: 1, dc: 0, orientation: "left" },
        { dr: 1, dc: 1, orientation: "right" },
        { dr: 2, dc: 1, orientation: "left" }
      ]
    ]
  }
];

let pieceQueue = [];
let lastSpawnedPieceName = null;

export function cloneRotationTiles(tiles) {
  return tiles.map((tile) => ({ ...tile }));
}

function getRandomDefinition(random) {
  return PIECE_DEFINITIONS[Math.floor(random() * PIECE_DEFINITIONS.length)];
}

export function createShuffledPieceDefinitions(random = Math.random, previousPieceName = null) {
  const queue = [...PIECE_DEFINITIONS];

  for (let index = queue.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [queue[index], queue[swapIndex]] = [queue[swapIndex], queue[index]];
  }

  if (queue.length > 1 && queue[0].name === previousPieceName) {
    [queue[0], queue[1]] = [queue[1], queue[0]];
  }

  return queue;
}

function drawQueuedDefinition() {
  if (pieceQueue.length === 0) {
    pieceQueue = createShuffledPieceDefinitions(Math.random, lastSpawnedPieceName);
  }

  const definition = pieceQueue.shift();
  lastSpawnedPieceName = definition.name;
  return definition;
}

export function spawnPiece(random) {
  const definition = random ? getRandomDefinition(random) : drawQueuedDefinition();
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

export function getAbsoluteTriCells(piece) {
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

export function getNextRotationIndex(piece, direction = "clockwise") {
  const step = ROTATION_DIRECTIONS[direction] ?? ROTATION_DIRECTIONS.clockwise;
  const rotations = piece.definition.rotations;

  return (piece.rotationIndex + step + rotations.length) % rotations.length;
}

export function getRotationAttempts(piece, direction = "clockwise") {
  const nextRotationIndex = getNextRotationIndex(piece, direction);
  const nextTiles = cloneRotationTiles(piece.definition.rotations[nextRotationIndex]);

  return ROTATION_KICKS.map((kick) => ({
    piece: {
      ...piece,
      row: piece.row + kick.dr,
      col: piece.col + kick.dc,
      rotationIndex: nextRotationIndex,
      tiles: cloneRotationTiles(nextTiles)
    },
    kick
  }));
}

function getTileKey(tile) {
  return `${tile.dr}:${tile.dc}`;
}

export function doPieceTilesShareEdge(a, b) {
  return getTriNeighbors({ row: a.dr, col: a.dc, orientation: a.orientation })
    .some((neighbor) => neighbor.row === b.dr && neighbor.col === b.dc);
}

export function getSharedEdgeCounts(rotation) {
  return rotation.map((tile, index) => (
    rotation.filter((otherTile, otherIndex) => (
      index !== otherIndex && doPieceTilesShareEdge(tile, otherTile)
    )).length
  ));
}

export function everyTileSharesAnEdge(rotation) {
  return getSharedEdgeCounts(rotation).every((sharedEdges) => sharedEdges > 0);
}

export function isRotationConnected(rotation) {
  if (rotation.length === 0) return false;

  const visited = new Set([getTileKey(rotation[0])]);
  const queue = [rotation[0]];

  while (queue.length > 0) {
    const tile = queue.shift();

    rotation.forEach((otherTile) => {
      const otherKey = getTileKey(otherTile);

      if (!visited.has(otherKey) && doPieceTilesShareEdge(tile, otherTile)) {
        visited.add(otherKey);
        queue.push(otherTile);
      }
    });
  }

  return visited.size === rotation.length;
}

export function validatePieceDefinitions() {
  const spawnCol = Math.floor(BOARD_COLS / 2);

  PIECE_DEFINITIONS.forEach((definition) => {
    if (!PIECE_SIZE_TYPES.includes(definition.size)) {
      throw new Error(`${definition.name} must be a 3-triangle or 4-triangle piece.`);
    }

    if (!definition.pivot) {
      throw new Error(`${definition.name} must declare a pivot.`);
    }

    if (definition.rotationSystem !== "table-v1") {
      throw new Error(`${definition.name} must use a declared table rotation system.`);
    }

    definition.rotations.forEach((rotation, rotationIndex) => {
      const seenCells = new Set();

      if (rotation.length !== definition.size) {
        throw new Error(`${definition.name} rotation ${rotationIndex} must contain ${definition.size} triangles.`);
      }

      rotation.forEach((tile) => {
        const key = `${tile.dr}:${tile.dc}`;
        const expectedOrientation = getCellOrientation(tile.dr, spawnCol + tile.dc);

        if (seenCells.has(key)) {
          throw new Error(`${definition.name} rotation ${rotationIndex} contains duplicate offsets.`);
        }

        if (tile.orientation !== expectedOrientation) {
          throw new Error(
            `${definition.name} rotation ${rotationIndex} breaks orientation parity at ${key}.`
          );
        }

        seenCells.add(key);
      });

      if (!everyTileSharesAnEdge(rotation)) {
        throw new Error(`${definition.name} rotation ${rotationIndex} contains an isolated triangle.`);
      }

      if (!isRotationConnected(rotation)) {
        throw new Error(`${definition.name} rotation ${rotationIndex} must be one connected shape.`);
      }
    });
  });

  return {
    passed: true,
    checked: [
      "3-or-4 triangle piece sizes",
      "rotation table names",
      "pivot metadata",
      "table rotation system",
      "unique rotation offsets",
      "orientation parity",
      "every triangle shares an edge",
      "piece connectivity"
    ]
  };
}
