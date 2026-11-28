'use strict';

// [추가] Ch.11 쿼터니언. q = [x, y, z, w]

// Ch.11 13쪽: 회전행렬 → 쿼터니언. 대각 원소로 4w², 4x², 4y², 4z²를 구해 가장 큰 성분부터 구하고
// 나머지는 비대각 원소의 차·합으로 구한다 (w부터만 구하면 180° 근처 회전에서 0으로 나누게 됨)
function quatFromMatrix(m) {
  const m11 = m[0], m12 = m[4], m13 = m[8];
  const m21 = m[1], m22 = m[5], m23 = m[9];
  const m31 = m[2], m32 = m[6], m33 = m[10];
  const w4 = 1 + m11 + m22 + m33;
  const x4 = 1 + m11 - m22 - m33;
  const y4 = 1 - m11 + m22 - m33;
  const z4 = 1 - m11 - m22 + m33;

  if (w4 >= x4 && w4 >= y4 && w4 >= z4) {
    const w = Math.sqrt(w4) / 2;
    return [(m32 - m23) / (4 * w), (m13 - m31) / (4 * w), (m21 - m12) / (4 * w), w];
  }
  if (x4 >= y4 && x4 >= z4) {
    const x = Math.sqrt(x4) / 2;
    return [x, (m12 + m21) / (4 * x), (m13 + m31) / (4 * x), (m32 - m23) / (4 * x)];
  }
  if (y4 >= z4) {
    const y = Math.sqrt(y4) / 2;
    return [(m12 + m21) / (4 * y), y, (m23 + m32) / (4 * y), (m13 - m31) / (4 * y)];
  }
  const z = Math.sqrt(z4) / 2;
  return [(m13 + m31) / (4 * z), (m23 + m32) / (4 * z), z, (m21 - m12) / (4 * z)];
}

// Ch.11 13쪽: 쿼터니언 → 회전행렬 (column-major)
function quatToMatrix(q) {
  const x = q[0];
  const y = q[1];
  const z = q[2];
  const w = q[3];
  return new Float32Array([
    1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 0,
    2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 0,
    2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y), 0,
    0, 0, 0, 1,
  ]);
}

// Ch.11 11쪽 slerp. 12쪽(q와 -q는 같은 회전)에 따라 내적이 음수면 r 대신 -r로 짧은 호를 따라간다
function slerp(q, r, t) {
  let cosPhi = q[0] * r[0] + q[1] * r[1] + q[2] * r[2] + q[3] * r[3];
  let r2 = r;
  if (cosPhi < 0) {
    cosPhi = -cosPhi;
    r2 = [-r[0], -r[1], -r[2], -r[3]];
  }

  let a = 1 - t;
  let b = t;
  if (cosPhi < 0.9999) {
    const phi = Math.acos(cosPhi);
    a = Math.sin(phi * (1 - t)) / Math.sin(phi);
    b = Math.sin(phi * t) / Math.sin(phi);
  }
  return [
    a * q[0] + b * r2[0],
    a * q[1] + b * r2[1],
    a * q[2] + b * r2[2],
    a * q[3] + b * r2[3],
  ];
}
