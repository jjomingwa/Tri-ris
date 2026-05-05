export const GAME_STATUS = {
  ready: "ready",
  playing: "playing",
  gameover: "gameover"
};

export function createGameState() {
  return {
    status: GAME_STATUS.ready,
    score: 0,
    lines: 0,
    dropTimer: 0
  };
}

export function resetGameState(gameState) {
  gameState.status = GAME_STATUS.ready;
  gameState.score = 0;
  gameState.lines = 0;
  gameState.dropTimer = 0;
}

export function startGameState(gameState) {
  gameState.status = GAME_STATUS.playing;
  gameState.dropTimer = 0;
}

export function finishGameState(gameState) {
  gameState.status = GAME_STATUS.gameover;
  gameState.dropTimer = 0;
}

export function applyLineClears(gameState, clearedRows) {
  if (clearedRows <= 0) return;

  gameState.lines += clearedRows;
  gameState.score += clearedRows * 100;
}
