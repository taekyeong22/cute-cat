# 냥이의 하루 — 최종 소스·개발 문서 묶음

- 기준: 2026-12-01, 현재 배포 버전 v93
- 소스 커밋: f518421c09057145b17a658db842b9e389eaa302
- 기존 사이트: https://nyang-day-taek-1028.hf6s24r9jf.chatgpt.site

## 포함 내용

`dist/`는 실제 편집·배포하는 게임 원본과 이미지/오디오/모델/라이브러리 자산입니다. `tests/`는 전체 테스트와 모션 검증 실행기, `scripts/`는 지원 스크립트입니다. 원본 배포 설정도 포함했습니다. Git 내부 데이터와 임시 작업 파일은 포함하지 않습니다.

프로젝트 Markdown 문서 6종을 모두 포함했습니다.

- AGENTS.md: 개발 규칙·기능 유지·저장 호환 원칙
- GAME_SPEC.md: 현재 게임 기능·디자인·행동 명세
- ARCHITECTURE.md: 소스 구조·기능별 파일 위치
- CHANGELOG.md: 주요 변경 이력
- BEHAVIOR_PROBABILITIES.md: 행동 목록·선택 비중·발동 조건
- MOTION_TEST_REPORT.md: 모션 문제 원인·검증 범위와 한계

## 로컬 실행

빌드가 없는 정적 사이트입니다. 압축을 푼 `nyang-day-v93` 폴더에서 다음 명령을 실행합니다(Python 3 필요).

```sh
python3 -m http.server 8000 --directory dist
```

그런 다음 브라우저에서 `http://localhost:8000`을 엽니다. 3D 화면에는 WebGL을 지원하는 브라우저가 필요합니다.

모션 관련 테스트는 Node.js 환경에서 다음과 같이 실행합니다.

```sh
node tests/run-motion-suite.mjs
```

플레이 저장은 사용 중인 브라우저의 localStorage에 별도로 보관되므로 이 소스 ZIP에는 포함되지 않습니다. 기존 저장 키는 `nyang-day-v1`, 저장 형식은 `version: 1`입니다.
