# 자세 체크

React Native와 Expo SDK 54를 사용하는 독립 프로젝트입니다. 이전 데모의 고정 각도나 날짜는 새 기록에 포함하지 않습니다.

## Vercel 웹 빌드

저장소 루트에서 아래 명령으로 웹 버전을 빌드합니다. 출력 파일은 `dist/index.html`입니다. 배포 설정은 `vercel.json`에 있습니다.

```sh
npm ci --prefix web
node web/build.cjs
```

웹 빌드는 `web/host.jsx`로 React Native 화면을 표시합니다. MediaPipe 런타임과 모델은 HTML에 포함됩니다. 앱에 저장한 프로필과 촬영 기록은 이 빌드에 들어가지 않습니다.

## 실행

Node 22 LTS 환경에서 프로젝트 폴더를 열어 다음 명령을 실행합니다.

```sh
npm install
npx expo install --check
npm test
npx expo start
```

웹은 `npm run web`으로 실행합니다. 카메라는 HTTPS 또는 localhost에서 열고 브라우저가 권한을 유지하는 동안에는 앱에서 다시 묻지 않습니다. Windows에서는 ZIP을 풀고 Node.js가 설치된 상태로 `Preview-Windows.cmd`를 실행하면 브라우저용 미리보기가 열립니다. `node preview.cjs`로도 열 수 있습니다. 동일한 브라우저와 주소에서 저장 영상을 다시 볼 수 있습니다. 주소나 포트가 바뀌면 별도의 저장 공간을 사용합니다.

`PostureCheck-Preview.html`은 React Native 화면을 브라우저 어댑터로 실행합니다. 이 HTML은 MediaPipe Tasks Vision 0.10.17과 Pose Landmarker Full 모델을 포함합니다. Expo에서 직접 실행하는 버전은 분석할 때 jsDelivr와 Google에서 런타임과 가중치를 받습니다. 카메라 데이터는 서버로 전송하지 않습니다. WebGL 2, WebAssembly SIMD 및 영상 녹화를 지원하는 최신 Chrome을 권장합니다.

## 로그인 미리보기

이메일, 카카오톡, 네이버, Apple 로그인은 같은 기기 프로필을 여는 미리보기입니다. 이메일과 비밀번호는 입력 형식만 확인하고 저장하거나 서버로 전송하지 않습니다. 비밀번호 찾기는 실제 메일 발송이나 비밀번호 변경 없이 재설정 화면을 체험하는 기능입니다. 다른 사람이 같은 브라우저에서 다른 방법으로 들어와도 기존 기록이 보이므로 개인 기록의 접근 제어용으로 사용할 수 없습니다.

처음에는 닉네임, 키, 성별과 선택 항목인 하루 평균 앉아 있는 시간을 입력합니다. 내 정보에서 프로필을 수정하거나 로그아웃할 수 있습니다. 로그아웃해도 프로필과 촬영 기록은 남습니다. 이 정보로 점수나 3D 모델 비율을 변경하지 않습니다.

## 추천 자세와 개인 기준

프로필의 **추천 자세**에서 목과 상체 기울기를 각각 조절할 수 있습니다. 슬라이더와 ± 버튼의 변경은 미리보기에서 바로 확인할 수 있습니다. **추천 자세**로 돌아간 뒤 **이 자세로 저장**하면 기본값을 복원합니다. 저장한 기준은 이후 측정에 적용되며 각 기록은 측정 당시의 기준과 점수를 보존합니다.

- 미국 OSHA의 [컴퓨터 작업 자세 안내](https://www.osha.gov/etools/computer-workstations/positions)와 [점검표](https://www.osha.gov/etools/computer-workstations/checklists/evaluation)에서 제시하는 중립 자세 중 상체를 세우고 귀가 어깨 위에 오는 예를 사용합니다. 수직을 0°로 둔 앱의 출발점입니다. 여러 앉는 자세가 가능하고 일하는 도중 자세를 바꾸는 것도 권장됩니다.
- [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)로 찾은 어깨→귀와 골반→어깨의 두 선을 화면 수직선에 대해 측정합니다. 앞으로 기울면 양수입니다. 휴대폰을 기울이지 말고 같은 높이에서 정측면을 촬영하세요. 어깨는 경추 7번 위치와 다르므로 이 값에 임상 두개척추각 기준을 적용하지 않습니다.
- 기본 각도와 개인 설정 범위는 제품의 비교 규칙입니다. 점수는 선택한 자세와의 유사도이며 진단 또는 통증 예측에 사용할 수 없습니다.

## 촬영과 기록

30초 무음 영상에서 초당 3회, 총 90개 시점을 분석합니다. 자동 인식이 실패하면 다시 찍거나 첫 사진의 귀와 어깨를 직접 지정해 목 각도를 추적할 수 있습니다. 옆모습이 최소 20초 인식되고 처음과 마지막 5초에 각각 유효한 시점이 있어야 합니다. 화면 밖 관절과 신뢰도가 낮은 값은 제외합니다. 순간적인 이상값은 인접 시점으로 걸러내며 짧은 누락은 표시할 때만 보간합니다.

각 시점에서 관측 가능한 각도와 사용자 기준을 각각 단위벡터로 나타냅니다. 부위별 cos(측정각 − 기준각)의 평균은 연결한 단위벡터의 코사인 유사도와 같습니다. 유효 시점의 평균을 0~1로 제한해 100을 곱하고 반올림합니다. 별도 기준 영상 없이 첫 촬영부터 계산합니다. 골반을 80% 미만의 시점에서만 추적했다면 목만 비교합니다. 화면의 대표 각도는 중앙값입니다.

옆모습에서 추정한 각도로 기존 스켈레톤을 움직이며 신체 크기를 바꾸지 않습니다. 코와 귀는 고개 방향에, 충분히 보이는 팔꿈치와 손목은 팔에 반영합니다. 홈과 기록의 3D 재생에서는 골반과 양쪽 다리를 앉은 자세로 고정하고, 상체의 기울기는 척추에만 적용합니다. 카메라 화면과 원본 재생은 영상 비율을 유지해 프레임을 채우며, 가장자리가 잘려 보여도 저장 영상과 분석에는 원본 화각을 사용합니다. 단일 카메라로 깊이와 가려진 쪽을 정확히 복원할 수 없으므로 실제 움직임과 차이가 생길 수 있습니다. 홈 전체에 표시되는 3D 방은 회전, 확대, 초기화를 지원합니다. 두 번 탭하면 방 전체와 가까운 시점을 오갈 수 있습니다.

촬영 결과에서 원본 영상의 재생 시각으로 3D를 구동합니다. 원본 확대와 탐색도 가능합니다. **저장**을 누르면 웹은 IndexedDB, 모바일은 앱 문서 폴더에 영상을 보관합니다. 브라우저 데이터 삭제 또는 앱 삭제 시 기록이 사라질 수 있습니다. 홈에서 최근 영상을 재생하거나 기록에서 과거 영상을 봅니다. 원본을 저장하지 않았던 구버전의 기록에는 원본 재생이 제공되지 않습니다.

상점과 코인 표시는 숨겨 두었습니다. 보유 스킨과 코인 적립은 유지됩니다. 성공한 측정마다 지급하며 같은 기준의 이전 점수보다 향상됐을 때 추가 지급합니다. 스킨은 얼굴과 의상 표면만 바꿉니다.

## 모델 출처와 빌드

[MakeHuman MPFB2](https://github.com/makehumancommunity/mpfb2/tree/232321450cb8f1090efb30dd70465c6749dc94d6)의 CC0 기본 메시, 성인 체형 타깃, Mixamo 호환 관절과 가중치를 사용했습니다. 원본 파일 경로와 Git 해시는 `tools/mesh/mpfb-index.json`에 있습니다. 얼굴을 단순화하고 Catmull–Clark 세분화, 정점 차폐 음영 및 스키닝을 적용했습니다. 사용 조건은 MPFB-CC0.md와 THREE-LICENSE.txt에서 확인할 수 있습니다.

`assets/Mannequin.glb`는 하나로 연결된 53,514개 정점과 52개 관절, PostureShift 및 NeckTurn 클립을 포함합니다. 스툴과 조명은 Three.js 장면에 있습니다. 웹과 모바일 모두 번들에 내장된 같은 GLB를 사용합니다. 3D 표시에는 WebGL 2가 필요합니다. 렌더러나 GLB를 변경한 뒤 프로젝트 루트에서 `npm run build:rig`를 실행해 `src/threeBundle.js`를 갱신하세요.

원본 메시를 다시 가져와야 할 때만 아래를 실행하세요. Python에 NumPy와 SciPy가 필요합니다. 프로젝트 루트에서 시작합니다.

```sh
cd tools/mesh
node download.cjs
python import.py
cd ../..
node tools/bake-seated.cjs
npm run build:rig
npm test
```


기존 인물 모델 파일은 [MakeHuman System Assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)와 MPFB2의 CC0 소스를 사용합니다. MediaPipe 배포 고지는 MEDIAPIPE-LICENSE.txt에 있습니다.
