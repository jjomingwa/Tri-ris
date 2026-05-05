# PLAN.md

## 문서 역할

이 문서는 앞으로 구현할 작업과 간단한 진행 발자취를 관리합니다.

상세한 연구 근거는 `research.md`에, 완료된 구현 이력은 `history.md`에 기록합니다.

현재 핵심 방향은 삼각형을 더 예쁘게 그리는 것이 아니라, 게임의 기본 좌표계, 이동, 충돌, 회전, 클리어 로직을 실제 삼각 격자 기준으로 유지하는 것입니다.

## 읽은 파일

이번 계획 갱신 전에 확인한 파일은 다음과 같습니다.

- `index.html`
- `src/main.js`
- `PLAN.md`
- `AGENTS.md`
- `DESIGN.md`
- `GoalGuide.md`
- `history.md`
- `research.md`

별도 `.css` 파일은 존재하지 않습니다.

## 현재 구현 상태

### 완료된 사항입니다

- [x] 기존 `BOARD_WIDTH`, `BOARD_HEIGHT`, `TILE_SIZE` 사각 배열 중심 구조를 제거했습니다.
- [x] `TriCell` 보드 구조를 도입했습니다.
- [x] 삼각형 하나를 `row`, `col`, `orientation`, `occupied`, `lockedColor`, `pieceId`로 관리합니다.
- [x] `orientation`은 현재 MVP에서 `right` / `left`를 사용합니다.
- [x] `TRI_SIDE`, `TRI_WIDTH`, `TRI_STEP_Y` 기반의 실제 삼각 타일링으로 렌더링합니다.
- [x] 사각 셀 좌상단 기준 렌더링 대신 꼭짓점 기반 `getTriangleVertices()`와 `drawTriCell()`을 사용합니다.
- [x] 조각 정의를 `{ dr, dc, orientation }` 회전 테이블 기반으로 변경했습니다.
- [x] 이동, 충돌, 고정, 클리어를 `TriCell` 배열 기준으로 처리합니다.
- [x] 자동 낙하는 `row + 2, col` 직선 중력으로 처리합니다.
- [x] 기존 지그재그 낙하를 유발하던 `downLeft` / `downRight` 교대 중력을 제거했습니다.
- [x] MVP 클리어 규칙은 수평 row 클리어로 유지했습니다.
- [x] `window.__triRisDebug.runTriGridSelfTest()`로 격자, 이웃, 중력, 이동, 회전, 고정, 스폰 차단, row clear를 검증합니다.
- [x] `AGENTS.md`를 200줄 이하로 정리했습니다.

### 현재 코드 분석입니다

현재 코드는 더 이상 `BOARD_WIDTH`, `BOARD_HEIGHT`, `TILE_SIZE` 기반 사각 배열이 아닙니다.

현재 보드 상수는 다음 축을 기준으로 합니다.

```js
const TRI_SIDE = 30;
const TRI_WIDTH = TRI_SIDE * Math.sqrt(3) / 2;
const TRI_STEP_Y = TRI_SIDE / 2;
const BOARD_ROWS = 38;
const BOARD_COLS = 12;
```

현재 화면 좌표도 단순히 `x = col * TILE_SIZE`, `y = row * TILE_SIZE`가 아닙니다.

```js
function triCellToWorld(row, col) {
  return {
    x: BOARD_OFFSET_X + col * TRI_WIDTH,
    y: BOARD_OFFSET_Y + row * TRI_STEP_Y
  };
}
```

현재 방향은 절대 좌표 parity로 결정합니다.

```js
function getCellOrientation(row, col) {
  return (row + col) % 2 === 0 ? "right" : "left";
}
```

현재 `canPlaceTriCells()`, `lockTriPiece()`, `clearFullRows()`는 `TriCell` 객체 배열 기준으로 동작합니다. 다만 `clearFullRows()`는 아직 MVP 규칙인 수평 row 클리어입니다.

## 목표 격자 구조

현재 MVP는 `research.md`의 후보 B를 채택했습니다.

- 보드의 긴 방향과 중력 방향을 맞추기 위해 삼각 격자를 90도 회전한 `left/right` 구조를 사용합니다.
- `right` 삼각형과 `left` 삼각형이 서로 변을 공유하며 연속 타일링을 이룹니다.
- 중력은 `row + 2, col`입니다.
- 수평 이동은 `col - 2`, `col + 2`입니다.
- 이 방식은 조각의 orientation parity를 보존하면서 화면상 직선 낙하를 제공합니다.

이전 `up/down` 구조에서 `row + 1` 단위로 떨어뜨리면 orientation이 뒤집히거나, orientation 보존을 위해 대각 이동을 섞어 지그재그 낙하가 발생했습니다. 따라서 현재 MVP에서는 핵심 좌표계를 반드시 `left/right` 회전 격자 기준으로 유지합니다.

## 핵심 함수 설계

현재 구조의 기준 함수는 다음과 같습니다.

```js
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
```

```js
function drawTriCell(graphics, cell, color) {
  const vertices = getTriangleVertices(cell.row, cell.col, cell.orientation);

  graphics.fillStyle(color, 1);
  graphics.beginPath();
  graphics.moveTo(vertices[0].x, vertices[0].y);
  graphics.lineTo(vertices[1].x, vertices[1].y);
  graphics.lineTo(vertices[2].x, vertices[2].y);
  graphics.closePath();
  graphics.fillPath();
}
```

```js
function createEmptyTriBoard() {
  return Array.from({ length: BOARD_ROWS }, (_, row) =>
    Array.from({ length: BOARD_COLS }, (_, col) => ({
      row,
      col,
      orientation: getCellOrientation(row, col),
      occupied: false,
      lockedColor: null,
      pieceId: null
    }))
  );
}
```

```js
function getTriNeighbors(cell) {
  if (cell.orientation === "right") {
    return [
      { row: cell.row - 1, col: cell.col + 1 },
      { row: cell.row + 1, col: cell.col + 1 },
      { row: cell.row, col: cell.col - 1 }
    ];
  }

  return [
    { row: cell.row - 1, col: cell.col - 1 },
    { row: cell.row + 1, col: cell.col - 1 },
    { row: cell.row, col: cell.col + 1 }
  ];
}
```

```js
function getAbsoluteTriCells(piece, rotationIndex = piece.rotationIndex) {
  const rotation = piece.definition.rotations[rotationIndex];

  return rotation.map((tile) => {
    const row = piece.row + tile.dr;
    const col = piece.col + tile.dc;

    return {
      row,
      col,
      orientation: getCellOrientation(row, col),
      color: piece.definition.color,
      pieceId: piece.id
    };
  });
}
```

```js
function canPlaceTriCells(cells, boardState = board) {
  return cells.every((cell) => {
    if (!isInsideTriBoard(cell)) return false;
    return !isTriCellOccupied(cell, boardState);
  });
}
```

```js
const MOVE_VECTORS = {
  left: { dr: 0, dc: -2 },
  right: { dr: 0, dc: 2 },
  down: { dr: 2, dc: 0 }
};

function tryMovePieceTri(direction) {
  const vector = MOVE_VECTORS[direction];
  const movedPiece = {
    ...currentPiece,
    row: currentPiece.row + vector.dr,
    col: currentPiece.col + vector.dc
  };

  if (!canPlaceTriCells(getAbsoluteTriCells(movedPiece))) return false;

  currentPiece = movedPiece;
  return true;
}
```

MVP 회전은 60도 회전 수학이 아니라 table 방식입니다.

```js
const pieceDefinition = {
  name: "I3",
  color: 0x5eead4,
  rotations: [
    [
      { dr: 0, dc: 0, orientation: "right" },
      { dr: 0, dc: 1, orientation: "left" },
      { dr: 0, dc: 2, orientation: "right" }
    ],
    [
      { dr: 0, dc: 0, orientation: "right" },
      { dr: 1, dc: -1, orientation: "right" },
      { dr: 2, dc: 0, orientation: "right" }
    ]
  ]
};
```

MVP 클리어는 수평 row clear입니다.

```js
function clearFullRows(boardState) {
  const rowsToClear = boardState
    .map((row, index) => (row.every((cell) => cell.occupied) ? index : -1))
    .filter((index) => index >= 0);

  if (rowsToClear.length === 0) return 0;

  // 실제 구현에서는 제거된 row 수만큼 새 빈 row를 위에 추가하고
  // 각 TriCell의 row, col, orientation을 다시 정규화합니다.
  return rowsToClear.length;
}
```

장기 클리어 후보는 다음 순서로 비교합니다.

- 후보 1: 수평 row 클리어입니다. 구현이 쉽고 현재 MVP에 적합합니다.
- 후보 2: 3방향 라인 클리어입니다. Tri-ris 고유성이 강하지만 충돌과 낙하 재정의가 필요합니다.
- 후보 3: 육각형 패턴 클리어입니다. 삼각형 6개가 정육각형처럼 모이는 만족감이 강하지만 테트리스보다 퍼즐성이 커집니다.

현재 MVP는 후보 1을 유지하고, 다음 고유성 강화 단계에서 후보 2 또는 후보 3을 실험합니다.

## 보드 형태

현재 보드는 세로로 긴 직사각형 안에 균일한 삼각 격자를 채운 형태입니다.

현재 기준 상수는 다음과 같습니다.

```js
const TRI_SIDE = 30;
const TRI_WIDTH = TRI_SIDE * Math.sqrt(3) / 2;
const TRI_STEP_Y = TRI_SIDE / 2;
const BOARD_ROWS = 38;
const BOARD_COLS = 12;
const BOARD_OFFSET_X = 40;
const BOARD_OFFSET_Y = 36;
const BOARD_PIXEL_WIDTH = BOARD_COLS * TRI_WIDTH;
const BOARD_PIXEL_HEIGHT = (BOARD_ROWS - 1) * TRI_STEP_Y + TRI_SIDE;
```

이 형태는 MVP에서 가장 안전합니다. 다만 장기적으로는 육각형 느낌의 보드나 3축 라인 클리어가 더 어울릴 수 있습니다.

## 기존 항목 변경 표

| 기존 항목 | 문제점 | 변경 방향 | 우선순위 |
|---|---|---|---|
| `BOARD_WIDTH` | 사각 격자 너비 의미였습니다. | `BOARD_COLS`로 대체했습니다. | 완료 |
| `BOARD_HEIGHT` | 사각 격자 높이 의미였습니다. | `BOARD_ROWS`로 대체했습니다. | 완료 |
| `TILE_SIZE` | 정사각형 셀 한 변 기준이었습니다. | `TRI_SIDE`, `TRI_WIDTH`, `TRI_STEP_Y`로 분리했습니다. | 완료 |
| `CANVAS_WIDTH` | 사각 셀 개수 합산이었습니다. | `BOARD_PIXEL_WIDTH` 기반으로 계산합니다. | 완료 |
| `CANVAS_HEIGHT` | 사각 셀 개수 합산이었습니다. | `BOARD_PIXEL_HEIGHT` 기반으로 계산합니다. | 완료 |
| `getCellDirection` | 사각 격자 위에서 방향만 붙였습니다. | `getCellOrientation(row, col)`로 대체했습니다. | 완료 |
| `drawTriangle` | 사각 셀 좌상단 좌표에 의존했습니다. | `drawTriCell()`과 `getTriangleVertices()`로 대체했습니다. | 완료 |
| `renderBoard` | 숫자 2차원 배열 렌더링이었습니다. | `renderTriGrid()`로 대체했습니다. | 완료 |
| `renderPiece` | 사각 offset 기반이었습니다. | `getAbsoluteTriCells()` 기반 렌더링으로 변경했습니다. | 완료 |
| `PIECE_DEFINITIONS` | `{ x, y, dir }` 사각 offset이었습니다. | `{ dr, dc, orientation }` rotation table로 변경했습니다. | 완료 |
| `spawnPiece` | 사각 보드 중앙 기준이었습니다. | `BOARD_COLS`와 TriCell placement 기준으로 변경했습니다. | 완료 |
| `canMove` | `dx`, `dy` 사각 이동에 묶였습니다. | `tryMovePieceTri()`와 `canPlaceTriCells()`로 대체했습니다. | 완료 |
| `canPlace` | 숫자 board 칸 검사였습니다. | `TriCell` 유효성/점유 검사로 변경했습니다. | 완료 |
| `tryMovePiece` | 좌우/아래 사각 이동이었습니다. | `MOVE_VECTORS` 기반 삼각 이동으로 변경했습니다. | 완료 |
| `tryRotatePiece` | 사각 회전 후보에 가까웠습니다. | MVP rotation table 검증으로 변경했습니다. | 완료 |
| `lockPiece` | 숫자 `1`/`2` 저장이었습니다. | `lockTriPiece()`가 `occupied`, `lockedColor`, `pieceId`를 저장합니다. | 완료 |
| `clearFullRows` | 사각 행 클리어였습니다. | MVP row clear는 유지하되 TriCell row 기준으로 변경했습니다. | 완료 |
| `stepDown` | `y + 1` 또는 지그재그 중력이었습니다. | `row + 2, col` 직선 중력으로 변경했습니다. | 완료 |
| `handleInput` | `x - 1`, `x + 1`, `y + 1` 기준이었습니다. | 좌우 `dc ± 2`, 하강 `dr + 2` 기준으로 변경했습니다. | 완료 |

## 앞으로 구현할 사항

### Phase 1: 현재 MVP 안정화

- [x] `left/right` 회전 격자 적용.
- [x] 직선 중력 적용.
- [x] 브라우저 로컬 실행 검증.
- [x] self-test 통과 확인.
- [ ] 실제 플레이 중 여러 조각이 쌓였을 때 row clear가 체감상 자연스러운지 추가 플레이테스트합니다.
- [ ] 작은 화면에서 캔버스와 HUD 배치가 겹치지 않는지 확인합니다.

### Phase 2: Tri-ris 고유성 강화

- [ ] 삼각형 6개가 정육각형처럼 모이는 패턴을 디버그 오버레이로 확인합니다.
- [ ] hex pattern clear 후보를 별도 순수 함수로 실험합니다.
- [ ] 3방향 라인 clear 후보를 별도 순수 함수로 실험합니다.
- [ ] 기존 수평 row clear와 hex clear 중 어느 쪽이 더 재미있는지 비교합니다.

### Phase 3: 회전 개선

- [x] MVP table 기반 회전 적용.
- [ ] 60도 회전 좌표계를 연구합니다.
- [ ] pivot 정의를 조각마다 명시합니다.
- [ ] 벽 근처 회전 실패와 간단한 보정 규칙을 설계합니다.
- [ ] 회전 후 `orientation` parity가 깨지지 않는지 테스트를 추가합니다.

### Phase 4: 파일 분리

현재는 `src/main.js` 중심으로 유지합니다. 기능 추가가 이어지면 다음처럼 분리합니다.

- `src/config.js`: 보드 크기, 삼각형 크기, 색상, 속도 상수입니다.
- `src/triGrid.js`: 좌표 변환, 꼭짓점 계산, 이웃 계산입니다.
- `src/pieces.js`: 조각 정의와 spawn 규칙입니다.
- `src/board.js`: 보드 생성, 점유 검사, 고정, 클리어입니다.
- `src/rendering.js`: Phaser Graphics 렌더링입니다.
- `src/input.js`: 키보드와 모바일 입력 매핑입니다.
- `src/gameState.js`: 점수, 라인, 상태 전환입니다.
- `src/main.js`: Phaser Scene 연결과 루프만 담당합니다.

## Tri-ris 고유성 방향

Tri-ris의 재미는 사각형 기준 가로/세로 사고가 아니라 기울어진 격자 사고에서 나와야 합니다.

- 삼각형 6개가 정육각형을 이루는 시각적 만족감을 살립니다.
- 조각이 대각선 변을 따라 맞물리는 느낌을 강화합니다.
- 장기적으로 3방향 라인 또는 육각형 패턴 클리어를 실험합니다.
- 60도 회전으로 기존 테트리스와 다른 공간감을 만듭니다.
- 배치 판단은 단순 가로줄 채우기보다 더 퍼즐적으로 확장합니다.

## 최종 요약

현재 구조의 핵심 문제는 사각 배열에 삼각형을 그리는 방식이 Tri-ris의 실제 좌표계가 아니라는 점이었습니다.

현재 `plan.md`의 핵심 방향은 `left/right` 회전 삼각 격자, `TriCell` 보드, 꼭짓점 기반 렌더링, `row + 2, col` 직선 중력, table 기반 MVP 회전을 유지하는 것입니다.

다음 구현 1순위는 실제 플레이테스트를 통해 row clear와 조각 누적의 체감 문제를 확인하는 것입니다.

이후 구현 2순위는 Tri-ris 고유성을 강화하기 위해 hex pattern clear 또는 3방향 라인 clear를 순수 함수로 실험하는 것입니다.
