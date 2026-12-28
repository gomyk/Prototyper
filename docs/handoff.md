# 현재 작업 인수인계

## 클라우드에서 처음 이어받을 때

**284회차 완료. 다음은 285회차부터 진행한다. [운영과 Google 설정](naru-deploy.md) 참조. 배포 주소 https://naru-gomyk.vercel.app 의 실계정 로그인은 공개 웹 ID가 필요하다. 다음 정기 배포는 366회차다.** 158회차 이관 이후 도감에서 권역별로 마지막에 고른 무리를 기억한다. 도감을 새로 불러오면 초기화된다. 먼저 현재 사용자의 요청을 확인하고 [작업 규칙](../AGENTS.md), [확정 범위](game-design.md#158-확정-범위), [지역·장비](valleys.md), [검증 이력](iterations.md) 끝부분을 읽는다. 이전 대화와 로컬 파일이 없어도 이 저장소를 기준으로 작업한다. 과거 문서의 145회차 주소와 완료 수량보다 이 절과 158~270회차 기록을 우선한다.

### 나루 271~280 · 첫 순찰과 구조 신호

- [회차별 검증](review-patrol.md)에서 320×568과 568×320 결과를 확인한다. 실밥은 사냥 수와 따로 세고 놓친 시체가 사라지면 다시 사냥한다. 중간에 모아를 찾아오면 우물 수리와 별개의 대화 탭에서 나루의 반응을 볼 수 있다.
- 수레의 발자국 두 개와 꼬리 표시가 구조 신호로 이어진다. 나루의 답장은 보고 후 마을 기록에서 ‘내가 늦으면’으로 검색한다. 원인은 단정하지 않는다.
- 275 개발본의 `node tests/playthrough.mjs 직업ID --lessons --revive --seed=275` 시뮬레이션에서 여섯 직업 모두 1장 끝에 도착했다. 도적 22분 36초, 사냥꾼 23분 06초, 약초술사 23분 59초, 야수 24분 28초, 기사 26분 01초, 사제 26분 03초. 이동과 전투에 걸린 게임 시간으로 대화 읽기와 탐색 고민은 제외한다. 기사·야수·사제는 각 1회 부활했다.

### 나루 266~270 · 운영과 개발 구분

- 운영은 266이며 `https://naru-gomyk.vercel.app`로만 안내한다. 도메인마다 진행도가 분리된다. 이 작업 공간은 /workspace/Prototyper 브랜치 c222다. /workspace/release266은 별도 배포 디렉터리다. .vercel 설정과 인증 정보는 복사하거나 커밋하지 않는다. [배포 방법](naru-deploy.md)을 확인한다.
- Vercel CLI는 /tmp/vdeploy265/node_modules/.bin/vercel 에 설치했다. 실제 계정의 Google 로그인을 위해 Drive API 활성화, 웹 OAuth 공개 클라이언트 ID, JS 원본이 필요하다. 실계정 로그인이 완료되기 전에는 모의 검증으로만 보고한다.
- 원본 코드는 src/arrival.js, src/chronicle.js, src/expansion.js, src/memories.js를 참조한다. 테스트는 npm test, tests/e2e/accounts.test.js 및 naru.test.js. 현재 환경에서 `node_modules/.bin/playwright test --config ../qa245.config.mjs --workers=1 accounts.test.js naru.test.js --trace off`로 3000번 서버를 검사한다. 개별 검증은 별도 에이전트가 수행한다.
- 267~270은 개발본에서만 확인한다. 모아·나루·플레이어의 위치, 첫 순찰에서 건진 짧은 실, 지도와 마을로 돌아오는 선택 대화, 캐릭터 이름에 집중했다. 나루에게 세계의 기술적인 비밀을 설명시키지 않는다.
- 다음 제안은 이름이 긴 경우나 창 폭을 바꾼 뒤 대화가 밀리는 문제, 순찰 중간에 다시 만났을 때 나루의 반응, 실을 되찾는 감각, 단서가 생길 때의 소리와 움직임이다. 분량보다 첫 플레이에서 이해되는 원인과 결과를 우선한다. 배포는 100회차 간격을 유지한다.

### 245회차 · 나루의 첫 배달

- /?build=245&profile=level1-245에서 처음부터 확인한다. 모아 대화는 빵집 화덕에 쓸 장작을 나르다 수레를 놓친 나루의 일상으로 시작한다. 색과 기술적인 원인을 암시하지 않는다. src/arrival.js의 장면과 src/chronicle.js의 첫 일지·회상 요약을 함께 확인한다. 기존 기본 저장은 /?build=245에서 이어간다.
- 자원은 접근성용 meter와 별도로 #resource-fill을 그린다. 사냥꾼 기력은 노란색, 기사 마나는 파란색이다. tests/e2e/skills.test.js에서 두 막대의 색과 너비를 검증한다.

### 238~244회차 · 전투와 마을 첫 방문

- /?build=244&profile=level1-243은 기존 기본 저장과 분리된다. 새 캐릭터만 src/arrival.js의 10쪽 대화를 시작한다. app.js가 조작과 게임 시간을 잠그고 renderer.js가 두 인물을 확대한다. 도중 재접속하면 읽던 쪽을 복원한다.
- 순찰과 마을·숲은 src/chronicle.js, 보급 여덟 건은 src/provisions.js, 회상은 src/memories.js에서 수정한다. 순찰 보고 뒤 첫 보급 수락과 보상 이후 다음 의뢰, 320 세로와 짧은 가로의 스크롤을 확인한다.
- UI 모서리와 이름표, 획득 로그, 전투 시간과 지속 효과는 반복 기록 238~242 참고. node tests/encounters.mjs 100으로 직업별 동레벨 늑대 평균을 비교한다. 실제 장비와 보스, 이동 시간은 측정과 다르다.
- npm test와 Chromium의 prototype 첫 순찰 시작, tutorial 첫 대화, journey·provisions를 확인한다. 실기기 Safari의 터치와 브라우저 제스처, 변경 후 전체 장시간 회귀는 별도 확인 대상이다.

### 235~237회차 · 공격 기술과 연속 공격

npm run dev로 실행하고 /?build=244로 확인한다. 직업 기술과 숲 기술, 수련 슬롯에서 적을 공격하거나 도발하면 같은 적에 대한 기본 공격이 시작된다. 공격을 직접 누르면 사거리 안의 적을 다시 찾는다. 치유와 방어, 단순 차단은 새 공격을 걸지 않는다. 집중 사냥은 기존 R과 안전 정지를 유지한다.

- src/combat.js의 followAttack에서 즉시 피해 또는 도발 대상 중 생존자를 고른다. 지속 피해는 새 공격을 걸지 않는다. src/game.js에서 조준 유지와 해제, 무기 준비와 이동을 판단한다. src/app.js의 paintTiming은 거리 대기와 공격 중을 구분한다.
- src/combat-text.js는 최대 크기와 HUD 경계를 고려해 가까운 자리에 피해 숫자를 놓는다. 320×640 사냥꾼이 회색뿔 우두머리에게 가까이 붙은 상태에서 기술 치명타·기본 공격·피격을 확인한다.
- node tests/unit/follow-attack.test.mjs와 npm run test:e2e -- follow-attack.test.js --workers=1을 실행한다. 235~237의 검증 결과는 [반복 기록](iterations.md)에서 확인한다.

### 222~234회차 · 수련, 군집, 이동 조작

[회차별 변경과 검사](review-234.md)에서 배경 비교 조건과 수치를 확인한다. npm run dev 후 /?build=234로 접속한다. 저장은 브라우저와 주소별로 분리된다.

- src/techniques.js와 src/skill-book.js에서 10칸 배치, 3~39레벨 선택 과제, 습득과 승급을 관리한다. 기존 캐릭터는 첫 기술과 숲 기술을 1·2번에 연결한다. PC의 숫자 키는 절대 위치다. 모바일은 5칸씩 전환한다. 3레벨에 시작하는 성장 기술은 10·20·30·40레벨에 승급한다. 다음 장의 실제 플레이 시간과 자원 소모는 추가 검수 대상이다.
- src/touch.js에서 이동 스틱과 두 번째 터치를 구분한다. 창이 열린 상태에서 뒤로가면 먼저 창이 닫힌다. 필드에서는 첫 뒤로가기에 저장과 경고를 하고, 다음 뒤로가기로 나갈 수 있다. 실제 iOS·Android의 브라우저 예약 제스처는 별도 확인이 필요하다.
- 작은 지도에는 길 안내 선만, 큰 지도에는 목적지도 남겼다. 사냥은 군집 중심까지 안내하고 마지막 개체가 쓰러지면 조사 대상으로 전환한다. 담비는 해당 단계의 표적이 사정거리 안에 있을 때 R로 확인한다.
- src/terrain-cache.js는 원본 지형으로 화면 배율별 타일을 만든다. 초기 로딩과 미지원 브라우저의 원본 표시를 구분해서 비교한다. src/valley-route.js와 동문 통과는 npm run test:travel로 점검한다. npm run test:campaign -- knight --lessons는 1장과 3·6·9레벨 수련을 함께 진행한다.

### 202~221회차 · 전투 표시와 설정

[회차별 검수](review-221.md)를 참고한다. V 또는 음향 메뉴에서 몬스터 음량과 피격 흔들림을 바꾼다. 브라우저의 prototyper-enemy-volume과 prototyper-shake-strength에 0~100으로 저장하며 시스템 동작 줄이기가 우선한다. 전투 문자는 src/combat-text.js, 주문 우선순위는 src/enemy-audio.js, 자원·상태 문구는 src/feedback.js에서 관리한다. 레벨별 변화량은 현재 장비를 유지한 상태로 계산한다. 201회차 성장표의 마나 열을 실제 산식에 맞추었다.

npm test와 npm run test:e2e -- polish221.test.js --workers=1로 확인한다. 모바일 320px에서 방어 시간, 음향 창, 경험치 막대, 능력치 변화를 확인했다. 다음 실기기 검수에서는 스피커로 연속 공격음을 듣고 화면 상단의 피해 숫자와 HUD가 겹치는 상황을 점검한다.

### 182~201회차 · 전투와 성장

[회차별 결과와 산식](review-201.md)을 먼저 확인한다. src/stats.js에서 레벨과 직업으로 성장과 확률을 계산한다. 저장 파일에 능력치를 별도로 더하지 않는다. src/combat.js에서 직접 타격, 지속 피해, 적대 주문을 구분한다. 게임에 game.combatRandom 함수를 주입하면 테스트 중에만 판정을 고정할 수 있다. 공격 예고는 동작과 시전명으로 전달한다. src/impact.js의 흔들림은 피격 월드에만 적용한다. 소리 출처는 [크레디트](audio-credits.md)에 있다.

검사는 npm test와 npm run test:e2e -- polish201.test.js --workers=1로 진행한다. 다음 실기기 검수에서 모바일 스피커의 적 공격음과 연속 피격의 체감 강도를 점검한다.

### 181회차 · 이동과 화면

실제 월드의 길 안내는 파란 방향 화살표를 사용한다. 두 지도에는 경로를 유지한다. 선택 상태는 적의 체력바 테두리에서 확인한다. src/engine.js의 캔버스 해상도와 src/travel-camera.js의 최종 픽셀 정렬을 함께 확인한다. CSS 화면 좌표와 물리 픽셀을 혼용하면 이름표 터치가 어긋난다. 이름표 위치는 src/map-labels.js에서 계산한다. 다음 실기기 검수에서는 저사양 휴대폰의 이동 프레임과 북쪽으로 넘어갈 때 연속 확대되는 구간을 우선 확인한다.

### 161~180회차 점검

[회차별 변경과 검증](review-180.md)을 참고한다. 도감 검색·비교와 서식지 연결은 src/guide.js, 일지와 가방은 src/game-menus.js, 도감 창 연결은 src/app.js에 있다. 즐겨찾기는 브라우저별로 저장하고 캐릭터 저장에는 쓰지 않는다. 일지의 지도 버튼은 현재 추적 목표를 유지한다. 가방 분류는 위치를 바꾸지 않고 비대상 칸을 흐리게 표시한다.

검사는 `npm test`, `npm run test:e2e -- rounds.test.js collection.test.js startup.test.js --workers=1`로 실행한다. 도감 변경 후 `npm run build:guide`로 독립 파일을 재생성한다. 일반 실행은 4173 로컬 전용이다. 클라우드 개인 프리뷰는 `node server.mjs --cloud-preview`로 3000 포트를 사용하며 이 환경의 프리뷰 실행기에 등록했다. 새 프리뷰 주소에서는 로컬 저장이 자동으로 옮겨지지 않는다.

### 플레이 감각과 유지할 결정

- 다른 일을 하다가 돌아와 이어가는 실시간 도트 RPG다. 걷기와 전투를 결과 계산으로 넘기지 않는다. 탭을 숨긴 동안에는 현재 진행이 멈춘다. 월드의 색은 이야기 진행을 따르고 UI와 퀘스트 아이콘은 색을 유지한다. 모바일 세로와 PC를 함께 확인한다.
- 기본 공격은 가까운 적에 자동 포커스하고 멈춰서 F로 시작한다. 이동 중에도 공격 게이지가 차며 정지해야 타격한다. 클릭 타깃과 자동 추격을 되살리지 않는다. 집중 사냥은 제자리에서 닿는 시체를 조사한다. 수동 사냥은 직접 조사한다.
- 도로에는 새 선공을 억제하되 추격 중인 적은 유지한다. 새 무리는 동종 4마리씩이며 배치·주문·도감이 같은 데이터를 읽는다. J → 도감 → 서식지에서 세 권역의 30개 번호를 비교한다.
- [장비](valleys.md)는 희귀 20벌, 전승 12벌, 유일 5벌, 전설 1벌이다. 한 벌은 8부위이며 18벌에만 조합 효과가 있다. 현재 3벌을 획득한다. 다른 게임은 역할과 파밍 구조만 참고한다. [효과음 출처](audio-credits.md)와 [아트 기준](art-direction.md)을 유지한다.
- 주민은 자신이 게임 안에 있다는 사실을 모른다. 제작자용 비밀과 등장인물의 대사를 구분한다. 항구는 2장 준비 자료다. 다음 요청이 항구 개발이면 먼저 솔의 최종 보고에서 종문으로 이어지는 조건과 첫 귀환 동선을 설계한다. 로그인·서버 무결성·동료 코드는 별도 후속 범위다.

### Linux 클라우드 준비

159회차에는 Node.js 24.22.3과 시스템 Chromium 156으로 npm test 및 collection.test.js를 확인했다. 이 환경에서는 임시 Playwright 설정에서 channel을 비우고 launchOptions.executablePath에 /usr/bin/chromium을 지정했다. 160회차부터 src/app.js에서 엔진과 그림 준비를 함께 시작한다. src/scene-art.js와 src/landscape.js의 그림 목록을 사용해 진행률을 표시한다. 시작 화면 변경 시 `npm run test:e2e -- startup.test.js collection.test.js --workers=1`로 느린 효과음, 그림 실패 후 슬롯 복귀, PC 장비 저장을 확인한다.

저장소 루트에서 Node.js 22 이상과 npm을 쓴다. Windows의 npm.cmd는 Linux에서 npm이다. 의존성 설치가 가능한 환경 설정 단계에서 다음을 실행한다.

```bash
node --version
npm ci
npx playwright install --with-deps chromium
```

환경 변수에 `PROTOTYPER_TEST_CHANNEL=chromium`을 지정한다. 설정 스크립트와 작업 셸이 분리될 수 있으므로 셸에서 직접 실행할 경우 아래처럼 다시 지정한다. Chrome이 설치된 기존 PC에서는 기본값 chrome을 유지해도 된다. Linux 이미지에 시스템 패키지 설치 권한이 없으면 브라우저 의존성이 준비된 이미지에서 설치한다.

```bash
export PROTOTYPER_TEST_CHANNEL=chromium
npm test
npm run test:e2e -- --workers=2
npm run test:travel -- --workers=2
for role in knight beast priest herbalist rogue hunter; do
  node tests/playthrough.mjs "$role" || exit 1
done
```

직접 플레이는 별도 셸에서 `npm run dev` 실행 후 같은 환경의 http://127.0.0.1:4173/?profile=level1-158 에 접속한다. 이 URL은 공용 배포 주소가 아니다. 자동 검사는 자체 서버 4174를 실행한다. 4173에서 서버를 띄우지 않아도 된다. 새 세션에 개인 브라우저 저장이 넘어오지 않는다. 기존 사용자의 저장을 지우거나 테스트 저장으로 교체하지 않는다.

### 첫 검수와 종료 조건

1. 분리된 새 슬롯에서 모아의 순찰을 받고 단에게 첫 기술을 배운다. 동문 밖에서 수동·집중 사냥을 모두 해 보고 처치와 시체 조사 각 16회 후 보고한다.
2. 보급 6에서 수레를 조사한 뒤 제단의 두 신호와 정예 처치 분기를 각각 검증한다. 오답 후 선공, 보상 중복, 보고 뒤 추적 복귀를 확인한다.
3. 여덟 보급을 마치고 담비 잔상과 본체를 조사해 우물에 씨앗을 심는다. 5레벨 이상에서 북쪽으로 건너 솔을 만난다. 마지막 보고 후 재접속한다. 단계별 저장, 시뮬레이션, 사람이 조작한 브라우저 검수는 구분해 기록한다.
4. 다음 라운드마다 발견 → 기획 수정 → 구현 → 단위·기능 테스트 → 독립 검수와 재수정을 한 사이클로 기록한다. 확인하지 못한 환경은 미검증으로 남긴다. 지난 검수는 Windows의 Chrome·Edge와 터치 에뮬레이션이다. 실제 휴대폰이나 Linux 클라우드에서 재현했다는 의미는 아니다.

### 저장소 안의 검수 근거

[회랑 서식지](review-158/verify-158-pc-direct-north-roads.png) · [서리](review-158/verify-151b-touch-frost-idle-windup.png) · [지진](review-158/verify-151b-touch-crack-idle-windup.png) · [치유](review-158/verify-151b-touch-bloom-idle-windup.png) · [구조 신호](review-158/verify-157g-touch-horn-talk-right.png) · [가방](review-158/verify-158-touch-bag-scrolled.png)

2장 인물 시안은 [연이](review-158/harbor-yeoni.png), [다온](review-158/harbor-daon.png), [보라](review-158/harbor-bora.png), [해람](review-158/harbor-haeram.png)이다. 1장 전체는 [설정집](lore/README.md)에 있다. 독립 HTML·JSON 및 시트 재생성은 아래 5번을 따른다. 렌더링 결과물은 dist/guide에 쓰며 Git에서 제외한다.

## 현재 기준 · 158회차

1. [권역과 보상](valleys.md), [현재 기획](game-design.md) 끝부분, [회차별 검증](iterations.md) 146~158, [1장 인물 관계](lore/README.md)를 먼저 읽는다. 아래 145 이전의 수량과 사냥 동선은 그 당시 기록이다. 이 단계는 로컬 저장 웹 프로토타입이다. 로그인, 동료 코드, 서버 검증, 항구 진입은 열리지 않았다.
2. 기존 주소는 http://127.0.0.1:4173/?build=158 이다. 분리한 검수 슬롯은 ?profile=level1-158 이다. 앱에서 허용 목록을 확인한다. 임의 profile 값을 주면 기본 저장에 접속할 수 있으므로 자동 검사는 새 브라우저 컨텍스트만 쓴다. 프로필과 포트를 바꾸면 같은 저장이 보이지 않을 수 있다.
3. src/lands.js는 지형 원점과 크기, landscape.js는 경계 중첩, habitats.js는 길과 군집, world.js는 개체 원형과 특수 배치다. valley-route.js와 trail.js, quests.js가 안내한다. 지형을 바꾸면 tests/unit/route-walk.test.mjs 및 lands.test.mjs를 함께 돌린다. src/state.js의 version 3, campaign 2 전환은 옛 보고 가능 저장을 보존한다.
4. src/enemy-spells.js의 반경이 표시 및 피격의 기준이다. src/combat.js는 선공·추격과 시전, src/horns.js는 수레의 선택 의뢰, src/expansion.js는 잔상과 숲 진행을 맡는다. 기존 스폰 ID나 세트 행을 임의 재정렬하지 않는다. 현재 드롭은 src/sets.js의 0·1·30행이다. 신규 부위가 소유하기 전에 가방에 보이지 않게 한다.
5. 도감은 src/guide.html, guide.js, field-notes.js다. npm.cmd run build:field로 지형 축소판, npm.cmd run build:sets로 계열 그림, npm.cmd run build:guide로 독립 HTML과 JSON을 만든다. node docs/lore/export-harbor.mjs로 dist/guide/sheets에 항구 4인 보드를 만든다. node docs/lore/build.mjs dist/guide 및 node docs/lore/export-sheets.mjs dist/guide로 1장 자료와 22인 보드를 만든다. 빌드 도구는 설치된 Chrome 또는 위의 Playwright Chromium을 쓴다.
6. 검사는 npm.cmd test, npm.cmd run test:e2e -- --workers=2, npm.cmd run test:travel, npm.cmd run test:campaign -- hunter 순이다. 마지막 인수는 knight, beast, priest, herbalist, rogue, hunter 중 하나다. 모든 직업을 확인하려면 PowerShell에서 foreach ($role in 'knight','beast','priest','herbalist','rogue','hunter') { node tests/playthrough.mjs $role } 를 실행한다. 진행 검사는 seed 173, 50ms 시간 간격, 직접 이동 입력으로 시작하며 순간 이동과 미리 준비한 퀘스트를 쓰지 않는다. 수리와 선택 신호 의뢰는 별도 검사다.
7. 다음 검수에서는 새 난수와 각 직업의 초보 조작 실수까지 포함해 난이도를 다시 측정한다. 제단의 비선공은 수락 뒤부터다. 이전에 피격된 경우 기존 위협이 유지된다. 자동 사냥을 켠 채 적을 지나갈 때는 자신이 먼저 칠 수 있다. 실기기 성능과 로그인 서버는 확인 대상 밖이었다.

## 보존 기록 · 145회차

1. [회차별 작업 기록](iterations.md)과 [원화 목록](art-direction.md)을 확인한다. 기존 프로필 그대로 이어서 할 수 있다. 새 지형과 겹친 좌표는 불러올 때 src/state.js에서 가까운 통행 위치로 복구한다. 이동 검수를 위해 개인 저장을 지우지 않는다.
2. 북쪽 중심선은 x=292다. 닫힌 다리는 y=38에서 막히고, 복원한 뒤 y=−50을 지나면 숲지기 솔(341, −118)을 만난다. 다리 난간을 돌아갈 필요는 없다. 솔과 대화할 수 있는 거리에서 안내가 달라진다. 동문은 y=465 근처다. 흰꽃나무 북쪽으로 이동하거나 아랫길 y=590을 지나 동쪽 샘터로 간다. 경고 말뚝은 충돌이 없는 장식이다. 샘물 남쪽의 모래는 y=630으로 걸을 수 있어야 한다. 물과 돌은 통과할 수 없다.
3. src/travel-camera.js에서 월드 시점과 지도 범위를, src/map-labels.js에서 지명 배치를 조정한다. src/quests.js와 src/trail.js가 경유점과 문구를 정한다. 지형에 새 통행 제한이 생기면 tests/unit/route-walk.test.mjs의 양방향 경로, tests/e2e/crossings.test.js의 실제 통행을 함께 확인한다.
4. 아래 명령을 저장소 루트에서 실행한다. 이동 전용 검증은 게임 진행과 전투를 별도로 확인한 뒤 수행한다. tests/travel/roundtrip.spec.js는 격리된 복원 저장에서 키보드 또는 가상 스틱으로 27곳을 거쳐 지도 전환, 모바일 회전, 광장 재접속을 확인한다. 특정 크기만 볼 때는 `npm.cmd run test:travel -- --grep "320×568"`을 쓴다. CI가 느리면 `--workers=1`을 붙인다.
5. 다음 검수에서는 실기기의 터치와 화면 여백, 저사양에서 대형 PNG를 처음 읽는 비용을 우선 확인한다. Chrome과 Edge의 모바일 검수는 터치 에뮬레이션이다.

## 131회차 이야기와 도감

1. [여덟 매듭의 물길](lore/README.md)의 사건 연표, 구역, 관계, 시트, 퀘스트를 먼저 읽는다. 22개 시트는 주인공의 직업 6종, 현장 주민 5명, 이야기 속 인물 3명, 골렘을 포함한 몬스터 8종이다. 나루·측량사·관리 Agent는 아직 필드에 서지 않는다.
2. 제작자만 아는 정보와 관계는 `docs/lore/canon.mjs`에 둔다. 주민 대사와 단서는 `src/chronicle.js`, 실습은 `src/forge.js`, 보급은 `src/provisions.js`, 숲은 `src/expansion.js`에서 관리한다. `src/memories.js`는 기존의 저장 진행을 읽어 마을 기록을 만든다. 완료 목록과 별개다.
3. `docs/lore/model.mjs`로 실제 게임 식별자와 지역, 보상, 시트 그림을 연결한다. 아래 명령으로 저장소 루트에서 재생성한다. build.mjs는 docs/lore 내 README와 plates도 갱신한다. 생성한 문서만 고치면 다음 작업 때 덮어쓴다. Edge를 쓸 때는 앞서 `$env:PROTOTYPER_TEST_CHANNEL='msedge'`를 실행한다.

```powershell
npm.cmd ci
npm.cmd run build:terrain
node docs/lore/build.mjs
node docs/lore/export-sheets.mjs
npm.cmd test
npm.cmd run test:e2e -- --workers=2
npm.cmd run test:travel
```

4. 도감은 `docs/lore/wellside-guide.html`, 개별 보드는 `docs/lore/sheets`에 나온다. 두 스크립트에 같은 출력 폴더를 첫 인수로 전달해도 된다. 인수인계 ZIP에서는 루트의 HTML과 sheets를 바로 열 수 있다.
5. 다음 장 도입 후보는 여덟째 집의 명부다. 수호수 보고 뒤 쪽지에서 시작한다. 명부 의뢰와 이야기 인물의 현장 등장은 미구현이다. 첫 순찰부터 보고·취소·장착·가방 복귀, 복원 전후 길과 북쪽 귀환, 일지에서 미래 정보 노출 여부를 PC와 세로 터치로 재검사한다. 세이브는 기존 v3를 유지한다.

## 회차와 진행 단계

19~28 회차에서 첫 공격 입력과 이동 중 준비, 부활·장비 내구도, 대장간 강화·수리 실습, 퀘스트 대화와 상호작용을 반복 개선했다. 29회차에 무기·기술 효과음과 부활 연출을 개편했고 30~49회차에는 초기 플레이 UX와 접근성을 개선했다. 50회차에 캐릭터·장비 메뉴를 추가했다. 51~60회차에는 레벨 1의 직업 선택부터 첫 순찰, 보고, 직업 훈련과 상점, 장비 정비까지 실플레이에서 재현한 문제를 회차별로 수정했다. 61~70회차에는 선택 우물 의뢰의 진입·추적·조사, 새로고침 이후 훈련, 일지, 전투 중 빠른 물약, 집중 사냥 정지, 막힌 회피, 정예 경계를 다듬었다. 71~90회차에는 원거리 교전·귀환, 착용 장비와 가방, 대화·실습 입력 간격, CC0 전환음과 집중 사냥 재개를 다듬었다. 91회차에는 첫 순찰 뒤 여덟 부위의 장비 보급, 아이템의 흑백·컬러 아틀라스, 수락·완료·레벨업 음향을 추가했다. 92회차에는 16:9보다 넓은 창에서 장면을 가운데로 제한하고 좌우에 검은 여백을 두었다. 93회차에는 장비 창을 보유 목록으로 좁히고 가방에 장비와 수량을 묶은 전리품을 함께 표시했다. 미니맵과 확대 지도에서 우물 메인 목표와 튜토리얼 목표가 다른 색과 형태로 보인다. 94회차에는 완료 의뢰 제거, 성문과 실습 목표 추적 수정, 진행 중 의뢰의 지도·월드 행동 아이콘, 99개 묶음과 가방 18칸, 들판 1~3레벨 몬스터를 적용했다. 95~124회차는 동쪽 샘터와 빛실 담비, 씨앗을 통한 시작 지역 복원, 5~10레벨 겹빛 숲, 양 지역 장비와 처치 시 확률 결정, 여섯 직업의 두 번째 기술을 구현했다. 회차별 검증 결과와 수정 근거는 [반복 기록](iterations.md)에 있다. 현재 디자인과 가격은 [게임 기획서](game-design.md), 스프라이트와 컬러 UI는 [아트 방향](art-direction.md)을 기준으로 한다.

## 실행과 검증

- Windows에서 `npm.cmd ci`와 `npm.cmd run dev`를 실행하고 [현재 빌드](http://127.0.0.1:4173/?build=145)를 연다.
- [README](../README.md#플레이-흐름)에는 순찰, 사냥과 시체 조사, 보상, 기술 실습 동선이 있다. 일지는 `J`, 가방은 `B`·`I`로 연다. 미니맵 아래에서 **캐릭터 정보**와 **장비**를 각각 바로 연다. 장비는 `C`, 캐릭터 초상, 가방의 장비 보기로도 열 수 있다. 대장장이 한은 작업장 앞 `(478, 399)`, 상인 류는 `(550, 385)`에서 `E`, 클릭 또는 탭으로 만난다.
- [레벨 1 검증용 빌드](http://127.0.0.1:4173/?build=145&profile=level1-91)는 별도 저장 공간이다. [70회차 캐릭터 이어 하기](http://127.0.0.1:4173/?build=145&profile=level1-70), [60회차 캐릭터 이어 하기](http://127.0.0.1:4173/?build=145&profile=level1-60)와 [28회차 캐릭터 이어 하기](http://127.0.0.1:4173/?build=145&profile=level1-28)도 지원한다.
- 단위 테스트는 `npm.cmd test`, 실제 브라우저 기능 테스트는 `npm.cmd run test:e2e`다. Chrome과 Edge의 세로형 터치 검증은 휴대전화 에뮬레이션을 쓴다.

보급을 이미 끝낸 94 이하 저장은 초기 장비와 레벨을 두고 색 흔적부터 시작한다. 복원 보상 이후 최소 Lv5와 북쪽 통로 조건을 얻는다. 새 숲 좌표는 음수 y를 사용하며 기존 마을과 들판의 좌표는 그대로다.

## 코드 진입점

| 위치 | 담당 |
| --- | --- |
| `src/engine.js`·`server.mjs` | Phaser 장면과 CanvasTexture, 포인터, 음량·동시 재생과 로컬 ESM |
| `index.html`·`src/styles.css`·`src/app.js` | 장면 내 컬러 HUD와 행동 슬롯, 입력과 표시 상태 |
| `src/expansion.js`·`src/field-skills.js` | 빛실 씨앗, 겹빛 숲 진행 단계와 퀘스트 기반 경험치, 두 번째 직업 기술 사양 |
| `src/equipment-icons.js`·`src/items.js` | 흑백·색상 장비 아이콘, 등급·요구 레벨·능력치·획득처 |
| `src/quests.js`·`src/provisions.js`·`src/game-menus.js`·`src/quest-input.js` | 첫 순찰과 훈련, 미니맵 경로, 일지·가방·상점 전환과 UI |
| `src/items.js`·`src/inventory.js` | 품목과 가격, 거리와 잔고, 가방 용량, 슬롯 검증을 포함한 구매·판매·물약 사용·파괴 |
| `src/motion.js`·`src/combat.js`·`src/game.js` | 자동 포커스, 첫 공격과 이동 중 준비, 피해와 부활, 집중 사냥 안전 조건 |
| `src/forge.js`·`src/forge-view.js` | 수리 견적, 강화 확정, 무료 수리·강화 실습과 1회 수리권 |
| `src/equipment-view.js` | 무기 기본·적용 간격, 실제 계산된 능력치, 장비 슬롯과 수치 비교 |
| `src/combat-text.js`·`src/skill-effects.js`·`src/revival-fx.js` | 떠오르는 피해 수치, 직업 기술, 부활 빛과 기상 |
| `src/scene-art.js`·`src/presentation-atlases.js`·`src/renderer.js` | 자세 아틀라스의 발 고정점, 전투 이펙트와 HUD 도트 아이콘 |
| `src/state.js` | 능력치·경험치, v1·v2 호환과 v3 내구도·강화·사망 저장 |
| `src/art/items-gray.png`·`src/art/items-restored.png` | 48px 셀의 4×6 아이템 아틀라스, 동일한 알파의 흑백·복원 팔레트 |
| `src/art/`·`src/audio/` | 확정 월드와 미니맵, 애니메이션·UI 아틀라스 및 효과음 WAV |

보급 진행은 `quests.provisionIndex`와 `quests.provisionStage`를 저장한다. 슬롯의 기존 장착/보관 플래그는 `player.gear`, 품목 ID 예외는 `player.gearItems`, 같은 부위의 여분은 `player.reserveGear`에 개별 내구도·강화 단계와 함께 저장한다. 이전 저장은 품목 ID 없이 기존 장갑·조끼·장신구를 복원한다.

가방의 `stack:<품목 ID>:<묶음 번호>` 선택은 표시용이다. `src/items.js`의 `materialStacks`가 만든 묶음과 실제 `player.materials` 인덱스를 `src/game-menus.js`에서 사용한다. 전리품 배열과 장비 구조는 기존 저장과 호환된다. `src/quests.js`는 현재 추적과 수락한 목표의 위치·행동을 반환한다. `src/renderer.js`는 두 지도에 안내를 그리고 실제 월드의 체력바 및 상호작용 위치에 `src/quest-map-icons.js`의 아이콘을 붙인다. 저장에 몬스터 레벨이 있으면 최대 체력을 다시 계산하고, 이전 저장에 레벨이 없으면 지역 최저 레벨로 읽는다.

## 검수에서 확인할 부분

- 새 캐릭터에게는 기본 무기만 표시하며, 같은 부위의 예비 장비를 장비 창에서 선택해 강화·내구도를 보존하며 교체한다. 320px 가방에서 장비와 재료의 격자 크기, 수량, 사용·파괴로 한 개 감소하는 동작과 새로고침 결과를 확인한다.
- 두 지도와 월드에서 여러 진행 목표, 성문 귀환, 골렘에서 단으로 바뀌는 목표와 완수 후 제거를 확인한다. 몹의 체력바 왼쪽 아이콘이 움직임과 사망·습득에 반응하고, 대상 HUD의 레벨과 체력이 재접속 후 보존되는지 확인한다.

- 같은 높이에서 창을 1280→2560→3440px로 넓혀도 16:9 카메라와 조작 좌표가 유지되는지 확인한다. 가로 터치에서는 이동 스틱과 지도를 확인하고 세로로 돌리면 화면 전체 폭이 채워져야 한다.
- 첫 순찰 보고 뒤 여덟 보급 장비의 순서와 기존 강화·내구도 보존을 확인한다. 가방 18칸이 가득 차면 보상을 받을 수 있게 한 칸을 비운다. 98→99→100개의 묶음 변화, 재접속, 살 수 있는 품목과 습득 가능 조건을 함께 검증한다. 우물 복원은 실제 아이콘 팔레트와 레벨/퀘스트 음향 전환을 검증한다.
- 화면 안에서 체력과 마나, 기술 슬롯, 추적 목표를 색으로 구별할 수 있는지 확인한다. 일지와 가방은 게임 장면 위에서 열리고 뒤쪽 월드가 보인다.
- 처음에는 직업 선택의 사거리와 기술 미리보기, 모아 대화, 성벽에 접근할 때 바뀌는 왕복 미니맵 표식을 본다. 사냥 후에는 순찰 시체의 금색 표식, 보상 확인과 훈련관 추적을 순서대로 확인한다.
- 기사 실습에서 골렘의 시선이 옮겨갔다는 메시지와 기술 슬롯의 보고 대기 표시를 확인한다. 순찰을 고정한 채 첫 기술 실습 중 새로고침해 같은 장소에서 이어간다. 과거 저장은 단의 실습 이어하기를 확인한다. 다른 직업도 첫 기술의 실제 효과와 음향 재생을 점검한다.
- 쓰러지면 확인 전에 위치, 사망 패널과 내구도를 저장한다. 부활 뒤 내구도 배너와 지도 주황 고리로 대장간을 찾는다. 무료 실습의 미리보기와 결과, 수리권과 실제 강화를 검증한다.
- 순찰 동전으로 상인 류의 물약을 사고 전리품을 판다. 작은 터치 화면에서 구매 결과와 장비 바로가기가 목록 아래에 고정되는지 확인한다. 가방에서 파괴를 취소했다가 확정한 뒤 새로고침해 잔고와 남은 물건을 확인한다.
- 물약이 있는 상태에서 교전 중 모바일 버튼이나 H로 사용한다. 자동 사냥이 정지한 상태에서 실제 피격과 이동 후 안내 해제를 확인한다. 회피는 벽을 향한 입력과 옆으로 돌리는 입력을 검증한다. 정예를 사거리 밖에서 볼 때부터 지역 경고와 붉은 지도 경계를 확인한다.
- 최대 사거리의 사냥꾼·사제·약초술사로 먼저 타격해 적의 체력과 실제 추격이 유지되는지 확인한다. 개별 적 귀환과 교전 저장, 성문 기둥에서의 진전 여부, 사냥을 재개하기 위한 안전 조건을 검증한다.
- 가방이 18/18인 상태에서 장비 상태, 강화·내구도, 맨손 전환과 장착 복귀, 무료 실습과 의뢰 연타 차단, 전환음을 확인한다.
- 가로·세로 터치, 확대 지도, 별도 전투 상태, 음량과 음소거 저장, 모션 감소 복귀를 브라우저에서 확인한다. 효과음 출처는 [효과음 크레디트](audio-credits.md)에 있고 물리 휴대전화의 청감은 후속 확인 항목이다.


## 158회차 검수 마감

[상세 검증 결과](iterations.md) 끝부분 참조. 단위 120, Chrome 88, Edge 88, Edge 화면 왕복 12건이 통과했다. 추가로 세로 화면에서 스틱으로 동문을 나간 뒤 사냥·시체 조사·가방 열기를 각 브라우저 3회씩 재검사했다. 검수 자료와 1장·항구 시트는 프로토타입 158 배포 폴더의 report.html, guide.html, wellside-guide.html과 sheets에서 확인한다. 최종 보고 후 2장 입장은 아직 닫혀 있다.
### 나루 281~284 · 검수 재현

- 길가 두 개체의 최초 레벨만 1이다. 다른 개체와 재생성은 원래 범위이며 기존 저장의 3레벨·남은 체력도 유지한다. 순찰 수치가 사라지면 안 되므로 320 세로 전투 때 두 숫자만 남긴다.
- `node --test --test-concurrency=1 tests/unit/*.test.mjs`에서 32파일 모두 통과했다. `npm run build` 후 새 JS 모듈 4개와 출력물의 동일성을 확인했다.
- `node_modules/.bin/playwright test --config ../qa245.config.mjs --workers=1 --trace off` (클라우드 Chromium, 127.0.0.1:3000, 작업 중 개발본, 194건 중 최초 189건 통과). 브라우저 기본 제한 100초, 단언 45초. 첫 사냥·모바일 스틱·기억 검색·순찰 뒤 우물 대화·정예 체력을 수정 후 각각 재실행해 5건 모두 통과했다. 마지막 버전으로 전체 묶음을 다시 실행한 결과와 구별한다.
- PC `tests/e2e/prototype.test.js`의 ‘마을 의뢰, 도보 이동’은 실제 시간을 쓴다. 다른 Chromium과 분리해 한 번에 실행한다. 284 당시 6.4분에 순찰 16/16, 나루의 빵집 개, 모아 보고, 우물 수리, 재접속 검사까지 통과했다. 브라우저 검증 경과 시간으로 1장 플레이타임과 구별한다.
