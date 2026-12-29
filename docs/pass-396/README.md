# 12월 29일 오후 2시 플레이 검수

개발 서버에서 담은 Chromium 화면이다. 세로 320×568, 가로 568×320, PC 1280×800을 비교했다. 저장을 불러와 원하는 장면을 반복한 검사와 새 기사로 시작한 첫 순찰 검사를 구분한다. 단계별 결과는 [회차 기록](../review-patrol.md)을 참조한다.

| 확인한 장면 | 휴대폰 세로 | 휴대폰 가로 | PC |
|---|---|---|---|
| 고정쇠와 장부가 함께 있는 작업장 | [전](before397320prints.png) · [후](final397320prints.png) | [전](before397568prints.png) · [후](final397568prints.png) | [전](before3971280prints.png) · [후](final3971280prints.png) |
| 모아 앞에서 작업장으로 가는 길 | [전](after398320face.png) · [후](final401320face.png) | [전](after398568face.png) · [후](final401568face.png) | [전](after3981280face.png) · [후](final4011280face.png) |
| 수리 일지 | [물통](art400inspect320well.png) · [고정쇠](art400repair320well.png) | [우회 경로와 축](route400f.png) | [축](final4001280well.png) |
| 장작을 주운 순간 | [획득](after403320loot.png) | [획득](after403568loot.png) | [획득](after4031280loot.png) |
| 첫 가방 | [전](after403320bag.png) · [후](final404320bag.png) | [미리보기](final404568bag.png) | [미리보기](final4041280bag.png) |
| 낡은 부적을 얻은 뒤 | [공격력 비교](qa404320auto.png) | [공격력 비교](qa404568auto.png) | |

- [밤빵을 남겨 두겠다는 나루의 배웅](bye568.png)은 가로 화면에서 진행 수치와 함께 보인다.
- 장작과 일반 전리품이 겹치면 [이름표가 가리던 장면](qa402821target.png)에서 [직접 터치할 수 있도록 자리를 비운다](fixed402821target.png). 동일 좌표에서 동전 3개와 장작을 얻고 나머지 동전 2개도 확인했다.
- 플레이 중 전투 상태와 대상의 레벨이 바뀔 수 있다. 화면별 체력 값은 밸런스 비교 자료로 사용하지 않는다.

**405회차** 장작 [줍기 전](check405821target.png) · [일지 열기](check405821journal.png) · [직접 줍기 후](check405821picked.png) · [가로](final405568drop.png) · [PC](final4051280drop.png)

**406회차** 집중 사냥 중 사거리 안에서 다시 나타날 적의 남은 시간
- [세로 320](wait406320.png) · [가로 568](wait406568.png) · [PC 1280](wait4061280.png)
- 별도 세션의 [대기](qa406wait.png) → [공격 재개](qa406attack.png) → [처치와 장작 회수](qa406kill.png). 대기 중에 공격 버튼을 다시 누르지 않았다.

가로 화면에서 기사로 들짐승의 재등장 시간을 기본값 35초로 둔 별도 검사도 진행했다. [집중 사냥 시작](actual406wait.png) 후 [공격 중 표시](actual406attack.png)까지 36.053초, [장작 1개 회수 확인](actual406kill.png)까지 49.554초였다. 후자는 화면 캡처 처리 시간을 포함한다. 레벨 2 한 번의 관측이며 평균 전투 시간으로 해석하지 않는다. 기존 41초 제한은 재등장을 기다린 뒤 정상적으로 처치할 때도 초과할 수 있었다.
