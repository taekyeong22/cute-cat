# 냥이의 하루 (cute-cat)

밥 주고, 놀아주고, 함께 쉬는 나만의 3D 고양이 육성 웹 게임입니다. PC와 모바일 브라우저에서 바로 실행됩니다.

## 플레이

GitHub Pages로 배포: https://taekyeong22.github.io/cute-cat/

`main` 브랜치에 push하면 `.github/workflows/pages.yml`이 `dist/` 폴더를 자동으로 배포합니다.

## 로컬 실행

```sh
python3 -m http.server 8000 --directory dist
```

브라우저에서 http://localhost:8000 을 엽니다. 자세한 내용은 `EXPORT_README.md`를 참고하세요.
