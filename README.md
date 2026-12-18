# Joonghyunground

[웹앱 열기](https://rudwndgus.github.io/VIBE/) · Creative Coding Laboratory

코드로 움직임과 빛을 만들고, 사람의 입력에 따라 작품이 어떻게 변하는지 실험하는 개인 작업실입니다. 각 작품은 자체 소스, 의존성, 개발 서버와 빌드를 갖습니다.

**Creativity · Beauty · Interaction · Performance**

## 프로젝트

| 작품 | 실험 | 실행 | 소스 |
| --- | --- | --- | --- |
| Sakura | 절차적으로 자라는 벚꽃나무와 날씨, 빛, 생명체의 상호작용 | [작품 열기](https://rudwndgus.github.io/VIBE/sakura/) | [sakura/](sakura/) |
| Heart | 새 떼가 여러 언어의 문구로 이루어진 입자 하트로 변하는 3D 애니메이션 | [작품 열기](https://rudwndgus.github.io/VIBE/heart/) | [heart/](heart/) |
| Flower | 117개 언어의 사랑 문장으로 피어나는 꽃과 거울 반사 | [작품 열기](https://rudwndgus.github.io/VIBE/flower/) | [flower/](flower/) |
| Globe | 언어권별 애정 표현으로 이루어진 분홍빛 지구 · 뉴욕에서 서울까지 | [직접 열기](https://rudwndgus.github.io/VIBE/globe/) | [globe/](globe/) |
| Ocean · 풍차섬 | 맑은 바다 위를 항해하며 물고기 8종을 수집하는 3인칭 낚시 게임 | [게임 열기](https://rudwndgus.github.io/VIBE/ocean/) | [ocean 브랜치](https://github.com/rudwndgus/VIBE/tree/ocean/ocean) |

Globe와 Ocean은 위의 독립 주소에서 실행합니다. 홈에서 나머지 작품을 선택합니다. 홈에서 연 작품 왼쪽 위의 Joonghyunground를 누르면 홈으로 돌아옵니다.

## 로컬 실행

Node.js 22 이상과 npm을 권장합니다. 저장소 루트에서 다음 명령을 실행하고 출력된 로컬 주소를 엽니다.

```sh
cd sakura   # 또는 cd heart, cd flower, cd globe
npm ci
npm run dev
```

## 빌드와 배포

각 작품 폴더에서 아래 명령으로 검사하고 정적 파일을 생성합니다. 브라우저 테스트에는 Edge가 필요합니다. 다른 Chromium 채널 설정은 [Sakura 문서](sakura/README.md)를 참고하세요.

```sh
npm test
npm run build
npm run check
```

GitHub Pages는 `main`의 `/docs`를 게시합니다. 소스와 해당 작품의 빌드 결과를 함께 커밋합니다. 이 방식은 변경한 작품만 빌드하고 GitHub Pages 배포는 저장소 단위로 진행합니다.

```sh
cd ..
git add sakura docs/sakura   # Heart는 git add heart docs/heart, Flower는 git add flower docs/flower
git commit -m "Update Sakura"
git push origin main
```

## 다음 작품 추가하기

1. 루트에 `ocean/` 같은 소문자 폴더를 만들고 그 안에서 빌드 도구와 의존성을 관리합니다. 작품 사이에 소스 경로를 직접 연결하지 않습니다.
2. 개발 서버는 프로젝트 내부에서 실행하고, 배포 빌드는 `docs/ocean/`에만 씁니다. 루트의 `docs/index.html`과 다른 작품의 파일을 유지합니다.
3. HTML과 에셋은 상대 경로를 사용합니다. `/VIBE/ocean/`에서 직접 열어 새로고침과 리소스 로딩을 확인합니다.
4. 프로젝트 README에 사용법과 라이선스를 기록하고 위 프로젝트 목록에 추가합니다.

홈은 docs/index.html에서 세 작품의 실제 렌더링 이미지를 사용합니다. 각 프로젝트는 자체 배포 폴더만 별도 정적 호스트에 올려도 실행됩니다.
