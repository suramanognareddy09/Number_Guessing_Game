// ===== Difficulty settings =====
const LEVELS = {
  easy:   { max: 50,  attempts: 10, time: 60 },
  medium: { max: 100, attempts: 8,  time: 45 },
  hard:   { max: 200, attempts: 7,  time: 30 },
};
const MIN = 1;

// ===== Page elements =====
const $ = (id) => document.getElementById(id);
const form = $("guessForm"), input = $("guessInput"), guessBtn = $("guessBtn");
const message = $("message"), attemptsEl = $("attempts"), historyEl = $("history");
const bar = $("bar"), restartBtn = $("restartBtn"), maxLabel = $("maxLabel");
const timerEl = $("timer"), ring = $("timerRing"), bestEl = $("best");
const card = document.querySelector(".card");
const levelBtns = document.querySelectorAll(".level");

// ===== Game state =====
let level = localStorage.getItem("ngg-level") || "medium";
let secret, attemptsLeft, guesses, gameOver, timeLeft, timerId, startedAt;

function settings() { return LEVELS[level]; }

function startGame() {
  const s = settings();
  secret = Math.floor(Math.random() * (s.max - MIN + 1)) + MIN;
  attemptsLeft = s.attempts;
  guesses = [];
  gameOver = false;
  timeLeft = s.time;
  startedAt = null;            // the timer starts on the first guess
  clearInterval(timerId);

  levelBtns.forEach((b) => b.setAttribute("aria-checked", b.dataset.level === level));
  maxLabel.textContent = s.max;
  input.max = s.max;
  input.disabled = false;
  guessBtn.disabled = false;
  input.value = "";
  input.focus();
  restartBtn.classList.add("hidden");
  card.classList.remove("won");
  bestEl.parentElement.classList.remove("new-best");
  showMessage(`Good luck! ${s.attempts} attempts and ${s.time} seconds.`, "");
  updateStats();
  updateTimer();
  showBest();
}

// ===== Timer =====
function startTimer() {
  startedAt = Date.now();
  timerId = setInterval(() => {
    timeLeft--;
    updateTimer();
    if (timeLeft <= 0) {
      showMessage(`⏰ Time's up! The number was ${secret}.`, "lose");
      shake();
      endGame(false);
    }
  }, 1000);
}

function updateTimer() {
  const total = settings().time;
  timerEl.textContent = timeLeft;
  ring.style.setProperty("--p", (timeLeft / total) * 100);
  ring.classList.toggle("warn", timeLeft <= total / 2 && timeLeft > total / 4);
  ring.classList.toggle("danger", timeLeft <= total / 4);
}

// ===== Best score (saved in the browser) =====
// Fewer tries wins; on a tie, the faster time wins.
function getBest() {
  return JSON.parse(localStorage.getItem("ngg-best-" + level) || "null");
}
function showBest() {
  const b = getBest();
  bestEl.textContent = b ? `${b.tries} tries · ${b.seconds}s` : "—";
}
function saveBestIfBetter(tries, seconds) {
  const b = getBest();
  if (!b || tries < b.tries || (tries === b.tries && seconds < b.seconds)) {
    localStorage.setItem("ngg-best-" + level, JSON.stringify({ tries, seconds }));
    showBest();
    bestEl.parentElement.classList.add("new-best");
    return true;
  }
  return false;
}

// ===== Helpers =====
function showMessage(text, type) {
  message.textContent = text;
  message.className = "message " + type;
}

function updateStats() {
  attemptsEl.textContent = attemptsLeft;
  historyEl.textContent = guesses.length ? guesses.join(", ") : "—";
  bar.style.width = (attemptsLeft / settings().attempts) * 100 + "%";
}

function shake() {
  card.classList.remove("shake");
  void card.offsetWidth;
  card.classList.add("shake");
}

function endGame(won) {
  gameOver = true;
  clearInterval(timerId);
  input.disabled = true;
  guessBtn.disabled = true;
  restartBtn.classList.remove("hidden");
  if (won) card.classList.add("won");
}

// ===== Conditional statements control the game flow =====
function checkGuess(guess) {
  const s = settings();
  if (gameOver) return;

  if (Number.isNaN(guess) || !Number.isInteger(guess) || guess < MIN || guess > s.max) {
    showMessage(`Enter a whole number from ${MIN} to ${s.max}.`, "error");
    shake();
    return;
  }

  if (startedAt === null) startTimer();
  attemptsLeft--;
  guesses.push(guess);
  updateStats();

  if (guess === secret) {
    const used = s.attempts - attemptsLeft;
    const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    endGame(true);
    const record = saveBestIfBetter(used, seconds);
    showMessage(`🎉 Correct! ${secret} in ${used} ${used === 1 ? "try" : "tries"} and ${seconds}s.${record ? " 🏆 New best!" : ""}`, "win");
  } else if (attemptsLeft === 0) {
    showMessage(`💀 Out of attempts! The number was ${secret}.`, "lose");
    shake();
    endGame(false);
  } else if (guess > secret) {
    showMessage(`📉 ${guess} is too high! Try lower.`, "high");
    shake();
  } else {
    showMessage(`📈 ${guess} is too low! Try higher.`, "low");
    shake();
  }
}

// ===== Events =====
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const raw = input.value.trim();
  checkGuess(raw === "" ? NaN : Number(raw));
  input.value = "";
  if (!gameOver) input.focus();
});

restartBtn.addEventListener("click", startGame);

levelBtns.forEach((btn) =>
  btn.addEventListener("click", () => {
    level = btn.dataset.level;
    localStorage.setItem("ngg-level", level);
    startGame();               // changing level starts a fresh game
  })
);

startGame();
