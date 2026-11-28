# CG Term Project

WebGL 1 기반 인터랙티브 3D 프로그램 (Three.js 미사용). HW1·HW2 코드를 기반으로 함.

## 실행 방법

이 폴더에서 로컬 서버를 실행한 뒤 브라우저에서 `http://localhost:8000` 접속 (텍스처 로딩 때문에 파일을 직접 열면 안 됨).

```bash
python -m http.server 8000
```

## 조작 키

| 키 | 동작 |
|---|---|
| Space | 재생 / 정지 (끝에서 누르면 처음부터) |
| ← / → | 한 프레임(1/30초) 뒤로 / 앞으로 |
| R | 처음부터 |
| S | 슬로우모션 켜기 / 끄기 (0.25배, 배속은 서서히 바뀜). 꺼져 있어도 허들 구간(1.95~2.7초)은 자동으로 느려짐 |
| 1 / 2 / 3 | 시점: 중계 / 러닝백 1인칭 / 공 시점 (0.5초 동안 부드럽게 전환) |
| Q / W / E | 세레모니 선택: 스파이크(기본) / 점프 / 댄스. 플레이가 끝나면 자동으로 이어지고, 세레모니 중에 누르면 바로 바뀜 |
| 마우스 드래그 | 중계 카메라 회전 (놓으면 제자리로) |
| 마우스 휠 | 중계 카메라 줌 |

## 파일 구성

- `js/matrix.js`: HW2 제공 행렬 함수 + 추가(`rotationX`, `rotationZ`, 비균등 `scaling`, `multiplyAll`, `normalMatrix`, `inverse`)
- `js/quaternion.js`: Ch.11 쿼터니언 (회전행렬 ↔ 쿼터니언, slerp)
- `js/geometry.js`: 구(HW2 Task 1), 정육면체(HW1 정육면체 + 법선/UV), 원기둥(구 코드 기반), 몸통용 정육면체(앞·뒷면에만 번호 텍스처)
- `js/player.js`: 선수 관절 트리 (HW1 로봇 팔 계층 구조를 노드 배열로 일반화). 단위 1 = 1야드
- `js/animation.js`: 하이라이트 장면 키프레임(러닝백·수비수 2명)과 보간 재생. HW2 Task 3 `calculateSceneState(time)` 방식. 위치·방향은 선형 보간, 관절 회전은 쿼터니언 slerp. 세레모니 3종(자유 기능)과 스파이크한 공의 포물선·튕김
- `js/camera.js`: 시점 3종 (HW2 cameraMode 기반). 중계는 `lookAt`, 1인칭은 `inverse(머리 frame)`, 공 시점은 공 진행 방향. 시점 전환용 View ↔ 쿼터니언 변환
- `js/field.js`: 경기장 (잔디 줄무늬, 야드 라인·해시 마크, 엔드존, 골포스트, 관중석, 조명탑). 러닝백이 들어가는 쪽 골라인은 z = 15 (`GOAL_LINE_Z`). 조명탑 4개 꼭대기가 점광원(`LIGHT_POSITIONS`)
- `tests/check.js`: 역행렬·관절 트리·키프레임 보간·카메라·쿼터니언 자가 점검. `node project/tests/check.js`

좌표: 1 = 1야드, z = 필드 길이(러닝백 진행) 방향, x = 필드 폭 방향, y = 위.
- `js/main.js`: WebGL 초기화, Phong 셰이더(점광원 4개, highp), 텍스처, 카메라, 키 입력, 장면

## 외부 자료

- `textures/earth_texture.png`, `textures/moon_texture.png`: HW2 제공 텍스처
- `textures/grass.png`: 직접 생성한 잔디 텍스처 (512x512, 반복해 붙여도 경계가 보이지 않음)
- `textures/crowd.png`: 직접 생성한 관중 텍스처 (256x256, 반복 가능)
- `textures/jersey_runner.png`, `jersey_defender1.png`, `jersey_defender2.png`: 직접 생성한 번호 텍스처 (256x128, 왼쪽 절반은 앞 번호, 오른쪽 절반은 등번호)
