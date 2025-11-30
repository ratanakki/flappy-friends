const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ----------- UI ELEMENTS -----------
const playerModal = document.getElementById("playerModal");
const playerButtons = document.querySelectorAll(".player-btn");

const countdownOverlay = document.getElementById("countdownOverlay");

const endScreen = document.getElementById("endScreen");
const endTitle = document.getElementById("endTitle");
const endSubtitle = document.getElementById("endSubtitle");
const restartBtn = document.getElementById("restartBtn");
const homeBtn = document.getElementById("homeBtn");
const winImageEl = document.getElementById("winImage"); // NEW




// ----------- GAME STATE -----------
let gameState = "HOME"; // HOME | COUNTDOWN | PLAYING | WIN | LOSE
let frame = 0;
let score = 0;

// Bird/player (MADE EASIER: gravity down, lift slightly)
let bird = {
  x: 80,
  y: canvas.height / 2,
  radius: 22,    // slightly smaller hitbox
  velocity: 0,
  gravity: 0.22, // gentle fall
  lift: -4.5     // small, smooth jump (IMPORTANT: NEGATIVE)
};


// Pipes/obstacles
let pipes = [];

// Background & visual effects
let bgOffset = 0;
const bgSpeed = 0.3;

// Rainbow trail behind the player
let trail = [];
const maxTrailLength = 20;

// Boss obstacle & screen flash
let obstacleCount = 0;
let flashTimer = 0; // when > 0, screen will flash





// ----------- ASSETS CONFIG -----------

const players = {
  Jayashree: {
    faceSrc: "assets/jayashree-face.png",
    scoreSrc: "assets/tap-jayashree.mp3",
    winSrc: "assets/win-jayashree.mp3",
    winImgSrc: "assets/win-jayashree.png"   // NEW
  },
  Impana: {
    faceSrc: "assets/impana-face.png",
    scoreSrc: "assets/tap-impana.mp3",
    winSrc: "assets/win-impana.mp3",
    winImgSrc: "assets/win-impana.png"      // NEW
  },
  Sinchana: {
    faceSrc: "assets/sinchana-face.png",
    scoreSrc: "assets/tap-sinchana.mp3",
    winSrc: "assets/win-sinchana.mp3",
    winImgSrc: "assets/win-sinchana.png"    // NEW
  },
  Sahana: {
    faceSrc: "assets/sahana-face.png",
    scoreSrc: "assets/tap-sahana.mp3",
    winSrc: "assets/win-sahana.mp3",
    winImgSrc: "assets/win-sahana.png"      // NEW
  }
};

let currentPlayerName = null;
let currentPlayerConfig = null;

// Images
const playerImg = new Image();
const winImg = new Image(); // NEW (optional if you want to draw on canvas later)

// 6 obstacle images
const obstacleImages = [];
for (let i = 1; i <= 6; i++) {
  const img = new Image();
  img.src = `assets/obstacle${i}.png`;
  obstacleImages.push(img);
}

// Audio

let winSound = null;
const loseSound = new Audio("assets/lose.mp3");

// NEW: common short tap click
const tapClickSound = new Audio("assets/tap-click.mp3");


// NEW: per-player score voice (long audio)
let scoreVoice = null;

let countdownIntervalId = null;

// ----------- COMMON SOUND STOPPER (NEW) -----------

function stopAllSounds() {
  loseSound.pause();
  loseSound.currentTime = 0;

  if (winSound) {
    winSound.pause();
    winSound.currentTime = 0;
  }

   if (scoreVoice) {
    scoreVoice.pause();
    scoreVoice.currentTime = 0;
  }
}

// ----------- PLAYER SELECTION -----------

playerButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const name = btn.dataset.player;
    selectPlayer(name);
  });
});

function selectPlayer(name) {
  currentPlayerName = name;
  currentPlayerConfig = players[name];

  // Set player image and sounds
  playerImg.src = currentPlayerConfig.faceSrc;
 
  winSound = new Audio(currentPlayerConfig.winSrc);

    // NEW: per-player score voice (long audio)
  if (currentPlayerConfig.scoreSrc) {
    scoreVoice = new Audio(currentPlayerConfig.scoreSrc);
  } else {
    scoreVoice = null;
  }

  if (currentPlayerConfig.winImgSrc) {
    winImg.src = currentPlayerConfig.winImgSrc; // not strictly required but okay
  }

  // Hide player modal and start game
  playerModal.classList.add("hidden");
  resetWorld();
  stopAllSounds(); // make sure everything is clean
  startCountdown();
}

// ----------- COUNTDOWN -----------

function startCountdown() {
  gameState = "COUNTDOWN";
  countdownOverlay.classList.remove("hidden");
  let counter = 3;
  countdownOverlay.textContent = counter;

  bird.velocity = 0; // ensure no crazy motion at start

  if (countdownIntervalId) clearInterval(countdownIntervalId);

  countdownIntervalId = setInterval(() => {
    counter--;
    if (counter > 0) {
      countdownOverlay.textContent = counter;
    } else if (counter === 0) {
      countdownOverlay.textContent = "Go!";
    } else {
      clearInterval(countdownIntervalId);
      countdownOverlay.classList.add("hidden");
      gameState = "PLAYING";
    }
  }, 1000);
}

// ----------- INPUT HANDLING -----------

function handleFlap() {
  if (gameState === "PLAYING") {
    // Simple & reliable: each tap sets a small upward velocity
    bird.velocity = bird.lift;

   tapClickSound.currentTime = 0;
    tapClickSound.play().catch(() => {});
  }
}



document.addEventListener("mousedown", handleFlap);
document.addEventListener("touchstart", handleFlap);

document.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    handleFlap();
  }
});

// ----------- DRAW FUNCTIONS -----------

function drawBackground() {
  // Sky
  ctx.fillStyle = "#70c5ce";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Move background offset
  bgOffset += bgSpeed;
  if (bgOffset > canvas.width) {
    bgOffset = 0;
  }

  // Draw rolling hills at the bottom (parallax style)
  ctx.save();
  ctx.translate(-bgOffset, 0);

  const hillHeight = 100;
  const hillWidth = 200;

  for (let x = -hillWidth; x < canvas.width + hillWidth; x += hillWidth) {
    ctx.beginPath();
    ctx.moveTo(x, canvas.height);
    ctx.quadraticCurveTo(
      x + hillWidth / 2,
      canvas.height - hillHeight,
      x + hillWidth,
      canvas.height
    );
    ctx.closePath();
    ctx.fillStyle = "#3b8d3b";
    ctx.fill();
  }

  ctx.restore();

  // Ground strip
  ctx.fillStyle = "#2e6b2e";
  ctx.fillRect(0, canvas.height - 20, canvas.width, 20);
}


function drawBird() {
  if (playerImg.complete && playerImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, bird.radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    ctx.drawImage(
      playerImg,
      bird.x - bird.radius,
      bird.y - bird.radius,
      bird.radius * 2,
      bird.radius * 2
    );

    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, bird.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#ffeb3b";
    ctx.fill();
    ctx.closePath();
  }
}

function drawTrail() {
  if (trail.length < 2) return;

  const rainbowColors = [
    "#ff0000", // red
    "#ff7f00", // orange
    "#ffff00", // yellow
    "#00ff00", // green
    "#0000ff", // blue
    "#4b0082", // indigo
    "#8b00ff"  // violet
  ];

  for (let i = 0; i < trail.length; i++) {
    const point = trail[i];
    const t = i / (trail.length - 1 || 1); // 0 → 1 along the trail
    const colorIndex = Math.floor(t * (rainbowColors.length - 1));
    const color = rainbowColors[colorIndex];

    const size = bird.radius * 0.6 * (i / trail.length); // smaller further back
    const alpha = t * 0.8; // fade out

    ctx.beginPath();
    ctx.arc(point.x - 10, point.y, size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${hexToRgb(color)}, ${alpha})`;
    ctx.fill();
    ctx.closePath();
  }
}

// Helper: convert hex color to "r,g,b"
function hexToRgb(hex) {
  const bigint = parseInt(hex.replace("#", ""), 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `${r},${g},${b}`;
}







function drawPipes() {
  pipes.forEach(pipe => {
    const img = obstacleImages[pipe.imgIndex];

    // Top pipe
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, pipe.x, 0, pipe.width, pipe.top);
    } else {
      ctx.fillStyle = "#388e3c";
      ctx.fillRect(pipe.x, 0, pipe.width, pipe.top);
    }

    // Bottom pipe
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(
        img,
        pipe.x,
        canvas.height - pipe.bottom,
        pipe.width,
        pipe.bottom
      );
    } else {
      ctx.fillStyle = "#388e3c";
      ctx.fillRect(pipe.x, canvas.height - pipe.bottom, pipe.width, pipe.bottom);
    }

  if (pipe.isBoss) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = "#8e24aa";
      ctx.fillRect(pipe.x, 0, pipe.width, pipe.top);
      ctx.fillRect(
        pipe.x,
        canvas.height - pipe.bottom,
        pipe.width,
        pipe.bottom
      );
      ctx.restore();
    }

  });
}

function drawScore() {
  ctx.fillStyle = "#ffffff";
  ctx.font = "24px Arial";
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${score}`, 10, 30);
}

// ----------- UPDATE FUNCTIONS -----------

function updateBird() {
  bird.velocity += bird.gravity;
  bird.y += bird.velocity;


    // Add current position to trail
  trail.push({ x: bird.x, y: bird.y });

  if (trail.length > maxTrailLength) {
    trail.shift();
  }


  // Hit bottom
  if (bird.y + bird.radius > canvas.height) {
    bird.y = canvas.height - bird.radius;
    triggerLose();
  }

  // Prevent above top
  if (bird.y - bird.radius < 0) {
    bird.y = bird.radius;
    bird.velocity = 0;
  }
}

function updatePipes() {
  // Spawn new pipes periodically (MADE EASIER: less frequent & bigger gap)
if (frame % 300 === 0) {                 // pipes less frequent
  let top = Math.random() * (canvas.height / 2.5); 
  let gap = 230;                         // BIGGER gap = easier

   obstacleCount++;
  const isBoss = obstacleCount % 5 === 0; // every 5th is a boss

    const imgIndex = Math.floor(Math.random() * obstacleImages.length);

    pipes.push({
      x: canvas.width,
      width: isBoss ? 80 : 60, // boss slightly wider
      top: top,
      bottom: canvas.height - (top + gap),
      scored: false,
      imgIndex,
      isBoss
    });
  }

  pipes.forEach(pipe => {
   pipe.x -= 1.2; // even slower


    // Collision detection
    const hitHorizontally =
      bird.x + bird.radius > pipe.x &&
      bird.x - bird.radius < pipe.x + pipe.width;

    const hitVertically =
      bird.y - bird.radius < pipe.top ||
      bird.y + bird.radius > canvas.height - pipe.bottom;

    if (hitHorizontally && hitVertically) {
      triggerLose();
    }

// Scoring when bird fully passes the pipe
if (!pipe.scored && pipe.x + pipe.width < bird.x - bird.radius) {
  pipe.scored = true;
  score++;


    // If this was a boss pipe, trigger flash
  if (pipe.isBoss) {
    flashTimer = 12; // ~12 frames of flash
  }
  // 🔊 Play player's long score voice (reuse loaded audio)
  if (scoreVoice) {
    // Optional: log to confirm scoring is detected
    // console.log("Scored:", score, "Playing score voice");
    scoreVoice.currentTime = 0;
    scoreVoice.play().catch(() => {});
  }

  // Win at 10
  if (score >= 10 && gameState === "PLAYING") {
    triggerWin();
  }
}

  });

  // Remove off-screen pipes
  if (pipes.length && pipes[0].x + pipes[0].width < 0) {
    pipes.shift();
  }
}

// ----------- WIN / LOSE / RESET -----------

function triggerLose() {
  if (gameState !== "PLAYING") return;
  gameState = "LOSE";

  stopAllSounds();
  loseSound.currentTime = 0;
  loseSound.play().catch(() => {});

  showEndScreen(false);
}

function triggerWin() {
  if (gameState !== "PLAYING") return;
  gameState = "WIN";

  stopAllSounds();
  if (winSound) {
    winSound.currentTime = 0;
    winSound.play().catch(() => {});
  }

  showEndScreen(true);
}

function showEndScreen(isWin) {
  endTitle.textContent = isWin ? "You Won your loveee! 🫀" : "You Succcckkkkk!";
  endSubtitle.textContent = isWin
    ? `Nice one, ${currentPlayerName}!`
    : "Better luck next time!";

  // Winning photo per player
  if (isWin && currentPlayerConfig && currentPlayerConfig.winImgSrc) {
    winImageEl.src = currentPlayerConfig.winImgSrc;
    winImageEl.classList.remove("hidden");
  } else {
    winImageEl.classList.add("hidden");
  }

  endScreen.classList.remove("hidden");
}

restartBtn.addEventListener("click", () => {
  endScreen.classList.add("hidden");
  stopAllSounds();   // IMPORTANT: stop losing music on restart
  resetWorld();
  startCountdown();
});

homeBtn.addEventListener("click", () => {
  endScreen.classList.add("hidden");
  stopAllSounds();   // IMPORTANT: stop losing music on home
  gameState = "HOME";
  playerModal.classList.remove("hidden");
});

// Reset world but keep selected player
function resetWorld() {
  bird.y = canvas.height / 2;
  bird.velocity = 0;
  pipes = [];
  frame = 0;
  score = 0;
}

// ----------- GAME LOOP -----------

function loop() {
  drawBackground();

  if (gameState === "PLAYING") {
    updateBird();
    updatePipes();
  }

  // Draw elements (bird + pipes + score) in all states
  drawTrail(); 
  drawPipes();
  drawBird();
  drawScore();

  // Screen flash effect for boss pass
  if (flashTimer > 0) {
    const alpha = flashTimer / 12;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    flashTimer--;
  }

  frame++;
  requestAnimationFrame(loop);
}

// Start the loop immediately (HOME state initially)
loop();
