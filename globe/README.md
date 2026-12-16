# Globe · Joonghyunground

[지구 열기](https://rudwndgus.github.io/VIBE/globe/)

우주에 떠다니던 여러 언어의 문장들이 회전하는 지구의 대륙을 이룹니다. 뉴욕이 정면에 돌아오면 가장자리에 은은한 빛이 번집니다. 9.15초에 출발해 0.85초 동안 태평양을 건너 서울에 도착합니다. 1.35초 뒤부터는 지구가 천천히 자전합니다. 직접 움직이면 도입 연출을 건너뛰고 해당 위치에서 조작할 수 있습니다.

## 감상과 조작

- 드래그로 회전하고 휠 또는 두 손가락으로 확대합니다. 손을 놓으면 관성이 잦아들며 자동 자전이 재개됩니다.
- 하단의 아이콘은 왼쪽부터 자전 전환, 다시 보기, 뉴욕 시점 복원, 도시 선택, 설정, 전체 조작 숨김입니다. 다시 보기는 기존 자전 설정을 유지합니다.
- 핀 아이콘에서 서울 등 아홉 도시로 이동하면 글씨를 24배로 확대합니다. 설정에서 자전 속도와 빛의 강도, 중앙 부근의 언어 표시, 문장 수 표시를 조절합니다.
- Space는 자전 전환, R은 다시 보기, 0은 시점 복원, H는 조작부 숨김과 복원입니다. 숨긴 뒤 화면을 한 번 탭해도 돌아옵니다.

## 개발 및 배포

Node.js 22 이상과 npm을 권장합니다. 이 폴더에서 실행합니다.

```sh
npm ci
npm run dev
```

개발 서버는 .dev 폴더에서 실행됩니다. HTML, 지도 데이터나 글꼴을 바꾼 뒤에는 서버를 재시작하세요. JS와 CSS는 자동으로 다시 빌드됩니다.

```sh
npm test
npm run build
npm run check
```

빌드가 생성하는 ../docs/globe/만 정적 서버에 올리면 됩니다. GitHub Pages는 main 브랜치의 docs 폴더를 배포합니다. 저장소 루트에서 `git add globe docs/globe README.md` 후 커밋하고 푸시합니다. 실행 중 외부 지도·번역 API나 CDN을 호출하지 않습니다. HTTP(S)와 WebGL 2가 필요합니다.

브라우저 검사는 설치된 Edge를 사용합니다. Chrome은 BROWSER_CHANNEL 환경 변수를 chrome으로 지정합니다. 배포 후에는 `npm run check -- https://rudwndgus.github.io/VIBE/globe/`로 검사합니다. 검사에서 사용하는 ?inspect는 시점, 시간, 문장 수, 렌더링 호출 수를 노출합니다.

## 지리와 언어의 근사

- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)의 1:50,000,000 국가 경계를 [world-atlas 2.0.2](https://github.com/topojson/world-atlas)에서 가져옵니다. tools/map.js가 위도 0.29° 간격으로 육지 구간을 추출합니다. 날짜변경선을 넘는 다각형은 나눕니다. 작은 섬이나 좁은 해안은 생략될 수 있습니다. 남극과 허드·맥도널드 제도는 제외합니다.
- [Unicode CLDR 47](https://www.unicode.org/cldr/charts/47/supplemental/territory_language_information.html)의 국가별 언어 사용 추정치 중 사용 가능한 문장이 있는 언어를 선택합니다. 공용어 지위, 상위 4개 제한, 시각적 균형을 위한 가중치가 적용됩니다. src/data/regions.json은 대표 언어를 직접 지정한 국가들입니다. src/globe/layout.js는 퀘벡, 인도 남부, 자바 등 일부 권역을 위경도로 보정합니다.
- 일반 화면에 43,328개, 터치 및 저사양 환경에 35,690개의 문장을 배치합니다. 육지 구간의 폭과 언어별 글자 폭에 비례해 문장 수를 배분합니다. 언어의 실제 인구 비율이나 정확한 사용 경계를 의미하지 않습니다. 표시 언어 수는 실제로 배치된 고유 언어 이름 수입니다. 한반도에는 ‘좋아해’를, 다른 지역에는 ‘I love you’ 계열을 사용합니다. 번역 전체를 원어민에게 재검수하지 않았습니다.
- 문구와 서브셋 글꼴은 [Arpita Tech AI의 Love Words Flower](https://github.com/Argupta99/creative-code-reels/tree/c0c13e088575c8cb6d468c9ff0110f946e29d103/love-words-flower)에서 가져와 프로젝트에 독립적으로 포함했습니다. 한국어 ‘좋아해’에 [Noto Serif KR](https://fonts.google.com/specimen/Noto+Serif+KR) 서브셋을 추가했습니다.
- public/에 원문 데이터의 ISC, 글꼴 저작권과 SIL OFL, Unicode, World Atlas, Three.js 고지를 보관하고 배포합니다. 지도 변환에는 빌드 전용 topojson-client를 사용합니다.

## 렌더링

브라우저가 문자 체계별로 문장을 먼저 조판합니다. 문장마다 독립된 입체 공간의 사각형을 배정하고 위경도에서 각 모서리를 계산합니다. 지도 이미지를 렌더링하지 않습니다. GPU에서 조립과 회전, 반짝임을 처리합니다. 확대할 때는 구면 좌표를 유지하고 직교 카메라의 표시 범위만 바꿉니다. 배경과 문장을 두 번의 드로 호출로 그립니다. 터치 기기와 저사양 환경에서는 문장 간격을 넓히며 프레임 속도가 낮아지면 해상도를 조정합니다.
