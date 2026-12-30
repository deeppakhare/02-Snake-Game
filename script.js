const board = document.querySelector(".board");
const startButton = document.querySelector(".btn-start");
const restartButton = document.querySelector(".btn-restart");
const pauseButton = document.querySelector(".btn-pause"); // optional

const modal = document.querySelector(".modal");
const startGameModal = document.querySelector(".start-game");
const gameOverModal = document.querySelector(".game-over");

const highScoreElement = document.querySelector("#high-score");
const scoreElement = document.querySelector("#score");
const timeElement = document.querySelector("#time");
const difficultySelect = document.querySelector("#difficulty");
const finalScoreElement = document.querySelector("#final-score");
const newBestBadge = document.querySelector("#new-best-badge");
const soundButton = document.querySelector(".btn-sound");

const BLOCK_SIZE = 50;
const TICK_MS = 180;
const STORAGE_KEY = "highScore";

const OPPOSITE_DIR = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
};

const KEY_TO_DIR = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
};

let highScore = Number.parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10) || 0;
let score = 0;
let isNewHighScore = false;
let elapsedSeconds = 0;
let status = "idle"; // "idle" | "running" | "paused" | "gameover"

let gameIntervalId = null;
let timerIntervalId = null;
let soundEnabled = true;
let audioContext = null;

const cols = Math.max(1, Math.floor(board.clientWidth / BLOCK_SIZE));
const rows = Math.max(1, Math.floor(board.clientHeight / BLOCK_SIZE));

const blocks = new Map();
let snake = [];
let direction = "right";
let inputQueue = [];
let food = null;

highScoreElement.textContent = String(highScore);

function cellKey(x, y) {
    return `${x},${y}`;
}

function buildBoard() {
    board.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    board.style.gridTemplateRows = `repeat(${rows}, 1fr)`;

    const fragment = document.createDocumentFragment();
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const block = document.createElement("div");
            block.className = "block";
            fragment.appendChild(block);
            blocks.set(cellKey(x, y), block);
        }
    }
    board.replaceChildren(fragment);
}

function formatTime(totalSeconds) {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
}

function playTone(frequency, duration, wave = "sine", volume = 0.05) {
    if (!soundEnabled) return;

    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;

        audioContext ??= new AudioContextClass();
        if (audioContext.state === "suspended") audioContext.resume();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = wave;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(volume, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch {
        // Ignore audio errors so the game keeps working without sound.
    }
}

function playSound(event) {
    if (event === "eat") {
        playTone(660, 0.08, "square");
    } else if (event === "start") {
        playTone(440, 0.1);
    } else if (event === "gameover") {
        playTone(180, 0.3, "sawtooth");
    }
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    if (soundButton) {
        soundButton.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
        soundButton.setAttribute("aria-pressed", String(soundEnabled));
    }
    if (soundEnabled) playTone(520, 0.06);
}

function clearBoardClasses() {
    for (const block of blocks.values()) {
        block.classList.remove("fill", "head", "food");
    }
}

function spawnFood() {
    const occupied = new Set(snake.map((seg) => cellKey(seg.x, seg.y)));
    const freeCells = [];

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const key = cellKey(x, y);
            if (!occupied.has(key)) {
                freeCells.push({ x, y });
            }
        }
    }

    if (freeCells.length === 0) return null;
    return freeCells[Math.floor(Math.random() * freeCells.length)];
}

function stopLoops() {
    clearInterval(gameIntervalId);
    clearInterval(timerIntervalId);
    gameIntervalId = null;
    timerIntervalId = null;
}

function startGameLoop() {
    clearInterval(gameIntervalId);
    gameIntervalId = setInterval(tick, Number(difficultySelect?.value) || TICK_MS);
}

function renderTime() {
    timeElement.textContent = formatTime(elapsedSeconds);
    timeElement.dateTime = `PT${elapsedSeconds}S`;
}

function startLoops() {
    stopLoops();
    startGameLoop();
    timerIntervalId = setInterval(() => {
        elapsedSeconds += 1;
        renderTime();
    }, 1000);
}

function showModal(mode) {
    modal.hidden = false;
    startGameModal.hidden = mode !== "start";
    gameOverModal.hidden = mode !== "gameover";
}

function hideModal() {
    modal.hidden = true;
}

function draw() {
    clearBoardClasses();

    if (food) {
        blocks.get(cellKey(food.x, food.y))?.classList.add("food");
    }

    snake.forEach((seg, index) => {
        const block = blocks.get(cellKey(seg.x, seg.y));
        if (!block) return;
        block.classList.add("fill");
        if (index === 0) block.classList.add("head");
    });
}

function resetState() {
    stopLoops();

    const startX = Math.min(2, cols - 1);
    const startY = Math.min(3, rows - 1);
    snake = [{ x: startX, y: startY }];
    direction = cols > 1 ? "right" : "down";
    inputQueue = [];

    score = 0;
    isNewHighScore = false;
    elapsedSeconds = 0;
    scoreElement.textContent = "0";
    renderTime();
    highScoreElement.textContent = String(highScore);

    food = spawnFood();
    draw();
}

function finishGame() {
    status = "gameover";
    playSound("gameover");
    stopLoops();
    if (pauseButton) {
        pauseButton.disabled = true;
        pauseButton.textContent = "Pause";
    }
    finalScoreElement.textContent = String(score);
    newBestBadge.hidden = !isNewHighScore;
    showModal("gameover");
}

function queueDirection(nextDir) {
    const referenceDir = inputQueue.length ? inputQueue[inputQueue.length - 1] : direction;
    if (nextDir === referenceDir || OPPOSITE_DIR[referenceDir] === nextDir) {
        return;
    }
    if (inputQueue.length < 2) {
        inputQueue.push(nextDir);
    }
}

function tick() {
    if (status !== "running") return;

    if (inputQueue.length > 0) {
        direction = inputQueue.shift();
    }

    const head = snake[0];
    const nextHead = { x: head.x, y: head.y };

    if (direction === "left") nextHead.x -= 1;
    else if (direction === "right") nextHead.x += 1;
    else if (direction === "up") nextHead.y -= 1;
    else if (direction === "down") nextHead.y += 1;

    // Wall collision
    if (nextHead.x < 0 || nextHead.x >= cols || nextHead.y < 0 || nextHead.y >= rows) {
        finishGame();
        return;
    }

    const willEat = food && nextHead.x === food.x && nextHead.y === food.y;
    const bodyToCheck = willEat ? snake : snake.slice(0, -1);

    // Self collision
    if (bodyToCheck.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y)) {
        finishGame();
        return;
    }

    snake.unshift(nextHead);

    if (willEat) {
        score += 10;
        playSound("eat");
        scoreElement.textContent = String(score);

        if (score > highScore) {
            isNewHighScore = true;
            highScore = score;
            highScoreElement.textContent = String(highScore);
            localStorage.setItem(STORAGE_KEY, String(highScore));
        }

        food = spawnFood();
        if (!food) {
            finishGame();
            return;
        }
    } else {
        snake.pop();
    }

    draw();
}

function startOrRestartGame() {
    resetState();
    status = "running";
    hideModal();
    if (pauseButton) {
        pauseButton.disabled = false;
        pauseButton.textContent = "Pause";
    }
    playSound("start");
    startLoops();
}

function togglePause() {
    if (status === "running") {
        status = "paused";
        stopLoops();
        if (pauseButton) pauseButton.textContent = "Resume";
    } else if (status === "paused") {
        status = "running";
        if (pauseButton) pauseButton.textContent = "Pause";
        startLoops();
    }
}

buildBoard();
resetState();

document.addEventListener("keydown", (event) => {
    const nextDir = KEY_TO_DIR[event.key];
    if (nextDir) {
        if (status === "running") {
            event.preventDefault();
            queueDirection(nextDir);
        }
        return;
    }

    if (event.key === " " || event.key === "p" || event.key === "P") {
        if (status === "running" || status === "paused") {
            event.preventDefault();
            togglePause();
        }
    }
});

document.querySelectorAll(".dpad-btn").forEach((button) => {
    button.addEventListener("click", () => {
        if (status === "running") queueDirection(button.dataset.dir);
    });
});

difficultySelect?.addEventListener("change", () => {
    if (status === "running") startGameLoop();
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden && status === "running") togglePause();
});

startButton?.addEventListener("click", startOrRestartGame);
restartButton?.addEventListener("click", startOrRestartGame);
pauseButton?.addEventListener("click", togglePause);
soundButton?.addEventListener("click", toggleSound);
