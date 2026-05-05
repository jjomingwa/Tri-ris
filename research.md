# research.md

## 문서 역할

이 문서는 실제 코드 베이스를 읽고 확인한 Tri-ris 좌표계 연구 상황을 기록합니다.

`PLAN.md`는 앞으로의 구현 계획과 체크리스트를 관리하고, 이 문서는 그 계획의 근거가 되는 현재 분석을 보관합니다.

## 읽은 파일

실제로 확인한 파일은 다음과 같습니다.

- `index.html`
- `src/main.js`
- `PLAN.md`
- `AGENTS.md`
- `DESIGN.md`
- `GoalGuide.md`
- `history.md`

프로젝트 루트와 `src/`에서 확인된 `.md`, `.js`, `.html`, `.css` 대상 파일은 위 목록과 같습니다. 별도 `.css` 파일은 존재하지 않습니다.

## 실제 코드 분석

### HTML / DOM 구조

`index.html`은 Phaser, Tailwind CSS, GSAP를 CDN으로 불러옵니다. Canvas는 `#gameContainer`에 Phaser가 삽입하고, HUD와 시작 / 게임오버 UI는 Canvas 밖 DOM으로 구성되어 있습니다.

이 구조는 유지할 수 있습니다. 문제는 DOM 구조가 아니라 `src/main.js`의 게임 좌표계입니다.

### 현재 보드 구조

`src/main.js`는 다음 상수를 기준으로 보드를 만듭니다.

```js
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const TILE_SIZE = 28;
```

`createEmptyBoard()`는 `BOARD_HEIGHT x BOARD_WIDTH` 크기의 2차원 숫자 배열을 만듭니다.

```js
function createEmptyBoard() {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => 0)
  );
}
```

따라서 현재 논리 보드는 실제 삼각 격자가 아니라 사각 배열입니다.

### 현재 렌더링 좌표

`renderBoard()`와 `renderPiece()`는 화면 좌표를 다음 방식으로 계산합니다.

```js
const px = BOARD_OFFSET_X + x * TILE_SIZE;
const py = BOARD_OFFSET_Y + y * TILE_SIZE;
```

현재 삼각형은 사각 셀의 좌상단 좌표 안에서 그려집니다. 이 방식은 삼각형 모양을 보여줄 수는 있지만, 삼각형들이 정삼각형 타일링처럼 60도 방향으로 맞물리는 구조는 만들지 못합니다.

### 현재 방향 결정 방식

현재 빈 칸 방향은 다음 함수로 결정됩니다.

```js
function getCellDirection(x, y) {
  return (x + y) % 2 === 0 ? "up" : "down";
}
```

이 함수는 사각 배열의 `x`, `y` parity로 `up` / `down`만 결정합니다. 삼각형의 이웃 관계나 실제 꼭짓점 공유 관계는 정의하지 않습니다.

### 현재 조각 구조

현재 `PIECE_DEFINITIONS`는 사각 좌표 offset 기반입니다.

```js
{ x: 0, y: 0, dir: "up" }
```

`spawnPiece()`는 `piece.x`, `piece.y`를 만들고, `renderPiece()`는 `piece.x + tile.x`, `piece.y + tile.y`로 실제 칸을 구합니다.

이 구조는 삼각형 하나를 논리 단위로 다루는 것처럼 보이지만, 실제로는 사각 좌표에 삼각형 방향만 붙인 구조입니다.

### 현재 충돌과 클리어 구조

`canMove(piece, dx, dy, boardState)`는 사각 좌표의 `dx`, `dy` 이동만 검사합니다.

`lockPiece()`는 `board[y][x] = 1 또는 2`로 기록합니다.

`clearFullRows()`는 `board[y].every((cell) => cell !== 0)` 기준으로 사각 배열의 가로 행을 지웁니다.

이 로직은 기존 테트리스와 같은 사각 행 기반입니다. 삼각 격자의 세 변 기준 이웃, 3방향 라인, 육각형 패턴은 표현할 수 없습니다.

## 핵심 문제

현재 프로토타입의 본질적인 문제는 삼각형을 예쁘게 그리지 못하는 것이 아닙니다.

문제는 게임 공간 자체가 사각 좌표계라는 점입니다.

- 보드는 `BOARD_WIDTH x BOARD_HEIGHT` 사각 배열입니다.
- 화면 좌표는 `x * TILE_SIZE`, `y * TILE_SIZE`입니다.
- 방향은 `getCellDirection(x, y)`로 뒤늦게 붙습니다.
- 이동은 `dx`, `dy`입니다.
- 충돌은 사각 배열의 벽 / 바닥 / 행 기준입니다.
- 회전은 사각 offset table 교체입니다.
- 클리어는 사각 행 기준입니다.

따라서 현재 구조는 Tri-ris라기보다 “삼각형 모양 타일을 쓰는 테트리스”입니다.

## 목표 연구 결론

MVP에는 `row / col + orientation` 방식을 사용합니다.

선택 이유는 다음과 같습니다.

- 현재 코드의 2차원 배열 구조에서 안전하게 이전할 수 있습니다.
- `TriCell` 단위로 보드 상태를 관리하기 쉽습니다.
- 꼭짓점 계산만 바꾸면 연속적인 정삼각형 타일링을 만들 수 있습니다.
- axial-like 전용 좌표계보다 초기 구현과 디버깅이 쉽습니다.
- 나중에 3방향 라인, 육각형 패턴, 60도 회전 수학으로 확장할 수 있습니다.

핵심은 `col * TILE_SIZE`를 제거하고, 다음 좌표계를 쓰는 것입니다.

```js
const TRI_SIDE = 30;
const TRI_HEIGHT = TRI_SIDE * Math.sqrt(3) / 2;

const x = BOARD_OFFSET_X + col * (TRI_SIDE / 2);
const y = BOARD_OFFSET_Y + row * TRI_HEIGHT;
```

이 방식에서는 인접한 삼각형이 사각 칸 안에 갇히지 않고 서로 변을 공유합니다. 여러 삼각형이 모이면 정육각형 패턴도 자연스럽게 보일 수 있습니다.

## MVP 단순화 판단

이번 리팩터링의 1순위는 좌표계와 렌더링, 충돌의 기준을 실제 삼각 격자로 바꾸는 것입니다.

초기 MVP에서는 다음을 단순화했습니다.

- 보드 형태는 세로로 긴 직사각형 영역 안의 삼각 격자로 둡니다.
- 클리어 규칙은 우선 수평 `row` 클리어를 사용합니다.
- 회전은 60도 회전 수학이 아니라 미리 정의된 rotation table을 사용합니다.
- 자동 낙하는 처음에는 삼각 격자 대각 방향을 번갈아 사용해 평균적으로 아래로 내려가게 했습니다.

장기적으로는 다음을 확장합니다.

- 3방향 라인 클리어.
- 삼각형 6개가 정육각형을 이루는 패턴 클리어.
- pivot 기반 60도 회전 수학.
- orientation-preserving 이동 벡터와 벽 킥.

## 2026-05-05 추가 문제 분석: 격자 방향과 지그재그 중력

### 실제 코드 분석입니다

현재 `src/main.js`의 삼각 격자 좌표계는 다음 방식입니다.

```js
const TRI_SIDE = 30;
const TRI_HEIGHT = TRI_SIDE * Math.sqrt(3) / 2;

function triCellToWorld(row, col) {
  return {
    x: BOARD_OFFSET_X + col * (TRI_SIDE / 2),
    y: BOARD_OFFSET_Y + row * TRI_HEIGHT
  };
}

function getCellOrientation(row, col) {
  return (row + col) % 2 === 0 ? "up" : "down";
}
```

이 구조는 이전 사각 셀 렌더링보다는 개선되었지만, 현재 보드의 기본 방향은 여전히 “수평 행에 `up/down` 삼각형을 번갈아 놓는 구조”입니다.

즉, 삼각형의 밑변 또는 윗변이 수평이고, 대각선 연결은 좌우 방향으로 퍼집니다. 이 격자에서 한 칸 아래로 이동하는 후보는 다음처럼 해석됩니다.

- `row + 1, col`: 화면상으로는 수직 아래에 가깝지만, `(row + col)` parity가 바뀌므로 `orientation`이 뒤집힙니다.
- `row + 1, col - 1` 또는 `row + 1, col + 1`: `orientation`은 보존되지만, 화면상으로는 대각선 아래 이동입니다.
- `row + 2, col`: `orientation`은 보존되고 화면상 수직 이동이지만, 중간 row를 건너뛰는 2-row 이동입니다.

현재 구현은 모양 보존을 우선해 다음처럼 중력을 처리합니다.

```js
function getGravityVector(piece) {
  return piece.row % 2 === 0 ? MOVE_VECTORS.downRight : MOVE_VECTORS.downLeft;
}
```

따라서 조각은 자연스럽게 일직선 아래로 떨어지지 않고, `downRight`와 `downLeft`를 번갈아 타는 지그재그 경로를 갖게 됩니다.

### 문제의 본질입니다

이 문제는 단순히 `getGravityVector()`를 바꾸면 해결되는 문제가 아닙니다.

현재 격자 방향에서는 다음 두 조건을 동시에 만족하기 어렵습니다.

1. 조각의 각 삼각형 orientation을 보존하면서 이동합니다.
2. 플레이어가 기대하는 “아래로 곧게 떨어지는 중력”을 한 입력 단위로 표현합니다.

`row + 1, col`을 중력으로 쓰면 조각이 수직으로 내려가는 것처럼 보일 수 있지만, 모든 셀의 `orientation`이 뒤집혀 조각 모양이 변형됩니다. 반대로 `row + 1, col ± 1`을 쓰면 조각 모양은 보존되지만, 사용자가 지적한 것처럼 지그재그로 내려올 수밖에 없습니다.

따라서 현재 격자는 낙하형 퍼즐의 중력 방향에 대해 90도 돌아간 구조로 볼 수 있습니다. 삼각 타일링 자체는 존재하지만, 보드의 “긴 축”과 “orientation-preserving translation axis”가 맞지 않습니다.

### 수정 방향입니다

다음 구현에서는 격자 방향을 다시 잡아야 합니다.

MVP에 적합한 후보는 두 가지입니다.

#### 후보 A: 현재 `up/down` 격자 유지, 중력 단위를 `row + 2, col`로 변경

장점:

- 코드 변경량이 작습니다.
- 조각 orientation을 보존하면서 화면상 수직 낙하가 가능합니다.
- 현재 `TriCell` 구조와 `getTriangleVertices()`를 대부분 유지할 수 있습니다.

단점:

- 한 번의 낙하가 두 row를 건너뛰는 구조입니다.
- 중간 row에 있는 셀과의 충돌 / 통과 규칙을 별도로 정의해야 합니다.
- 삼각 격자의 촘촘한 셀 단위 조작감이 약해질 수 있습니다.

#### 후보 B: 격자 자체를 90도 회전해 `left/right` 삼각형 구조로 변경

장점:

- 세로 낙하형 게임에 더 자연스럽습니다.
- 화면의 아래 방향과 보드의 주요 translation axis를 맞출 수 있습니다.
- 조각이 지그재그로 흔들리지 않고, 시각적으로 직선 낙하할 수 있습니다.

단점:

- `orientation`을 `up/down`에서 `left/right` 또는 `pointLeft/pointRight`로 바꾸어야 합니다.
- `getTriangleVertices()`, `getTriNeighbors()`, 조각 rotation table을 다시 설계해야 합니다.
- 기존 문서의 `up/down` 용어와 충돌하므로 용어 정리가 필요합니다.

회전된 격자의 기본 좌표 예시는 다음과 같습니다.

```js
const TRI_SIDE = 30;
const TRI_WIDTH = TRI_SIDE * Math.sqrt(3) / 2;
const TRI_STEP_Y = TRI_SIDE / 2;

function triCellToWorld(row, col) {
  return {
    x: BOARD_OFFSET_X + col * TRI_WIDTH,
    y: BOARD_OFFSET_Y + row * TRI_STEP_Y
  };
}

function getCellOrientation(row, col) {
  return (row + col) % 2 === 0 ? "right" : "left";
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
```

이 방향에서는 수직 축이 더 자연스럽게 보드의 긴 방향과 맞습니다. 다만 orientation을 보존하는 translation 단위는 여전히 신중히 정의해야 하며, `row + 2, col` 또는 별도 lattice coordinate를 사용할 가능성이 큽니다.

### 현재 결론입니다

현재 구현의 지그재그 낙하는 버그라기보다 좌표계 선택의 결과입니다.

하지만 낙하형 Tri-ris MVP 관점에서는 이 결과가 좋지 않습니다. 플레이어는 아래 방향 입력과 자동 낙하가 직선 하강처럼 보이기를 기대하기 때문입니다.

따라서 다음 연구 / 구현 우선순위는 다음입니다.

1. 보드의 긴 축과 중력 축을 먼저 결정합니다.
2. `orientation` 보존 translation이 화면상 수직이 되도록 좌표계를 재설계합니다.
3. 후보 A처럼 `row + 2, col`을 먼저 실험할지, 후보 B처럼 `left/right` 회전 격자로 갈지 선택합니다.
4. 선택 후 조각 정의, 충돌, row clear 기준을 다시 맞춥니다.

현재로서는 후보 B가 장기적으로 더 자연스러운 Tri-ris 구조입니다. 실제 MVP 구현도 후보 B로 전환했습니다.

## 2026-05-05 구현 반영

위 연구 내용을 기준으로 `src/main.js`에 실제 삼각 격자 좌표계를 반영했습니다.

반영된 내용은 다음입니다.

- `TILE_SIZE` 기반 사각 셀 렌더링을 제거했습니다.
- `TRI_SIDE`, `TRI_WIDTH`, `TRI_STEP_Y`를 기준으로 실제 정삼각형 꼭짓점을 계산합니다.
- `TriCell` 보드는 `row`, `col`, `orientation`, `occupied`, `lockedColor`, `pieceId`를 가집니다.
- `orientation`은 `right` / `left`를 사용합니다.
- `renderTriGrid()`는 `col * TRI_WIDTH`, `row * TRI_STEP_Y` 좌표계로 90도 회전된 연속 삼각 타일링을 그립니다.
- 조각은 `{ dr, dc, orientation }` rotation table 기반으로 바뀌었습니다.
- 이동, 회전, 고정, 클리어는 `TriCell` 절대 좌표 배열 기준으로 처리합니다.
- 자동 낙하는 `row + 2, col` 직선 하강으로 처리해 지그재그 드리프트를 제거했습니다.
- MVP 클리어 규칙은 수평 row 클리어로 유지했습니다.
- `window.__triRisDebug.runTriGridSelfTest()`로 삼각형 변 공유, 이웃, 직선 중력, 조각 배치, 이동, 회전, 고정, blocked spawn rejection, row clear를 검증할 수 있게 했습니다.

## 2026-05-05 후보 B 구현 결과

후보 B인 `left/right` 회전 격자를 MVP에 적용했습니다.

현재 핵심 상수와 좌표계는 다음입니다.

```js
const TRI_SIDE = 30;
const TRI_WIDTH = TRI_SIDE * Math.sqrt(3) / 2;
const TRI_STEP_Y = TRI_SIDE / 2;

function triCellToWorld(row, col) {
  return {
    x: BOARD_OFFSET_X + col * TRI_WIDTH,
    y: BOARD_OFFSET_Y + row * TRI_STEP_Y
  };
}

function getCellOrientation(row, col) {
  return (row + col) % 2 === 0 ? "right" : "left";
}
```

중력은 다음처럼 고정했습니다.

```js
const MOVE_VECTORS = {
  left: { dr: 0, dc: -2 },
  right: { dr: 0, dc: 2 },
  down: { dr: 2, dc: 0 }
};
```

이 선택의 의미는 다음입니다.

- `down`은 화면상 직선 하강입니다.
- `down`은 `orientation`을 보존합니다.
- 좌우 이동도 `dc ± 2`로 처리해 조각의 orientation parity를 보존합니다.
- 이전처럼 `downRight` / `downLeft`를 번갈아 타는 지그재그 중력은 제거했습니다.

남은 한계는 다음입니다.

- `row + 2` 낙하는 한 번에 두 half-row를 이동하므로 세밀한 단위 이동감은 줄어듭니다.
- 수평 row clear는 아직 후보 규칙이며, 장기적으로는 3방향 라인 또는 hex pattern clear가 더 Tri-ris답습니다.
- 회전은 아직 60도 수학이 아니라 table 기반 MVP입니다.
