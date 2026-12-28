# Naru 운영

운영 주소는 https://naru-gomyk.vercel.app 이다. Vercel 프로젝트는 naru-gomyk이며 266회차에 처음 배포하고 361회차에 사용자 요청으로 운영본을 갱신했다. 다음 정기 배포는 366회차다.

361회차 배포는 커밋 `b93d6e9`의 정적 빌드다. 운영 주소에서 시작 그림과 기사 선택 후 첫 대사를 Chromium으로 확인했다. index.html, arrival.js, stitches.js와 cart-wood.wav가 빌드와 일치했다. 소스의 레벨 1 테스트 프로필은 계정과 분리된다.

## Google 설정

1. [Google Cloud](https://console.cloud.google.com/apis/library/drive.googleapis.com)에서 같은 프로젝트의 Google Drive API를 사용 설정한다.
2. Google Auth Platform에서 앱 이름 Naru와 지원 메일, 사용자 범위를 정한다. 테스트 중에는 테스트 사용자에 계정을 추가한다. 데이터 액세스는 https://www.googleapis.com/auth/drive.appdata 만 사용한다.
3. [클라이언트](https://console.cloud.google.com/auth/clients)에서 웹 애플리케이션을 만든다. 승인된 JavaScript 원본에 https://naru-gomyk.vercel.app 을 추가한다. 팝업 토큰 모델이라 리디렉션 URI나 클라이언트 보안 비밀번호가 필요하지 않다.
4. Vercel Production 환경 변수 GOOGLE_CLIENT_ID에 공개 웹 ID를 등록하고 다시 빌드한다. 사전 빌드 배포 시에도 반드시 같은 값을 빌드 환경에 설정한다. 빌드 후 dist/wellside/src/google-config.js에서 설정 유무를 확인한다. 미설정 시 버튼은 준비 중으로 표시한다.
5. 새 브라우저에서 로그인, 기존 저장 복사, 새 캐릭터 생성, 저장 후 선택, 다른 기기에서 재접속을 검사한다. 두 계정과 권한 취소도 확인한다.

## 저장 범위

게스트는 현재 주소의 localStorage를 쓴다. 환경설정(음향)에서 파일로 저장한 뒤 다른 주소의 첫 화면에서 불러올 수 있다. 전송받은 저장은 별도 캐릭터로 생성된다. 계정은 게임 전용 Drive 숨김 폴더에 캐릭터별 JSON을 둔다. 토큰은 메모리에만 유지하며 새로고침 시 다시 로그인해야 한다. 로그아웃은 게임 세션에서 연결만 해제한다. 브라우저에 미전송 초안이 남을 수 있어 공용 기기에서는 전환 전 동기화를 확인한다. 15초 간격 및 전환 시 업로드를 시도한다. 종료 직전 요청은 브라우저가 중단할 수 있다. 다른 기기 저장을 감지하면 별도 복구하며 동시 수정의 완전한 잠금은 보장하지 않는다. 서버 판정형 진행도는 아니다.

## 정적 배포

Node 22 이상에서 npm ci, npm run build를 차례로 실행한다. vercel.json은 dist/wellside를 배포한다. 사전 빌드에는 별도 배포 폴더에서 vercel link --project naru-gomyk 후 .vercel/output/config.json에 {"version":3}을 두고 .vercel/output/static을 dist/wellside 내용으로 교체한다. vercel deploy --prebuilt --prod 후 위 주소에서 새 브라우저로 접속한다. 계정 파일이나 .env 파일을 static에 복사하지 않는다.
