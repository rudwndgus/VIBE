# Heart · Joonghyunground

[처음부터 재생](https://rudwndgus.github.io/VIBE/heart/) · [하트 장면부터 재생](https://rudwndgus.github.io/VIBE/heart/?t=10.6)

와이어프레임 새 떼가 입자로 흩어지고, 여러 언어로 쓴 사랑의 문구들이 입체 하트로 모입니다. 하트가 한 바퀴 돌고 다시 흩어지는 24초 애니메이션입니다.

- 드래그로 회전하고 스크롤이나 두 손가락으로 확대합니다. 재생 바를 움직여 특정 장면을 감상할 수 있습니다.
- Space로 재생·정지, R로 처음부터 재생, H로 UI를 숨기거나 표시합니다. 화면을 한 번 눌러도 숨긴 UI가 돌아옵니다.
- WebGL 2를 사용합니다. 일반 설정은 새 4,000마리와 입자 460,000개, 터치 중심 또는 저사양 설정은 1,800마리와 180,000개입니다.
- src/shape.js는 브라우저에서 문구를 그린 뒤 글자 픽셀을 샘플링하여 3D 표면에 배치합니다. src/shaders.js는 GPU에서 날갯짓과 흩어짐, 회전, 맥동을 계산합니다. 문구는 src/phrases.js에서 편집할 수 있습니다. 문자 지원과 모양은 기기에 설치된 글꼴에 따라 다를 수 있습니다.

## 실행

이 폴더에서 `npm ci`, `npm run dev`로 개발 서버를 시작합니다. `npm test`로 기본 데이터와 지오메트리를 확인하고 `npm run build`로 ../docs/heart/를 생성합니다. 홈 연결은 배포 구조에서 동작합니다.

`npm run check`는 설치된 Edge로 빌드 결과를 검사합니다. `BROWSER_CHANNEL=chrome`으로 Chrome을 선택할 수 있습니다. 배포 후에는 `npm run check -- https://rudwndgus.github.io/VIBE/`로 홈과 두 작품의 연결을 확인합니다.

## 출처

[Arpita Tech AI의 Love Heart](https://github.com/Argupta99/creative-code-reels/tree/main/love-heart-td)에서 새 떼, 입자, 다국어 문구를 연결하는 연출을 참고했습니다. 원작의 별도 재배포 라이선스가 명시되지 않아 코드, 문구 목록과 인터페이스를 독립적으로 작성했습니다. 원작 폰트 파일은 포함하지 않습니다.

[Three.js r170](https://github.com/mrdoob/three.js/tree/r170) 및 OrbitControls의 [MIT 고지](../docs/heart/three-LICENSE.txt)를 함께 배포합니다. 개발용으로 esbuild (MIT), Playwright Core (Apache-2.0)를 사용합니다.
