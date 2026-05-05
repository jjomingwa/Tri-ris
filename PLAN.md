# PLAN.md

## 개발 계획

이 문서는 삼각형 테트리스 아이디어를 실제로 플레이 가능한 프로토타입으로 만드는 구체적 개발 계획이다.

원칙은 단순하다.

한 단계에서 한 기능만 완성하고, 실행해서 검증한 뒤 다음 단계로 넘어간다.

## 현재 목표

1차 playable prototype의 목표:

- Phaser Canvas 표시.
- `up` / `down` 삼각형 렌더링.
- 보드 배열 렌더링.
- 현재 블록 렌더링.
- 좌우 이동과 아래 이동.
- 자동 낙하.
- 배열 기반 충돌 판정.
- 블록 고정.
- 가로줄 클리어.
- 점수 표시.
- 게임오버.
- 재시작.

디자인, GSAP 연출, 회전, 사운드, 모바일 조작은 기본 루프가 동작한 뒤 추가한다.

## 초기 파일 구조

처음에는 다음 구조로 시작한다.

```txt
index.html
src/main.js
AGENTS.md
DESIGN.md
PLAN.md
```

코드가 커지면 다음 구조로 분리한다.

```txt
src/
  main.js
  scenes/
    BootScene.js
    GameScene.js
    UIScene.js
  core/
    board.js
    pieces.js
    collision.js
    scoring.js
  render/
    drawTriangle.js
    effects.js
  ui/
    hud.js
    menu.js
styles/
  input.css
  output.css
assets/
  images/
  sounds/
```

초기에는 파일을 먼저 나누지 않는다. 기능이 커진 뒤 분리한다.

## Step 1. 프로젝트 초기화

목표:

- `index.html` 생성.
- Phaser 3 CDN 연결.
- Tailwind CDN 연결.
- GSAP CDN 연결.
- `src/main.js` 연결.
- 검은색 Phaser 화면에 `Triangle Tetris Prototype` 텍스트 표시.

완료 기준:

- 브라우저에 Phaser Canvas가 보인다.
- 중앙 텍스트가 보인다.
- 콘솔 오류가 없다.
- 아직 게임 로직은 없다.

코드 스니펫:

```html
<script src="https://cdn.jsdelivr.net/npm/phaser@3/dist/phaser.min.js"></script>
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>
<script type="module" src="./src/main.js"></script>
```

요청 프롬프트:

```txt
Phaser 3 + JavaScript + Tailwind CSS + GSAP 조합으로 삼각형 테트리스 프로젝트의 최소 실행 구조를 만들어줘.

조건:
- index.html과 src/main.js 기준으로 작성
- Phaser 게임 화면이 표시되어야 함
- Tailwind는 CDN으로 연결
- GSAP도 CDN으로 연결
- 아직 게임 로직은 넣지 말 것
- 화면 중앙에 Triangle Tetris Prototype 텍스트만 표시
- 실행 방법도 알려줘
```

## Step 2. 삼각형 그리기

목표:

- `drawTriangle` 함수를 만든다.
- `up`과 `down` 방향을 모두 지원한다.
- 화면에 테스트용 삼각형 2개만 그린다.

완료 기준:

- 위쪽 삼각형 하나가 보인다.
- 아래쪽 삼각형 하나가 보인다.
- 아직 보드 배열은 없다.

코드 스니펫:

```js
function drawTriangle(graphics, x, y, size, direction, color) {
  graphics.fillStyle(color, 1);
  graphics.beginPath();

  if (direction === "up") {
    graphics.moveTo(x + size / 2, y);
    graphics.lineTo(x, y + size);
    graphics.lineTo(x + size, y + size);
  } else {
    graphics.moveTo(x, y);
    graphics.lineTo(x + size, y);
    graphics.lineTo(x + size / 2, y + size);
  }

  graphics.closePath();
  graphics.fillPath();
}
```

요청 프롬프트:

```txt
현재 프로젝트에 Phaser Graphics 기반 drawTriangle 함수를 추가해줘.

조건:
- 위쪽 삼각형 up, 아래쪽 삼각형 down을 모두 지원
- 색상 인자를 받을 것
- 기존 코드는 갈아엎지 말 것
- 화면에 테스트용 삼각형 2개만 그릴 것
- 아직 보드 배열은 만들지 말 것
```

## Step 3. 보드 배열과 보드 렌더링

목표:

- `BOARD_WIDTH`, `BOARD_HEIGHT`, `TILE_SIZE` 상수를 만든다.
- 2차원 `board` 배열을 만든다.
- 보드 값을 읽어 삼각형 격자를 그린다.

완료 기준:

- 보드 전체에 삼각형 격자가 보인다.
- 빈 칸과 채워진 칸이 구분된다.
- 아직 블록 이동은 없다.

코드 스니펫:

```js
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const TILE_SIZE = 28;
const BOARD_OFFSET_X = 160;
const BOARD_OFFSET_Y = 40;

function createEmptyBoard() {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => 0)
  );
}

function getCellDirection(x, y) {
  return (x + y) % 2 === 0 ? "up" : "down";
}

function renderBoard(graphics, board) {
  graphics.clear();

  board.forEach((row, y) => {
    row.forEach((value, x) => {
      const px = BOARD_OFFSET_X + x * TILE_SIZE;
      const py = BOARD_OFFSET_Y + y * TILE_SIZE;
      const dir = value === 1 ? "up" : value === 2 ? "down" : getCellDirection(x, y);
      const color = value === 0 ? 0x111827 : 0x5eead4;

      drawTriangle(graphics, px, py, TILE_SIZE, dir, color);
    });
  });
}
```

요청 프롬프트:

```txt
삼각형 테트리스용 board 배열과 보드 렌더링 함수를 추가해줘.

조건:
- BOARD_WIDTH, BOARD_HEIGHT, TILE_SIZE를 상수로 둘 것
- 0은 빈 칸, 1은 up 삼각형, 2는 down 삼각형으로 처리
- board 값을 읽어서 화면에 삼각형 격자를 그릴 것
- 아직 블록 이동은 구현하지 말 것
```

## Step 4. 현재 블록 구현

목표:

- `currentPiece` 객체를 만든다.
- `currentPiece.tiles`를 보드 위에 렌더링한다.
- 아직 board에 고정하지 않는다.

완료 기준:

- 현재 조작 중인 블록이 보인다.
- board 배열 값은 변하지 않는다.
- 아직 키보드 입력은 없다.

코드 스니펫:

```js
const currentPiece = {
  x: 4,
  y: 0,
  tiles: [
    { x: 0, y: 0, dir: "up", color: 0x5eead4 },
    { x: 1, y: 0, dir: "down", color: 0x5eead4 },
    { x: 0, y: 1, dir: "down", color: 0x5eead4 }
  ]
};

function renderPiece(graphics, piece) {
  piece.tiles.forEach((tile) => {
    const px = BOARD_OFFSET_X + (piece.x + tile.x) * TILE_SIZE;
    const py = BOARD_OFFSET_Y + (piece.y + tile.y) * TILE_SIZE;

    drawTriangle(graphics, px, py, TILE_SIZE, tile.dir, tile.color);
  });
}
```

요청 프롬프트:

```txt
currentPiece 구조를 추가하고, 현재 조작 중인 삼각형 블록을 보드 위에 렌더링해줘.

조건:
- piece는 x, y, tiles를 가진 객체로 만들 것
- tiles는 상대좌표 x, y, dir, color를 가질 것
- board에 고정하지 말고 화면에만 표시할 것
- 아직 키보드 입력은 넣지 말 것
```

## Step 5. 입력 처리

목표:

- 왼쪽 방향키: `x - 1`
- 오른쪽 방향키: `x + 1`
- 아래 방향키: `y + 1`
- `canMove` 함수로 보드 밖 이동을 막는다.

완료 기준:

- 키보드 입력으로 블록이 움직인다.
- 블록이 보드 밖으로 나가지 않는다.
- 고정된 타일과 겹치지 않는다.
- 아직 자동 낙하와 고정은 없다.

코드 스니펫:

```js
function canMove(piece, dx, dy, board) {
  return piece.tiles.every((tile) => {
    const x = piece.x + tile.x + dx;
    const y = piece.y + tile.y + dy;

    if (x < 0 || x >= BOARD_WIDTH) return false;
    if (y >= BOARD_HEIGHT) return false;
    if (y >= 0 && board[y][x] !== 0) return false;

    return true;
  });
}

function tryMovePiece(piece, dx, dy, board) {
  if (!canMove(piece, dx, dy, board)) return false;

  piece.x += dx;
  piece.y += dy;
  return true;
}
```

요청 프롬프트:

```txt
현재 블록의 좌우 이동과 아래 이동을 구현해줘.

조건:
- 왼쪽 방향키: x - 1
- 오른쪽 방향키: x + 1
- 아래 방향키: y + 1
- canMove 함수를 만들어 보드 밖으로 나가지 않게 할 것
- 아직 자동 낙하와 블록 고정은 구현하지 말 것
```

## Step 6. 자동 낙하

목표:

- `DROP_INTERVAL` 상수를 둔다.
- Phaser `update(time, delta)`에서 낙하 시간을 누적한다.
- 이동 가능할 때만 아래로 이동한다.

완료 기준:

- 블록이 일정 시간마다 아래로 내려간다.
- 낙하 속도를 상수로 조절할 수 있다.
- 아래로 갈 수 없으면 멈춘다.
- 아직 블록 고정은 없다.

코드 스니펫:

```js
const DROP_INTERVAL = 800;
let dropTimer = 0;

function update(time, delta) {
  dropTimer += delta;

  if (dropTimer >= DROP_INTERVAL) {
    tryMovePiece(currentPiece, 0, 1, board);
    dropTimer = 0;
    render();
  }
}
```

요청 프롬프트:

```txt
currentPiece가 일정 시간마다 아래로 내려가도록 자동 낙하를 구현해줘.

조건:
- DROP_INTERVAL 상수를 둘 것
- Phaser update(time, delta)를 활용할 것
- 아래로 이동할 수 있을 때만 y를 증가시킬 것
- 아직 블록 고정은 구현하지 말 것
```

## Step 7. 충돌과 블록 고정

목표:

- 더 내려갈 수 없을 때 현재 블록을 board에 기록한다.
- 새 블록을 생성한다.
- 새 블록 생성 위치에서 충돌하면 게임오버로 처리한다.

완료 기준:

- 바닥에 닿은 블록이 보드에 남는다.
- 다음 블록이 생성된다.
- 스폰 위치가 막혀 있으면 게임오버가 된다.
- 아직 라인 클리어는 없다.

코드 스니펫:

```js
function lockPiece(piece, board) {
  piece.tiles.forEach((tile) => {
    const x = piece.x + tile.x;
    const y = piece.y + tile.y;

    if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
      board[y][x] = tile.dir === "up" ? 1 : 2;
    }
  });
}

function spawnPiece() {
  return {
    x: Math.floor(BOARD_WIDTH / 2) - 1,
    y: 0,
    tiles: [
      { x: 0, y: 0, dir: "up", color: 0x5eead4 },
      { x: 1, y: 0, dir: "down", color: 0x5eead4 },
      { x: 0, y: 1, dir: "down", color: 0x5eead4 }
    ]
  };
}
```

요청 프롬프트:

```txt
currentPiece가 더 이상 아래로 내려갈 수 없을 때 board에 고정되도록 구현해줘.

조건:
- lockPiece 함수를 만들 것
- 고정 후 새 piece를 생성할 것
- 새 piece 생성 위치에서 충돌하면 게임오버 상태로 처리할 것
- 아직 라인 클리어는 구현하지 말 것
```

## Step 8. 라인 클리어와 점수

목표:

- `clearFullRows` 함수를 만든다.
- 모든 값이 `0`이 아닌 행을 제거한다.
- 제거된 행 수만큼 새 빈 행을 위에 추가한다.
- 점수와 라인 수를 증가시킨다.

완료 기준:

- 한 줄이 가득 차면 사라진다.
- 위의 행들이 아래로 내려온다.
- 점수가 증가한다.
- 아직 GSAP 연출은 없다.

코드 스니펫:

```js
let score = 0;
let lines = 0;

function clearFullRows(board) {
  let cleared = 0;

  for (let y = BOARD_HEIGHT - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== 0)) {
      board.splice(y, 1);
      board.unshift(Array.from({ length: BOARD_WIDTH }, () => 0));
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
```

요청 프롬프트:

```txt
한 행이 모두 채워졌을 때 라인 클리어가 되도록 구현해줘.

조건:
- clearFullRows 함수를 만들 것
- 한 행의 모든 값이 0이 아니면 제거
- 제거된 행 수만큼 점수 증가
- 위의 행들이 아래로 내려오게 할 것
- GSAP 연출은 아직 넣지 말 것
```

## Step 9. 게임오버와 재시작

목표:

- `isGameOver` 상태를 추가한다.
- 게임오버 중 입력과 자동 낙하를 멈춘다.
- 재시작 버튼으로 전체 상태를 초기화한다.

완료 기준:

- 새 블록 생성 위치가 막히면 게임오버가 된다.
- 게임오버 UI가 표시된다.
- 재시작할 수 있다.
- 점수와 라인 수가 초기화된다.

코드 스니펫:

```js
let isGameOver = false;

function resetGame() {
  board = createEmptyBoard();
  currentPiece = spawnPiece();
  score = 0;
  lines = 0;
  dropTimer = 0;
  isGameOver = false;
  render();
}
```

요청 프롬프트:

```txt
점수, 게임오버, 재시작을 구현해줘.

조건:
- score와 lines를 DOM HUD에 표시
- 새 piece 생성 위치에서 충돌하면 game over
- game over 중에는 이동과 자동 낙하 중지
- restart 버튼으로 board, score, lines, currentPiece 초기화
- GSAP 연출은 아직 넣지 말 것
```

## Step 10. GSAP 라인 클리어 연출

목표:

- 라인 클리어 후 짧은 피드백을 준다.
- 게임 로직은 바꾸지 않는다.

완료 기준:

- `clearFullRows` 이후에만 연출이 실행된다.
- 효과가 짧고 과하지 않다.
- 브라우저 성능에 부담이 없다.

코드 스니펫:

```js
function playLineClearEffect(target) {
  gsap.fromTo(
    target,
    { filter: "brightness(1.4)" },
    { filter: "brightness(1)", duration: 0.18, ease: "power1.out" }
  );
}
```

요청 프롬프트:

```txt
라인 클리어 시 GSAP를 이용한 간단한 화면 흔들림 또는 플래시 효과를 추가해줘.

조건:
- 게임 로직은 변경하지 말 것
- clearFullRows 이후에만 연출 호출
- 과한 효과는 넣지 말 것
- 브라우저 성능에 부담 없는 방식으로 구현
```

## Step 11. 회전

목표:

- 이동, 자동 낙하, 고정, 라인 클리어, 게임오버, 재시작이 끝난 뒤 회전을 추가한다.
- 좌표 변환이 아니라 미리 정의된 회전 상태 배열을 사용한다.

완료 기준:

- 위쪽 방향키 또는 스페이스바로 회전한다.
- 회전 후 충돌하면 회전하지 않는다.
- 기존 이동과 고정 로직이 깨지지 않는다.

코드 스니펫:

```js
const PIECE_DEFINITIONS = [
  {
    color: 0x5eead4,
    rotations: [
      [
        { x: 0, y: 0, dir: "up" },
        { x: 1, y: 0, dir: "down" }
      ],
      [
        { x: 0, y: 0, dir: "down" },
        { x: 0, y: 1, dir: "up" }
      ]
    ]
  }
];
```

요청 프롬프트:

```txt
currentPiece 회전을 추가해줘.

조건:
- 좌표 변환 계산이 아니라 미리 정의된 rotations 배열을 사용할 것
- 위쪽 방향키 또는 스페이스바로 회전
- 회전 후 보드 밖이거나 고정 타일과 겹치면 회전하지 말 것
- 기존 이동, 자동 낙하, 고정, 라인 클리어 로직은 유지할 것
```

## 사전 프롬프팅 기본문

개발 요청 전에 다음 내용을 붙여 사용할 수 있다.

```txt
너는 Phaser 3, JavaScript, Tailwind CSS, GSAP를 사용하는 웹 게임 개발 보조자다.
이 프로젝트는 삼각형 기반 테트리스 게임이다.

핵심 원칙:
1. 게임 판정은 Phaser 물리엔진이 아니라 2차원 배열 기반으로 구현한다.
2. Phaser는 렌더링, 씬 관리, 입력 처리에 사용한다.
3. Tailwind CSS는 게임 외부 UI, 메뉴, HUD, 버튼, 설정창에 사용한다.
4. GSAP는 화면 전환, 버튼 애니메이션, 라인 클리어 효과 등 연출에 사용한다.
5. 한 번에 한 기능만 구현한다.
6. 기존 코드를 불필요하게 갈아엎지 않는다.
7. 모든 변경은 실행 가능한 상태여야 한다.
8. 변경 후 어떤 파일을 수정했는지와 이유를 간단히 설명한다.
9. 삼각형 타일은 반드시 방향 정보(up/down)를 가진다.
10. 블록은 삼각형 타일들의 상대 좌표 배열로 표현한다.
11. 초기 버전에서는 단순 가로줄 클리어 규칙을 사용한다.
12. 회전은 처음부터 복잡한 좌표 변환으로 구현하지 말고, 가능하면 회전 상태 배열을 미리 정의하는 방식으로 구현한다.

코드 스타일:
- 가독성을 우선한다.
- 함수 이름은 역할이 드러나게 작성한다.
- 매직 넘버는 상수로 분리한다.
- 보드 크기, 타일 크기, 낙하 속도는 상수로 관리한다.
- 테스트하기 쉬운 작은 함수로 분리한다.

응답 형식:
1. 변경 요약
2. 수정 파일 목록
3. 실행/검증 방법
4. 다음 단계 제안
```

## 디버깅 요청 템플릿

```txt
현재 Phaser 삼각형 테트리스에서 [문제 요약].

기대 동작:
- [기대한 결과]

실제 동작:
- [실제 결과]

콘솔 오류:
- [오류 전체 또는 없음]

관련 코드:
- [파일명과 함수명]

원인을 찾고, 최소 수정으로 해결해줘.
```

## 실행과 검증

정적 CDN 프로토타입은 `index.html`을 브라우저에서 열어 확인할 수 있다.

ES module 경로나 로컬 파일 제한 문제가 있으면 간단한 로컬 서버를 사용한다.

```powershell
python -m http.server 5173
```

또는:

```powershell
npx serve .
```

확인 항목:

- 페이지가 열린다.
- Canvas가 보인다.
- 콘솔 오류가 없다.
- 키보드 입력이 동작한다.
- 이전 단계 기능이 깨지지 않았다.

## 마일스톤

### Prototype 0

- Phaser Canvas 표시.
- 테스트 삼각형 렌더링.

### Prototype 1

- 보드 배열.
- 현재 블록.
- 수동 이동.

### Prototype 2

- 자동 낙하.
- 충돌 판정.
- 블록 고정.
- 새 블록 생성.

### Prototype 3

- 라인 클리어.
- 점수.
- 게임오버.
- 재시작.

### Prototype 4

- Tailwind 시작 화면과 HUD.
- GSAP 전환과 라인 클리어 피드백.

### Prototype 5

- 회전.
- 다음 블록.
- 모바일 조작.
- 사운드 폴리시.
