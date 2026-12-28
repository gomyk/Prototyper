# 우물가 효과음 크레디트

## 289 · 손잡이와 고정쇠

기존 Kenney 클릭 효과음 `quest-next.wav`를 290ms로 재생한다. 고장 상태에서는 405ms 뒤에 340ms짜리 울림을 한 번 더 재생한다. 고정쇠를 끼운 뒤에는 원래의 의뢰 완료음과 한 번만 울린다. 게임의 음소거와 효과음 설정을 따른다.

## 279 · 구조 신호

동쪽 뿔의 줄을 당길 때에는 90회차의 Kenney `quest-next.wav` 클릭을 230ms와 460ms로 재생한다. 원본 파일은 바꾸지 않고 선택한 순서대로 재생 속도를 조절한다.

## 빌드 91

- `src/audio/quest-accept.wav`는 Kenney **Interface Sounds 1.0** `confirmation_002`의 CC0 WAV 변환본이다. [Kenney 원본 팩](https://kenney.nl/assets/interface-sounds) · [WAV 배포본 라이선스](https://github.com/Calinou/kenney-interface-sounds/blob/master/addons/kenney_interface_sounds/LICENSE.txt)
- `src/audio/quest-complete.wav`는 완료 시 재생하는 1.8초 연주 징글, `src/audio/level-up.wav`는 레벨업 시 재생하는 2.8초 오케스트라 징글이다. 두 징글은 이 빌드용으로 Sound에서 새로 생성해 WAV 원본을 게임 믹서로 재생한다. 보상과 레벨업이 동시에 발생하면 완료음 뒤에 레벨업 징글을 이어 붙인다.
- 여러 단계 진행 사이에는 기존 `quest-next.wav`를 사용한다. 채널은 게임 설정의 효과음 음량과 음소거를 공유한다.

## 빌드 90

퀘스트 대화와 대장간 실습 전환음 `src/audio/quest-next.wav`는 Kenney **Interface Sounds 1.0**의 `select_005`다. Calinou의 WAV 변환본을 사용했다. 원본 팩 라이선스는 CC0 1.0 Universal이며 게임 내 믹서에서 음량을 조정한다. [Kenney 원본 팩](https://kenney.nl/assets/interface-sounds), [사용한 WAV의 배포 저장소](https://github.com/Calinou/kenney-interface-sounds), [팩 라이선스](https://github.com/Calinou/kenney-interface-sounds/blob/master/addons/kenney_interface_sounds/LICENSE.txt).

## 빌드 49

무기 6종과 직업 기술 6종, 전리품·피격·쓰러짐·부활 효과음은 이 빌드용으로 OpenAI Sound에서 새로 만들었다. 앞의 무음과 긴 잔여 소음을 잘라 내고, 48kHz PCM WAV로 저장했다. 모션 감소 환경의 짧은 부활음은 동일 제작 소스를 편집했다.

`src/audio/hurt.wav`의 낮은 충격에는 **Kenney — Impact Sounds 1.0**의 `impactSoft_heavy_000.ogg`를 섞었다. 원본은 **CC0 1.0 Universal**이다. 원본 구간을 잘라 저역을 남겨 타격에 맞춘 뒤 생성 효과음과 합쳤다. [Kenney 배포자 페이지](https://kenney.itch.io/kenney-game-assets), [팩 라이선스 사본](https://github.com/GeorgeQLe/assets-sfx-combat/blob/main/LICENSES/kenney-impact-sounds-license.txt), [가져온 공개 사본과 크레디트](https://github.com/Barty-Bart/motion-graphics/blob/main/skills/sound-effects/LICENSES.md#bundled-sound-effects-sfx-all-cc0-10-public-domain-dedication), [CC0 라이선스 전문](https://creativecommons.org/publicdomain/zero/1.0/).

RPG 소리 후속 후보로는 [Action Game SFX Starter](https://sfxmint.itch.io/action-game-sfx-starter)의 CC0 검격·방패·활·마법 샘플을 살펴봤다. 이번 빌드의 런타임 파일에는 포함되지 않는다. 무료 다운로드와 소스 자산 재배포 범위는 팩별로 확인한다.

## 186~193회차 · 적의 공격과 주문

OpenAI Sound로 이 프로젝트에서 새로 만든 동물 소리와 숲 효과음, 얼음과 회복 소리를 사용했다. 개별 동작의 시작에 맞춰 무음을 자르고 속도와 높낮이를 조정했다. 짧은 페이드와 음량 정규화를 적용한 48kHz 모노 PCM WAV다. 아래 파일의 위치는 src/audio다.

- `enemy-wolf.wav` — 잿빛 들짐승 · 짧은 짖음과 물어뜯는 바람 소리
- `enemy-boar.wav` — 검은 멧돼지 · 거친 콧소리와 짧은 발굽 충격
- `enemy-elite.wav` — 회색뿔 정예 · 낮게 내린 포효와 묵직한 충돌
- `enemy-echo.wav` — 빛실 담비 잔상 · 빠르게 스치는 소리와 엷은 잔향
- `enemy-moss.wav` — 이끼뿔 토끼 · 나뭇가지가 가볍게 맞부딪히는 소리
- `enemy-briar.wav` — 가시등 · 가시가 갈라지며 채찍처럼 휘는 소리
- `enemy-forestboss.wav` — 그늘뿔 수호수 · 낮게 울리는 긴 포효와 나무가 꺾이는 소리
- `enemy-frost.wav` · 얼음 파열, `enemy-crack.wav` · 암석 충돌, `enemy-bloom.wav` · 회복 효과음
- `src/audio/cart-wood.wav`와 `src/audio/map-cloth.wav`는 도입 회상과 나루의 천 지도에 쓰는 효과음이다. 이 프로젝트용으로 Sound에서 개별 생성한 나무와 리넨 소리의 앞뒤 무음을 정리하고 24kHz 모노로 변환했다. 각각 0.88초와 0.79초이며 게임 효과음 설정을 공유한다.
