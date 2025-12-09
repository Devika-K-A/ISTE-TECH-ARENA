console.log("Neon Escape Room JS Loaded");

/* CONFIG */
const SIZE = 5;
let gridData, human, ai, exitPos;
let mode = "";
let timerInterval = null;
let aiInterval = null;
let startTime = 0;
let elapsed = 0;
let humanMoves = 0;

/* SPEED */
const AI_STEP_SPEED = 250;

/* DOM */
const splash = document.getElementById("splash");
const gameArea = document.getElementById("gameArea");

const gridDiv = document.getElementById("grid");
const timerEl = document.getElementById("timer");
const bestEl = document.getElementById("bestTime");
const hudName = document.getElementById("hudName");
const modeDisplay = document.getElementById("modeDisplay");

const rulesModal = document.getElementById("rulesModal");
const resultModal = document.getElementById("resultModal");

const resultTitle = document.getElementById("resultTitle");
const resultMessage = document.getElementById("resultMessage");
const resultRestartBtn = document.getElementById("resultRestartBtn");
const resultCloseBtn = document.getElementById("resultCloseBtn");

const playerNameInput = document.getElementById("playerNameInput");
const playBtn = document.getElementById("playBtn");
const showRulesBtn = document.getElementById("showRulesBtn");

/* ---- LEADERBOARD SAVE ---- */
function saveToLeaderboard(name, time) {
    const key = "escapeRoomLeaderboard";
    const data = JSON.parse(localStorage.getItem(key) || "[]");

    // Store only best attempt per player
    const existing = data.find(e => e.name === name);

    if (!existing || time < existing.time) {
        if (existing) {
            // Update existing
            existing.time = time;
            existing.date = new Date().toLocaleDateString();
        } else {
            // Add new player
            data.push({
                name,
                time,
                date: new Date().toLocaleDateString(),
            });
        }
    }

    // Sort fastest → slowest
    data.sort((a, b) => a.time - b.time);

    // Keep top 20 only
    if (data.length > 20) data.length = 20;

    localStorage.setItem(key, JSON.stringify(data));
}

/* ----------------------------------------------------
   PLAY BUTTON — VALIDATE NAME + SET DEFAULT MODE
----------------------------------------------------- */
playBtn.onclick = () => {
    const name = playerNameInput.value.trim();
    if (name === "") {
        alert("Please enter your name to continue.");
        return;
    }
    hudName.innerText = name;

    mode = "humanEscape";       // FIXED — default mode
    splash.classList.remove("active");
    gameArea.classList.remove("hidden");

    startGameWithBuffer();      // FIXED — start clean grid
};

/* RULES */
showRulesBtn.onclick = () => rulesModal.classList.remove("hidden");
function closeRules() {
    rulesModal.classList.add("hidden");
}

/* MODE SWITCH BUTTONS */
function selectMode(newMode) {
    mode = newMode;
    startGameWithBuffer();
}
function restartToMode() {
    startGameWithBuffer();
}
function exitToMenu() {
    location.reload();
}

/* ----------------------------------------------------
   RESET GRID — FIXED TO REMOVE EXTRA PLAYER TILE
----------------------------------------------------- */
function resetGrid() {
    gridData = Array.from({ length: SIZE }, () => Array(SIZE).fill("free"));

    if (mode === "humanEscape") {
        // Human escape mode
        human = { r: 0, c: 0 };
        ai = { r: SIZE - 1, c: SIZE - 1 };
    } else if (mode === "aiEscape") {
        // AI escape mode
        ai = { r: 0, c: 0 };
        human = { r: SIZE - 1, c: 0 };
    }

    exitPos = { r: SIZE - 1, c: SIZE - 1 };
}

/* ----------------------------------------------------
   START GAME
----------------------------------------------------- */
function startGameWithBuffer() {
    stopAll();
    humanMoves = 0;

    resetGrid();               // RESET FIXED

    modeDisplay.innerText =
        mode === "humanEscape"
            ? "Mode: Human Escape"
            : "Mode: AI Escape";

    drawGrid();
    resetTimer();

    let count = 2;
    timerEl.innerText = `Starting in ${count}...`;

    const cd = setInterval(() => {
        count--;
        if (count > 0) timerEl.innerText = `Starting in ${count}...`;
        else {
            clearInterval(cd);
            startTimer();
            updateBest();

            if (mode === "aiEscape")
                aiInterval = setInterval(aiAStarStep, AI_STEP_SPEED);
        }
    }, 1000);
}

/* ----------------------------------------------------
   DRAW GRID
----------------------------------------------------- */
function drawGrid() {
    gridDiv.innerHTML = "";

    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const d = document.createElement("div");
            d.className = "cell";

            if (gridData[r][c] === "wall") d.classList.add("obstacle");
            if (r === human.r && c === human.c) d.classList.add("player");
            if (r === ai.r && c === ai.c) d.classList.add("robot");
            if (r === exitPos.r && c === exitPos.c) d.classList.add("goal");

            if (mode === "aiEscape") {
                d.onclick = () => placeWall(r, c);
            }

            gridDiv.appendChild(d);
        }
    }
}

/* ----------------------------------------------------
   TIMER
----------------------------------------------------- */
function resetTimer() {
    elapsed = 0;
    timerEl.innerText = "Time: 0.00 s";
}
function startTimer() {
    stopTimer();
    startTime = Date.now();
    timerInterval = setInterval(() => {
        elapsed = (Date.now() - startTime) / 1000;
        timerEl.innerText = `Time: ${elapsed.toFixed(2)} s`;
    }, 80);
}
function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
}

/* ----------------------------------------------------
   BEST TIME SYSTEM
----------------------------------------------------- */
function updateBest() {
    const key = mode === "humanEscape" ? "bestHuman" : "bestAI";
    const best = localStorage.getItem(key);
    bestEl.innerText = best ? `Best: ${best} s` : "Best: —";
}
function saveBest() {
    const key = mode === "humanEscape" ? "bestHuman" : "bestAI";
    const best = localStorage.getItem(key);
    if (!best || elapsed < parseFloat(best))
        localStorage.setItem(key, elapsed.toFixed(2));
}

/* ----------------------------------------------------
   HUMAN MOVEMENT
----------------------------------------------------- */
window.onkeydown = (e) => {
    if (mode !== "humanEscape") return;

    const k = e.key;
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(k))
        e.preventDefault();

    if (k === "ArrowUp") moveHuman(-1, 0);
    if (k === "ArrowDown") moveHuman(1, 0);
    if (k === "ArrowLeft") moveHuman(0, -1);
    if (k === "ArrowRight") moveHuman(0, 1);
};

function moveHuman(dr, dc) {
    const nr = human.r + dr, nc = human.c + dc;

    if (!valid(nr, nc)) return;
    if (gridData[nr][nc] === "wall") return;

    human.r = nr; human.c = nc;
    drawGrid();

    if (nr === exitPos.r && nc === exitPos.c)
        return winHuman();

    humanMoves++;
    aiFollowHuman();

    if (humanMoves % 2 === 0) aiPredictBlock();

    drawGrid();
}

/* ----------------------------------------------------
   AI MOVEMENT & BLOCKING
----------------------------------------------------- */
function aiFollowHuman() {
    const dr = Math.sign(human.r - ai.r);
    const dc = Math.sign(human.c - ai.c);

    const nr = ai.r + dr, nc = ai.c + dc;
    if (valid(nr, nc) && gridData[nr][nc] === "free") {
        ai.r = nr; ai.c = nc;
    }
}

function aiPredictBlock() {
    const p = aStar(human, exitPos);

    if (!p || p.length < 2) return loseHuman();

    for (const step of p.slice(1)) {
        if (gridData[step.r][step.c] === "free") {
            gridData[step.r][step.c] = "wall";
            return;
        }
    }
}

/* ----------------------------------------------------
   AI ESCAPE MODE
----------------------------------------------------- */
function aiAStarStep() {
    const p = aStar(ai, exitPos);

    if (!p) return winHumanTrapAI();

    if (p.length > 1) {
        ai.r = p[1].r;
        ai.c = p[1].c;
    }

    drawGrid();

    if (ai.r === exitPos.r && ai.c === exitPos.c)
        loseHumanAI();
}

/* ----------------------------------------------------
   A* PATHFINDING
----------------------------------------------------- */
function aStar(start, goal) {
    let open = [{ ...start, g: 0, f: dist(start, goal), parent: null }];
    let closed = [];

    while (open.length) {
        open.sort((a, b) => a.f - b.f);
        const cur = open.shift();

        if (cur.r === goal.r && cur.c === goal.c)
            return build(cur);

        closed.push(cur);

        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nr = cur.r + dr, nc = cur.c + dc;

            if (!valid(nr, nc) || gridData[nr][nc] === "wall") continue;
            if (closed.some(n => n.r === nr && n.c === nc)) continue;

            const g = cur.g + 1;
            const f = g + dist({ r: nr, c: nc }, goal);

            let exists = open.find(n => n.r === nr && n.c === nc);

            if (!exists)
                open.push({ r: nr, c: nc, g, f, parent: cur });
            else if (g < exists.g) {
                exists.g = g;
                exists.f = f;
                exists.parent = cur;
            }
        }
    }
    return null;
}

function build(n) {
    let path = [];
    while (n) {
        path.unshift(n);
        n = n.parent;
    }
    return path;
}

function dist(a, b) {
    return Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
}

/* ----------------------------------------------------
   PLACE WALL (AI ESCAPE MODE)
----------------------------------------------------- */
function placeWall(r, c) {
    if (mode !== "aiEscape") return;
    if (!valid(r, c)) return;
    if (gridData[r][c] !== "free") return;
    if (r === ai.r && c === ai.c) return;

    gridData[r][c] = "wall";
    drawGrid();
}

/* ----------------------------------------------------
   RESULT MODAL
----------------------------------------------------- */
function showResult(title, msg) {
    resultTitle.innerText = title;
    resultMessage.innerText = msg;
    resultModal.classList.remove("hidden");
}

resultRestartBtn.onclick = () => {
    resultModal.classList.add("hidden");
    startGameWithBuffer();
};

resultCloseBtn.onclick = () => {
    resultModal.classList.add("hidden");
};

/* WIN / LOSE MESSAGES */
function winHuman() {
    stopAll();
    saveBest();

    // NEW: save to leaderboard
    saveToLeaderboard(hudName.innerText, elapsed.toFixed(2));

    showResult("🎉 Congratulations!",
        `${hudName.innerText} escaped in ${elapsed.toFixed(2)} seconds!`);
}


function loseHuman() {
    stopAll();
    showResult("🤖 AI Wins!", "AI trapped you.");
}

function winHumanTrapAI() {
    stopAll();
    saveBest();
    showResult("🎉 You Win!", `${hudName.innerText} trapped the AI!`);
}

function loseHumanAI() {
    stopAll();
    showResult("⚠ AI Escaped!", "AI reached the exit.");
}

/* HELPERS */
function valid(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}
function stopAll() {
    clearInterval(timerInterval);
    clearInterval(aiInterval);
}

/* INIT */
window.onload = () => {
    splash.classList.add("active");
    drawGrid();
};
