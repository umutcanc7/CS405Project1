
export function initRenderer(canvas) {
    const gl = canvas.getContext('webgl');
    if (!gl) {
        console.error("WebGL not supported!");
        return null;
    }

    // --- Shaders (Updated for View Modes) ---
    const vsSource = `
        attribute vec3 a_position;
        attribute vec3 a_color;
        
        uniform mat4 u_projectionMatrix;
        uniform mat4 u_viewMatrix;
        uniform mat4 u_modelMatrix;
        
        varying vec3 v_color;
        varying vec4 v_clipSpacePos; // NEW: Pass clip-space pos to fragment shader
        
        void main() {
            // gl_Position is in Clip Space
            gl_Position = u_projectionMatrix * u_viewMatrix * u_modelMatrix * vec4(a_position, 1.0);
            
            v_color = a_color;
            v_clipSpacePos = gl_Position; // Store it
        }
    `;

    const fsSource = `
        precision mediump float;
        
        varying vec3 v_color;
        varying vec4 v_clipSpacePos; // NEW: Receive clip-space pos
        
        uniform int u_viewMode; // NEW: The switch (0, 1, or 2)
        uniform vec2 u_resolution; // NEW: Canvas resolution for screen space
        
        // Helper function to convert a value from -1.0 -> 1.0
        // to a color from 0.0 -> 1.0
        vec3 visualizeSpace(vec3 pos) {
            return (pos + 1.0) / 2.0;
        }

        void main() {
            if (u_viewMode == 1) {
                // --- 1. Clip Space View ---
                // We must do "perspective divide" here in the shader
                // to get the true -1 to 1 Normalized Device Coordinates (NDC)
                vec3 ndc = v_clipSpacePos.xyz / v_clipSpacePos.w;
                gl_FragColor = vec4(visualizeSpace(ndc), 1.0);
                
            } else if (u_viewMode == 2) {
                // --- 2. Screen Space View ---
                // gl_FragCoord is in pixels (e.g., 0 to 500)
                // We normalize it to 0.0 -> 1.0
                vec2 screen_uv = gl_FragCoord.xy / u_resolution;
                gl_FragColor = vec4(screen_uv, 0.0, 1.0); // R=X, G=Y
                
            } else {
                // --- 0. Camera View (Default) ---
                gl_FragColor = vec4(v_color, 1.0);
            }
        }
    `;

    const shaderProgram = createShaderProgram(gl, vsSource, fsSource);
    if (!shaderProgram) {
        return null;
    }

    //  Program Info
    const programInfo = {
        program: shaderProgram,
        attribLocations: {
            vertexPosition: gl.getAttribLocation(shaderProgram, 'a_position'),
            vertexColor: gl.getAttribLocation(shaderProgram, 'a_color'),
        },
        uniformLocations: {
            projectionMatrix: gl.getUniformLocation(shaderProgram, 'u_projectionMatrix'),
            viewMatrix: gl.getUniformLocation(shaderProgram, 'u_viewMatrix'),
            modelMatrix: gl.getUniformLocation(shaderProgram, 'u_modelMatrix'),
            // --- NEW UNIFORMS ---
            viewMode: gl.getUniformLocation(shaderProgram, 'u_viewMode'),
            resolution: gl.getUniformLocation(shaderProgram, 'u_resolution'),
        },
    };

    // --- Buffers
    const { positions, colors, indices } = createCubeGeometry();
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const buffers = {
        position: positionBuffer,
        color: colorBuffer,
        indices: indexBuffer,
        vertexCount: indices.length
    };

    gl.enable(gl.DEPTH_TEST);
    return { gl, programInfo, buffers };
}

/**
 * Clears the canvas for a new frame.
 * (Unchanged)
 */
export function prepareToDraw(gl) {
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clearDepth(1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
}

/**
 * Draws the cube object.
 * * ** UPDATED to accept viewMode **
 */
export function drawObject(gl, programInfo, buffers, modelMatrix, viewMatrix, projectionMatrix, viewMode = 0) {
    gl.useProgram(programInfo.program);

    // Set Attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.position);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.color);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexColor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.indices);

    //  Set Uniforms
    gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.viewMatrix, false, viewMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.modelMatrix, false, modelMatrix);

    //  Set View Mode Uniforms
    gl.uniform1i(programInfo.uniformLocations.viewMode, viewMode);
    gl.uniform2f(programInfo.uniformLocations.resolution, gl.canvas.width, gl.canvas.height);

    //  Draw
    gl.drawElements(gl.TRIANGLES, buffers.vertexCount, gl.UNSIGNED_SHORT, 0);
}

/**
 * Draws a 3D grid on the XZ plane.
 * * ** UPDATED to accept viewMode **
 */
export function drawGrid(gl, programInfo, viewMatrix, projectionMatrix, viewMode = 0) {
    //
    const lines = [];
    const colors = [];
    const size = 20;
    const step = 1;
    const gridColor = [0.3, 0.3, 0.3];
    for (let i = -size; i <= size; i += step) {
        lines.push(i, 0, -size, i, 0, size);
        lines.push(-size, 0, i, size, 0, i);
        colors.push(...gridColor, ...gridColor, ...gridColor, ...gridColor);
    }
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.STATIC_DRAW);
    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);

    // --- Set Attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexColor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);

    // --- Set Uniforms
    const modelMatrix = new Float32Array([ 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1 ]);
    gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.viewMatrix, false, viewMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.modelMatrix, false, modelMatrix);

    // ---  Set View Mode Uniforms
    gl.uniform1i(programInfo.uniformLocations.viewMode, viewMode);
    gl.uniform2f(programInfo.uniformLocations.resolution, gl.canvas.width, gl.canvas.height);

    // Draw
    gl.drawArrays(gl.LINES, 0, lines.length / 3);
}

/**
 * Draws 3D coordinate axes (X=Red, Y=Green, Z=Blue).
 * * ** UPDATED to accept viewMode **
 */
export function drawAxes(gl, programInfo, viewMatrix, projectionMatrix, viewMode = 0) {

    const lines = new Float32Array([ 0, 0, 0,  5, 0, 0,  0, 0, 0,  0, 5, 0,  0, 0, 0,  0, 0, 5 ]);
    const colors = new Float32Array([ 1, 0, 0,  1, 0, 0,  0, 1, 0,  0, 1, 0,  0, 0, 1,  0, 0, 1 ]);
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, lines, gl.STATIC_DRAW);
    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);

    // --- Set Attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexColor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);

    // --- Set Uniforms
    const modelMatrix = new Float32Array([ 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1 ]);
    gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.viewMatrix, false, viewMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.modelMatrix, false, modelMatrix);

    // Set View Mode Uniforms
    gl.uniform1i(programInfo.uniformLocations.viewMode, viewMode);
    gl.uniform2f(programInfo.uniformLocations.resolution, gl.canvas.width, gl.canvas.height);

    // --- Draw
    gl.drawArrays(gl.LINES, 0, 6);
}

/**
 * Draws a set of lines with specific vertices and colors.
 * * ** UPDATED to accept viewMode **
 */
export function drawLines(gl, programInfo, viewMatrix, projectionMatrix, vertices, colors, viewMode = 0) {

    if (!vertices || !colors || vertices.length === 0 || colors.length === 0) {
        return;
    }
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.vertexAttribPointer(programInfo.attribLocations.vertexColor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);
    const modelMatrix = new Float32Array([ 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1 ]);
    gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.viewMatrix, false, viewMatrix);
    gl.uniformMatrix4fv(programInfo.uniformLocations.modelMatrix, false, modelMatrix);

    gl.uniform1i(programInfo.uniformLocations.viewMode, viewMode);
    gl.uniform2f(programInfo.uniformLocations.resolution, gl.canvas.width, gl.canvas.height);

    gl.drawArrays(gl.LINES, 0, vertices.length / 3);
}

function createCubeGeometry() {
    // ... (same as before)
    const positions = new Float32Array([
        -0.5, -0.5,  0.5, 0.5, -0.5,  0.5, 0.5,  0.5,  0.5,-0.5,  0.5,  0.5,
        -0.5, -0.5, -0.5,-0.5,  0.5, -0.5, 0.5,  0.5, -0.5, 0.5, -0.5, -0.5,
        -0.5,  0.5, -0.5,-0.5,  0.5,  0.5, 0.5,  0.5,  0.5, 0.5,  0.5, -0.5,
        -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5,  0.5,-0.5, -0.5,  0.5,
        0.5, -0.5, -0.5, 0.5,  0.5, -0.5, 0.5,  0.5,  0.5, 0.5, -0.5,  0.5,
        -0.5, -0.5, -0.5,-0.5, -0.5,  0.5,-0.5,  0.5,  0.5,-0.5,  0.5, -0.5,
    ]);
    const faceColors = [
        [1.0, 0.0, 0.0, 1.0], // Front face: Red
        [0.0, 1.0, 0.0, 1.0], // Back face: Green
        [0.0, 0.0, 1.0, 1.0], // Top face: Blue
        [1.0, 1.0, 0.0, 1.0], // Bottom face: Yellow
        [1.0, 0.0, 1.0, 1.0], // Right face: Magenta
        [0.0, 1.0, 1.0, 1.0], // Left face: Cyan
    ];
    let generatedColors = [];
    for (let j = 0; j < 6; j++) { const c = faceColors[j]; for (let i = 0; i < 4; i++) { generatedColors.push(c[0], c[1], c[2]); } }
    const finalColors = new Float32Array(generatedColors);
    const indices = new Uint16Array([
        0, 1, 2,    0, 2, 3,    // front
        4, 5, 6,    4, 6, 7,    // back
        8, 9, 10,   8, 10, 11, // top
        12, 13, 14, 12, 14, 15, // bottom
        16, 17, 18, 16, 18, 19, // right
        20, 21, 22, 20, 22, 23, // left
    ]);
    return { positions: positions, colors: finalColors, indices: indices };
}
function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { return shader; }
    console.error(`Error compiling shader: ${gl.getShaderInfoLog(shader)}`);
    gl.deleteShader(shader);
    return null;
}
function createShaderProgram(gl, vsSource, fsSource) {
    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vsSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vertexShader || !fragmentShader) { return null; }
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) { return program; }
    console.error(`Error linking program: ${gl.getProgramInfoLog(program)}`);
    gl.deleteProgram(program);
    return null;
}