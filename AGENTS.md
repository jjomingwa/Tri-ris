# AGENTS.md

## 프로젝트 개요

Tri-ris는 Phaser 3, JavaScript, Tailwind CSS, GSAP 조합으로 제작하는 웹 기반 삼각형 테트리스 프로토타입이다.

일반 사각형 테트리스가 아니라, `up`과 `down` 방향을 가진 삼각형 타일을 격자에 배치하고, 2차원 배열 기반으로 충돌, 고정, 라인 클리어를 처리하는 게임이다.

첫 목표는 화려한 완성작이 아니라 실제로 플레이 가능한 프로토타입이다. 화면에 삼각형을 그리는 것부터 시작해 보드, 현재 블록, 이동, 자동 낙하, 충돌, 고정, 라인 클리어, 점수, 게임오버, 재시작 순서로 작게 완성한다.

## 기술 역할

- HTML: 페이지 뼈대, CDN, 스크립트 로딩.
- CSS / Tailwind CSS: 시작 화면, HUD, 버튼, 설정창, 반응형 DOM UI.
- JavaScript: 보드 데이터, 블록 데이터, 충돌 판정, 이동, 고정, 점수 계산.
- Phaser 3: 게임 루프, 씬 관리, 키보드 입력, Canvas 렌더링, 게임 오브젝트 관리.
- GSAP: 화면 전환, 버튼 반응, 라인 클리어 피드백, 게임오버 연출.

## 작업 프로토콜

1. 한 번에 한 기능만 구현한다.
2. 모든 변경은 실행 가능한 상태로 끝낸다.
3. 기존 파일 구조를 불필요하게 바꾸지 않는다.
4. 좁은 기능 요청에 전체 코드를 갈아엎지 않는다.
5. Phaser 물리엔진으로 테트리스 충돌을 처리하지 않는다.
6. 게임 판정은 2차원 배열과 순수 JavaScript 함수로 처리한다.
7. Phaser는 렌더링, 씬, 입력 처리에 집중한다.
8. Tailwind는 Canvas 밖의 UI에 사용한다.
9. GSAP는 연출에만 사용하고 게임 상태 변경의 핵심 로직에 넣지 않는다.
10. 변경 후 콘솔 오류, 기존 기능 회귀, 입력 동작을 확인한다.

## 핵심 데이터 규칙

### 보드

보드는 2차원 배열로 관리한다.

```js
const board = [
  [0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 2, 0],
  [1, 1, 0, 2, 2, 0]
];
```

기본 값:

- `0`: 빈 칸
- `1`: 위쪽 삼각형
- `2`: 아래쪽 삼각형
- `3` 이상: 이후 색상 또는 블록 타입 식별자

### 삼각형 타일

모든 타일은 반드시 방향 정보를 가진다.

```js
const tile = {
  x: 0,
  y: 0,
  dir: "up",
  color: "#ffffff"
};
```

초기 구현에서는 `dir`을 기준으로 렌더링하고, 보드에 고정할 때는 `1` 또는 `2`로 저장한다.

### 블록

블록은 삼각형 타일들의 상대 좌표 배열이다.

```js
const piece = {
  x: 4,
  y: 0,
  tiles: [
    { x: 0, y: 0, dir: "up", color: "#5eead4" },
    { x: 1, y: 0, dir: "down", color: "#5eead4" },
    { x: 0, y: 1, dir: "down", color: "#5eead4" }
  ]
};
```

실제 보드 좌표는 다음처럼 계산한다.

```js
const boardX = piece.x + tile.x;
const boardY = piece.y + tile.y;
```

## 충돌 판정 원칙

충돌은 배열 기반으로만 처리한다.

- 보드 왼쪽과 오른쪽을 벗어나면 이동 불가.
- 보드 바닥 아래로 내려가면 이동 불가.
- 이미 고정된 타일이 있는 칸과 겹치면 이동 불가.
- 스폰 과정에서 필요한 경우에만 화면 위쪽의 음수 `y`를 허용할 수 있다.
- Phaser physics, Arcade Physics, Matter.js는 사용하지 않는다.

기본 형태:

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
```

## 회전 원칙

초기 버전에서는 회전을 넣지 않는다.

회전을 추가할 때도 복잡한 좌표 변환보다 각 블록의 회전 상태를 미리 정의하는 방식을 우선한다.

```js
const shapes = [
  [
    { x: 0, y: 0, dir: "up" },
    { x: 1, y: 0, dir: "down" }
  ],
  [
    { x: 0, y: 0, dir: "down" },
    { x: 0, y: 1, dir: "up" }
  ]
];
```

## 라인 클리어 원칙

초기 규칙은 단순한 가로줄 제거다.

- 한 행의 모든 값이 `0`이 아니면 해당 행을 제거한다.
- 제거된 행 위의 행들은 한 칸씩 내려온다.
- 제거된 수만큼 점수와 라인 수를 갱신한다.

다음 규칙은 이후 확장으로 미룬다.

- 특정 삼각형 패턴 제거
- 마름모 단위 제거
- 육각형 패턴 제거
- 연쇄 제거

## 권장 개발 순서

1. 프로젝트 초기화: `index.html`, `src/main.js`, Phaser 화면, Tailwind CDN, GSAP CDN.
2. `Phaser.Graphics`로 `up`과 `down` 삼각형 하나씩 그리기.
3. `board` 배열 생성과 보드 렌더링.
4. `currentPiece` 구조 추가와 현재 블록 렌더링.
5. 좌우 이동과 아래 이동.
6. `DROP_INTERVAL` 기반 자동 낙하.
7. `canMove` 충돌 판정.
8. `lockPiece`와 새 블록 생성.
9. `clearFullRows`와 점수 갱신.
10. 게임오버와 재시작.
11. Tailwind 기반 시작 화면, HUD, 게임오버 UI.
12. GSAP 기반 화면 전환과 라인 클리어 효과.
13. 미리 정의된 회전 상태 기반 회전.
14. 다음 블록, 모바일 조작, 사운드, 반응형 완성도 개선.

## 코드 스타일

- 상수는 관련 파일 상단에 모은다.
- 보드 크기, 타일 크기, 낙하 속도, 색상은 상수로 관리한다.
- 함수명은 역할이 드러나게 작성한다: `drawTriangle`, `renderBoard`, `canMove`, `lockPiece`, `clearFullRows`.
- 작은 함수로 나누되, 초기 단계에서 과도한 파일 분리는 하지 않는다.
- 삼각형 격자 특성처럼 읽는 사람이 헷갈릴 수 있는 부분에만 짧은 주석을 단다.
- 실행 불가능한 의사코드를 최종 결과로 남기지 않는다.

## 파일 구조 원칙

초기에는 작게 시작한다.

```txt
index.html
src/main.js
AGENTS.md
DESIGN.md
PLAN.md
```

기능이 커지면 다음처럼 분리한다.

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

이 구조는 권장안이다. 실제 분리는 필요가 생긴 시점에 한다.

## 검증 체크리스트

변경 후 다음을 확인한다.

- 페이지가 로드된다.
- Phaser Canvas가 표시된다.
- 콘솔 오류가 없다.
- Phaser scene의 `preload`, `create`, `update` 흐름이 예상대로 동작한다.
- CDN 로딩 오류가 없다.
- `board` 값이 예상과 일치한다.
- `currentPiece` 좌표가 정상이다.
- `canMove`가 벽, 바닥, 고정 타일 근처에서 맞게 동작한다.
- 렌더링이 `clear` 후 다시 그려진다.
- 기존 단계에서 완성한 기능이 깨지지 않았다.

## 디버깅 프로토콜

문제가 생기면 다음 순서로 본다.

1. 브라우저 콘솔 오류.
2. 파일 경로와 스크립트 로딩.
3. Phaser scene 실행 여부.
4. CDN 로딩 여부.
5. 보드 배열 크기와 값.
6. 현재 블록 좌표.
7. `canMove` 결과.
8. 렌더링 clear/redraw 타이밍.
9. 키보드 입력 등록 상태.
10. `isGameOver` 같은 게임 상태 플래그.

디버깅 요청에는 다음 정보를 포함한다.

- 오류 메시지 전체.
- 현재 파일 구조.
- 관련 코드 부분.
- 기대한 동작.
- 실제 동작.

## 에이전트 응답 형식

코드 변경 후에는 다음 형식으로 간결하게 보고한다.

1. 변경 요약.
2. 수정 파일 목록.
3. 실행 또는 검증 방법.
4. 다음 추천 단계.

## 금지 사항

- 요청하지 않은 기능을 대량으로 추가하지 않는다.
- Phaser 물리엔진으로 충돌을 처리하지 않는다.
- Tailwind와 Phaser 렌더링 역할을 뒤섞지 않는다.
- 초반부터 복잡한 회전 수학을 넣지 않는다.
- 전체 코드를 매번 새로 작성하지 않는다.
- 실행 불가능한 의사코드만 남기지 않는다.
- 디자인 단계 전에 게임 로직을 과도하게 꾸미지 않는다.
