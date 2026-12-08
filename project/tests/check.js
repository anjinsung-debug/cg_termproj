'use strict';
// [추가] 행렬·관절 트리 자가 점검. 실행: node project/tests/check.js
// 브라우저용 전역 함수 파일을 그대로 읽어 같은 전역 공간에서 실행한다.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const context = vm.createContext({ Float32Array, Math });
for (const file of ['matrix.js', 'quaternion.js', 'player.js', 'animation.js', 'camera.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), context);
}
const run = (code) => vm.runInContext(code, context);
const near = (a, b, msg) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < 1e-4, `${msg}: [${i}] ${v} != ${b[i]}`));
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// 1) inverse(M) × M = I (이동·회전·비균등 스케일이 섞인 행렬)
const M = run('multiplyAll(translation(3, -2, 5), rotationY(0.7), rotationX(-0.4), scaling(2, 0.5, 1.5))');
near(run('multiply')(run('inverse')(M), M), I, 'inverse(M)*M');
near(run('multiply')(M, run('inverse')(M)), I, 'M*inverse(M)');
assert.strictEqual(run('inverse(scaling(1, 0, 1))'), null, '특이행렬은 null');

// 2) 카메라 원리: lookAt은 카메라 월드 행렬의 역행렬이다
const view = run('lookAt([4, 3, 6], [0, 1, 0], [0, 1, 0])');
const cameraWorld = run('inverse')(view);
near([cameraWorld[12], cameraWorld[13], cameraWorld[14]], [4, 3, 6], 'inverse(view)의 위치 = eye');

// 3) 관절 트리: 서 있는 자세에서 발끝은 바닥 근처, 머리 꼭대기는 약 1.95야드
const frames = run('computeFrames(PLAYER_NODES, {}, translation(0, 0, 0))');
// 노드 좌표계의 한 점(local)을 월드로 옮겼을 때의 y (column-major: 행 1 = 인덱스 1, 5, 9, 13)
const pointY = (name, local) => { const f = frames[name]; return f[1] * local[0] + f[5] * local[1] + f[9] * local[2] + f[13]; };
assert(Math.abs(pointY('shinL', [0, -0.44, 0])) < 0.05, '발끝 높이 ≈ 0');
assert(Math.abs(pointY('head', [0, 0.26, 0]) - 1.95) < 0.05, '머리 꼭대기 ≈ 1.95');

// 4) 계층 상속: 루트를 90° 돌리면 공(손의 자식)도 같이 돈다
const turned = run('computeFrames(PLAYER_NODES, runPose(0), rotationY(Math.PI / 2))');
const straight = run('computeFrames(PLAYER_NODES, runPose(0), translation(0, 0, 0))');
const ballA = [straight.ball[12], straight.ball[13], straight.ball[14]];
const ballB = [turned.ball[12], turned.ball[13], turned.ball[14]];
near(ballB, [ballA[2], ballA[1], -ballA[0]], '루트 회전이 공까지 상속');

// 5) 키프레임 보간: 키프레임 시각에는 그 값 그대로, 사이에는 중간값, 범위 밖은 끝값
const track = [
  { time: 0, pos: [0, 0, 0], yaw: 0, pose: { torso: [0, 0, 0] } },
  { time: 1, pos: [2, 0, 4], yaw: 2, pose: { torso: [1, 0, 0], head: [0, 1, 0] } },
  { time: 3, pos: [2, 0, 8], yaw: 4, pose: {} },
];
context.track = track;
const at = (t) => run(`sampleTrack(track, ${t})`);
near(at(1).pos, [2, 0, 4], '키프레임 시각');
near(at(0.5).pos, [1, 0, 2], '중간 위치');
assert(Math.abs(at(0.5).yaw - 1) < 1e-9, '중간 yaw');
near(run('jointRotation')(at(0.5).pose.head), run('rotationY(0.5)'), '한쪽에만 있는 관절은 0에서 보간');
near(run('jointRotation')(at(2).pose.torso), run('rotationX(0.5)'), '다음 키프레임에 없으면 0으로');
near(at(-1).pos, [0, 0, 0], '시작 전은 첫 키프레임');
near(at(9).pos, [2, 0, 8], '끝 이후는 마지막 키프레임');

// 6) 실제 장면 데이터: 트랙이 시간순이고 장면 길이를 덮는다
for (const [name, frames] of Object.entries(run('KEYFRAMES'))) {
  frames.forEach((f, i) => i && assert(f.time > frames[i - 1].time, `${name} 키프레임 시간순`));
  assert.strictEqual(frames[frames.length - 1].time, run('SCENE_DURATION'), `${name} 끝 = 장면 길이`);
}

// 7) 카메라: 보여야 할 것이 카메라 앞(View 공간 z < 0)에 있는지
const toView = (view, p) => {
  const v = run('multiply')(view, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p[0], p[1], p[2], 1]));
  return [v[12], v[13], v[14]];
};
// 1인칭: +Z를 보고 선 선수의 눈 앞 5야드가 화면 정면에 있다
const standing = run('computeFrames(PLAYER_NODES, {}, translation(0, 0, 0))');
context.headFrame = standing.head;
const fp = run('firstPersonCamera(headFrame)');
const ahead = toView(fp.view, [fp.eye[0], fp.eye[1], fp.eye[2] + 5]);
assert(ahead[2] < -4.9 && Math.abs(ahead[0]) < 1e-3, `1인칭: 앞쪽이 정면 ${ahead}`);
near(fp.eye, [0, 0.97 + 0.1 + 0.62 + 0.15, 0.1], '1인칭: 눈 위치 = 머리 frame + 눈 오프셋');
// 공 시점: +Z로 움직이는 공은 +Z를 본다
const bc = run('ballCamera([0, 1, 0], [0, 1, 1], [0, 1, 2], [1, 0, 0])');
assert(toView(bc.view, [0, 1, 10])[2] < 0, '공 시점: 진행 방향이 앞');
const still = run('ballCamera([0, 1, 0], [0, 1, 0], [0, 1, 0], [1, 0, 0])');
assert(toView(still.view, [10, 1, 0])[2] < 0, '공 시점: 멈추면 러닝백 정면 방향');
// 시점 전환: 앞쪽 절반은 이전 시점, 뒤쪽 절반은 새 시점의 숨김만 쓴다 (전환 내내 러닝백이 사라지던 문제)
context.bcHide = bc.hide;
assert(run("transitionHide(bcHide, [], 0.2)").includes('torso'), '전환 앞쪽: 공 시점 숨김 유지');
assert.strictEqual(run("transitionHide(bcHide, [], 0.7)").length, 0, '전환 뒤쪽: 중계 시점은 아무것도 숨기지 않음');
assert.strictEqual(run("transitionHide([], ['head'], 0.8).join()"), 'head', '전환 뒤쪽: 1인칭 머리 숨김');
// 공 시점: 러닝백 몸 전체를 숨긴다 (허들 때 몸통이 시야를 막던 문제)
for (const part of ['ball', 'torso', 'head', 'thighL', 'upperArmR']) {
  assert(bc.hide.includes(part), `공 시점: ${part} 숨김`);
}
// 중계: 러닝백이 화면 가운데 근처에 보이고, 허들 구간에서는 줌인
const br = run('broadcastCamera([1, 0, 12], 1.0)');
const r = toView(br.view, [1, 1, 12]);
assert(r[2] < 0 && Math.abs(r[0] / r[2]) < 0.1, `중계: 러닝백이 화면 중앙 ${r}`);
assert(run('broadcastCamera([1, 0, 12], 2.3)').fov < br.fov, '중계: 허들 때 화각이 좁아짐');

// 8) 세레모니: 플레이 끝 자세에서 끊김 없이 이어지고, 길이가 정해져 있다
const end = run('sampleTrack(KEYFRAMES.runner, SCENE_DURATION)');
for (const name of ['spike', 'jump', 'dance']) {
  const start = run(`sampleTrack(CELEBRATIONS.${name}.track, 0)`);
  near(start.pos, end.pos, `${name}: 시작 위치 = 플레이 끝 위치`);
  assert(Math.abs(start.yaw - end.yaw) < 1e-9, `${name}: 시작 방향 = 플레이 끝 방향`);
  assert(run(`CELEBRATIONS.${name}.duration`) > 1, `${name}: 길이`);
}
// 세레모니가 없으면 플레이 끝 이후에도 러닝백은 그대로
near(run('sampleScene(SCENE_DURATION + 1).runner.pos'), end.pos, '세레모니 없으면 멈춤');

// 9) 공 비행: 출발점에서 시작, 바닥 아래로 안 내려가고, 결국 바닥에 멈춘다
near(run('ballFlight([0, 2, 0], [0, -14, 4], 0)'), [0, 2, 0], '공: t=0 위치');
for (let t = 0; t < 4; t += 0.01) {
  assert(run(`ballFlight([0, 2, 0], [0, -14, 4], ${t})`)[1] >= run('BALL_REST_Y') - 1e-6, `공: ${t}초에 바닥 아래`);
}
const rest1 = run('ballFlight([0, 2, 0], [0, -14, 4], 5)');
const rest2 = run('ballFlight([0, 2, 0], [0, -14, 4], 8)');
near(rest1, rest2, '공: 멈춘 뒤 그대로');
assert(Math.abs(rest1[1] - run('BALL_REST_Y')) < 1e-6, '공: 바닥에 멈춤');
// 스파이크: 놓기 전에는 손을 따라가고, 놓은 뒤에는 손과 떨어져 바닥으로
const T = run('SCENE_DURATION');
const ballY = (t) => run(`runnerFramesAt(${T + t}, 'spike').ball`)[13];
const handBall = (t) => run(`(() => { const r = sampleScene(${T + t}, 'spike').runner;
  return computeFrames(PLAYER_NODES, r.pose, r.rootMatrix).ball; })()`)[13];
assert(Math.abs(ballY(0.5) - handBall(0.5)) < 1e-6, '스파이크: 놓기 전 공 = 손 위치');
assert(Math.abs(ballY(2.35) - run('BALL_REST_Y')) < 0.05, `스파이크: 끝날 때 공은 바닥 ${ballY(2.35)}`);

// 10) [추가] Ch.11 쿼터니언: 행렬 ↔ 쿼터니언 왕복, slerp 끝점·중간값·짧은 호, 모든 트랙에서 NaN 없음
const fromM = run('quatFromMatrix');
const toM = run('quatToMatrix');
const slerpQ = run('slerp');
for (const code of ['jointRotation([0.7, -0.4, 0.3])', 'rotationY(2.5)', 'rotationX(-2.9)', 'rotationY(Math.PI)',
  'rotationX(Math.PI)', 'rotationZ(Math.PI)', 'multiply(rotationY(Math.PI), rotationX(0.3))']) {
  near(toM(fromM(run(code))), run(code), `왕복 ${code}`);
}
const qa = fromM(run('jointRotation([0.3, 0.2, -0.5])'));
const qb = fromM(run('jointRotation([-1.2, 0.4, 0.6])'));
near(toM(slerpQ(qa, qb, 0)), toM(qa), 'slerp t=0');
near(toM(slerpQ(qa, qb, 1)), toM(qb), 'slerp t=1');
near(toM(slerpQ(fromM(run('rotationX(0)')), fromM(run('rotationX(1.2)')), 0.5)), run('rotationX(0.6)'), 'slerp 한 축 중간');
near(toM(slerpQ(qa, qa.map((v) => -v), 0.5)), toM(qa), 'q와 -q는 같은 회전');
for (const name of ['runner', 'defender1', 'defender2']) {
  for (let t = 0; t <= 3; t += 0.05) {
    const pose = run(`sampleTrack(KEYFRAMES.${name}, ${t})`).pose;
    Object.values(pose).forEach((q) => assert(q.every(Number.isFinite), `${name} ${t}초 NaN`));
  }
}
for (const name of ['spike', 'jump', 'dance']) {
  for (let t = 0; t <= 2.4; t += 0.05) {
    const pose = run(`sampleTrack(CELEBRATIONS.${name}.track, ${t})`).pose;
    Object.values(pose).forEach((q) => assert(q.every(Number.isFinite), `${name} ${t}초 NaN`));
  }
}
// 시점 전환: View → 쿼터니언 → View 왕복 (+Z를 보는 1인칭처럼 180° 회전인 카메라 포함)
for (const cam of [fp, bc, br, run('ballCamera([0, 1, 0], [0, 1, 1], [0, 1, 2], [0, 0, 1])')]) {
  near(run('viewFromQuat')(run('viewToQuat')(cam.view), cam.eye), cam.view, '시점 전환 왕복');
}

console.log('OK: inverse, lookAt=inverse(camera world), joint tree heights, hierarchy inheritance, keyframe sampling, cameras, celebrations, ball flight, quaternion slerp');
