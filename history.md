# HISTORY.md

## 문서 역할

이 문서는 Tri-ris 구현 이력, 상세 변경 내용, 검증 기록을 날짜별로 관리한다.

앞으로 구현할 작업 목록은 `PLAN.md`에서 관리한다.

## 2026-05-05

### 테트리스풍 간단 배경음 변경

수정 파일:

- `src/config.js`
- `history.md`

구현 상세:

- 기존 BGM은 단일 저음 톤 `createToneDataUri(196, 1.2, 0.16)` 루프였으므로 음악처럼 들리지 않았다.
- 외부 오디오 파일을 추가하지 않고 기존 data URI 기반 WAV 생성 방식을 유지했다.
- 테트리스 배경음으로 알려진 민요풍 진행을 단순한 칩튠 멜로디 루프로 구성했다.
- `createMelodyDataUri()`를 추가해 짧은 note sequence를 square wave와 낮은 보조 음으로 합성한다.
- 기존 효과음 생성 로직과 Phaser preload 구조는 유지했다.

검증 기록:

- `Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }` 통과.
- `SOUND_ASSETS.bgm.src`가 `data:audio/wav;base64,` 형식으로 생성되는 것 확인.
- `git diff --check -- src/config.js` 통과.
- 로컬 서버 `http://127.0.0.1:5173/` 응답 `200` 확인.
- headless Chrome에서 Canvas 생성, debug self-test 통과, Start 후 상태 `진행 중` 확인.
- 콘솔 error 없음 확인.

### 한국어 UI와 도형 생성 큐 수정

수정 파일:

- `index.html`
- `src/config.js`
- `src/main.js`
- `src/pieces.js`
- `history.md`

구현 상세:

- 화면에 보이는 영어 UI 텍스트를 한국어로 변경했다.
- 상태 표시를 `ready`, `playing`, `gameover` 대신 `준비`, `진행 중`, `게임 종료`로 표시한다.
- 도형 표시를 내부 이름 `I3`, `V3`, `K4`, `S4` 대신 `세칸 일자`, `세칸 꺾임`, `네칸 마름`, `네칸 계단`으로 표시한다.
- 클리어 규칙 표시를 `가로줄 규칙`, `육각 후보`, `세 방향 후보`로 표시한다.
- 낙하 시간 표시를 `800ms` 대신 `800밀리초` 형식으로 변경했다.
- 설정, 시작, 재시작, 모바일 조작 버튼, 설정 항목, 게임오버 문구를 한국어로 변경했다.
- 모바일 조작 버튼의 좌우 padding을 줄여 `반시계` 같은 한국어 라벨이 좁은 폭에서도 넘치지 않게 했다.
- `spawnPiece()`를 완전 랜덤 선택에서 섞은 도형 큐 방식으로 바꿨다.
- 한 큐에는 모든 도형이 정확히 한 번씩 들어가므로 같은 도형만 계속 나오는 문제를 줄였다.
- 큐 경계에서 직전 도형과 다음 큐 첫 도형이 같으면 첫 두 항목을 바꿔 즉시 반복을 피한다.
- `runTriGridSelfTest()`에 `spawn queue variety` 검사를 추가했다.

검증 기록:

- `Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }` 통과.
- `git diff --check` 통과.
- Node 분포 검사에서 `createShuffledPieceDefinitions()`가 도형 4종을 모두 포함하는 것 확인.
- Node spawn 8회 검사에서 한 사이클 단위로 여러 도형이 나오는 것 확인.
- headless Chrome에서 title, 상태, 도형, 클리어, 낙하 표시가 한국어로 표시되는 것 확인.
- `document.body.innerText` 기준 보이는 영어 단어 없음 확인.
- `window.__triRisDebug.runTriGridSelfTest()` 통과.
- Start 후 상태가 `진행 중`으로 바뀌고 좌우 이동, soft drop, 시계/반시계 회전 입력이 오류 없이 처리되는 것 확인.
- 데스크톱에서 설정 패널이 보드와 겹치지 않고 텍스트 overflow가 없는 것 확인.
- 모바일 `390 x 844` viewport에서 설정 패널이 보드와 겹치지 않고 버튼 overflow가 없는 것 확인.
- 콘솔 error 없음 확인.

### 도형 구성 규칙 구현

수정 파일:

- `PLAN.md`
- `history.md`
- `src/pieces.js`
- `src/main.js`

구현 상세:

- `PIECE_DEFINITIONS`에 `size` 필드를 추가해 조각 크기를 삼각형 3개 또는 4개로 명시했다.
- `PIECE_SIZE_TYPES`를 추가해 허용 도형 크기를 `3`, `4`로 제한했다.
- `doPieceTilesShareEdge()`를 추가해 두 삼각형이 실제 삼각 격자에서 한 변을 공유하는지 판정한다.
- `getSharedEdgeCounts()`와 `everyTileSharesAnEdge()`를 추가해 모든 삼각형이 적어도 한 변을 다른 삼각형과 공유하는지 검사한다.
- `isRotationConnected()`를 추가해 각 회전 상태가 하나의 연결 컴포넌트인지 검사한다.
- `validatePieceDefinitions()`를 보강해 도형 크기, 회전별 삼각형 개수, orientation parity, 변 공유, 연결성을 모두 검증한다.
- 기존 `I3`, `V3`, `S4`의 일부 고립 삼각형 회전 상태를 실제 변 공유가 있는 3개/4개 삼각형 도형으로 재정의했다.
- spawn 후보가 3개 또는 4개 삼각형 도형만 포함하는지 `runTriGridSelfTest()`에서 검사한다.
- 완료된 계획을 `PLAN.md`에서 제거하고 현재 미완료 작업을 없음으로 정리했다.

검증 기록:

- 현재 조각 연결성 조사에서 기존 `I3`, `V3`, `S4` 일부 회전 상태에 고립 삼각형이 있음을 확인했다.
- `validatePieceDefinitions()` 통과.
- 조각별 회전 상태의 공유 변 개수와 연결성 확인:
  - `I3`: 모든 회전 `3`개 삼각형, 각 삼각형 공유 변 수 `[1, 2, 1]` 또는 `[2, 1, 1]`, 연결됨.
  - `V3`: 모든 회전 `3`개 삼각형, 각 삼각형 공유 변 수 `[1, 2, 1]`, 연결됨.
  - `K4`: 모든 회전 `4`개 삼각형, 모든 삼각형이 하나 이상 공유 변을 가짐, 연결됨.
  - `S4`: 모든 회전 `4`개 삼각형, 모든 삼각형이 하나 이상 공유 변을 가짐, 연결됨.
- `Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }` 통과.
- `git diff --check` 통과.
- 로컬 서버 `http://127.0.0.1:5173/` 응답 `200` 확인.
- headless Chrome에서 Canvas `392 x 657` 표시 확인.
- `window.__triRisDebug.runTriGridSelfTest()` 통과.
- self-test 항목에 `3-or-4 triangle piece sizes`, `every triangle shares an edge`, `piece connectivity`, `spawn candidate size constraints`가 포함되는 것 확인.
- Start 후 상태가 `playing`으로 바뀌고 좌우 이동, soft drop, 시계 방향 회전, 반시계 방향 회전 입력이 오류 없이 처리되는 것 확인.
- 콘솔 error 없음 확인.

### PLAN.md 전체 구현 완료

수정 파일:

- `PLAN.md`
- `history.md`
- `index.html`
- `src/main.js`
- `src/config.js`
- `src/triGrid.js`
- `src/pieces.js`
- `src/board.js`
- `src/rendering.js`
- `src/input.js`
- `src/gameState.js`
- `src/settings.js`
- `src/audio.js`

구현 상세:

- 회전 입력을 시계 방향과 반시계 방향으로 분리했다.
- 모든 조각 정의에 `pivot`, `rotationSystem`, `rotationStepDegrees`를 명시했다.
- rotation table 전수 검증을 `validatePieceDefinitions()`로 추가했다.
- 회전은 table 기반을 유지하되 `ROTATION_KICKS`로 벽 근처 최소 보정을 적용한다.
- 회전 실패는 보드 밖, orientation parity 불일치, 고정 타일 충돌 시 안전하게 실패한다.
- `runTriGridSelfTest()`에 rotation parity, 시계/반시계 회전, wall kick, blocked rotation rejection 검사를 추가했다.
- Tailwind 기반 설정 바를 추가했다.
- 설정 항목은 BGM 음량, 효과음 음량, 전체 음소거, 격자 표시, 그림자 표시, hex debug overlay, 낙하 속도다.
- 설정 상태는 `settings` 객체로 관리하고 `localStorage`의 `triRisSettingsV1`에 저장 및 복원한다.
- 설정 동기화는 `src/settings.js`로 분리했다.
- Phaser preload에서 data URI 기반 `wav` 효과음과 BGM을 로드한다.
- 이동, 회전, soft drop, lock, row clear, game over 효과음을 연결했다.
- BGM은 Start 이후에만 루프 재생한다.
- 음소거 상태에서는 BGM을 pause하고 새 효과음을 재생하지 않는다.
- 보드/HUD/설정 바 레이아웃을 정리하고, 설정 바가 보드와 겹치지 않도록 문서 흐름 안에 배치했다.
- 모바일 터치 조작 버튼을 추가했다.
- 현재 조각, 고정 조각, ghost 조각, 빈 grid의 시각 구분을 개선했다.
- 6개 삼각형 hex pattern 후보를 꼭짓점 공유 기반으로 계산한다.
- hex pattern clear 후보와 3방향 line clear 후보를 순수 함수로 추가했다.
- clear rule 비교 결과를 debug snapshot과 HUD에 노출하되, 실제 플레이 규칙은 MVP row clear로 유지했다.
- `src/main.js`의 책임을 줄이고 `config`, `triGrid`, `pieces`, `board`, `rendering`, `input`, `gameState`, `settings`, `audio` 모듈로 분리했다.
- `PLAN.md`의 완료된 항목을 제거하고 현재 미완료 작업을 없음으로 정리했다.

검증 기록:

- `Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }` 통과.
- `git diff --check` 통과.
- 로컬 서버 `http://127.0.0.1:5173/` 응답 `200` 확인.
- headless Chrome에서 페이지 제목, Phaser Canvas `392 x 657`, 비어 있지 않은 Canvas 픽셀 샘플을 확인했다.
- `window.__triRisDebug.runTriGridSelfTest()` 통과.
- self-test 항목: rotation table names, pivot metadata, table rotation system, unique rotation offsets, orientation parity, triangular edge sharing, TriCell neighbors, straight gravity, piece placement, piece movement, clockwise rotation, counterclockwise rotation, wall kick, blocked rotation rejection, piece locking, blocked spawn rejection, row clear, hex pattern candidate, 3-axis line candidate, clear rule comparison.
- Start 이후 상태가 `playing`으로 바뀌는 것 확인.
- 좌우 이동, soft drop, 시계 방향 회전, 반시계 방향 회전 입력을 Chrome DevTools Protocol로 전송해 오류 없이 처리되는 것 확인.
- 설정 바에서 BGM/SFX 음량, 음소거, grid, ghost, hex debug, drop speed 변경 후 `localStorage` 저장과 reload 후 복원을 확인했다.
- 데스크톱과 모바일 viewport에서 설정 바가 보드와 겹치지 않고 버튼 텍스트 overflow가 없는 것 확인.
- 콘솔 error 없음 확인. Tailwind CDN의 production warning은 기존 CDN 사용에 따른 warning이다.

### 실제 삼각 격자 기반 리팩터링

수정 파일:

- `PLAN.md`
- `research.md`
- `index.html`
- `src/main.js`

구현 상세:

- 현재 코드가 `BOARD_WIDTH`, `BOARD_HEIGHT`, `TILE_SIZE`, `x * TILE_SIZE`, `y * TILE_SIZE` 기반 사각 좌표계임을 분석했다.
- 분석 내용과 삼각 격자 전환 연구를 `research.md`에 기록했다.
- `PLAN.md`를 실제 Tri-ris 좌표계 전환 계획 중심으로 갱신했다.
- `src/main.js`에서 `TILE_SIZE` 사각 셀 렌더링을 제거하고 `TRI_SIDE`, `TRI_HEIGHT` 기반 정삼각형 꼭짓점 렌더링으로 교체했다.
- 보드를 숫자 배열에서 `TriCell` 객체 배열로 변경했다.
- `getTriangleVertices`, `drawTriCell`, `renderTriGrid`, `getAbsoluteTriCells`, `canPlaceTriCells`, `tryMovePieceTri`, `tryRotatePieceTri`, `lockTriPiece`, `clearFullTriRows`를 구현했다.
- 이동과 자동 낙하는 삼각 격자 방향 벡터 기준으로 변경했다.
- MVP 회전은 60도 회전 수학 대신 삼각 offset rotation table로 유지했다.
- `window.__triRisDebug`에 `getBoardSnapshot()`과 `runTriGridSelfTest()`를 추가해 실제 브라우저에서 핵심 TriCell 로직을 검증할 수 있게 했다.
- 지그재그 낙하 문제를 해결하기 위해 격자를 `left/right` orientation으로 90도 회전했고, 중력을 `row + 2, col` 직선 하강으로 변경했다.
- 좌우 이동도 `dc ± 2`로 변경해 조각 orientation parity를 보존하도록 했다.

검증 기록:

- `node --check src/main.js` 통과.
- `git diff --check` 통과.
- 로컬 서버 `http://127.0.0.1:5173/` 응답 `200` 확인.
- headless Chrome에서 Canvas `380 x 644` 생성 확인.
- Start 클릭 후 상태가 `playing`으로 바뀌는 것 확인.
- 왼쪽, 오른쪽, 아래, 회전 입력 전송 확인.
- `runTriGridSelfTest()`에서 triangular edge sharing, TriCell neighbors, piece placement, piece movement, piece rotation, piece locking, blocked spawn rejection, row clear 통과 확인.
- 후보 B 적용 후 `runTriGridSelfTest()`에 straight gravity 검사를 추가했다.
- `S` 키 soft drop 반복 후 occupiedCells가 `4`에서 `18`로 증가해 고정과 새 조각 생성이 동작하는 것 확인.
- 콘솔 error 없음 확인.

### Prototype 0-5: playable prototype 1차 구현

커밋:

- `fee8a04 Implement Tri-ris playable prototype`

수정 파일:

- `index.html`
- `src/main.js`

### 구현 상세

프로젝트 실행 구조:

- `index.html`을 추가했다.
- Phaser 3 CDN, Tailwind CSS CDN, GSAP CDN을 연결했다.
- `src/main.js`를 ES module로 로드한다.
- favicon 404를 막기 위해 빈 data URL favicon을 추가했다.
- Canvas는 작은 화면에서 넘치지 않도록 `max-width: 100%`, `height: auto`를 적용했다.

DOM UI:

- Tailwind 기반 앱 셸을 구성했다.
- 상단 Header에 제목, 상태, Restart 버튼을 배치했다.
- 좌측 HUD에 Score, Lines를 표시한다.
- 우측 HUD에 Drop, Shape를 표시한다.
- 보드 위에 시작 오버레이를 배치했다.
- 게임오버 오버레이에 최종 점수, 라인 수, Restart 버튼을 표시한다.

Phaser 구성:

- `GameScene` 하나로 시작했다.
- `Phaser.CANVAS` 렌더러를 사용한다.
- Phaser는 `Graphics` 렌더링, 키보드 입력, `update` 루프만 담당한다.
- 게임 판정에는 Phaser Physics를 사용하지 않았다.

보드와 렌더링:

- `BOARD_WIDTH = 10`, `BOARD_HEIGHT = 20`, `TILE_SIZE = 28`을 정의했다.
- `createEmptyBoard`로 2차원 배열 보드를 만든다.
- 보드 값은 `0`, `1`, `2`를 사용한다.
- `0`: 빈 칸.
- `1`: 고정된 `up` 삼각형.
- `2`: 고정된 `down` 삼각형.
- `getCellDirection(x, y)`로 빈 칸의 기본 삼각형 방향을 번갈아 표시한다.
- `drawTriangle`은 `up`과 `down` 방향을 모두 렌더링한다.
- `renderBoard`는 보드 배경, 빈 삼각형 격자, 고정 타일을 다시 그린다.
- `renderPiece`는 현재 조작 중인 블록을 보드 위에 그린다.

블록 데이터:

- `PIECE_DEFINITIONS`에 A, B, C, D 네 종류의 블록을 정의했다.
- 각 블록은 `name`, `color`, `rotations`를 가진다.
- 회전은 좌표 변환 계산이 아니라 미리 정의된 회전 상태 배열로 처리한다.
- `spawnPiece`는 무작위 블록을 생성한다.
- `currentPiece`는 `x`, `y`, `definition`, `rotationIndex`, `tiles`를 가진다.

입력과 이동:

- 왼쪽 방향키와 `A`로 왼쪽 이동을 처리한다.
- 오른쪽 방향키와 `D`로 오른쪽 이동을 처리한다.
- 아래 방향키와 `S`로 한 칸 아래 이동을 처리한다.
- 위쪽 방향키와 스페이스바로 회전한다.
- `handleInput`에서 게임 상태가 `playing`일 때만 입력을 처리한다.

충돌 판정:

- `canMove(piece, dx, dy, boardState)`로 이동 가능 여부를 판정한다.
- 왼쪽 / 오른쪽 벽을 벗어나면 이동 불가다.
- 바닥 아래로 내려가면 이동 불가다.
- 고정된 타일과 겹치면 이동 불가다.
- `canPlace`는 현재 위치 배치 가능 여부를 확인한다.
- `tryMovePiece`는 `canMove`가 true일 때만 좌표를 변경한다.
- `tryRotatePiece`는 회전 후 배치 가능할 때만 `rotationIndex`와 `tiles`를 갱신한다.

자동 낙하와 고정:

- `DROP_INTERVAL = 800`으로 낙하 주기를 정했다.
- Phaser `update(time, delta)`에서 `dropTimer`를 누적한다.
- 주기마다 `stepDown`을 실행한다.
- 아래로 더 이동할 수 없으면 `handleLockedPiece`가 실행된다.
- `lockPiece`는 현재 블록을 board에 `1` 또는 `2`로 기록한다.
- 고정 후 `clearFullRows`를 실행하고 새 블록을 생성한다.
- 새 블록 생성 위치가 막혀 있으면 게임오버로 전환한다.

라인 클리어와 점수:

- `clearFullRows`는 모든 칸이 `0`이 아닌 행을 제거한다.
- 제거한 행 수만큼 위에 빈 행을 추가한다.
- 제거한 행마다 점수 `100`점을 더한다.
- 제거한 행 수를 `lines`에 누적한다.

상태와 UI 동기화:

- `gameStatus`는 `ready`, `playing`, `gameover`를 사용한다.
- `syncHud`가 Score, Lines, Status, Shape 표시를 갱신한다.
- `startGame`은 상태를 초기화하고 `playing`으로 바꾼다.
- `resetGame`은 board, currentPiece, score, lines, dropTimer를 초기화한다.
- `endGame`은 game over 오버레이를 표시하고 최종 점수와 라인 수를 갱신한다.

GSAP 연출:

- 시작 화면은 Start 클릭 후 fade out 된다.
- 버튼 hover / press에 짧은 scale 피드백을 넣었다.
- 라인 클리어 후 `gameShell`에 짧은 brightness 플래시를 적용한다.
- 게임오버 오버레이는 짧게 fade / slide in 된다.
- GSAP는 상태 변경 로직에 관여하지 않고 연출 호출에만 사용한다.

### 검증 기록

정적 검사:

- `node --check src/main.js` 통과.
- `git diff --check` 통과.

로컬 서버:

- `python -m http.server 5173 --bind 127.0.0.1`로 실행.
- `http://127.0.0.1:5173/` 응답 `200` 확인.
- `http://127.0.0.1:5173/src/main.js` 응답 `200` 확인.

브라우저 검증:

- headless Chrome으로 페이지를 열었다.
- Phaser Canvas 생성 확인: `360 x 632`.
- Start 버튼 클릭 후 상태가 `playing`으로 바뀌는 것 확인.
- 왼쪽, 오른쪽, 아래, 회전 입력을 전송했다.
- Canvas 픽셀 샘플에서 비배경 픽셀이 존재해 렌더링이 비어 있지 않음을 확인했다.
- 콘솔 error 없음 확인.

수정 중 발견한 문제와 처리:

- `Phaser.Math.RND.pick`이 초기 실행 시점에 `null`이어서 예외가 발생했다.
- 해결: `Math.random()` 기반 배열 선택으로 변경했다.
- favicon 404가 발생했다.
- 해결: `index.html`에 빈 data URL favicon을 추가했다.

### 남은 한계

- 다음 블록 미리보기는 아직 없다.
- 모바일 터치 조작 버튼은 아직 없다.
- 사운드는 아직 없다.
- `src/main.js`가 커졌으므로 이후 기능 추가 전에 모듈 분리를 검토할 수 있다.
- board는 고정 타일의 방향만 `1` / `2`로 저장하므로, 색상별 고정 타일 표현은 아직 제한적이다.

## 2026-05-05 후보 B 회전 격자 MVP 구현

### 구현 배경

사용자가 지적한 핵심 문제는 격자 구조가 90도 어긋나 있어 조각이 지그재그로 내려올 수밖에 없다는 점이었다. 기존 `up/down` 삼각 격자에서 orientation을 보존하려면 `downLeft` / `downRight`를 번갈아 사용하는 대각 낙하가 필요했고, 이는 플레이어가 기대하는 직선 중력과 맞지 않았다.

`research.md`에 후보 A와 후보 B를 비교했고, 현재 MVP에는 후보 B인 `left/right` 회전 삼각 격자를 적용했다.

### 구현 내용

- `TILE_SIZE` 기반 사각 셀 렌더링을 제거했다.
- `TRI_SIDE`, `TRI_WIDTH`, `TRI_STEP_Y`를 기준으로 삼각형 꼭짓점을 계산한다.
- `orientation`은 현재 `right` / `left`를 사용한다.
- `TriCell`은 `row`, `col`, `orientation`, `occupied`, `lockedColor`, `pieceId`를 가진다.
- `triCellToWorld(row, col)`은 `col * TRI_WIDTH`, `row * TRI_STEP_Y` 기반으로 화면 좌표를 계산한다.
- `getTriangleVertices()`는 `right` / `left` orientation별 꼭짓점 3개를 반환한다.
- `drawTriCell()`은 사각 셀 좌상단이 아니라 꼭짓점 기반으로 삼각형을 그린다.
- 이동 벡터는 `left: dc - 2`, `right: dc + 2`, `down: dr + 2`로 정했다.
- 자동 낙하는 `row + 2, col` 직선 중력으로 변경했다.
- 기존 지그재그 중력 후보인 `downLeft` / `downRight` 교대 로직을 제거했다.
- 조각 정의는 `{ dr, dc, orientation }` 회전 테이블 기반으로 유지했다.
- MVP 회전은 아직 60도 수학 회전이 아니라 table 방식이다.
- row clear는 MVP 규칙으로 유지하되 `TriCell` 보드 기준으로 처리한다.
- `window.__triRisDebug.runTriGridSelfTest()`를 추가해 격자와 주요 게임 규칙을 검증한다.

### 최종 검증 기록

- `node --check src/main.js` 통과.
- `git diff --check` 통과.
- 로컬 서버 `http://127.0.0.1:5173/` 응답 `200` 확인.
- headless Chrome에서 Phaser Canvas 생성 확인: `392 x 657`.
- `runTriGridSelfTest()` 통과.
- self-test 항목: triangular edge sharing, TriCell neighbors, straight gravity, piece placement, piece movement, piece rotation, piece locking, blocked spawn rejection, row clear.
- Start, 좌우 이동, 회전, 소프트 드롭, lock/spawn, restart 동작을 브라우저에서 확인했다.
- 반복 드롭 후 고정 타일이 생성되고 다음 조각이 스폰되는 것을 확인했다.
- 콘솔 error 없음 확인.

### 남은 한계

- `row + 2` 낙하는 orientation parity를 보존하지만 half-row 두 칸 단위로 이동하므로 낙하 감각은 추가 조정이 필요할 수 있다.
- 수평 row clear는 구현이 쉬운 MVP 규칙이며, 장기적으로는 3방향 라인 clear 또는 hex pattern clear가 더 Tri-ris답다.
- 60도 회전 수학과 pivot 보정은 아직 구현하지 않았다.
- `src/main.js`가 커졌으므로 다음 큰 기능 전에는 `triGrid`, `board`, `pieces`, `rendering`, `input`, `gameState` 단위 분리를 검토한다.
- 다음 블록 미리보기, 모바일 조작, 사운드는 아직 없다.

## 2026-05-05 PLAN.md 운영 방식 변경

### 변경 배경

사용자 지시에 따라 `PLAN.md`는 앞으로 구현할 내용만 관리하도록 정리했다. 이미 완료된 구현 상태, 코드 구조 설명, 검증 기록, 완료 체크리스트는 `history.md`로 옮겨 관리한다.

앞으로 작업이 완료되면 `PLAN.md`에서 해당 항목을 제거하고, 완료 내용과 검증 결과를 이 파일에 추가한다.

### PLAN.md에서 이관한 완료 내용

- 기존 `BOARD_WIDTH`, `BOARD_HEIGHT`, `TILE_SIZE` 사각 배열 중심 구조를 제거했다.
- `TriCell` 보드 구조를 도입했다.
- 삼각형 하나는 `row`, `col`, `orientation`, `occupied`, `lockedColor`, `pieceId`로 관리한다.
- MVP orientation은 `right` / `left`를 사용한다.
- `TRI_SIDE`, `TRI_WIDTH`, `TRI_STEP_Y` 기반의 실제 삼각 타일링을 사용한다.
- 사각 셀 좌상단 기준 렌더링을 제거하고 꼭짓점 기반 렌더링으로 바꿨다.
- 조각 정의를 `{ dr, dc, orientation }` 회전 테이블 기반으로 변경했다.
- 이동, 충돌, 고정, 클리어를 `TriCell` 배열 기준으로 처리한다.
- 자동 낙하는 `row + 2, col` 직선 중력으로 처리한다.
- 기존 지그재그 낙하를 유발하던 `downLeft` / `downRight` 교대 중력을 제거했다.
- MVP 클리어 규칙은 수평 row clear로 유지했다.
- 디버그 self-test로 격자, 이웃, 중력, 이동, 회전, 고정, 스폰 차단, row clear를 검증한다.
- `AGENTS.md`를 200줄 이하로 정리했다.

### 완료된 구조 변경 표

| 기존 항목 | 변경 결과 |
|---|---|
| `BOARD_WIDTH` | `BOARD_COLS`로 대체했다. |
| `BOARD_HEIGHT` | `BOARD_ROWS`로 대체했다. |
| `TILE_SIZE` | `TRI_SIDE`, `TRI_WIDTH`, `TRI_STEP_Y`로 분리했다. |
| `CANVAS_WIDTH` | `BOARD_PIXEL_WIDTH` 기반으로 계산한다. |
| `CANVAS_HEIGHT` | `BOARD_PIXEL_HEIGHT` 기반으로 계산한다. |
| `getCellDirection` | `getCellOrientation(row, col)`로 대체했다. |
| `drawTriangle` | `drawTriCell()`과 `getTriangleVertices()`로 대체했다. |
| `renderBoard` | `renderTriGrid()`로 대체했다. |
| `renderPiece` | `getAbsoluteTriCells()` 기반으로 변경했다. |
| `PIECE_DEFINITIONS` | `{ dr, dc, orientation }` rotation table로 변경했다. |
| `spawnPiece` | `BOARD_COLS`와 TriCell placement 기준으로 변경했다. |
| `canMove` | `tryMovePieceTri()`와 `canPlaceTriCells()`로 대체했다. |
| `canPlace` | `TriCell` 유효성/점유 검사로 변경했다. |
| `tryMovePiece` | `MOVE_VECTORS` 기반 삼각 이동으로 변경했다. |
| `tryRotatePiece` | MVP rotation table 검증으로 변경했다. |
| `lockPiece` | `lockTriPiece()`가 `occupied`, `lockedColor`, `pieceId`를 저장한다. |
| `clearFullRows` | TriCell row 기준 MVP row clear로 변경했다. |
| `stepDown` | `row + 2, col` 직선 중력으로 변경했다. |
| `handleInput` | 좌우 `dc ± 2`, 하강 `dr + 2` 기준으로 변경했다. |

## 2026-05-05 AGENTS.md 경량화

### 변경 내용

사용자 지시에 따라 `AGENTS.md`에서 꼭 필요한 작업 프로토콜과 금지 사항이 아닌 상세 설명을 제거했다.

이관 또는 참조 처리한 내용은 다음과 같다.

- 상세 좌표계와 중력 판단은 `research.md`를 참조하도록 정리했다.
- 완료된 구현 상태, 검증 기록, 변경 표는 `history.md`에 보관하도록 정리했다.
- 앞으로 할 일은 `PLAN.md`만 관리하도록 정리했다.
- 화면 방향과 디자인 기준은 `DESIGN.md`를 참조하도록 정리했다.
- 코드 스니펫과 긴 예시는 `AGENTS.md`에서 제거했다.

정리 후 `AGENTS.md`는 프로토콜, 구현 원칙, 검증 체크리스트, 금지 사항 중심의 짧은 문서가 되었다.
