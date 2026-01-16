
// --- PART A: MODEL MATRIX FUNCTIONS ---

/**
 * Creates a 4x4 identity matrix.
 * @returns {Float32Array} 16-element identity matrix.
 */
export function createIdentityMatrix() {
    return new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]);
}

/**
 * Creates a translation matrix.
 * @param {number} tx X translation.
 * @param {number} ty Y translation.
 * @param {number} tz Z translation.
 * @returns {Float32Array} 16-element translation matrix.
 */
export function createTranslationMatrix(tx, ty, tz) {
    return new Float32Array([
        1, 0, 0, 0,    // Col 1
        0, 1, 0, 0,    // Col 2
        0, 0, 1, 0,    // Col 3
        tx, ty, tz, 1 // Col 4
    ]);
}

/**
 * Creates a scaling matrix.
 * @param {number} sx X scale factor.
 * @param {number} sy Y scale factor.
 * @param {number} sz Z scale factor.
 * @returns {Float32Array} 16-element scaling matrix.
 */
export function createScalingMatrix(sx, sy, sz) {
    return new Float32Array([
        sx, 0, 0, 0,  // Col 1
        0, sy, 0, 0,  // Col 2
        0, 0, sz, 0,  // Col 3
        0, 0, 0, 1   // Col 4
    ]);
}

/**
 * Creates a rotation matrix around the X axis.
 * @param {number} angleInRadians Rotation angle in radians.
 * @returns {Float32Array} 16-element rotation matrix.
 */
export function createRotationXMatrix(angleInRadians) {
    const c = Math.cos(angleInRadians);
    const s = Math.sin(angleInRadians);
    return new Float32Array([
        1, 0, 0, 0,
        0, c, s, 0,
        0, -s, c, 0,
        0, 0, 0, 1
    ]);
}

/**
 * Creates a rotation matrix around the Y axis.
 * @param {number} angleInRadians Rotation angle in radians.
 * @returns {Float32Array} 16-element rotation matrix.
 */
export function createRotationYMatrix(angleInRadians) {
    const c = Math.cos(angleInRadians);
    const s = Math.sin(angleInRadians);
    return new Float32Array([
        c, 0, -s, 0,
        0, 1, 0, 0,
        s, 0, c, 0,
        0, 0, 0, 1
    ]);
}

/**
 * Creates a rotation matrix around the Z axis.
 * @param {number} angleInRadians Rotation angle in radians.
 * @returns {Float32Array} 16-element rotation matrix.
 */
export function createRotationZMatrix(angleInRadians) {
    const c = Math.cos(angleInRadians);
    const s = Math.sin(angleInRadians);
    return new Float32Array([
        c, s, 0, 0,
        -s, c, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]);
}

/**
 * Multiplies two 4x4 matrices (a * b).
 * @param {Float32Array} a Left matrix (16 elements).
 * @param {Float32Array} b Right matrix (16 elements).
 * @returns {Float32Array} Resulting matrix (16 elements).
 */
export function multiplyMatrices(a, b) {
    const result = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
        for (let row = 0; row < 4; row++) {
            result[col * 4 + row] =
                a[0 * 4 + row] * b[col * 4 + 0] +
                a[1 * 4 + row] * b[col * 4 + 1] +
                a[2 * 4 + row] * b[col * 4 + 2] +
                a[3 * 4 + row] * b[col * 4 + 3];
        }
    }
    return result;
}


// --- PART B: VIEW MATRIX FUNCTIONS ---

/**
 * Subtracts two 3D vectors (a - b).
 * @param {number[]} a The first vector (array of 3).
 * @param {number[]} b The second vector (array of 3).
 * @returns {number[]} The resulting vector.
 */
export function subtractVectors(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

/**
 * Normalizes a 3D vector (makes its length 1).
 * @param {number[]} v The vector to normalize (array of 3).
 * @returns {number[]} The normalized vector.
 */
export function normalizeVector(v) {
    const length = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    if (length > 0.00001) {
        return [v[0] / length, v[1] / length, v[2] / length];
    } else {
        return [0, 0, 0];
    }
}

/**
 * Calculates the cross product of two 3D vectors (a x b).
 * @param {number[]} a The first vector (array of 3).
 * @param {number[]} b The second vector (array of 3).
 * @returns {number[]} The resulting cross product vector.
 */
export function crossProduct(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

/**
 * Creates a "lookAt" view matrix, simulating a camera.
 * @param {number[]} eye The position of the camera (e.g., [0, 0, 5]).
 * @param {number[]} target The point the camera is looking at (e.g., [0, 0, 0]).
 * @param {number[]} up The "up" direction for the camera (e.g., [0, 1, 0]).
 * @returns {Float32Array} The 16-element column-major view matrix.
 */
export function createLookAtMatrix(eye, target, up) {
    const zAxis = normalizeVector(subtractVectors(eye, target));
    const xAxis = normalizeVector(crossProduct(up, zAxis));
    const yAxis = crossProduct(zAxis, xAxis);

    return new Float32Array([
        xAxis[0], yAxis[0], zAxis[0], 0,
        xAxis[1], yAxis[1], zAxis[1], 0,
        xAxis[2], yAxis[2], zAxis[2], 0,
        -(xAxis[0] * eye[0] + xAxis[1] * eye[1] + xAxis[2] * eye[2]),
        -(yAxis[0] * eye[0] + yAxis[1] * eye[1] + yAxis[2] * eye[2]),
        -(zAxis[0] * eye[0] + zAxis[1] * eye[1] + zAxis[2] * eye[2]),
        1
    ]);
}
/**
 * Adds two 3D vectors (a + b).
 * @param {number[]} a The first vector.
 * @param {number[]} b The second vector.
 * @returns {number[]} The resulting vector.
 */
export function addVectors(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/**
 * Scales a 3D vector by a scalar (v * s).
 * @param {number[]} v The vector.
 * @param {number} s The scalar.
 * @returns {number[]} The resulting vector.
 */
export function scaleVector(v, s) {
    return [v[0] * s, v[1] * s, v[2] * s];
}

// --- PART C: PROJECTION MATRIX FUNCTIONS ---

/**
 * Creates a 4x4 perspective projection matrix.
 * @param {number} fovInRadians Field of View, in radians.
 * @param {number} aspect The aspect ratio (canvas.width / canvas.height).
 * @param {number} near The near clipping plane.
 * @param {number} far The far clipping plane.
 * @returns {Float32Array} The 16-element column-major projection matrix.
 */
export function createPerspectiveMatrix(fovInRadians, aspect, near, far) {
    const f = 1.0 / Math.tan(fovInRadians / 2);
    const nf = 1 / (near - far);

    return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, (2 * far * near) * nf, 0
    ]);
}

/**
 * Creates a 4x4 orthographic projection matrix.
 * @param {number} left The left side of the view.
 * @param {number} right The right side of the view.
 * @param {number} bottom The bottom side of the view.
 * @param {number} top The top side of the view.
 * @param {number} near The near clipping plane.
 * @param {number} far The far clipping plane.
 * @returns {Float32Array} The 16-element column-major projection matrix.
 */
export function createOrthographicMatrix(left, right, bottom, top, near, far) {
    const r_l = right - left;
    const t_b = top - bottom;
    const f_n = far - near;

    return new Float32Array([
        2 / r_l, 0, 0, 0,
        0, 2 / t_b, 0, 0,
        0, 0, -2 / f_n, 0,
        -(right + left) / r_l, -(top + bottom) / t_b, -(far + near) / f_n, 1
    ]);
}
/**
 * Calculates a point on a 3D cubic Bézier curve.
 * Implements: B(t) = (1-t)³P₀ + 3(1-t)²tP₁ + 3(1-t)t²P₂ + t³P₃
 * @param {number} t The parameter (0.0 to 1.0).
 * @param {number[]} p0 The first control point [x, y, z].
 * @param {number[]} p1 The second control point [x, y, z].
 * @param {number[]} p2 The third control point [x, y, z].
 * @param {number[]} p3 The fourth control point [x, y, z].
 * @returns {number[]} The calculated point [x, y, z].
 */
export function getCubicBezierPoint(t, p0, p1, p2, p3) {
    const mt = 1.0 - t;
    const mt2 = mt * mt;
    const mt3 = mt2 * mt;

    const t2 = t * t;
    const t3 = t2 * t;

    // (1-t)³ * P₀
    const term0 = scaleVector(p0, mt3);
    // 3 * (1-t)² * t * P₁
    const term1 = scaleVector(p1, 3 * mt2 * t);
    // 3 * (1-t) * t² * P₂
    const term2 = scaleVector(p2, 3 * mt * t2);
    // t³ * P₃
    const term3 = scaleVector(p3, t3);

    // Sum all the terms
    return addVectors(addVectors(term0, term1), addVectors(term2, term3));
}