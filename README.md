# CS405 Project 1 (WebGL)

This is an interactive WebGL project for CS405, implemented with a single canvas and a unified UI.
The application contains multiple parts (A–E), each demonstrating a different graphics concept:
transformations, camera movement, projections, Bézier curves, and a final integrated scene.

---

## 📁 Files

- `index.html`  
  Main UI and the single canvas (`main-canvas`). Includes master buttons for Part A–E and control panels.

- `main.js`  
  Core application logic:
    - global state management (Part A–E)
    - UI event bindings
    - camera movement (WASD + mouse look)
    - per-part rendering functions and the main render loop

- `math.js`  
  Custom math utilities for 3D graphics:
    - model matrices (T/R/S)
    - matrix multiplication
    - view matrix (lookAt)
    - projection matrices (perspective / orthographic)
    - Bézier curve point computation

- `renderer.js`  
  WebGL rendering pipeline:
    - shader initialization
    - cube geometry buffers
    - drawing functions (`drawObject`, `drawGrid`, `drawAxes`, `drawLines`)
    - view mode visualization (camera / clip space / screen space)

---

## ▶️ How to Run

Because browsers may block module imports without a server, run a local HTTP server in the project directory:

```bash
python3 -m http.server 8000