# 나루의 첫 배달 · 화면 비교

Chromium에서 새 기사로 시작한 320×568 화면이다. 왼쪽은 347회차, 오른쪽은 359회차 빌드에서 같은 대화 순서로 촬영했다.

| 장면 | 변경 전 | 변경 후 |
|---|---|---|
| 첫 화면 | ![계정과 직업 목록](start-before.png) | ![나루가 첫 배달을 떠나며 여섯 직업을 고를 수 있다](start-after.png) |
| 여행자가 본 수레 · 2쪽 | ![광장 대화](cart-before.png) | ![조금 전 동문 밖의 수레와 마른 돌 위 장작](cart-after.png) |

[1280×800 시작 화면](start-desktop.png)에서도 그림과 직업 선택이 한 화면에 들어온다. 이름은 비워도 된다. 시작 화면에서 소리를 끄면 수레가 걸리는 소리와 나루가 천을 펼치는 소리도 나오지 않는다.

## 직접 확인할 갈림길

- **8쪽에서 질문하기** — ‘누가 살아?’를 누르면 나루가 빵 냄새와 한쪽 귀 얘기를 한다. 이때 저장한 캐릭터의 책갈피에는 ‘나루의 귓속말 · 8/10’이 적힌다. 다음 쪽으로 건너뛰어도 순찰을 진행할 수 있다.
- **실밥 여덟 개** — 질문한 여행자와 바로 출발한 여행자의 일지와 모아에게 듣는 단서를 비교한다. 나루에게 건네기 전까지 짧은 실의 정체를 직접 밝히지 않는다.
- **열여섯 개를 건넨 뒤** — 질문을 했다면 ‘살금살금’ 약속이 보고 첫 대사로 돌아온다. 우물 이야기를 이어서 들으면 나루가 왜 물을 한 숟갈만 달라고 하는지 알 수 있다. 우물을 먼저 찾아간 여행자는 모아가 물 한 잔을 권하는 장면으로 시작한다.

## 568×320에서 순찰을 시작한 순간

356회차 독립 검사에서 긴 안내가 사냥·조사 횟수를 덮었다. 358회차에는 짧은 배웅과 진행 수치, 모아 대화 버튼이 따로 보인다. 두 장면의 사냥꾼은 이름이 다르며 오른쪽은 질문한 경로다.

![긴 조작 안내와 겹친 횟수](go-before.png)

![나루의 배웅 위에 드러난 횟수](go-after.png)

## 쓰러진 여행자 · 361회차

독립 검증에서 실밥 네 개와 무기 내구도 손실을 함께 확인했다. 수집 수량만 남는다. 처치 후 아직 조사하지 않은 몬스터는 실밥에 포함되지 않는다.

![나루에게 줄 실밥 4개를 확인할 수 있는 부활 창](thread-kept.png)

[회차별 검수표](../review-patrol.md) · [인수인계](../handoff.md)

## 검증 방법

저장소 루트에서 아래 명령으로 빌드와 단위 검사를 실행했다.

```sh
npm run build
node --test --test-concurrency=1 tests/unit/*.test.mjs
```

브라우저는 Playwright의 로컬 설정으로 시스템 Chromium을 사용했다. 개발 서버와 별도로 `dist/wellside`를 로컬 3323번 포트에서 열고 작업자 하나로 검사했다. 저장소 기본 서버에서 같은 경로를 다시 확인할 때는 아래 테스트를 사용한다.

```sh
npm run test:e2e -- opening.test.js arrival-fit.test.js accounts.test.js startup.test.js naru.test.js stitches.test.js journey.test.js prototype.test.js:64 tutorial.test.js:90 --workers=1
npm run test:e2e -- prototype.test.js:388 prototype.test.js:217 prototype.test.js:266 prototype.test.js:416 well-story.test.js --workers=1
```

장시간 검사 `prototype.test.js:91`는 별도 실행했다. 실밥 네 개를 모은 후 기사가 쓰러져 미완료다. 단계별 검증 결과와 구분해 [인수인계](../handoff.md)에 남겼다.
