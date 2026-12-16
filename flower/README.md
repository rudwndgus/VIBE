# Flower · Joonghyunground

[작품 보기](https://rudwndgus.github.io/VIBE/flower/) · [만개 장면 보기](https://rudwndgus.github.io/VIBE/flower/?seek=23&pause)

117개 언어로 사랑을 표현한 문장이 모여 줄기와 잎, 72장의 꽃잎을 이룹니다. 약 30초 후 자동 카메라가 끝나면 드래그로 회전하고, 두 손가락을 함께 움직여 이동하거나 벌려서 확대할 수 있습니다.

화면을 탭하거나 마우스를 움직이면 홈과 다시 보기 버튼이 나타납니다. 키보드 R로도 재생을 다시 시작합니다.

## 실행 및 빌드

이 폴더에서 Node.js와 npm을 사용합니다.

- `npm ci` 후 `npm run dev`로 개발 서버를 엽니다.
- `npm test`로 언어와 글꼴 데이터를 검사합니다.
- `npm run build`로 이 작품의 배포 폴더 `../docs/flower/`를 교체합니다.
- `npm run check`로 Edge에서 로컬 빌드를 확인합니다. 공개 사이트 검사는 `npm run check -- https://rudwndgus.github.io/VIBE/`를 사용합니다.
- `?seek=18&pause`로 성장 시점을 지정할 수 있습니다. 물결과 흔들림 등은 이어집니다.

## 원작과 변경 사항

[Arpita Tech AI의 The language of love](https://github.com/Argupta99/creative-code-reels/tree/c0c13e088575c8cb6d468c9ff0110f946e29d103/love-words-flower)를 사용합니다. 해당 프로젝트의 [package.json](https://github.com/Argupta99/creative-code-reels/blob/c0c13e088575c8cb6d468c9ff0110f946e29d103/love-words-flower/package.json)에 ISC가 명시되어 있습니다. 원본 조형, 타임라인, 텍스트와 셰이더를 유지하고 홈 이동, 모바일 다시 보기, 연출 후 카메라 이동과 GitHub Pages 상대 경로 설정을 추가했습니다.

[ISC 고지](public/LICENSE.txt) · [글꼴 저작권](public/Fonts.txt) · [SIL OFL](public/OFL.txt) · [React Three Fiber](public/Fiber-LICENSE.txt) · [번들 의존성 고지](../docs/flower/ThirdParty.txt)
