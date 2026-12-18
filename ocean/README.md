# Ocean · 풍차섬 낚시

[GitHub Pages에서 플레이](https://rudwndgus.github.io/VIBE/ocean/) · [VIBE 홈](https://rudwndgus.github.io/VIBE/)

풍차섬 주위를 항해하며 수심에 따라 달라지는 물고기 8종을 낚습니다. Three.js의 WebGPU 렌더러로 물결과 수면 반사, 모래 위 빛무늬를 그립니다. WebGPU가 없으면 WebGL 2를 사용합니다.

| 조작 | PC | 터치 |
| --- | --- | --- |
| 항해 | WASD 또는 방향키 | 왼쪽 조이스틱 |
| 카메라 | 드래그, 더블클릭으로 정면 복귀 | 드래그, 두 번 탭 |
| 낚시 | 스페이스바 | 낚시 버튼 |

입질이 오면 3초 안에 다시 눌러 챔질하세요. 어망과 최대 길이 기록은 해당 브라우저의 로컬 저장소에 남습니다.

## 개발

Node.js 22 이상에서 이 폴더로 이동한 뒤 실행합니다.

```sh
npm ci
npm run dev
```

빌드 결과는 `docs/ocean/`에만 기록됩니다. 빌드 전후에 아래 명령으로 구문과 배포 파일 일치 여부를 검사합니다.

```sh
npm test
npm run build
npm run check
```

`assets/`에 미리 생성한 이미지를 포함했습니다. 파도, 빛무늬와 재질을 다시 만들 때만 Python과 NumPy, SciPy, Pillow가 필요합니다. 이 폴더에서 `python textures.py`를 실행한 뒤 다시 빌드합니다.

## 라이선스와 에셋

- Three.js와 esbuild는 MIT 라이선스를 따릅니다.
- Noto Sans KR은 SIL Open Font License 1.1을 따릅니다. 글꼴과 Three.js의 라이선스 파일을 정적 빌드에 포함합니다.
- 하늘 파노라마와 어종 그림은 이 프로젝트용으로 AI로 생성했습니다. 섬과 배, 인물은 코드로 구성한 3D 모델입니다.
