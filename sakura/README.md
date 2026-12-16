# Sakura

[웹에서 감상하기](https://rudwndgus.github.io/VIBE/sakura/)

약 16초 동안 초록빛 가지가 뻗고 나무껍질과 꽃이 나타납니다. 이후에도 꽃비와 생태계는 계속 움직입니다. 처음에는 맑은 노을로 시작합니다.

## 조작

- 드래그로 시점을 바꾸고 휠이나 두 손가락으로 거리를 조절합니다. 다시 보기는 자동 카메라도 복원합니다.
- 하단 아이콘은 왼쪽부터 재생·일시정지, 다시 보기, 날씨, 시간대, 생명체, 환경 초기화, 조작 숨기기입니다.
- 날씨에서 강도와 바람 세기, 풍향을 설정합니다. 풍향 0°는 월드 +X, 90°는 +Z입니다. 폭풍에는 번쩍이는 빛이 포함됩니다.
- 시간대는 새벽, 아침, 낮, 노을, 밤 중에서 선택합니다. 생명체를 켜도 날씨와 시간에 따라 활동이 달라집니다. 반딧불이는 어두울 때 나타납니다.
- 화면을 한 번 누르면 숨긴 조작부가 돌아옵니다. 키보드는 Space로 재생·정지, R로 다시 보기, H로 조작 숨김·복원, Esc로 메뉴 닫기입니다.

## 실행과 검증

이 폴더에서 `npm ci` 후 `npm run dev`로 개발 서버를 시작합니다. WebGL 2가 필요합니다. 개발 결과는 `.dev/`에, `npm run build` 결과는 `../docs/sakura/`에 저장됩니다. 서버나 외부 CDN 없이 빌드 폴더의 index.html로도 감상할 수 있습니다.

- `npm test`는 나무 경로와 분기, 적설·해빙과 빗물, 바람과 번개를 확인합니다.
- 빌드 후 `npm run check`는 설치된 Edge에서 데스크톱 및 모바일 에뮬레이션을 실행합니다. Chrome 사용 시 환경 변수 `BROWSER_CHANNEL`을 `chrome`으로 지정합니다.
- `npm run check -- https://rudwndgus.github.io/VIBE/sakura/`로 공개 주소를 검사할 수 있습니다. 진단용 쿼리 `?inspect=1`에서만 `window.art`가 노출됩니다.
- 조합 테스트는 시간을 가속해 30개 조합을 네 번 순회합니다. GPU 리소스 개수와 가비지 컬렉션 후 JS 힙 변화를 비교합니다. 실제 휴대폰의 장시간 성능이나 발열까지 확인하는 검사는 아닙니다.

## 구성

| 위치 | 역할 |
| --- | --- |
| src/main.js | 시간축, 카메라, 프레임 속도 기반 품질 조정, 종료 처리 |
| src/core | 장면과 독립적인 수학, 버퍼 생성과 자원 해제 도구 |
| src/tree | 재귀 분기, 합쳐진 줄기 메시, 꽃과 낙화 파티클 |
| src/environment | 시간대와 기상 상태의 보간, 하늘, 산, 수면과 지면 |
| src/weather | 빗방울과 물결 인스턴스, 눈송이, 공간 안개, 번개 |
| src/wildlife | 새 무리와 횃대, 나비의 꽃 방문, 반딧불이 |
| src/shaders | GLSL에서 공유하는 바람 변형과 대기 산란 근사 |
| src/ui | 한국어 조작부, 직접 그린 SVG 아이콘, 반응형 스타일 |

물웅덩이와 하늘빛은 셰이더로, 젖은 지면의 꽃 반사는 축소된 거울상으로 표현합니다. 안개는 거리 감쇠와 공간에 흩어진 입자를 조합합니다. 그림자는 태양 위치에 따른 부드러운 투영 근사입니다. 다시 보기에서는 생성한 버퍼를 재사용합니다.

## 출처

- [Arpita Tech AI의 Code Sakura](https://github.com/Argupta99/creative-code-reels/tree/main/code-sakura)에서 재귀 분기와 네 단계 성장 연출의 아이디어를 얻었습니다. 원 저장소에 별도 라이선스가 확인되지 않아 이번 버전의 생성기, 셰이더와 장면을 독립적으로 작성했습니다. 기존 커밋 이력은 유지했습니다.
- [Three.js r170](https://github.com/mrdoob/three.js/tree/r170)과 부속 컨트롤 및 후처리 모듈은 MIT 라이선스입니다. [저작권 고지](../docs/sakura/three-LICENSE.txt)를 빌드 결과에 포함합니다.
- 개발 도구로 [esbuild](https://github.com/evanw/esbuild/blob/main/LICENSE.md) (MIT), [Playwright Core](https://github.com/microsoft/playwright/blob/main/LICENSE) (Apache-2.0)를 사용합니다. 이 도구들은 브라우저 번들에 포함되지 않습니다. 외부 모델, 이미지, 글꼴 또는 유료 서비스는 사용하지 않습니다.
