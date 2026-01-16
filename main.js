/**
 * CS405 Project 1
 * js/main.js
 * * ** FINAL REFACTORED VERSION (Single Canvas) **
 * * ** UPDATED formatMatrix to output JSON as per Implementation Rules. **
 */

// Import all math and renderer functions
import * as math from './math.js';
import { initRenderer, prepareToDraw, drawObject, drawGrid, drawAxes, drawLines } from './renderer.js';

// --- Global State ---
// (Unchanged)
const state = {
    currentPart: 'A',
    camera: { eye: [0, 5, 10], yaw: -90.0, pitch: -20.0, speed: 0.1, sensitivity: 0.1, vectors: { up: [0, 1, 0], forward: [0, 0, -1], right: [1, 0, 0] } },
    keysPressed: {},
    partA: { tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, order: 'TRS' },
    partB: { showFrustum: false, dummyCamera: { eye: [3, 2, 0], target: [0, 0, 0], up: [0, 1, 0], vectors: { up: [0, 1, 0], forward: [0, 0, -1], right: [1, 0, 0] } }, frustumParams: { fov: 60 * Math.PI / 180, near: 0.5, far: 3.0 } },
    partC: { projectionType: 'perspective', viewMode: 0, fov: 45, near: 0.1, far: 100 },
    partD: { isAnimating: true, t_global: 0.0, p0: [-10, 0, 0], p1: [-5, 8, 0], p2: [5, -8, 0], p3: [10, 0, 0], p4: [15, 8, 0], p5: [20, -8, 0], p6: [25, 0, 0], geometry: null },
    partE: { isAnimating: true, t_global: 0.0, projectionType: 'perspective', transforms: { tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, order: 'TRS' } }
};


// --- Main Setup ---
document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Get Single Canvas and Renderer ---
    // (Unchanged)
    const canvas = document.getElementById('main-canvas');
    if (!canvas) { console.error("Main canvas not found!"); return; }
    const renderer = initRenderer(canvas);
    if (!renderer) { console.error("Failed to initialize main renderer."); return; }

    // --- 2. Get All UI Elements ---
    // (Unchanged, collapsed)
    const masterButtons = { A: document.getElementById('btn-show-a'), B: document.getElementById('btn-show-b'), C: document.getElementById('btn-show-c'), D: document.getElementById('btn-show-d'), E: document.getElementById('btn-show-e') };
    const controlPanels = { A: document.getElementById('controls-part-a'), B: document.getElementById('controls-part-b'), C: document.getElementById('controls-part-c'), D: document.getElementById('controls-part-d'), E: document.getElementById('controls-part-e') };
    const controlsA = { tx: document.getElementById('a-translate-x'), ty: document.getElementById('a-translate-y'), tz: document.getElementById('a-translate-z'), rx: document.getElementById('a-rotate-x'), ry: document.getElementById('a-rotate-y'), rz: document.getElementById('a-rotate-z'), sx: document.getElementById('a-scale-x'), sy: document.getElementById('a-scale-y'), sz: document.getElementById('a-scale-z'), btnTRS: document.getElementById('a-order-trs'), btnRTS: document.getElementById('a-order-rts'), btnReset: document.getElementById('a-reset-scene'), matrixDisplay: document.getElementById('matrix-display-a') };
    const controlsB = { btnToggleFrustum: document.getElementById('b-toggle-frustum') };
    const controlsC = { btnToggle: document.getElementById('c-toggle-projection'), fov: document.getElementById('c-fov'), near: document.getElementById('c-near'), far: document.getElementById('c-far'), btnViewCamera: document.getElementById('c-view-camera'), btnViewClip: document.getElementById('c-view-clip'), btnViewScreen: document.getElementById('c-view-screen') };
    const controlsD = { btnAnimate: document.getElementById('d-animate-curve'), sliderT: document.getElementById('d-bezier-t') };
    const controlsE = { btnToggleProjection: document.getElementById('e-toggle-projection'), btnToggleAnimation: document.getElementById('e-toggle-animation'), btnReset: document.getElementById('e-reset-scene'), matrixDisplay: document.getElementById('matrix-display-e'), tx: document.getElementById('e-translate-x'), ty: document.getElementById('e-translate-y'), tz: document.getElementById('e-translate-z'), rx: document.getElementById('e-rotate-x'), ry: document.getElementById('e-rotate-y'), rz: document.getElementById('e-rotate-z'), sx: document.getElementById('e-scale-x'), sy: document.getElementById('e-scale-y'), sz: document.getElementById('e-scale-z'), btnTRS: document.getElementById('e-order-trs'), btnRTS: document.getElementById('e-order-rts') };


    // --- 3. DEFINE ALL HELPER FUNCTIONS ---

    // (All other helper functions are unchanged, collapsed for brevity)
    function switchPart(part) { state.currentPart = part; for (const key in masterButtons) { masterButtons[key].classList.toggle('active', key === part); } for (const key in controlPanels) { controlPanels[key].classList.remove('active'); } if (controlPanels[part]) { controlPanels[part].classList.add('active'); } resetCamera(); if(part === 'D' || part === 'E') { state.partD.t_global = 0; state.partE.t_global = 0; } }
    function resetCamera() { state.camera.eye = [0, 5, 10]; state.camera.yaw = -90.0; state.camera.pitch = -20.0; }
    function updateCameraLook(e, camera) { camera.yaw += e.movementX * camera.sensitivity; camera.pitch -= e.movementY * camera.sensitivity; if (camera.pitch > 89.0) camera.pitch = 89.0; if (camera.pitch < -89.0) camera.pitch = -89.0; }
    function updateCameraPosition(camera, keysPressed) { const worldUp = [0, 1, 0]; if (keysPressed['w']) { camera.eye = math.addVectors(camera.eye, math.scaleVector(camera.vectors.forward, camera.speed)); } if (keysPressed['s']) { camera.eye = math.addVectors(camera.eye, math.scaleVector(camera.vectors.forward, -camera.speed)); } if (keysPressed['a']) { camera.eye = math.addVectors(camera.eye, math.scaleVector(camera.vectors.right, -camera.speed)); } if (keysPressed['d']) { camera.eye = math.addVectors(camera.eye, math.scaleVector(camera.vectors.right, camera.speed)); } if (keysPressed[' ']) { camera.eye = math.addVectors(camera.eye, math.scaleVector(worldUp, camera.speed)); } if (keysPressed['shift']) { camera.eye = math.addVectors(camera.eye, math.scaleVector(worldUp, -camera.speed)); } }
    function calculateStandardMatrices(gl, camera, projectionType, params = {}) {
        const yawRad = camera.yaw * Math.PI / 180.0;
        const pitchRad = camera.pitch * Math.PI / 180.0;
        const fwd = [ Math.cos(yawRad) * Math.cos(pitchRad), Math.sin(pitchRad), Math.sin(yawRad) * Math.cos(pitchRad) ];
        camera.vectors.forward = math.normalizeVector(fwd);
        camera.vectors.right = math.normalizeVector(math.crossProduct(camera.vectors.forward, [0, 1, 0]));
        camera.vectors.up = math.normalizeVector(math.crossProduct(camera.vectors.right, camera.vectors.forward));
        const target = math.addVectors(camera.eye, camera.vectors.forward);
        const viewMatrix = math.createLookAtMatrix(camera.eye, target, camera.vectors.up);
        const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
        let projectionMatrix;
        if (projectionType === 'perspective') {
            projectionMatrix = math.createPerspectiveMatrix(params.fov || 45 * Math.PI / 180, aspect, params.near || 0.1, params.far || 100);
        } else {
            const orthoSize = params.orthoSize || 10;
            projectionMatrix = math.createOrthographicMatrix(-orthoSize * aspect, orthoSize * aspect, -orthoSize, orthoSize, params.near || 0.1, params.far || 100);
        }
        return { viewMatrix, projectionMatrix };
    }
    function generateCurveGeometry(curveState) {
        const { p0, p1, p2, p3, p4, p5, p6 } = curveState;
        const curveSegments = 100;
        const curveVertices = [];
        const curveColor1 = [1.0, 0.0, 1.0];
        const curveColor2 = [0.0, 1.0, 1.0];
        const curveColors = [];
        for (let i = 0; i < curveSegments; i++) {
            const t1 = i / curveSegments; const t2 = (i + 1) / curveSegments;
            const pt1 = math.getCubicBezierPoint(t1, p0, p1, p2, p3);
            const pt2 = math.getCubicBezierPoint(t2, p0, p1, p2, p3);
            curveVertices.push(...pt1, ...pt2);
            curveColors.push(...curveColor1, ...curveColor1);
        }
        for (let i = 0; i < curveSegments; i++) {
            const t1 = i / curveSegments; const t2 = (i + 1) / curveSegments;
            const pt1 = math.getCubicBezierPoint(t1, p3, p4, p5, p6);
            const pt2 = math.getCubicBezierPoint(t2, p3, p4, p5, p6);
            curveVertices.push(...pt1, ...pt2);
            curveColors.push(...curveColor2, ...curveColor2);
        }
        const polyVertices = [ ...p0, ...p1, ...p1, ...p2, ...p2, ...p3, ...p3, ...p4, ...p4, ...p5, ...p5, ...p6 ];
        const polyColor = [0.5, 0.5, 0.5];
        const polyColors = [];
        for(let i = 0; i < 12; i++) polyColors.push(...polyColor);
        const allPoints = [p0, p1, p2, p3, p4, p5, p6];
        const controlPointModels = allPoints.map(p =>
            math.multiplyMatrices(math.createTranslationMatrix(...p), math.createScalingMatrix(0.3, 0.3, 0.3))
        );
        return { curveVertices, curveColors, polyVertices, polyColors, controlPointModels };
    }
    function calculateFrustumLines(camera, params, aspect) {
        // ... (Unchanged)
        const fov = params.fov; const near = params.near; const far = params.far;
        const hNear = 2 * Math.tan(fov / 2) * near; const wNear = hNear * aspect;
        const hFar = 2 * Math.tan(fov / 2) * far; const wFar = hFar * aspect;
        const up = camera.vectors.up; const right = camera.vectors.right; const fwd = camera.vectors.forward; const eye = camera.eye;
        const centerNear = math.addVectors(eye, math.scaleVector(fwd, near));
        const centerFar = math.addVectors(eye, math.scaleVector(fwd, far));
        const ntl_vec = math.addVectors(math.scaleVector(up, hNear/2), math.scaleVector(right, -wNear/2));
        const ntr_vec = math.addVectors(math.scaleVector(up, hNear/2), math.scaleVector(right, wNear/2));
        const nbl_vec = math.addVectors(math.scaleVector(up, -hNear/2), math.scaleVector(right, -wNear/2));
        const nbr_vec = math.addVectors(math.scaleVector(up, -hNear/2), math.scaleVector(right, wNear/2));
        const ftl_vec = math.addVectors(math.scaleVector(up, hFar/2), math.scaleVector(right, -wFar/2));
        const ftr_vec = math.addVectors(math.scaleVector(up, hFar/2), math.scaleVector(right, wFar/2));
        const fbl_vec = math.addVectors(math.scaleVector(up, -hFar/2), math.scaleVector(right, -wFar/2));
        const fbr_vec = math.addVectors(math.scaleVector(up, -hFar/2), math.scaleVector(right, wFar/2));
        const ntl = math.addVectors(centerNear, ntl_vec); const ntr = math.addVectors(centerNear, ntr_vec); const nbl = math.addVectors(centerNear, nbl_vec); const nbr = math.addVectors(centerNear, nbr_vec);
        const ftl = math.addVectors(centerFar, ftl_vec); const ftr = math.addVectors(centerFar, ftr_vec); const fbl = math.addVectors(centerFar, fbl_vec); const fbr = math.addVectors(centerFar, fbr_vec);
        const vertices = [ ...ntl, ...ntr, ...ntr, ...nbr, ...nbr, ...nbl, ...nbl, ...ntl, ...ftl, ...ftr, ...ftr, ...fbr, ...fbr, ...fbl, ...fbl, ...ftl, ...ntl, ...ftl, ...ntr, ...ftr, ...nbl, ...fbl, ...nbr, ...fbr ];
        const color = [1, 1, 0]; let colors = [];
        for(let i = 0; i < 24; i++) { colors.push(...color); }
        return { vertices: vertices, colors: colors };
    }

    // --- *** THIS IS THE ONLY CHANGE *** ---
    /**
     * Formats a matrix for display in the UI as a JSON string.
     * @param {Float32Array} matrix The 16-element matrix.
     * @param {string} order A description of the transform order.
     * @returns {string} A string containing the order and the matrix as a JSON array.
     */
    function formatMatrix(matrix, order) {
        let str = `Order: ${order}\n\n`;
        // Convert the Float32Array to a standard JS array
        const array = Array.from(matrix);
        // Stringify it into a single-line JSON array
        // We round the numbers to 2 decimal places for readability
        const roundedArray = array.map(val => parseFloat(val.toFixed(2)));
        str += JSON.stringify(roundedArray);
        return str;
    }

    // --- 4. Individual Render Functions ---

    function renderPartA(gl, programInfo, buffers) {
        // (Unchanged)
        const s = state.partA;
        const T = math.createTranslationMatrix(s.tx, s.ty, s.tz);
        const Rx = math.createRotationXMatrix(s.rx * Math.PI / 180.0);
        const Ry = math.createRotationYMatrix(s.ry * Math.PI / 180.0);
        const Rz = math.createRotationZMatrix(s.rz * Math.PI / 180.0);
        const R = math.multiplyMatrices(Rz, math.multiplyMatrices(Ry, Rx));
        const S = math.createScalingMatrix(s.sx, s.sy, s.sz);
        let modelMatrix;
        if (s.order === 'TRS') {
            modelMatrix = math.multiplyMatrices(T, math.multiplyMatrices(R, S));
        } else {
            modelMatrix = math.multiplyMatrices(R, math.multiplyMatrices(T, S));
        }
        const viewMatrix = math.createLookAtMatrix([0, 0, 3], [0, 0, 0], [0, 1, 0]);
        const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
        const projectionMatrix = math.createPerspectiveMatrix(45 * Math.PI / 180, aspect, 0.1, 100);
        drawObject(gl, programInfo, buffers, modelMatrix, viewMatrix, projectionMatrix, 0);
        controlsA.matrixDisplay.textContent = formatMatrix(modelMatrix, s.order);
    }

    function renderPartB(gl, programInfo, buffers) {
        // (Unchanged)
        updateCameraPosition(state.camera, state.keysPressed);
        const { viewMatrix, projectionMatrix } = calculateStandardMatrices(gl, state.camera, 'perspective', { fov: state.partB.frustumParams.fov, near: 0.1, far: 100 });
        const modelMatrix = math.createIdentityMatrix();
        drawObject(gl, programInfo, buffers, modelMatrix, viewMatrix, projectionMatrix, 0);
        drawGrid(gl, programInfo, viewMatrix, projectionMatrix, 0);
        drawAxes(gl, programInfo, viewMatrix, projectionMatrix, 0);
        if (state.partB.showFrustum) {
            const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
            const frustumData = calculateFrustumLines(state.partB.dummyCamera, state.partB.frustumParams, aspect);
            drawLines(gl, programInfo, viewMatrix, projectionMatrix, frustumData.vertices, frustumData.colors, 0);
        }
    }

    function renderPartC(gl, programInfo, buffers) {
        // (Unchanged)
        updateCameraPosition(state.camera, state.keysPressed);
        const s = state.partC;
        const { viewMatrix } = calculateStandardMatrices(gl, state.camera, 'perspective');
        const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
        let projectionMatrix;
        if (s.projectionType === 'perspective') {
            projectionMatrix = math.createPerspectiveMatrix(s.fov * Math.PI / 180, aspect, s.near, s.far);
        } else {
            const orthoSize = 5;
            projectionMatrix = math.createOrthographicMatrix(-orthoSize * aspect, orthoSize * aspect, -orthoSize, orthoSize, s.near, s.far);
        }
        const viewMode = s.viewMode;
        drawGrid(gl, programInfo, viewMatrix, projectionMatrix, viewMode);
        drawAxes(gl, programInfo, viewMatrix, projectionMatrix, viewMode);
        const gridSize = 8;
        const spacing = 2.0;
        for (let x = 0; x < gridSize; x++) {
            for (let z = 0; z < gridSize; z++) {
                const xPos = (x - (gridSize / 2) + 0.5) * spacing;
                const zPos = (z - (gridSize / 2) + 0.5) * spacing;
                const modelMatrix = math.createTranslationMatrix(xPos, 0.5, zPos);
                drawObject(gl, programInfo, buffers, modelMatrix, viewMatrix, projectionMatrix, viewMode);
            }
        }
    }

    function renderPartD(gl, programInfo, buffers) {
        // (Unchanged)
        if (state.partD.isAnimating) {
            state.partD.t_global = (state.partD.t_global + 0.005) % 2.0;
            controlsD.sliderT.value = state.partD.t_global;
        } else {
            state.partD.t_global = parseFloat(controlsD.sliderT.value);
        }
        const viewMatrix = math.createLookAtMatrix([7.5, 0, 40], [7.5, 0, 0], [0, 1, 0]);
        const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
        const projectionMatrix = math.createPerspectiveMatrix(45 * Math.PI / 180, aspect, 0.1, 100);
        drawGrid(gl, programInfo, viewMatrix, projectionMatrix, 0);
        drawAxes(gl, programInfo, viewMatrix, projectionMatrix, 0);
        const geo = state.partD.geometry;
        drawLines(gl, programInfo, viewMatrix, projectionMatrix, geo.curveVertices, geo.curveColors, 0);
        drawLines(gl, programInfo, viewMatrix, projectionMatrix, geo.polyVertices, geo.polyColors, 0);
        for (const model of geo.controlPointModels) {
            drawObject(gl, programInfo, buffers, model, viewMatrix, projectionMatrix, 0);
        }
        const { p0, p1, p2, p3, p4, p5, p6, t_global } = state.partD;
        let currentPoint;
        if (t_global < 1.0) {
            currentPoint = math.getCubicBezierPoint(t_global, p0, p1, p2, p3);
        } else {
            const t_local = t_global - 1.0;
            currentPoint = math.getCubicBezierPoint(t_local, p3, p4, p5, p6);
        }
        const animatedModel = math.createTranslationMatrix(currentPoint[0], currentPoint[1], currentPoint[2]);
        drawObject(gl, programInfo, buffers, animatedModel, viewMatrix, projectionMatrix, 0);
    }

    function renderPartE(gl, programInfo, buffers) {
        // (Unchanged)
        updateCameraPosition(state.camera, state.keysPressed);
        if (state.partE.isAnimating) {
            state.partE.t_global = (state.partE.t_global + 0.005) % 2.0;
        }
        const { viewMatrix } = calculateStandardMatrices(gl, state.camera, 'perspective');
        const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
        let projectionMatrix;
        if (state.partE.projectionType === 'perspective') {
            projectionMatrix = math.createPerspectiveMatrix(45 * Math.PI/180, aspect, 0.1, 100);
        } else {
            const orthoSize = 10;
            projectionMatrix = math.createOrthographicMatrix(-orthoSize * aspect, orthoSize * aspect, -orthoSize, orthoSize, 0.1, 100);
        }
        drawGrid(gl, programInfo, viewMatrix, projectionMatrix, 0);
        drawAxes(gl, programInfo, viewMatrix, projectionMatrix, 0);
        const geo = state.partD.geometry;
        drawLines(gl, programInfo, viewMatrix, projectionMatrix, geo.curveVertices, geo.curveColors, 0);
        drawLines(gl, programInfo, viewMatrix, projectionMatrix, geo.polyVertices, geo.polyColors, 0);
        for (const model of geo.controlPointModels) {
            drawObject(gl, programInfo, buffers, model, viewMatrix, projectionMatrix, 0);
        }
        const s = state.partE.transforms;
        const T = math.createTranslationMatrix(s.tx, s.ty, s.tz);
        const Rx = math.createRotationXMatrix(s.rx * Math.PI / 180.0);
        const Ry = math.createRotationYMatrix(s.ry * Math.PI / 180.0);
        const Rz = math.createRotationZMatrix(s.rz * Math.PI / 180.0);
        const R = math.multiplyMatrices(Rz, math.multiplyMatrices(Ry, Rx));
        const S = math.createScalingMatrix(s.sx, s.sy, s.sz);
        let interactiveModelMatrix;
        if (s.order === 'TRS') {
            interactiveModelMatrix = math.multiplyMatrices(T, math.multiplyMatrices(R, S));
        } else {
            interactiveModelMatrix = math.multiplyMatrices(R, math.multiplyMatrices(T, S));
        }
        const { p0, p1, p2, p3, p4, p5, p6 } = state.partD;
        const t_global = state.partE.t_global;
        let currentPoint;
        if (t_global < 1.0) {
            currentPoint = math.getCubicBezierPoint(t_global, p0, p1, p2, p3);
        } else {
            const t_local = t_global - 1.0;
            currentPoint = math.getCubicBezierPoint(t_local, p3, p4, p5, p6);
        }
        const translationOnCurve = math.createTranslationMatrix(currentPoint[0], currentPoint[1], currentPoint[2]);
        const finalAnimatedModel = math.multiplyMatrices(translationOnCurve, interactiveModelMatrix);
        drawObject(gl, programInfo, buffers, finalAnimatedModel, viewMatrix, projectionMatrix, 0);
        controlsE.matrixDisplay.textContent = formatMatrix(finalAnimatedModel, "T(curve) * " + s.order);
    }

    // --- 5. The One Main Render Loop ---
    // (Unchanged)
    function mainRenderLoop() {
        const { gl, programInfo, buffers } = renderer;
        prepareToDraw(gl);
        switch (state.currentPart) {
            case 'A': renderPartA(gl, programInfo, buffers); break;
            case 'B': renderPartB(gl, programInfo, buffers); break;
            case 'C': renderPartC(gl, programInfo, buffers); break;
            case 'D': renderPartD(gl, programInfo, buffers); break;
            case 'E': renderPartE(gl, programInfo, buffers); break;
        }
        requestAnimationFrame(mainRenderLoop);
    }

    // --- 6. INITIALIZE AND START ---
    // (Unchanged)
    state.partD.geometry = generateCurveGeometry(state.partD);
    state.partB.dummyCamera.vectors.forward = math.normalizeVector(math.subtractVectors(state.partB.dummyCamera.target, state.partB.dummyCamera.eye));
    state.partB.dummyCamera.vectors.right = math.normalizeVector(math.crossProduct(state.partB.dummyCamera.vectors.up, state.partB.dummyCamera.vectors.forward));

    // --- Bind all master event listeners ---
    masterButtons.A.addEventListener('click', () => switchPart('A'));
    masterButtons.B.addEventListener('click', () => switchPart('B'));
    masterButtons.C.addEventListener('click', () => switchPart('C'));
    masterButtons.D.addEventListener('click', () => switchPart('D'));
    masterButtons.E.addEventListener('click', () => switchPart('E'));

    // --- Bind Part A Listeners ---
    // (Unchanged)
    controlsA.tx.addEventListener('input', (e) => state.partA.tx = parseFloat(e.target.value));
    controlsA.ty.addEventListener('input', (e) => state.partA.ty = parseFloat(e.target.value));
    controlsA.tz.addEventListener('input', (e) => state.partA.tz = parseFloat(e.target.value));
    controlsA.rx.addEventListener('input', (e) => state.partA.rx = parseFloat(e.target.value));
    controlsA.ry.addEventListener('input', (e) => state.partA.ry = parseFloat(e.target.value));
    controlsA.rz.addEventListener('input', (e) => state.partA.rz = parseFloat(e.target.value));
    controlsA.sx.addEventListener('input', (e) => state.partA.sx = parseFloat(e.target.value));
    controlsA.sy.addEventListener('input', (e) => state.partA.sy = parseFloat(e.target.value));
    controlsA.sz.addEventListener('input', (e) => state.partA.sz = parseFloat(e.target.value));
    controlsA.btnTRS.addEventListener('click', () => { state.partA.order = 'TRS'; controlsA.btnTRS.classList.add('active'); controlsA.btnRTS.classList.remove('active'); });
    controlsA.btnRTS.addEventListener('click', () => { state.partA.order = 'RTS'; controlsA.btnRTS.classList.add('active'); controlsA.btnTRS.classList.remove('active'); });
    controlsA.btnReset.addEventListener('click', () => {
        state.partA = { tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, order: 'TRS' };
        controlsA.tx.value = 0; controlsA.ty.value = 0; controlsA.tz.value = 0;
        controlsA.rx.value = 0; controlsA.ry.value = 0; controlsA.rz.value = 0;
        controlsA.sx.value = 1; controlsA.sy.value = 1; controlsA.sz.value = 1;
        controlsA.btnTRS.classList.add('active'); controlsA.btnRTS.classList.remove('active');
    });

    // --- Bind Part B Listeners ---
    // (Unchanged)
    controlsB.btnToggleFrustum.addEventListener('click', () => {
        state.partB.showFrustum = !state.partB.showFrustum;
        const btn = controlsB.btnToggleFrustum;
        if (state.partB.showFrustum) { btn.textContent = 'Toggle Frustum (On)'; btn.style.backgroundColor = '#00c853'; }
        else { btn.textContent = 'Toggle Frustum (Off)'; btn.style.backgroundColor = '#ff6f00'; }
    });

    // --- Bind Part C Listeners ---
    // (Unchanged)
    controlsC.btnToggle.addEventListener('click', () => {
        if (state.partC.projectionType === 'perspective') {
            state.partC.projectionType = 'orthographic';
            controlsC.btnToggle.textContent = 'Current: Orthographic';
            controlsC.fov.disabled = true;
        } else {
            state.partC.projectionType = 'perspective';
            controlsC.btnToggle.textContent = 'Current: Perspective';
            controlsC.fov.disabled = false;
        }
    });
    controlsC.fov.addEventListener('input', (e) => state.partC.fov = parseFloat(e.target.value));
    controlsC.near.addEventListener('input', (e) => state.partC.near = parseFloat(e.target.value));
    controlsC.far.addEventListener('input', (e) => state.partC.far = parseFloat(e.target.value));
    controlsC.btnViewCamera.addEventListener('click', () => { state.partC.viewMode = 0; controlsC.btnViewCamera.classList.add('active'); controlsC.btnViewClip.classList.remove('active'); controlsC.btnViewScreen.classList.remove('active'); });
    controlsC.btnViewClip.addEventListener('click', () => { state.partC.viewMode = 1; controlsC.btnViewCamera.classList.remove('active'); controlsC.btnViewClip.classList.add('active'); controlsC.btnViewScreen.classList.remove('active'); });
    controlsC.btnViewScreen.addEventListener('click', () => { state.partC.viewMode = 2; controlsC.btnViewCamera.classList.remove('active'); controlsC.btnViewClip.classList.remove('active'); controlsC.btnViewScreen.classList.add('active'); });

    // --- Bind Part D Listeners ---
    // (Unchanged)
    controlsD.btnAnimate.addEventListener('click', () => {
        state.partD.isAnimating = !state.partD.isAnimating;
        controlsD.btnAnimate.textContent = state.partD.isAnimating ? 'Stop Animation' : 'Start Animation';
    });
    controlsD.sliderT.addEventListener('input', (e) => {
        if (!state.partD.isAnimating) {
            state.partD.t_global = parseFloat(e.target.value);
        }
    });

    // --- Bind Part E Listeners ---
    // (Unchanged)
    controlsE.btnToggleAnimation.addEventListener('click', () => {
        state.partE.isAnimating = !state.partE.isAnimating;
        controlsE.btnToggleAnimation.textContent = state.partE.isAnimating ? 'Stop Animation' : 'Start Animation';
    });
    controlsE.btnToggleProjection.addEventListener('click', () => {
        if (state.partE.projectionType === 'perspective') {
            state.partE.projectionType = 'orthographic';
            controlsE.btnToggleProjection.textContent = 'Projection: Ortho';
        } else {
            state.partE.projectionType = 'perspective';
            controlsE.btnToggleProjection.textContent = 'Projection: Persp';
        }
    });
    controlsE.btnReset.addEventListener('click', () => {
        state.partE.transforms = { tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, order: 'TRS' };
        controlsE.tx.value = 0; controlsE.ty.value = 0; controlsE.tz.value = 0;
        controlsE.rx.value = 0; controlsE.ry.value = 0; controlsE.rz.value = 0;
        controlsE.sx.value = 1; controlsE.sy.value = 1; controlsE.sz.value = 1;
        controlsE.btnTRS.classList.add('active'); controlsE.btnRTS.classList.remove('active');
        resetCamera();
        state.partE.isAnimating = true;
        state.partE.t_global = 0.0;
        state.partE.projectionType = 'perspective';
        controlsE.btnToggleAnimation.textContent = 'Stop Animation';
        controlsE.btnToggleProjection.textContent = 'Projection: Persp';
    });
    controlsE.tx.addEventListener('input', (e) => state.partE.transforms.tx = parseFloat(e.target.value));
    controlsE.ty.addEventListener('input', (e) => state.partE.transforms.ty = parseFloat(e.target.value));
    controlsE.tz.addEventListener('input', (e) => state.partE.transforms.tz = parseFloat(e.target.value));
    controlsE.rx.addEventListener('input', (e) => state.partE.transforms.rx = parseFloat(e.target.value));
    controlsE.ry.addEventListener('input', (e) => state.partE.transforms.ry = parseFloat(e.target.value));
    controlsE.rz.addEventListener('input', (e) => state.partE.transforms.rz = parseFloat(e.target.value));
    controlsE.sx.addEventListener('input', (e) => state.partE.transforms.sx = parseFloat(e.target.value));
    controlsE.sy.addEventListener('input', (e) => state.partE.transforms.sy = parseFloat(e.target.value));
    controlsE.sz.addEventListener('input', (e) => state.partE.transforms.sz = parseFloat(e.target.value));
    controlsE.btnTRS.addEventListener('click', () => {
        state.partE.transforms.order = 'TRS';
        controlsE.btnTRS.classList.add('active');
        controlsE.btnRTS.classList.remove('active');
    });
    controlsE.btnRTS.addEventListener('click', () => {
        state.partE.transforms.order = 'RTS';
        controlsE.btnRTS.classList.add('active');
        controlsE.btnTRS.classList.remove('active');
    });

    // --- Bind Shared Camera Listeners ---
    // (Unchanged)
    const cameraMoveHandler = (e) => {
        if (state.currentPart === 'B' || state.currentPart === 'C' || state.currentPart === 'E') {
            updateCameraLook(e, state.camera);
        }
    };
    canvas.addEventListener('click', () => { canvas.requestPointerLock(); });
    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement === canvas) {
            document.addEventListener('mousemove', cameraMoveHandler);
        } else {
            document.removeEventListener('mousemove', cameraMoveHandler);
        }
    });
    window.addEventListener('keydown', (e) => {
        if (document.activeElement === canvas) {
            state.keysPressed[e.key.toLowerCase()] = true;
        }
    });
    window.addEventListener('keyup', (e) => {
        state.keysPressed[e.key.toLowerCase()] = false;
    });

    // --- Start the application ---
    switchPart('A'); // Show Part A by default
    mainRenderLoop(); // Start the one and only render loop
});