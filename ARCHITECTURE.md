# 냥이의 하루 — 소스 지도

이 문서는 관련 파일을 빠르게 찾기 위한 지도다. 전체 파일을 순서대로 읽지 말고 아래 표에서 요청에 해당하는 행만 선택한다.

## 실행·배포 구조

- 빌드 단계나 패키지 설치 없이 `dist/`를 제공하는 HTML/CSS/JavaScript 정적 사이트다.
- GitHub Pages로 배포한다. `.github/workflows/pages.yml`이 `main` 브랜치의 `dist/`를 그대로 올린다.
- `dist/index.html`은 화면·대화상자 DOM, CSS 참조, 클래식 스크립트 순서와 마지막 `scene3d.js` 모듈 진입점을 정의한다.
- 클래식 스크립트는 `state`, `$`, 기능 함수 등 전역 바인딩을 공유한다. `game.js`는 하단에서 상태를 읽고 초기화한다. 3D ES 모듈도 이 바인딩을 참조한다. 로드 순서·공개 이름을 임의로 바꾸지 않는다.
- `dist/`는 생성 결과만 들어가는 폴더가 아니라 **현재 편집·배포하는 원본**이다. 일반적인 번들러 프로젝트처럼 재생성하거나 지우지 않는다.

## 기능별 우선 탐색 파일

아래 경로는 `dist/` 기준이다. 테스트는 저장소 루트의 `tests/`에 있다.

| 수정 대상 | 먼저 읽을 파일 | 필요할 때만 확장 |
| --- | --- | --- |
| 화면 DOM·버튼·스타일 | `index.html`, `style.css`, `lowpoly.css` | 기능 전용 CSS |
| 고양이 이름표·상태 탭 | `family.css`, `family.js` | 선택 고양이의 시간 보내기·돌보기 문구도 `renderFamily()`; 이름표 위치는 `scene3d.js`의 `updateFamilyNames()` |
| 고양이 첫 터치 선택·두 번째 사랑주기 | `serving.js`의 `touchRoomCat()` | 방 3D 입력은 `scene3d.js`; 공통 고양이 버튼은 `game.js`; 확대 창 입력은 `care.js` |
| 저장·상태·재화·초기화 | `game.js` | 해당 기능의 `init*State()`와 `family.js` |
| 성장·경험치 | `growth.js` | `cat-shape.js`의 `catGrowthProfile()`이 기존 30레벨 배율을 성묘 상한으로 맞추고 앉은 몸통을 짧고 둥글게 조정한다. `growth.js`의 `growthGeometry()`는 2D 비율, `models3d.js`는 성장별 모델·의상 연결이다. 경험치 곡선은 별개다. |
| 입양·고양이 선택·함께 자기 | `family.js` | `family3d.js`, `family.css` |
| 자율 행동·행동 사이 대기 | `room-life.js`, `room-play.js` | 공동 행동은 `family.js`와 `family3d.js`의 도착 대기 `pairApproach()`(고정 도착점과 고양이별 통로 여유 전달, 실제 이동은 `renderActor()`); 비선택 고양이는 `room-life.js`의 `tickOtherCatLife()` |
| 두 마리 놀이·서로 공놀이·함께 뒹굴기 | `family.js`, `family3d.js` | `poses3d.js`, `scene3d.js` |
| 강아지 손님(머루·쭈쭈·콩) | `dog-visit.js`(일정·저장·붙잡은 고양이·활동 선택·문구·카드) | `dogs3d.js`(모델·자세·이동·고양이 놀이 프레임), `scene3d.js`의 `updateCat()`/`renderActor()`/`otherRoomCatObstacles()`, 물은 `water.js`의 `dogDrinkWater()` |
| 물건 뒤 숨기·지나가면 놀래키기 | `room-hiding.js`, `family3d.js` | 목욕 도망은 `room-antics3d.js`; 실제 물건 수집은 `scene3d.js`의 `roomHidingContext()` |
| 낚싯대·벌레·소품 장난 | `room-play.js`, `room-antics3d.js` | 벌레 접근은 `room-paths.js`의 `roomInteractionPoint()`와 `family3d.js`의 `bugCompanionFrame()`; 실제 사거리·앞발 길이 제한은 `poses3d.js`의 `bugWithinReach()`/`applyBugHuntPose()` |
| 소품 정리 중 행동 유지 | `room-play.js`의 `restoreRoomObject()` | `room-antics3d.js`의 복원·운반, `family.js`의 진행 시계 |
| 모바일 낚싯대 종료 버튼 | `room-play.js`의 `initRoomPlay()`, `lowpoly.css` | 작은 화면·터치 기기에서는 패널을 방 밖으로 이동 |
| 이동 경로·갑작스러운 이동 | `room-paths.js`의 경로 유지 `follow()`·연속 복구 `step()` (`solid`는 가구/물건, `g`는 고양이까지 포함한 경계; `evading`은 정지 뒤 물건에 들어갔을 때의 연속 이탈), `cat-motion.js` | 실제 우회·통로 차단은 `scene3d.js`의 `renderActor()`; 실제 이용점 `interactionTarget`과 경로 투영점을 구분하고 `interactionReady`/`interactionPending`으로 시설 애니메이션·도착 판정을 제한한다. `facilityApproach`는 그릇의 최종 진입 단계, `yieldingApproach`는 깨어 있는 고양이의 넓은 경계에 대한 양보, `narrowApproach`는 통로를 못 찾을 때 성장별 몸 폭에 맞춘 재탐색이다; 출발·도착 자세 연결은 `poses3d.js`의 `captureRoomPose()`/`blendRoomPose()` |
| 가구 아래 접근·웅크림·점프·착지 | `cat-motion.js`의 `createCatAscent()`/`advanceCatAscent()`·받침면 이탈 `createCatDescent()` | `scene3d.js`, `poses3d.js`의 `applyRoomJumpPose()`; 막힌 접근은 `cat-motion.js`에서 좁은 여유로 재탐색하며 수면 실패를 바닥 수면으로 바꾸지 않는다 |
| 고양이끼리 겹침·이동 중 회피 | `room-contact.js`, `scene3d.js` | 회피에는 흔들리지 않는 크기 경계, 실제 접촉에는 머리/몸통 경계를 사용한다. `socialRoomCatObstacles()`는 공동 접근의 상대 몸 경계와 진행 우선순위를 만든다. `contactSettled`/`requestedTarget`은 도착 부근의 접촉 보정을 `contactOffset`에 유지하며 `family3d.js`의 도착·방향 확인에도 연결한다. 통과 중인 상대에게는 자리를 확정하지 않는다. `separateRoomCats(...,{memory})`는 일반/공동 도착 접촉의 분리 방향을 잠시 유지하며 두 고정 주체는 밀지 않는다. 공동 시설의 최종 간격·수면/식사 중 양보·같은 높이와 이동 가능 공간을 확인한다. 벌레의 도착점도 접촉 보정을 유지하고, 공동 하강의 `launch`/`target`에는 접촉 이동을 함께 반영한다. |
| 바닥·가구 위 접지·같이 눕기 | `rest-surfaces.js`, `poses3d.js` | 실제 부모 변환·중앙 정렬·등받이 간격은 `restBounds()`/`fitRestingCat()`(별도 선반 소품도 반영); `scene3d.js`의 `wallShelfModel.userData.restObstacles`는 책·화분 참조다. 착지 전 보정은 `scene3d.js`의 `prepareRestFit()`, 공동 받침면은 `family3d.js`. `placeOnGround()`는 보행 때 고정 보폭 영역, 정지 때 낮은 발과 `groundStance`로 높이를 판정한다. 작은 단차의 몸 높이 연결과 발·다리 접지를 분리한다. 일반 바닥은 `groundSurfaces`이며 쿠션 이용은 별도 받침면이다. |
| 공의 바닥·러그 겹침 | `family3d.js`, `rest-surfaces.js`의 `placeRoomToyOnGround()` | 회전한 모델의 최저점 기준으로 높이 보정 |
| 고양이/가구 모델·성장별 형태 | `models3d.js`, `cat-shape.js` | `poses3d.js`, `render-quality.js` |
| 방 렌더링·시설 배치·이름표 위치 | `scene3d.js` | `models3d.js`, `family3d.js` |
| 게임 아이콘·홈 화면 이름 | `apple-touch-icon.png`, `favicon.png` | `index.html`의 `<head>`. 그림을 바꾸면 링크의 `?v=`도 올린다 |
| 가로모드 화면 배치 | `landscape.css`, `landscape.js` | `landscape.js`가 `<html>`에 `land` 클래스를 붙이고 CSS 규칙은 모두 그 아래에 있다. 탭·상점 쪽 넘기기·사진 털색 탭을 만들고, 코인·저장 버튼·고양이 이름 탭을 옮겼다가 세로에서 되돌린다 |
| 조명·그림자·색감·그림 품질 단계 | `room-light3d.js` | `scene3d.js`의 `makeRenderer()`·`lightScene()`·`lightRoom()` |
| 잠잘 때 조명 빛남 | `room-light3d.js`의 `lampShine()` | `scene3d.js`의 갱신 루프가 부른다. 빛나는 부분은 `models3d.js`의 `lamp-glow` 이름 |
| 카메라·터치·안아 들기·내려놓기 | `view3d.js`, `room-drop-targets.js` | `scene3d.js` |
| 밥 선택·식사·식후 그루밍 | `extras.js`의 `FOODS`/`mealFraction()`/`advanceMealEating()`/`initCatMeal()`, `serving.js` | 실제 식사 도착·보행·진행 호출과 음식 표시량은 `scene3d.js`; `extras.js`의 `mealInBowl()`은 활성 식사 또는 보존된 `bowlMeal`을 반환한다. `pauseMealApproach()`/`resumeBowlMeal()`은 비용·진행을 유지하면서 식사 잠금을 해제/재개하고 `renderMeal()`은 실제 먹기 단계에서만 먹는 화면 클래스를 켠다; 비선택 고양이 진행은 `family.js`. 준비 도구·포장은 `serving3d.js`, 그릇 간격·자세는 `poses3d.js`. `serving.js`의 `beginAfterMealGroom(id,source)`가 먹던 논리 위치·방향을 고정하고 `poses3d.js`의 `applyPostMealGroomPose()`가 기존 자세·앞발 들어 올리기로 제자리 그루밍을 그린다. `scene3d.js`의 접근 정지 감시는 다른 고양이의 실제 섭취 진행을 고려하고 8초간 진전이 없으면 그릇 보존으로 전환하며 `serving.js`의 `openFoodServing()`이 기존 밥을 재개한다. `bowlMeal`은 선택적 고양이별 저장 필드로 `family.js`의 `FAMILY_PERSONAL`에 포함한다. `afterMealGroom.groundY`는 기존 필드가 없는 저장에도 대응하며 바닥 높이를 고정한다. 이전 후퇴 저장의 호환 처리는 `scene3d.js`의 `after-groom` 분기다. |
| 음식 준비·물 붓기·식후 그루밍 | `serving.js`, `serving3d.js`, `serving.css` | `extras.js`, `water.js`, `scene3d.js` |
| 물 잔량·자동 음수 | `water.js` | `family.js`의 정면 진입 위치·방향, `scene3d.js`의 음수 접근 단계; `serving.js`, `poses3d.js` |
| 화장실 사용·모래·감자캐기 | `room-life.js`, `litter-sand3d.js` | `scene3d.js`, `lowpoly.css` |
| 배변 완료·불필요 시 탈출 | `room-life.js`의 `startLitterVisit()`, `cat-motion.js`의 `advanceLitterRefusal()` | `room-life.js`의 `exit` 단계는 밖에 도착할 때까지 다음 행동을 차단한다. `scene3d.js`, `room-antics3d.js` |
| 캣휠 상품·모델·달리기 | `decor.js`, `models3d.js`, `catwheel3d.js` | `room-life.js`의 이용 조건, `scene3d.js`의 배치·주행·내려놓기, `catwheel3d.js`의 `catWheelDropPoint()`, `family.js`의 수면 제외 |
| 가까운 그루밍·나란히 옆으로 눕기 | `family3d.js`(`familyGroomLayout()` V자 배치, `familyGroomVeeGap()`), `poses3d.js` | `family.js`의 `sideLie`/`rollTogether` 선택·진행, 불 앞 그루밍 자리는 `scene3d.js`의 `hearthGroomCenter()` |
| 무늬 벽지·바닥(v121) | `decor-patterns3d.js`(`wallPatternMaterial()`, `floorPlankColor()`, `floorIcing()`) | 방은 `scene3d.js`, 상점 미리보기는 `graphics3d.js`, 썸네일은 `decor.js`의 `decorThumb()`, 상품은 `decor-christmas.js` |
| 창틀·벽선반 꾸미기(v125) | `decor-nooks.js`(탭·기본값·상품), `nooks3d.js`(`buildWindow()`, `buildWallShelf()`, 썸네일용 `windowSwatch()`/`wallShelfSwatch()`) | 방은 `scene3d.js`의 `buildRoom()`, 상점 썸네일은 `graphics3d.js`, 저장 기본값은 `decor.js`의 `initDecorState()` |
| 두 마리가 한 자리 쓰기(v133) | `family3d.js`의 `sharedRestLayout()`·`seatFitsTwo()`·`nestTarget()` | 합류·좁은 자리 규칙은 `family.js`의 `joinFamilyFurniture()`·`familySeatFitsTwo()`, 비켜주기는 `room-life.js`의 `sendCatToRug()`, 장난감 둘레 자리 `pairedInteraction()`와 뛰어오르는 순서 `waitsForSeatmate()`는 `scene3d.js`. 집 안 자리는 모델의 `cat-nest-surface` 메시이며 `userData.nestOwner`가 가구를 가리킨다 |
| 테마 상품(v132) | `decor-themes.js`(상품), `more-models3d.js`의 `moreModels()`(자리·종류별 모델) | `models3d.js`가 도구 함수를 넘겨 `EXTRA`로 내보내고, `nooks3d.js`(창틀·벽선반), `poses3d.js`의 `ensureQuad()`(걷는 몸의 옷·등 장식), `scene3d.js`·`graphics3d.js`(러그 `EXTRA.buildRug()`)가 종류 이름으로 찾아 쓴다 |
| 벽난로 선반·불 앞 자리 | `scene3d.js`의 `buildHearth()`(깔개·`targets.hearth`), `models3d.js`의 `fireplace`, `more-models3d.js`의 `fireplace-*` | `room-life.js`의 `furnitureTarget('hearth')`·`SEAT_KINDS`, `room-play.js`의 장소 후보 |
| 사랑주기·별도 빗질 창 | `care.js`, `index.html`의 `careZoom`/`brushZoom` | 동작별 입력·보상은 `care.js`, 궁디팡팡은 `pat.js`; 3D 확대는 `closeups3d.js`, 입술·찡그린 표정은 `affection3d.js`; `poses3d.js`, `purr.js` |
| 츄르·양치 | `churu.js`, `dental.js` | `closeups3d.js`, `lowpoly.css` |
| 발톱 | `nails.js`, `nail-rules.js` | `nails3d.js`, `nails.css` |
| 목욕·도망·의상 복원 | `bath.js`, `bath-rules.js` | 실제 도망은 `room-antics3d.js`의 `planBath()`가 최종 숨기 좌표·통로 여유를 전달하고 `scene3d.js`가 우회·하강한다. `roomHidingContext(cat,{narrow})`/`roomHidingSpots(...,{pathOptions})`는 선택과 이동 여유를 맞춘다. `room-play.js`는 목욕 주체를 우선하고 다른 장난 시계를 보존한다. 확대 화면은 `bath3d.js`, `bath.css` |
| 상품·구매·꾸미기 | `decor.js`, `customize.js` | `extras.js`, `decor-more.js`, `decor-collection.js`, `cozy-decor.js`, `decor-holiday.js`, `decor-christmas.js`(크리스마스 9종, 모델은 `models3d.js`의 `XMAS_MODELS`), `decor-nooks.js`(창틀·벽선반), `decor-themes.js`(테마 46종) |
| 사진 선택·비용·외형 저장 | `photo-fur.js` | `photo-coat-picker.js`, `graphics3d.js` |
| 무늬 도안·머리/몸통 색 편집 | `photo-coat-picker.js`, `coat-templates.js` | `photo-patterns.js`, `photo-coat3d.js` |
| 사진 털색·그림자·분석 영역 | `fur-worker.js`, `fur-colors.js`, `fur-lighting.js` | `fur-registration.js`, `fur-design.js`, `photo-patterns.js` |
| 3D 털 무늬·입/얼굴 정렬 | `photo-coat3d.js`, `coat-patterns.js` | `models3d.js`, `cat-shape.js` |
| 기본 미니게임 | `social-play.js` | `extra-games.js`, `play3d.js`, `play-scenes3d.js` |
| 테트리스·2048 | `blocks-game.js`, `merge-game.js` | `blocks-engine.js`, `merge-engine.js`, `merge.css` |
| 미션·완료 보상 | `daily-missions.js`, `game.js` | 해당 기능의 `questEvent()` 호출부 |
| 감정·대화 | `mood-chat.js` | `game.js`, `family.js` |
| 날짜·함께한 시간·실제 날씨 | `weather-clock.js` | `scene3d.js`의 날씨 연출 |
| 로딩·음악·효과음·골골 소리 | `boot.js`, `audio.js`, `purr.js` | `audio/cozy-room.mp3`, `audio/README.txt` |

- `room-play.js`의 `takeRoomChoice()`는 후보가 바뀌어도 유지되는 최소 선택 횟수 기록이다. `chooseCatRoomActivity()`는 가구의 `solo`/`join`/`together`와 바닥 도착 후 `idleAfter` 동작을 반환하며 `room-life.js`가 적용한다. `family.js`의 `ROOM_PAIR_KINDS`는 전체 공동 행동 목록이고, `joinFamilyFurniture(kind,id,together)`는 선택 탭을 바꾸지 않고 두 고양이 이용을 연결한다.
- `room-antics3d.js`의 `planCarry()`는 실제 도착을 기준으로 접근→집기→물고 걷기→내려놓기→완료를 진행한다. `describe()`는 옮겨진 소품의 실제 좌표를 반환하고 `syncCarry()`는 렌더된 입 위치에 물건을 붙인다. `serving.js`의 그루밍 종료는 `roomIdle.postGroom`으로 마지막 자세·접지 높이를 `scene3d.js`에 전달한다.

## 상태와 렌더링 연결

| 경계 | 구현 규칙 |
| --- | --- |
| 활성 고양이 | `state`는 현재 선택 고양이의 개인 필드를 포함한다. `family.activeId`, `familyCat(id)`, `familyCapture()`/`stashFamilyCat()`으로 저장·선택을 연결한다. |
| 개인/공용 필드 | `family.js`의 `FAMILY_PERSONAL`, `FAMILY_LOOK`가 분리 기준이다. 코인·방 배치는 공용이다. |
| 현재 행동 | 개인 `roomMotion`, `roomIdle`, `roomNextActivity`와 활성 별칭 `roomMovement`, `catIdle`, `nextRoomActivity`를 함께 다룬다. 한쪽만 바꾸면 탭 전환·다른 고양이 동작에 영향을 줄 수 있다. |
| 공동 행동 | `familyPair`, `catAntic`, `wandPlay`의 소유자 ID와 차단 조건을 확인한다. |
| 강아지 손님 | `dog-visit.js`가 고양이 한 마리를 붙잡으면(`dogVisitHoldsCat()`) 그 고양이의 자율 행동과 두 마리 공동 행동이 멈추고, `dogs3d.js`의 `catFrame()`이 `{dog:true,...}` 놀이 프레임으로 고양이를 움직인다. 욕구·돌보기가 시작되면 `tickDogVisit()`이 놓아준다. |
| 3D 프레임 | `scene3d.js`가 배우·시설과 렌더 루프를 소유한다. 행동 프레임은 `room-antics3d.js`/`family3d.js`, 자세는 `poses3d.js`가 담당한다. |
| 빛과 색 | 모든 3D 화면은 `makeRenderer()`를 거쳐 `softRenderer()`로 그린다. 방 조명은 `lightRoom()`이 매 프레임 `roomSky`(창밖 낮/밤·맑음)와 `nyangRoomDim`(수면)으로 정한다. 창문 위치를 옮기면 `room-light3d.js`의 `WINDOW`도 함께 바꾼다. 햇살·달빛의 방향은 `RAY` 하나로 정하며, 공중의 빛줄기(`createShafts()`)·바닥의 창 모양·그림자가 같이 따른다. 빛줄기는 탭을 받지 않고 창 벽이 숨으면 함께 숨는다. 햇살 셰이더는 방의 두 번째 그림자 조명이라는 순서에 의존한다. |
| 행동 진행 | `room-antics3d.js`의 `plan()`에서 `advanceRoomPlay()`와 `advanceFamilyPair()`를 호출한다. 자율 행동 선택은 `room-life.js`의 타이머가 담당한다. |
| 저장 | `game.js`의 `save()`는 가족 상태를 캡처하고 `version: 1`로 직렬화한다. 일시적 그래픽 객체를 저장 상태에 넣지 않는다. |

## 외부 자원·검증

- `dist/vendor/`에는 Three.js, 사진 분석용 TensorFlow/DeepLab·WASM·모델과 라이선스가 있다. 일반 UI 수정에서 읽거나 교체할 필요가 없다.
- 날씨는 Open-Meteo API, 글꼴은 Google Fonts를 사용한다. 서버 애플리케이션·사용자 저장용 DB는 없다.
- `tests/*.test.mjs`는 Node에서 개별 실행한다: `node tests/cat-motion.test.mjs`처럼 관련 파일만 선택한다. 일부 오래된 테스트는 현재 전역 함수·기획 수치와 맞지 않을 수 있으므로 실패가 새 변경 때문인지 확인한다.
- 이동: `cat-motion`, `room-paths`; 접지/자세: `rest-surfaces`, `cat-ground`, `groom-bug`, `social-size-drop`; 가족 분리: `family-isolation`; 모바일 제스처: `mobile-hold` 테스트를 우선 참고한다.
- 숨는 위치와 경로는 `room-hiding`, 실제 공 접지·두 고양이 놀래키기·목욕 도망/이어하기는 `family-play-contact`, 행동 대기와 자동 선택은 `room-activity-pacing` 테스트를 참고한다.
- `room-collision-stability`는 성장·프레임 간격별 접촉/나란히/정면/교차 24개 사례, 한 마리 폭의 가구 통로, 실제 소파·캣타워·책장 경계의 회피/내부 탈출 12개와 움직이는 물건 옆 정지를 검사한다. 이동 반전·걷기/앉기 전환 수, 도착 후 이동량, 접촉 분리와 경로 완료를 함께 검사해 단순 좌표/자세 검사로 놓치는 반복 보정을 잡는다.
- `room-transition-recovery`는 보라색 옷의 걷기→꾹꾹이 머리/몸/옷 비율 복구, 실제 방 장애물에서 두 고양이·성장별 수면 접근/공동 수면과 도망→숨기 전환, 세척 진행 보존을 검사한다. `poses3d.js`의 `resetCatPose()`는 이미 앉은 몸도 복구하고 `blendRoomPose()`는 낮은 머리에 맞춰 전환 중 몸·옷 높이를 맞춘다.
- `meal-approach-recovery`는 실제 방 장애물 스냅샷의 42가지 성장/소유자/출발 위치(이전 정지 좌표 포함)와 6가지 두 마리 교차 식사, 완전히 막힌 통로의 조작 해제와 밥 보존·재개를 검사한다. `meal-arrival`에는 보존된 식사의 선택·저장 호환과 재개 시 비용/보상 중복 방지를 포함한다.
- `interaction-arrival`은 두 고양이·성장별 먼 식사/벌레/장난감 접근, 깨어 있는 고양이 경계에 막힌 식사 복구, 실제 접촉에서만 밥 진행, 가구에서 내려와 벌레에게 접근, 앞발 길이 제한을 실제 계획·렌더로 검증한다.
- 실제 렌더 함수의 접근·점프·착지·교차 이동·동일 가구 사용은 `room-motion-integration`, 성장/자세별 충돌은 `room-contact`, 자세 전환 보간은 `room-pose-transition` 테스트로 검증한다. 모두 WebGL 없이 실행한다. `walking-ground`는 성장·방향·보행 속도별 러그 가장자리의 반복 높이 튐을 검사한다. `room-action-integration`은 실제 공동 행동·우다다·추격 계획을 방 렌더에 연결해 도착 대기·주체 전환·반복 밀림·펀치 간격을 검사한다. `room-posture-regression`은 기존 그루밍·꾹꾹이 자세와 별도 선반 책 간격을 검사한다. `facility-contact`는 실제 그릇의 테두리·성장별 몸/앞발/얼굴과 가구의 등받이·지붕·받침면에서 그루밍 간격을 검사한다.
- 화장실 거절·정리 중 행동 유지·캣휠 이용 조건은 `room-care-regression`, 성장별 가까운 그루밍·옆으로 눕기는 `family-care-poses`를 참고한다. `room-motion-integration`에는 캣휠의 실제 위치·곡면 접지·정지와 화장실 탈출도 포함한다.
- `growth-variety-regression`은 50단계 성장 상한·앉기/식빵 비율, 단독 행동·10종 공동 행동·가구의 단독/합류/동시 이용 선택과 프로필 분리를 검사한다. `room-carry-groom`은 실제 계획/렌더에서 성장별 두 고양이의 장난감·쿠션 집기/운반/내려놓기와 식사·음수 그루밍 종료의 머리 높이를 검사한다.
- 전체 고양이 모션 관련 검증은 `node tests/run-motion-suite.mjs`로 29개 관련 테스트를 실행한다. 무늬 분석 등 무관한 전체 테스트는 포함하지 않는다. `room-action-continuity`는 캣휠/러그 이동/7종 조용한 행동의 러그 경계/공동 착지/쿠션 옆 통과/반복 폴짝 뛰기/캣휠 진출입 66개 사례를 실제 렌더 함수로 검사한다. `room-wand-continuity`는 두 프레임 간격의 정지/움직이는 낚싯대와 잡기 후 안정성을 검사한다.
- `catwheel3d.js`의 고정 디딤 영역과 발별 곡면 보정은 몸의 반복 높이 변화를 없앤다. `scene3d.js`의 `wheelModel`은 실제 주행 높이에서 하강을 연결하고 `roomHopHeight`는 의도적인 폴짝 높이를 다음 접지 높이에서 제외한다. 모두 일시적인 렌더 상태이며 저장 형식에 추가하지 않는다.
- `BEHAVIOR_PROBABILITIES.md`는 사용자에게 제공하는 현재 행동·선택 비중/조건 표다. 고정 확률과 최소 선택 횟수 순환, 생활 행동의 시간 조건을 구분한다. `MOTION_TEST_REPORT.md`는 이번 문제의 재현 원인·검증 범위를 기록한다.
- 문서만 변경하면 테스트 추가·전체 실행·3D 미리보기 대신 변경 파일 목록, 문서 내 경로, `dist/` 및 배포 설정 불변을 확인한다.
- 배포 절차는 사용 환경의 Sites 지침을 따른다. 기존 저장소·프로젝트·URL·공개 범위를 유지한다.

다른 개발 문서: `AGENTS.md`는 작업 규칙, `GAME_SPEC.md`는 현재 기능, `CHANGELOG.md`는 주요 변경 이력이다.
