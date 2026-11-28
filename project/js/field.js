'use strict';

// [추가] 경기장: 필드, 라인, 엔드존, 골포스트, 관중석, 조명탑
const FIELD_WIDTH = 160 / 3;
const GOAL_LINE_Z = 15;
const TOWER_HEIGHT = 35;
const TOWERS = [
  [-62, GOAL_LINE_Z + 15], [62, GOAL_LINE_Z + 15],
  [-62, GOAL_LINE_Z - 115], [62, GOAL_LINE_Z - 115],
];
const LIGHT_POSITIONS = [];
for (let i = 0; i < TOWERS.length; i++) {
  LIGHT_POSITIONS.push(TOWERS[i][0], TOWER_HEIGHT, TOWERS[i][1]);
}

function drawField(draw) {
  const halfW = FIELD_WIDTH / 2;
  const backGoalZ = GOAL_LINE_Z - 100;
  const centerZ = GOAL_LINE_Z - 50;

  draw('cube', multiplyAll(translation(0, -0.06, centerZ), scaling(halfW + 40, 0.03, 100)), 'turf');

  for (let i = 0; i < 20; i++) {
    const z = backGoalZ + 2.5 + 5 * i;
    draw('cube', multiplyAll(translation(0, -0.01, z), scaling(halfW, 0.01, 2.5)), i % 2 === 0 ? 'grass' : 'grassDark');
  }
  draw('cube', multiplyAll(translation(0, -0.01, GOAL_LINE_Z + 5), scaling(halfW, 0.01, 5)), 'endzone');
  draw('cube', multiplyAll(translation(0, -0.01, backGoalZ - 5), scaling(halfW, 0.01, 5)), 'endzone');

  draw('cube', multiplyAll(translation(-halfW - 1, -0.01, centerZ), scaling(1, 0.01, 62)), 'line');
  draw('cube', multiplyAll(translation(halfW + 1, -0.01, centerZ), scaling(1, 0.01, 62)), 'line');
  draw('cube', multiplyAll(translation(0, -0.01, GOAL_LINE_Z + 11), scaling(halfW, 0.01, 1)), 'line');
  draw('cube', multiplyAll(translation(0, -0.01, backGoalZ - 11), scaling(halfW, 0.01, 1)), 'line');

  for (let yard = 0; yard <= 100; yard += 5) {
    const half = yard % 100 === 0 ? 0.11 : 0.06;
    draw('cube', multiplyAll(translation(0, 0.01, backGoalZ + yard), scaling(halfW, 0.01, half)), 'line');
  }
  for (let yard = 1; yard < 100; yard++) {
    if (yard % 5 === 0) continue;
    draw('cube', multiplyAll(translation(-3.41, 0.01, backGoalZ + yard), scaling(0.33, 0.01, 0.06)), 'line');
    draw('cube', multiplyAll(translation(3.41, 0.01, backGoalZ + yard), scaling(0.33, 0.01, 0.06)), 'line');
  }

  drawGoalPost(draw, GOAL_LINE_Z + 10, 1);
  drawGoalPost(draw, backGoalZ - 10, -1);

  for (let i = 0; i < 3; i++) {
    const z = GOAL_LINE_Z - 90 + 40 * i;
    drawStand(draw, multiplyAll(translation(-38, 0, z), rotationY(Math.PI / 2)));
    drawStand(draw, multiplyAll(translation(38, 0, z), rotationY(-Math.PI / 2)));
  }
  for (let i = 0; i < 2; i++) {
    const x = -20 + 40 * i;
    drawStand(draw, multiplyAll(translation(x, 0, GOAL_LINE_Z + 22), rotationY(Math.PI)));
    drawStand(draw, translation(x, 0, backGoalZ - 22));
  }

  for (let i = 0; i < TOWERS.length; i++) {
    drawLightTower(draw, TOWERS[i][0], TOWERS[i][1], centerZ);
  }
}

function drawStand(draw, base) {
  const slope = Math.PI / 6;
  const s = Math.sin(slope);
  const c = Math.cos(slope);
  draw('cube', multiplyAll(base, translation(0, 1.25, -0.25), scaling(19.5, 1.25, 0.25)), 'wall');
  draw('cube', multiplyAll(base, translation(0, 2.5 + 12 * s, -0.5 - 12 * c), rotationX(slope), scaling(19.5, 0.3, 12)), 'crowd');
}

function drawLightTower(draw, x, z, centerZ) {
  const yaw = Math.atan2(-x, centerZ - z);
  draw('cylinder', multiplyAll(translation(x, TOWER_HEIGHT / 2, z), scaling(0.4, TOWER_HEIGHT / 2, 0.4)), 'pole');
  draw('cube', multiplyAll(translation(x, TOWER_HEIGHT, z), rotationY(yaw), rotationX(0.5), scaling(3, 1.5, 0.3)), 'lamp');
}

function drawGoalPost(draw, z, dir) {
  const barY = 10 / 3;
  const halfGap = 18.5 / 6;
  const upright = 35 / 3;

  draw('cylinder', multiplyAll(translation(0, barY / 2, z + 2 * dir), scaling(0.15, barY / 2, 0.15)), 'goalpost');
  draw('cylinder', multiplyAll(translation(0, barY, z + dir), rotationX(Math.PI / 2), scaling(0.12, 1, 0.12)), 'goalpost');
  draw('cylinder', multiplyAll(translation(0, barY, z), rotationZ(Math.PI / 2), scaling(0.1, halfGap, 0.1)), 'goalpost');
  draw('cylinder', multiplyAll(translation(-halfGap, barY + upright / 2, z), scaling(0.08, upright / 2, 0.08)), 'goalpost');
  draw('cylinder', multiplyAll(translation(halfGap, barY + upright / 2, z), scaling(0.08, upright / 2, 0.08)), 'goalpost');
}
