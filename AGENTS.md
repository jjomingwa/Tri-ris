# AGENTS.md

## 문서 원칙

이 파일은 항상 200줄 이하로 유지한다.

Tri-ris 작업자는 이 문서를 우선 기준으로 삼고, 상세 연구는 `research.md`, 계획은 `PLAN.md`, 구현 이력은 `history.md`, 화면 방향은 `DESIGN.md`를 참고한다.

## 프로젝트 개요

Tri-ris는 Phaser 3, JavaScript, Tailwind CSS, GSAP로 만드는 웹 기반 삼각 격자 낙하 퍼즐 프로토타입이다.

핵심은 사각 테트리스에 삼각형을 그리는 것이 아니라, 실제 삼각 격자 좌표계에서 이동, 충돌, 회전, 고정, 클리어를 처리하는 것이다.

현재 중요한 방향:

- 게임 공간은 `TriCell` 기반 삼각 격자여야 한다.
- 삼각형은 사각 셀 안에 갇히면 안 된다.
- 화면 좌표는 꼭짓점 기반으로 계산한다.
- 중력 방향과 격자 방향 문제는 `research.md`의 최신 분석을 따른다.

## 기술 역할

- HTML: 페이지 뼈대, CDN, DOM UI 컨테이너.
- Tailwind CSS: Canvas 밖 HUD, 버튼, 오버레이, 반응형 UI.
- JavaScript: 보드, 조각, 좌표계, 이동, 충돌, 점수 계산.
- Phaser 3: Canvas 렌더링, 씬, 게임 루프, 키보드 입력.
- GSAP: 시작, 버튼, 라인 클리어, 게임오버 같은 짧은 연출.

## 작업 프로토콜

1. 한 번에 한 기능만 구현한다.
2. 모든 변경은 실행 가능한 상태로 끝낸다.
3. 기존 파일 구조를 불필요하게 바꾸지 않는다.
4. 좁은 요청에 전체 코드를 갈아엎지 않는다.
5. Phaser 물리엔진으로 충돌을 처리하지 않는다.
6. 게임 판정은 순수 JavaScript와 보드 데이터로 처리한다.
7. Phaser는 렌더링, 씬, 입력 처리에 집중한다.
8. Tailwind는 Canvas 밖 UI에만 사용한다.
9. GSAP는 연출에만 사용하고 게임 상태 핵심 로직에는 넣지 않는다.
10. 변경 후 로드, Canvas, 콘솔 오류, 입력 동작을 확인한다.

## 핵심 데이터 규칙

보드는 `TriCell` 배열로 관리한다.

```js
const cell = {
  row: 0,
  col: 0,
  orientation: "up",
  occupied: false,
  lockedColor: null,
  pieceId: null
};
```

기본 규칙:

- `row`, `col`: 삼각 격자 논리 좌표.
- `orientation`: 현재 구현에서는 `right` / `left`를 사용한다.
- `occupied`: 고정 타일 여부.
- `lockedColor`: 고정 타일 렌더 색상.
- `pieceId`: 어떤 조각에서 온 셀인지 식별.

화면 좌표는 `col * TILE_SIZE`, `row * TILE_SIZE`가 아니다.

정삼각형 기준:

```js
const TRI_SIDE = 30;
const TRI_WIDTH = TRI_SIDE * Math.sqrt(3) / 2;
const TRI_STEP_Y = TRI_SIDE / 2;
```

삼각형은 `getTriangleVertices(row, col, orientation)`처럼 꼭짓점 3개를 계산해 그린다.

## 조각 규칙

조각의 각 블록은 삼각형 하나다.

조각 정의는 사각 offset `{ x, y, dir }`이 아니라 삼각 offset을 사용한다.

```js
const pieceDefinition = {
  name: "I3",
  color: 0x5eead4,
  pivot: { dr: 0, dc: 0 },
  rotations: [
    [
      { dr: 0, dc: 0, orientation: "right" },
      { dr: 0, dc: 1, orientation: "left" },
      { dr: 0, dc: 2, orientation: "right" }
    ]
  ]
};
```

MVP 회전은 미리 정의한 rotation table을 우선 사용한다.

장기적으로는 pivot 기반 60도 또는 120도 회전 수학을 검토한다.

## 충돌 판정 원칙

충돌은 실제 삼각 격자 cell 기준으로 처리한다.

필수 함수 방향:

- `getAbsoluteTriCells(piece)`: 조각 offset을 절대 `TriCell` 좌표로 변환.
- `isInsideTriBoard(cell)`: 보드 범위 검사.
- `isTriCellOccupied(cell)`: 점유 검사.
- `canPlaceTriCells(cells, board)`: 배치 가능 여부 검사.
- `tryMovePieceTri(direction)`: 삼각 격자 방향 이동.
- `tryRotatePieceTri()`: 회전 table 기반 회전.
- `lockTriPiece(piece)`: 보드에 고정.

Phaser Physics, Arcade Physics, Matter.js는 사용하지 않는다.

## 이동과 중력

현재 연구상 중요한 문제:

- 예전 `up/down` 수평 행 격자는 orientation을 보존하면 지그재그 낙하가 생겼다.
- 현재 MVP는 `left/right` 회전 격자와 `row + 2, col` 직선 중력을 사용한다.
- 중력/격자 변경 전 `research.md`의 “격자 방향과 지그재그 중력” 섹션을 확인한다.

## 클리어 규칙

MVP는 수평 row 클리어를 사용할 수 있다.

장기 후보:

- 3방향 라인 클리어.
- 삼각형 6개가 정육각형을 이루는 hex pattern 클리어.
- 특정 마름모 / 육각형 / 연쇄 패턴 클리어.

Tri-ris 고유성은 3방향 라인과 육각형 패턴에서 강화한다.

## 코드 스타일

- 상수는 관련 파일 상단에 모은다.
- 함수명은 역할이 드러나게 작성한다.
- 좌표계, 중력, 회전처럼 헷갈리는 부분에만 짧은 주석을 둔다.
- 실행 불가능한 의사코드를 최종 결과로 남기지 않는다.
- 작은 함수로 나누되, 필요 전 과도한 파일 분리는 피한다.

## 파일 구조 원칙

현재는 `index.html`, `src/main.js`, 루트 문서 파일 중심으로 작게 유지한다.

기능이 커지면 다음 분리를 검토한다.

```txt
src/
  main.js
  config.js
  triGrid.js
  pieces.js
  board.js
  rendering.js
  input.js
  gameState.js
```

## 검증 체크리스트

변경 후 확인한다.

- 페이지가 로드된다.
- Phaser Canvas가 표시된다.
- 콘솔 오류가 없다.
- 시작, 이동, 회전, 낙하가 동작한다.
- 충돌과 고정이 동작한다.
- 클리어와 점수 갱신이 동작한다.
- 재시작이 상태를 초기화한다.
- 가능하면 `window.__triRisDebug.runTriGridSelfTest()`를 실행한다.

## 응답 형식

코드 변경 후에는 변경 요약, 수정 파일, 검증 방법, 다음 추천 단계를 간결하게 보고한다.

## 금지 사항

- 요청하지 않은 기능을 대량 추가하지 않는다.
- 전체 코드를 매번 새로 작성하지 않는다.
- Phaser 물리엔진으로 게임 판정을 처리하지 않는다.
- Tailwind와 Phaser 렌더링 역할을 섞지 않는다.
- 게임 로직보다 장식을 먼저 크게 만들지 않는다.
