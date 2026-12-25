const PADS = ["red", "yellow", "green", "purple"];
const KEY_MAP = {
  "1": "red",
  "2": "yellow",
  "3": "green",
  "4": "purple",
};

const PAD_TONES = {
  red: 329.63, // E4
  yellow: 440.0, // A4
  green: 554.37, // C#5
  purple: 659.25, // E5
};

const STORAGE_KEYS = {
  best: "simonSaysBestScore",
  sound: "simonSaysSound",
  replay: "simonSaysFullReplay",
};

function readStorage(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage errors (e.g. private mode restrictions)
  }
}

let gameSeq = [];
let userSeq = [];
let highestScore = parseInt(readStorage(STORAGE_KEYS.best, "0"), 10) || 0;
let soundEnabled = readStorage(STORAGE_KEYS.sound, "true") === "true";
let fullReplay = readStorage(STORAGE_KEYS.replay, "true") === "true";

let started = false;
let isAcceptingInput = false;
let beatBestThisRun = false;
let level = 0;
let activeTimers = [];
let audioCtx = null;

const statusEl = document.querySelector("#status");
const levelEl = document.querySelector("#levelVal");
const bestEl = document.querySelector("#bestVal");
const boardEl = document.querySelector(".board");
const startBtn = document.querySelector("#startBtn");
const replayToggle = document.querySelector("#replayToggle");
const soundToggle = document.querySelector("#soundToggle");
const factEl = document.querySelector("#fact");
const padButtons = document.querySelectorAll(".pad");

bestEl.textContent = highestScore;
updateBoardLock();
syncToggleUI();

function schedule(fn, delay) {
  const id = setTimeout(() => {
    activeTimers = activeTimers.filter((t) => t !== id);
    fn();
  }, delay);
  activeTimers.push(id);
  return id;
}

function clearTimers() {
  for (const id of activeTimers) {
    clearTimeout(id);
  }
  activeTimers = [];
}

function getAudioContext() {
  if (!soundEnabled) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, durationMs = 240, type = "triangle", volume = 0.16) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const dur = durationMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function playGameOverTone() {
  playTone(170, 260, "sawtooth", 0.09);
  schedule(() => playTone(125, 360, "sawtooth", 0.09), 140);
}

function updateBoardLock() {
  boardEl.classList.toggle("locked", !started || !isAcceptingInput);
}

function syncToggleUI() {
  replayToggle.setAttribute("aria-pressed", String(fullReplay));
  replayToggle.textContent = `Full replay: ${fullReplay ? "On" : "Off"}`;

  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.textContent = `Sound: ${soundEnabled ? "On" : "Off"}`;
}

function flashPad(color, className, durationMs) {
  const btn = document.getElementById(color);
  if (!btn) return;
  btn.classList.add(className);
  schedule(() => btn.classList.remove(className), durationMs);
}

function startGame() {
  clearTimers();
  document.body.classList.remove("game-over");
  for (const pad of padButtons) {
    pad.classList.remove("flash", "userflash");
  }
  getAudioContext();

  started = true;
  isAcceptingInput = false;
  beatBestThisRun = false;
  gameSeq = [];
  userSeq = [];
  level = 0;

  clearFact();
  startBtn.style.visibility = "hidden";
  levelEl.textContent = "0";
  updateBoardLock();
  levelUp();
}

function levelUp() {
  userSeq = [];
  level++;
  levelEl.textContent = level;
  isAcceptingInput = false;
  updateBoardLock();
  statusEl.textContent = "Watch carefully...";

  const randColor = PADS[Math.floor(Math.random() * PADS.length)];
  gameSeq.push(randColor);

  const sequenceToPlay = fullReplay ? gameSeq : [randColor];
  const flashMs = Math.max(180, 380 - level * 14);
  const gapMs = Math.max(290, 560 - level * 22);
  const initialDelay = 360;

  sequenceToPlay.forEach((color, i) => {
    schedule(() => {
      if (!started) return;
      flashPad(color, "flash", flashMs);
      playTone(PAD_TONES[color], flashMs);
    }, initialDelay + i * gapMs);
  });

  const totalTime = initialDelay + sequenceToPlay.length * gapMs;
  schedule(() => {
    if (!started) return;
    isAcceptingInput = true;
    updateBoardLock();
    statusEl.textContent = "Your turn";
  }, totalTime);
}

function handleUserInput(color) {
  if (!started || !isAcceptingInput) return;

  flashPad(color, "userflash", 180);
  playTone(PAD_TONES[color], 180);
  userSeq.push(color);

  const idx = userSeq.length - 1;
  if (userSeq[idx] !== gameSeq[idx]) {
    handleGameOver();
    return;
  }

  if (userSeq.length === gameSeq.length) {
    isAcceptingInput = false;
    updateBoardLock();

    if (level > highestScore) {
      highestScore = level;
      beatBestThisRun = true;
      bestEl.textContent = highestScore;
      writeStorage(STORAGE_KEYS.best, highestScore);
    }

    statusEl.textContent = "Nice! Next round...";
    schedule(levelUp, 700);
  }
}

function handleGameOver() {
  clearTimers();
  const score = Math.max(0, level - 1);
  let isNewBest = beatBestThisRun;

  if (score > highestScore) {
    highestScore = score;
    bestEl.textContent = highestScore;
    writeStorage(STORAGE_KEYS.best, highestScore);
    isNewBest = true;
  }

  started = false;
  isAcceptingInput = false;
  gameSeq = [];
  userSeq = [];
  level = 0;

  updateBoardLock();
  playGameOverTone();

  document.body.classList.add("game-over");
  schedule(() => document.body.classList.remove("game-over"), 420);

  statusEl.textContent = isNewBest
    ? `Game over — new best: ${score}!`
    : `Game over — score: ${score}`;

  startBtn.textContent = "Play Again";
  startBtn.style.visibility = "visible";

  showRandomFact();
}

function clearFact() {
  factEl.textContent = "";
  factEl.classList.remove("visible");
}

function setFactText(label, body) {
  factEl.textContent = "";
  factEl.classList.add("visible");

  if (label) {
    const labelSpan = document.createElement("span");
    labelSpan.className = "fact-label";
    labelSpan.textContent = label;
    factEl.appendChild(labelSpan);
  }
  factEl.appendChild(document.createTextNode(body));
}

async function showRandomFact() {
  setFactText("", "Loading a random fact...");

  try {
    const response = await fetch("https://uselessfacts.jsph.pl/api/v2/facts/random");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    if (!started) {
      setFactText("Random fact:", data.text);
    }
  } catch {
    if (!started) {
      setFactText("", "Couldn't load a random fact right now.");
    }
  }
}

startBtn.addEventListener("click", () => {
  if (!started) startGame();
});

for (const pad of padButtons) {
  pad.addEventListener("click", () => {
    handleUserInput(pad.id);
  });
}

replayToggle.addEventListener("click", () => {
  fullReplay = !fullReplay;
  writeStorage(STORAGE_KEYS.replay, fullReplay);
  syncToggleUI();
});

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  writeStorage(STORAGE_KEYS.sound, soundEnabled);
  syncToggleUI();
  if (soundEnabled) {
    playTone(523.25, 110, "triangle", 0.12);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.repeat) return;

  const color = KEY_MAP[event.key];
  if (color && started && isAcceptingInput) {
    handleUserInput(color);
  }
});
