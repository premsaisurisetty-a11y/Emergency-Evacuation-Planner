/* ==========================================================
   AI EMERGENCY EVACUATION PATH PLANNER - LOGIC ENGINE
   Contains Graph Search, Dynamic State Management, Map Rendering
   ========================================================== */

// --- Graph Data ---
const graph = {
    "A": [["B", 2], ["C", 3]],
    "B": [["A", 2], ["D", 4], ["E", 5]],
    "C": [["A", 3], ["F", 2], ["G", 4]],
    "D": [["B", 4], ["H", 3]],
    "E": [["B", 5], ["H", 2], ["O", 3]],
    "F": [["C", 2], ["I", 3]],
    "G": [["C", 4], ["I", 2], ["M", 2]],
    "H": [["D", 3], ["E", 2], ["J", 3]],
    "I": [["F", 3], ["G", 2], ["J", 2]],
    "J": [["H", 3], ["I", 2], ["K", 2], ["Exit2", 5]],
    "K": [["J", 2], ["L", 2]],
    "L": [["K", 2], ["Exit1", 3]],
    "M": [["G", 2], ["N", 2]],
    "N": [["M", 2], ["Exit3", 2]],
    "O": [["E", 3], ["P", 2]],
    "P": [["O", 2], ["Exit4", 3]],
    "Exit1": [],
    "Exit2": [],
    "Exit3": [],
    "Exit4": []
};

// --- Hazard Levels ---
let hazardLevels = {
    "A": 1, "B": 2, "C": 7, "D": 8, "E": 2, "F": 1, "G": 3, "H": 9,
    "I": 2, "J": 5, "K": 1, "L": 1, "M": 2, "N": 1, "O": 6, "P": 2,
    "Exit1": 0, "Exit2": 0, "Exit3": 0, "Exit4": 0
};

// --- Blocked Rooms ---
let blockedRooms = ["D", "H"];

// --- A* Heuristic Values ---
const heuristic = {
    "A": 15, "B": 13, "C": 12, "D": 10, "E": 9, "F": 9, "G": 8, "H": 7,
    "I": 6, "J": 5, "K": 4, "L": 3, "M": 5, "N": 3, "O": 5, "P": 3,
    "Exit1": 0, "Exit2": 0, "Exit3": 0, "Exit4": 0
};

// --- SVG Node Coordinates ---
const nodePositions = {
    "A": { x: 80, y: 70, type: "room" },
    "B": { x: 230, y: 70, type: "room" },
    "C": { x: 80, y: 170, type: "room" },
    "D": { x: 380, y: 70, type: "room" },
    "E": { x: 230, y: 170, type: "room" },
    "F": { x: 80, y: 270, type: "room" },
    "G": { x: 155, y: 350, type: "room" },
    "H": { x: 380, y: 170, type: "room" },
    "I": { x: 230, y: 270, type: "room" },
    "J": { x: 380, y: 270, type: "room" },
    "K": { x: 500, y: 270, type: "room" },
    "L": { x: 620, y: 270, type: "room" },
    "M": { x: 230, y: 350, type: "room" },
    "N": { x: 380, y: 350, type: "room" },
    "O": { x: 305, y: 120, type: "room" },
    "P": { x: 455, y: 120, type: "room" },
    "Exit1": { x: 720, y: 270, type: "exit" },
    "Exit2": { x: 460, y: 200, type: "exit" },
    "Exit3": { x: 380, y: 410, type: "exit" },
    "Exit4": { x: 550, y: 120, type: "exit" }
};

// Exits definitions
const exits = ["Exit1", "Exit2", "Exit3", "Exit4"];

// Simulation settings
let simulationTimeout = null;
let activePaths = { ASTAR: [], UCS: [], BFS: [] };

// --- DOM Elements ---
const mapSvg = document.getElementById("map-svg");
const startRoomSelect = document.getElementById("start-room-select");
const targetExitSelect = document.getElementById("target-exit-select");
const algoSelect = document.getElementById("algo-select");
const speedSlider = document.getElementById("speed-slider");
const computeBtn = document.getElementById("compute-btn");
const resetBtn = document.getElementById("reset-btn");
const consoleLogOutput = document.getElementById("console-log-output");
const metricThreat = document.getElementById("metric-threat");
const metricHazard = document.getElementById("metric-hazard");
const metricBlocked = document.getElementById("metric-blocked");
const metricExits = document.getElementById("metric-exits");
const cspMonitorStatus = document.getElementById("csp-monitor-status");
const pathVisualDisplay = document.getElementById("path-visual-display");
const pathDistCost = document.getElementById("path-dist-cost");
const pathSafetyCost = document.getElementById("path-safety-cost");
const pathVerdict = document.getElementById("path-verdict");
const hazardTableBody = document.querySelector("#hazard-table tbody");
const roomContextPanel = document.getElementById("room-context-panel");
const contextRoomTitle = document.getElementById("context-room-title");
const contextHazardSlider = document.getElementById("context-hazard-slider");
const contextHazardVal = document.getElementById("context-hazard-val");
const contextBlockedCheckbox = document.getElementById("context-blocked-checkbox");
const contextCloseBtn = document.getElementById("context-close-btn");
const algoTabs = document.getElementById("algo-tabs");

let selectedRoomForEdit = null;

// --- Initialize Application ---
function init() {
    renderMap();
    populateSelects();
    updateMetrics();
    renderHazardTable();
    setupEventListeners();
    logToConsole("System components successfully rendered. Ready to plan paths.", "success");
}

// --- Console Log Helper ---
function logToConsole(message, tag = "info") {
    const timestamp = new Date().toTimeString().split(' ')[0];
    const line = document.createElement("div");
    line.className = "console-line";
    line.innerHTML = `
        <span class="console-timestamp">[${timestamp}]</span>
        <span class="console-tag ${tag.toLowerCase()}">[${tag.toUpperCase()}]</span>
        <span class="console-content">${message}</span>
    `;
    consoleLogOutput.appendChild(line);
    consoleLogOutput.scrollTop = consoleLogOutput.scrollHeight;
}

// --- Populate Dropdowns ---
function populateSelects() {
    startRoomSelect.innerHTML = "";
    Object.keys(nodePositions).forEach(node => {
        if (nodePositions[node].type === "room") {
            const opt = document.createElement("option");
            opt.value = node;
            opt.innerText = `ROOM ${node} ${blockedRooms.includes(node) ? '(BLOCKED)' : ''}`;
            startRoomSelect.appendChild(opt);
        }
    });
    // Set default select values
    startRoomSelect.value = "A";
}

// --- Setup Event Listeners ---
function setupEventListeners() {
    computeBtn.addEventListener("click", runPathfindingSimulation);
    resetBtn.addEventListener("click", resetSystemState);
    
    // Tab switching for paths
    algoTabs.addEventListener("click", (e) => {
        if (e.target.classList.contains("tab-btn")) {
            document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));
            e.target.classList.add("active");
            
            const selectedAlgo = e.target.getAttribute("data-algo");
            algoSelect.value = selectedAlgo;
            
            // Re-render path visualization & layout classes based on select
            displayCalculatedPath(selectedAlgo);
        }
    });

    algoSelect.addEventListener("change", (e) => {
        const value = e.target.value;
        document.querySelectorAll(".tab-btn").forEach(btn => {
            if (btn.getAttribute("data-algo") === value) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });
    });

    contextCloseBtn.addEventListener("click", () => {
        roomContextPanel.style.display = "none";
        selectedRoomForEdit = null;
    });

    contextHazardSlider.addEventListener("input", (e) => {
        const val = parseInt(e.target.value);
        contextHazardVal.innerText = val;
        if (selectedRoomForEdit) {
            hazardLevels[selectedRoomForEdit] = val;
            updateMetrics();
            renderHazardTable();
            updateSvgNodes();
            logToConsole(`Room ${selectedRoomForEdit} hazard index adjusted to ${val}.`, "sys");
        }
    });

    contextBlockedCheckbox.addEventListener("change", (e) => {
        const blocked = e.target.checked;
        if (selectedRoomForEdit) {
            toggleRoomBlocked(selectedRoomForEdit, blocked);
        }
    });
}

// --- Toggle Room Block State ---
function toggleRoomBlocked(room, isBlocked) {
    if (isBlocked) {
        if (!blockedRooms.includes(room)) {
            blockedRooms.push(room);
        }
    } else {
        blockedRooms = blockedRooms.filter(r => r !== room);
    }
    populateSelects();
    updateMetrics();
    renderHazardTable();
    updateSvgNodes();
    logToConsole(`Room ${room} is now ${isBlocked ? 'BLOCKED' : 'CLEARED'}.`, isBlocked ? "warn" : "success");
}

// --- Update Dynamic Metrics ---
function updateMetrics() {
    const unblockedRooms = Object.keys(hazardLevels).filter(r => !exits.includes(r) && !blockedRooms.includes(r));
    const totalHazard = unblockedRooms.reduce((sum, r) => sum + hazardLevels[r], 0);
    const avgHazard = unblockedRooms.length ? (totalHazard / unblockedRooms.length).toFixed(1) : 0;
    
    metricHazard.innerText = avgHazard;
    metricBlocked.innerText = blockedRooms.length;
    
    const activeExitsCount = exits.filter(e => !blockedRooms.includes(e)).length;
    metricExits.innerText = `${activeExitsCount}/4`;
    
    // Threat level calculation
    let threat = "NOMINAL";
    metricThreat.className = "metric-val";
    
    if (blockedRooms.length >= 5 || avgHazard > 6) {
        threat = "CRITICAL";
        metricThreat.classList.add("danger");
    } else if (blockedRooms.length >= 3 || avgHazard > 4) {
        threat = "ELEVATED";
        metricThreat.classList.add("warning");
    } else {
        threat = "NOMINAL";
        metricThreat.classList.add("success");
    }
    metricThreat.innerText = threat;
    
    // System Status bar
    const systemDot = document.getElementById("system-status-dot");
    const systemText = document.getElementById("system-status-text");
    if (threat === "CRITICAL") {
        systemDot.style.backgroundColor = "var(--color-danger)";
        systemDot.style.boxShadow = "0 0 8px var(--color-danger)";
        systemText.innerText = "CRITICAL PROTOCOL: EVACUATION CRITICAL";
    } else if (threat === "ELEVATED") {
        systemDot.style.backgroundColor = "var(--color-warning)";
        systemDot.style.boxShadow = "0 0 8px var(--color-warning)";
        systemText.innerText = "WARNING STATUS: HEIGHTENED HAZARD ENVIRONMENT";
    } else {
        systemDot.style.backgroundColor = "var(--color-secondary)";
        systemDot.style.boxShadow = "0 0 8px var(--color-secondary)";
        systemText.innerText = "SYSTEM ACTIVE // ALL HAZARDS UNDER CONTROL";
    }
}

// --- Render SVG Map Overlay ---
function renderMap() {
    mapSvg.innerHTML = "";
    
    // Create filters / gradients definitions
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    defs.innerHTML = `
        <filter id="glow-violet" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="glow-green" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
    `;
    mapSvg.appendChild(defs);

    // 1. Draw Connections (Edges)
    const drawnEdges = new Set();
    Object.keys(graph).forEach(u => {
        graph[u].forEach(edge => {
            const v = edge[0];
            const cost = edge[1];
            const edgeKey = [u, v].sort().join("-");
            
            if (!drawnEdges.has(edgeKey)) {
                drawnEdges.add(edgeKey);
                const posU = nodePositions[u];
                const posV = nodePositions[v];
                
                if (posU && posV) {
                    // Create line
                    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
                    line.setAttribute("x1", posU.x);
                    line.setAttribute("y1", posU.y);
                    line.setAttribute("x2", posV.x);
                    line.setAttribute("y2", posV.y);
                    line.setAttribute("class", "edge-line");
                    line.setAttribute("id", `edge-${edgeKey}`);
                    mapSvg.appendChild(line);
                    
                    // Edge weight text badge
                    const midX = (posU.x + posV.x) / 2;
                    const midY = (posU.y + posV.y) / 2;
                    
                    const textGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
                    
                    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
                    rect.setAttribute("x", midX - 9);
                    rect.setAttribute("y", midY - 7);
                    rect.setAttribute("width", 18);
                    rect.setAttribute("height", 14);
                    rect.setAttribute("class", "edge-label-bg");
                    
                    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
                    text.setAttribute("x", midX);
                    text.setAttribute("y", midY);
                    text.setAttribute("class", "edge-label-text");
                    text.textContent = cost;
                    
                    textGroup.appendChild(rect);
                    textGroup.appendChild(text);
                    mapSvg.appendChild(textGroup);
                }
            }
        });
    });

    // 2. Draw Nodes
    Object.keys(nodePositions).forEach(nodeName => {
        const pos = nodePositions[nodeName];
        
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", `node-group`);
        g.setAttribute("id", `node-${nodeName}`);
        g.setAttribute("transform", `translate(0,0)`);
        
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", pos.x);
        circle.setAttribute("cy", pos.y);
        circle.setAttribute("r", 18);
        circle.setAttribute("class", "node-circle");
        
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", pos.x);
        text.setAttribute("y", pos.y);
        text.setAttribute("class", "node-text");
        text.textContent = nodeName;

        // Dynamic hazard rating indicator ring
        const outerCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        outerCircle.setAttribute("cx", pos.x);
        outerCircle.setAttribute("cy", pos.y);
        outerCircle.setAttribute("r", 22);
        outerCircle.setAttribute("fill", "none");
        outerCircle.setAttribute("stroke-width", "2");
        outerCircle.setAttribute("stroke", "transparent");
        outerCircle.setAttribute("id", `outer-ring-${nodeName}`);
        
        g.appendChild(circle);
        g.appendChild(outerCircle);
        g.appendChild(text);
        
        // Node events
        g.addEventListener("click", (e) => {
            e.stopPropagation();
            if (e.ctrlKey || e.shiftKey) {
                // Quick block toggle
                toggleRoomBlocked(nodeName, !blockedRooms.includes(nodeName));
            } else {
                openRoomContextPanel(nodeName, pos.x, pos.y);
            }
        });
        
        mapSvg.appendChild(g);
    });
    
    updateSvgNodes();
}

// --- Update Node SVG Classes Based on State ---
function updateSvgNodes() {
    const startNode = startRoomSelect.value;
    const targetExit = targetExitSelect.value;

    Object.keys(nodePositions).forEach(nodeName => {
        const g = document.getElementById(`node-${nodeName}`);
        const ring = document.getElementById(`outer-ring-${nodeName}`);
        if (!g) return;
        
        // Remove old dynamic classes
        g.className.baseVal = "node-group";
        
        if (blockedRooms.includes(nodeName)) {
            g.classList.add("blocked");
        } else if (nodeName === startNode) {
            g.classList.add("start-node");
        } else if (exits.includes(nodeName)) {
            g.classList.add("exit-node");
        }
        
        // Render hazard outer rings
        if (ring) {
            const haz = hazardLevels[nodeName];
            if (exits.includes(nodeName) || blockedRooms.includes(nodeName)) {
                ring.setAttribute("stroke", "transparent");
            } else if (haz >= 7) {
                ring.setAttribute("stroke", "var(--color-danger)");
                ring.setAttribute("stroke-dasharray", "4,2");
            } else if (haz >= 4) {
                ring.setAttribute("stroke", "var(--color-warning)");
                ring.setAttribute("stroke-dasharray", "4,2");
            } else if (haz >= 2) {
                ring.setAttribute("stroke", "rgba(14,165,233,0.4)");
                ring.setAttribute("stroke-dasharray", "none");
            } else {
                ring.setAttribute("stroke", "transparent");
            }
        }
    });
}

// --- Open Context Settings Panel for Room ---
function openRoomContextPanel(room, x, y) {
    selectedRoomForEdit = room;
    contextRoomTitle.innerText = `${exits.includes(room) ? 'EXIT' : 'ROOM'} ${room}`;
    
    // Checkbox and slider update
    contextBlockedCheckbox.checked = blockedRooms.includes(room);
    contextHazardSlider.value = hazardLevels[room];
    contextHazardVal.innerText = hazardLevels[room];
    
    // Position panel near node but avoid clipping
    roomContextPanel.style.left = `${Math.min(x + 20, mapSvg.clientWidth - 260)}px`;
    roomContextPanel.style.top = `${Math.min(y - 30, mapSvg.clientHeight - 130)}px`;
    roomContextPanel.style.display = "block";
    
    // Disable hazard editing for exits
    if (exits.includes(room)) {
        contextHazardSlider.disabled = true;
    } else {
        contextHazardSlider.disabled = false;
    }
}

// --- Render Fire Prediction List ---
function renderHazardTable() {
    hazardTableBody.innerHTML = "";
    Object.keys(hazardLevels).forEach(room => {
        if (!exits.includes(room)) {
            const tr = document.createElement("tr");
            const haz = hazardLevels[room];
            const prob = haz * 10;
            const blocked = blockedRooms.includes(room);
            
            let status = "SAFE";
            let statusClass = "success";
            if (blocked) {
                status = "BLOCKED";
                statusClass = "danger";
            } else if (haz >= 7) {
                status = "DANGER";
                statusClass = "danger";
            } else if (haz >= 4) {
                status = "WARNING";
                statusClass = "warning";
            }
            
            tr.innerHTML = `
                <td style="font-weight:700; color:${blocked ? 'rgba(255,255,255,0.3)' : 'inherit'}">ROOM ${room}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span style="font-family:var(--font-mono)">${blocked ? '-' : haz}</span>
                    </div>
                </td>
                <td><span style="font-family:var(--font-mono)">${blocked ? '-' : prob + '%'}</span></td>
                <td><span class="badge" style="background:var(--color-${statusClass}-glow); color:var(--color-${statusClass}); border:none; padding:1px 6px; font-size:10px">${status}</span></td>
            `;
            
            // Hover highlighting
            tr.addEventListener("mouseenter", () => {
                const nodeG = document.getElementById(`node-${room}`);
                if (nodeG) {
                    nodeG.querySelector(".node-circle").style.stroke = "var(--color-primary)";
                    nodeG.querySelector(".node-circle").style.filter = "drop-shadow(0 0 10px var(--color-primary-glow))";
                }
            });
            tr.addEventListener("mouseleave", () => {
                const nodeG = document.getElementById(`node-${room}`);
                if (nodeG) {
                    nodeG.querySelector(".node-circle").style.stroke = "";
                    nodeG.querySelector(".node-circle").style.filter = "";
                }
            });
            
            hazardTableBody.appendChild(tr);
        }
    });
}

// ==========================================================
// SEARCH ALGORITHM IMPLEMENTATIONS (JS TRANSLATION)
// ==========================================================

// 1. BFS Solver
function solveBFS(start, goal) {
    const queue = [[start, [start]]];
    const visited = new Set();
    const trace = [];
    
    trace.push({ type: "sys", msg: `BFS engine started. Source: ${start}, Target: ${goal}` });

    while (queue.length > 0) {
        const [current, path] = queue.shift();
        trace.push({ type: "algo", msg: `Examining path: ${path.join(" -> ")}` });

        if (current === goal) {
            trace.push({ type: "success", msg: `BFS Goal reached! Path: ${path.join(" -> ")}` });
            return { path, visited: Array.from(visited), trace, cost: path.length - 1 };
        }

        visited.add(current);

        const neighbors = graph[current] || [];
        for (let i = 0; i < neighbors.length; i++) {
            const neighbor = neighbors[i][0];
            if (!visited.has(neighbor) && !blockedRooms.includes(neighbor)) {
                // Check if queue already contains this neighbor to avoid duplicates
                if (!queue.some(item => item[0] === neighbor)) {
                    queue.push([neighbor, [...path, neighbor]]);
                }
            } else if (blockedRooms.includes(neighbor)) {
                trace.push({ type: "warn", msg: `Avoiding blocked node: Room ${neighbor}` });
            }
        }
    }
    
    trace.push({ type: "err", msg: "BFS Solver: No viable path found!" });
    return { path: null, visited: Array.from(visited), trace, cost: Infinity };
}

// 2. UCS Solver (Dijkstra)
function solveUCS(start, goal) {
    const pq = [[0, start, [start]]]; // Sorted array representation
    const visited = new Set();
    const trace = [];

    trace.push({ type: "sys", msg: `UCS engine started. Source: ${start}, Target: ${goal}` });

    while (pq.length > 0) {
        // Pop lowest cost
        pq.sort((a, b) => a[0] - b[0]);
        const [total_cost, current, path] = pq.shift();

        trace.push({ type: "algo", msg: `Expanding Node ${current} (Accumulated cost: ${total_cost})` });

        if (current === goal) {
            trace.push({ type: "success", msg: `UCS solver finished. Optimal path found! Cost: ${total_cost}` });
            return { path, visited: Array.from(visited), trace, cost: total_cost };
        }

        if (visited.has(current)) continue;
        visited.add(current);

        const neighbors = graph[current] || [];
        for (let i = 0; i < neighbors.length; i++) {
            const [neighbor, distance] = neighbors[i];
            
            if (!visited.has(neighbor) && !blockedRooms.includes(neighbor)) {
                const new_cost = total_cost + distance;
                pq.push([new_cost, neighbor, [...path, neighbor]]);
            } else if (blockedRooms.includes(neighbor)) {
                trace.push({ type: "warn", msg: `Avoiding blocked node: Room ${neighbor}` });
            }
        }
    }

    trace.push({ type: "err", msg: "UCS Solver: No viable path found!" });
    return { path: null, visited: Array.from(visited), trace, cost: Infinity };
}

// 3. A* Search Solver (Safety-Aware)
function solveAstar(start, goal) {
    const pq = [[0, 0, start, [start]]]; // [f_cost, g_cost, current, path]
    const visited = new Set();
    const trace = [];

    trace.push({ type: "sys", msg: `A* safety engine started. Source: ${start}, Target: ${goal}` });
    trace.push({ type: "sys", msg: `Evaluating constraints: avoiding high risk and blocked nodes` });

    while (pq.length > 0) {
        // Sort lowest f_cost
        pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const [f_cost, g_cost, current, path] = pq.shift();

        trace.push({ type: "algo", msg: `Expanding ${current} (f-cost: ${f_cost.toFixed(1)}, g-cost: ${g_cost.toFixed(1)})` });

        if (current === goal) {
            trace.push({ type: "success", msg: `A* engine reached goal. Path found! Cost: ${g_cost}` });
            return { path, visited: Array.from(visited), trace, cost: g_cost };
        }

        if (visited.has(current)) continue;
        visited.add(current);

        const neighbors = graph[current] || [];
        for (let i = 0; i < neighbors.length; i++) {
            const [neighbor, distance] = neighbors[i];

            if (!visited.has(neighbor) && !blockedRooms.includes(neighbor)) {
                const risk = hazardLevels[neighbor] || 0;
                
                // Path cost = distance + hazard risk level
                const new_g = g_cost + distance + risk;
                const h = heuristic[neighbor] || 0;
                const new_f = new_g + h;
                
                trace.push({ type: "algo", msg: `Evaluating neighbor ${neighbor}: g=${new_g.toFixed(1)}, h=${h}, f=${new_f.toFixed(1)}` });
                pq.push([new_f, new_g, neighbor, [...path, neighbor]]);
            } else if (blockedRooms.includes(neighbor)) {
                trace.push({ type: "warn", msg: `Ignoring blocked path option: Room ${neighbor}` });
            }
        }
    }

    trace.push({ type: "err", msg: "A* Solver: No path satisfies safety constraints!" });
    return { path: null, visited: Array.from(visited), trace, cost: Infinity };
}

// --- Constraint Checker (CSP validation) ---
function checkPathConstraints(path) {
    if (!path) return { safe: false, reason: "No path exists" };
    
    let safe = true;
    let reasons = [];
    
    path.forEach(node => {
        if (blockedRooms.includes(node)) {
            safe = false;
            reasons.push(`Node ${node} is BLOCKED`);
        }
        if (hazardLevels[node] >= 7) {
            safe = false;
            reasons.push(`Node ${node} contains HIGH FIRE RISK (Index: ${hazardLevels[node]})`);
        }
    });
    
    return {
        safe,
        reason: safe ? "All constraints satisfied. Route is verified SECURE." : reasons.join("; ")
    };
}

// --- Dynamic Simulation Visualizer ---
function runPathfindingSimulation() {
    // Clear old visual paths
    clearVisualPaths();
    if (simulationTimeout) clearTimeout(simulationTimeout);
    
    const startNode = startRoomSelect.value;
    const targetSelection = targetExitSelect.value;
    const selectedAlgo = algoSelect.value;
    const delay = parseInt(speedSlider.value);
    
    logToConsole(`Initializing path planning visualization...`, "sys");
    
    // Choose best exit if AUTO is selected
    let targetGoal = targetSelection;
    if (targetSelection === "AUTO") {
        logToConsole(`AUTO_SELECT mode active. Evaluating exits Exit1-Exit4...`, "sys");
        let bestExit = null;
        let bestCost = Infinity;
        
        exits.forEach(exit => {
            if (!blockedRooms.includes(exit)) {
                const solution = solveAstar(startNode, exit);
                if (solution.path && solution.cost < bestCost) {
                    bestCost = solution.cost;
                    bestExit = exit;
                }
            }
        });
        
        if (!bestExit) {
            logToConsole("CRITICAL ERROR: No exits reachable from source node!", "err");
            cspMonitorStatus.innerHTML = `<span style="color:var(--color-danger)">CSP ERROR: NO REACHABLE EXITS. PROTOCOL FAILURE.</span>`;
            return;
        }
        
        targetGoal = bestExit;
        logToConsole(`Optimal Exit selected: Room ${bestExit} (Path safety score: ${bestCost.toFixed(1)})`, "success");
    }

    // Solve for all 3 algorithms to cache them
    const bSolver = solveBFS(startNode, targetGoal);
    const uSolver = solveUCS(startNode, targetGoal);
    const aSolver = solveAstar(startNode, targetGoal);
    
    activePaths = {
        ASTAR: aSolver,
        UCS: uSolver,
        BFS: bSolver
    };

    // Determine current solver to animate
    let currentSolver = aSolver;
    if (selectedAlgo === "UCS") currentSolver = uSolver;
    if (selectedAlgo === "BFS") currentSolver = bSolver;

    // Log the solver trace step-by-step
    let traceIndex = 0;
    const consoleBatch = currentSolver.trace;
    
    // Visual node animation lists
    const visitedNodes = currentSolver.visited;
    const finalPath = currentSolver.path;
    
    logToConsole(`Simulating ${selectedAlgo} calculation steps...`, "algo");
    
    function runNextStep() {
        if (traceIndex < consoleBatch.length) {
            const step = consoleBatch[traceIndex];
            logToConsole(step.msg, step.type);
            
            // Highlight visited nodes on map
            if (traceIndex < visitedNodes.length) {
                const currVisited = visitedNodes[traceIndex];
                const g = document.getElementById(`node-${currVisited}`);
                if (g && currVisited !== startNode && !exits.includes(currVisited)) {
                    g.classList.add("visited-node");
                }
            }
            
            traceIndex++;
            simulationTimeout = setTimeout(runNextStep, delay / 2);
        } else {
            // Finished step logs, draw path
            displayCalculatedPath(selectedAlgo);
        }
    }
    
    runNextStep();
}

// --- Draw Path on SVG Overlay & Display Cards ---
function displayCalculatedPath(algo) {
    clearVisualPaths();
    
    const solverResult = activePaths[algo];
    if (!solverResult || !solverResult.path) {
        pathVisualDisplay.innerHTML = `<span style="color:var(--color-danger)">SOLVER FAILED: NO SAFE ROUTE AVAILABLE</span>`;
        pathDistCost.innerText = "-";
        pathSafetyCost.innerText = "-";
        pathVerdict.innerText = "NO PATH";
        pathVerdict.style.color = "var(--color-danger)";
        cspMonitorStatus.innerHTML = `<span style="color:var(--color-danger)">CRITICAL: Evacuation routes failed validation check.</span>`;
        return;
    }

    const path = solverResult.path;
    
    // 1. Highlight Edges on SVG
    for (let i = 0; i < path.length - 1; i++) {
        const u = path[i];
        const v = path[i+1];
        const edgeKey = [u, v].sort().join("-");
        const line = document.getElementById(`edge-${edgeKey}`);
        if (line) {
            line.classList.add("active-path");
            if (algo === "BFS") line.classList.add("bfs-path");
            if (algo === "UCS") line.classList.add("ucs-path");
        }
    }

    // 2. Highlight Nodes on SVG
    path.forEach((node, idx) => {
        const g = document.getElementById(`node-${node}`);
        if (g) {
            g.classList.add("path-node");
        }
    });

    // 3. Render Bottom Cards Visual Representation
    pathVisualDisplay.innerHTML = "";
    path.forEach((node, idx) => {
        const card = document.createElement("span");
        if (idx === 0) {
            card.className = "path-step start";
            card.innerText = `START: ${node}`;
        } else if (idx === path.length - 1) {
            card.className = "path-step exit";
            card.innerText = `EXIT: ${node}`;
        } else {
            card.className = "path-step room";
            card.innerText = node;
        }
        pathVisualDisplay.appendChild(card);
        
        if (idx < path.length - 1) {
            const arrow = document.createElement("span");
            arrow.className = "material-symbols-outlined path-arrow";
            arrow.innerText = "arrow_forward";
            pathVisualDisplay.appendChild(arrow);
        }
    });

    // 4. Update Cost Indices
    // BFS cost = steps, UCS = shortest distance path weights, A* = safety weight (distance + hazard levels)
    const bfsSol = activePaths.BFS;
    const ucsSol = activePaths.UCS;
    const astSol = activePaths.ASTAR;
    
    // Render costs
    const distCostVal = ucsSol.cost !== Infinity ? `${ucsSol.cost}m` : "-";
    const safetyCostVal = astSol.cost !== Infinity ? `${astSol.cost.toFixed(1)} safety-rating` : "-";
    pathDistCost.innerText = distCostVal;
    pathSafetyCost.innerText = safetyCostVal;

    // 5. CSP Constraint Verification Status
    const cspCheck = checkPathConstraints(path);
    if (cspCheck.safe) {
        pathVerdict.innerText = "SECURE";
        pathVerdict.style.color = "var(--color-secondary)";
        cspMonitorStatus.innerHTML = `
            <span style="color:var(--color-secondary); font-weight:bold;">SECURE EVAC CHECK:</span><br>
            All constraints fully satisfied. Path avoids blocked nodes D, H.
        `;
    } else {
        pathVerdict.innerText = "UNSAFE";
        pathVerdict.style.color = "var(--color-warning)";
        cspMonitorStatus.innerHTML = `
            <span style="color:var(--color-warning); font-weight:bold;">CSP CONSTRAINT ERROR:</span><br>
            ${cspCheck.reason}
        `;
    }
}

// --- Clear SVG Map Visual Overlay Paths ---
function clearVisualPaths() {
    document.querySelectorAll(".edge-line").forEach(line => {
        line.classList.remove("active-path", "bfs-path", "ucs-path");
    });
    document.querySelectorAll(".node-group").forEach(g => {
        g.classList.remove("path-node", "visited-node");
    });
}

// --- Reset Simulator to Default State ---
function resetSystemState() {
    if (simulationTimeout) clearTimeout(simulationTimeout);
    clearVisualPaths();
    
    // Set default values
    hazardLevels = {
        "A": 1, "B": 2, "C": 7, "D": 8, "E": 2, "F": 1, "G": 3, "H": 9,
        "I": 2, "J": 5, "K": 1, "L": 1, "M": 2, "N": 1, "O": 6, "P": 2,
        "Exit1": 0, "Exit2": 0, "Exit3": 0, "Exit4": 0
    };
    blockedRooms = ["D", "H"];
    selectedRoomForEdit = null;
    
    roomContextPanel.style.display = "none";
    algoSelect.value = "ASTAR";
    speedSlider.value = 600;
    
    // Populate start rooms
    populateSelects();
    startRoomSelect.value = "A";
    targetExitSelect.value = "AUTO";
    
    // Clear tabs active state
    document.querySelectorAll(".tab-btn").forEach(btn => {
        if (btn.getAttribute("data-algo") === "ASTAR") {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    });

    // Reset visual tables & metrics
    updateMetrics();
    renderHazardTable();
    updateSvgNodes();
    
    pathVisualDisplay.innerHTML = `<span style="color:rgba(255, 255, 255, 0.4); font-style:italic;">Click 'COMPUTE SAFE PATH' to initiate solver...</span>`;
    pathDistCost.innerText = "-";
    pathSafetyCost.innerText = "-";
    pathVerdict.innerText = "STANDBY";
    pathVerdict.style.color = "inherit";
    cspMonitorStatus.innerHTML = `No calculations active. Simulator returned to standard conditions.`;
    
    logToConsole("Simulator configuration returned to default values.", "sys");
}

// --- Start App ---
window.onload = init;
