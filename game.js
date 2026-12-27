(() => {
  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const dogImage = document.querySelector("#dog-image");
  const scoreElement = document.querySelector("#score");
  const bestElement = document.querySelector("#best");
  const overlay = document.querySelector("#overlay");
  const gameScene = document.querySelector(".game-scene");
  const overlayKicker = document.querySelector("#overlay-kicker");
  const overlayTitle = document.querySelector("#overlay-title");
  const overlayCopy = document.querySelector("#overlay-copy");
  const resultContent = document.querySelector("#result-content");
  const victoryContent = document.querySelector("#victory-content");
  const victoryConfetti = document.querySelector("#victory-confetti");
  const startButton = document.querySelector("#start-button");
  const hint = document.querySelector("#game-hint");

  const width = canvas.width;
  const height = canvas.height;
  const groundY = 255;
  const finishScore = 2500;
  const dog = { x: 118, y: groundY - 66, width: 92, height: 66, velocityY: 0, ducking: false };
  const snowflakes = Array.from({ length: 44 }, (_, index) => ({
    x: (index * 197 + 31) % width,
    y: (index * 71 + 19) % 205,
    radius: index % 4 === 0 ? 2 : 1.2,
    speed: 10 + (index % 7) * 4
  }));
  const bestKey = "sprint-de-noel-best";
  let best = readBest();
  let score = 0;
  let speed = 280;
  let elapsed = 0;
  let spawnTimer = 1.1;
  let obstacles = [];
  let state = "ready";
  let previousTime = 0;
  let animationId = 0;
  let confettiTimer = 0;
  let lastScoreUpdate = -1;

  function readBest() {
    try {
      return Number(localStorage.getItem(bestKey)) || 0;
    } catch (error) {
      console.warn("Le record ne peut pas être enregistré dans ce navigateur.", error);
      return 0;
    }
  }

  function setBest(value) {
    best = value;
    try {
      localStorage.setItem(bestKey, String(value));
    } catch (error) {
      console.warn("Le record ne peut pas être enregistré dans ce navigateur.", error);
    }
    updateScores();
  }

  function updateScores() {
    scoreElement.textContent = String(Math.floor(score)).padStart(5, "0");
    bestElement.textContent = String(best).padStart(5, "0");
  }

  function drawScene(delta) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#e5eee7");
    sky.addColorStop(1, "#c8d9cf");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(255, 255, 255, .32)";
    ctx.beginPath();
    ctx.arc(760, 56, 35, 0, Math.PI * 2);
    ctx.fill();

    snowflakes.forEach((flake) => {
      if (state === "running") {
        flake.x -= (flake.speed + speed * .04) * delta;
        if (flake.x < -4) {
          flake.x = width + 4;
          flake.y = Math.random() * 205;
        }
      }
      ctx.fillStyle = "rgba(255, 255, 255, .77)";
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#b5cbbd";
    ctx.beginPath();
    ctx.moveTo(0, 205);
    ctx.lineTo(120, 116);
    ctx.lineTo(242, 207);
    ctx.lineTo(364, 132);
    ctx.lineTo(501, 207);
    ctx.lineTo(655, 119);
    ctx.lineTo(800, 205);
    ctx.lineTo(900, 152);
    ctx.lineTo(900, groundY);
    ctx.lineTo(0, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f5f7ef";
    ctx.fillRect(0, groundY, width, height - groundY);
    ctx.fillStyle = "#a9c1b2";
    ctx.fillRect(0, groundY, width, 3);

    const trackOffset = (elapsed * speed * .55) % 80;
    ctx.strokeStyle = "rgba(85, 119, 98, .28)";
    ctx.lineWidth = 2;
    for (let x = -trackOffset; x < width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 25);
      ctx.lineTo(x + 27, groundY + 25);
      ctx.stroke();
    }

    drawPine(790, groundY, .78);
    drawPine(838, groundY, .52);
    drawPine(59, groundY, .47);
  }

  function drawPine(x, base, scale) {
    ctx.save();
    ctx.translate(x, base);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#527a65";
    ctx.beginPath();
    ctx.moveTo(0, -89);
    ctx.lineTo(-29, -42);
    ctx.lineTo(-15, -42);
    ctx.lineTo(-39, -7);
    ctx.lineTo(39, -7);
    ctx.lineTo(15, -42);
    ctx.lineTo(29, -42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f1d39a";
    ctx.beginPath();
    ctx.arc(0, -75, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDog() {
    const drawHeight = dog.ducking ? dog.height * .68 : dog.height;
    const drawY = dog.y + dog.height - drawHeight;
    if (dogImage.complete && dogImage.naturalWidth > 0) {
      const ratio = Math.min(dog.width / dogImage.naturalWidth, drawHeight / dogImage.naturalHeight);
      const drawWidth = dogImage.naturalWidth * ratio;
      const imageHeight = dogImage.naturalHeight * ratio;
      const imageX = dog.x + (dog.width - drawWidth) / 2;
      const imageY = drawY + (drawHeight - imageHeight) / 2;
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.translate(imageX + drawWidth / 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(dogImage, -drawWidth / 2, imageY, drawWidth, imageHeight);
      ctx.restore();
    } else {
      ctx.font = "58px serif";
      ctx.fillText("🐕", dog.x + 10, drawY + drawHeight - 4);
    }
  }

  function drawObstacle(obstacle) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${obstacle.size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText(obstacle.glyph, obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2);
    ctx.restore();
  }

  function render(delta) {
    drawScene(delta);
    obstacles.forEach(drawObstacle);
    drawDog();
  }

  function spawnObstacle() {
    const isFlying = Math.random() < .24 && score > 80;
    if (isFlying) {
      obstacles.push({ x: width + 20, y: groundY - 93, width: 49, height: 43, size: 39, glyph: "🕊️", flying: true });
    } else {
      const isTree = Math.random() < .5;
      obstacles.push({
        x: width + 20,
        y: groundY - (isTree ? 67 : 49),
        width: isTree ? 52 : 45,
        height: isTree ? 67 : 49,
        size: isTree ? 54 : 43,
        glyph: isTree ? "🎄" : "🎁",
        flying: false
      });
    }
    spawnTimer = Math.max(.78, 1.45 - score / 1300) + Math.random() * .52;
  }

  function collides(obstacle) {
    const dogHeight = dog.ducking ? dog.height * .62 : dog.height * .76;
    const dogTop = dog.y + dog.height - dogHeight;
    const dogLeft = dog.x + 15;
    const dogRight = dog.x + dog.width - 12;
    const obstacleLeft = obstacle.x + 7;
    const obstacleRight = obstacle.x + obstacle.width - 7;
    const obstacleTop = obstacle.y + 7;
    const obstacleBottom = obstacle.y + obstacle.height - 4;
    return dogRight > obstacleLeft && dogLeft < obstacleRight && dog.y + dog.height - 4 > obstacleTop && dogTop + 4 < obstacleBottom;
  }

  function finishGame() {
    state = "over";
    cancelAnimationFrame(animationId);
    overlay.classList.remove("is-victory");
    resultContent.hidden = false;
    victoryContent.hidden = true;
    victoryConfetti.replaceChildren();
    const finalScore = Math.floor(score);
    const isNewRecord = finalScore > best;
    if (isNewRecord) setBest(finalScore);
    overlayKicker.textContent = isNewRecord ? "Nouveau record !" : "Belle course !";
    overlayTitle.textContent = `${finalScore} mètres`;
    overlayCopy.textContent = isNewRecord
      ? "Le champion de Noël, c’est toi ! La famille saura-t-elle faire mieux ?"
      : "La neige était glissante… Prêt à retenter ta chance et battre le record ?";
    startButton.innerHTML = 'Rejouer <span aria-hidden="true">→</span>';
    overlay.classList.remove("is-hidden");
    hint.classList.remove("is-hidden");
  }

  function celebrateVictory() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const colors = ["#f1d39a", "#fff8e9", "#d77869", "#a9c99c", "#c5e0dc"];
    for (let index = 0; index < 56; index++) {
      const piece = document.createElement("span");
      const isStar = index % 7 === 0;
      piece.className = isStar ? "victory-confetti-piece is-star" : "victory-confetti-piece";
      if (isStar) piece.textContent = "✦";
      piece.style.setProperty("--x", `${Math.random() * 100}%`);
      piece.style.setProperty("--size", `${5 + Math.random() * 7}px`);
      piece.style.setProperty("--color", colors[Math.floor(Math.random() * colors.length)]);
      piece.style.setProperty("--delay", `${Math.random() * 1.8}s`);
      piece.style.setProperty("--duration", `${3.8 + Math.random() * 2.4}s`);
      piece.style.setProperty("--drift", `${Math.random() * 180 - 90}px`);
      piece.style.setProperty("--spin", `${Math.random() * 1000 - 500}deg`);
      victoryConfetti.append(piece);
    }

    window.clearTimeout(confettiTimer);
    confettiTimer = window.setTimeout(() => victoryConfetti.replaceChildren(), 7000);
  }

  function finishVictory() {
    state = "victory";
    score = finishScore;
    cancelAnimationFrame(animationId);
    if (score > best) setBest(score);
    updateScores();
    resultContent.hidden = true;
    victoryContent.hidden = false;
    document.body.append(overlay);
    overlay.classList.remove("is-hidden");
    overlay.classList.add("is-victory");
    startButton.innerHTML = 'Rejouer en famille <span aria-hidden="true">↻</span>';
    hint.classList.add("is-hidden");
    celebrateVictory();
  }

  function frame(time) {
    const delta = Math.min((time - previousTime) / 1000, .04);
    previousTime = time;
    if (state === "running") {
      elapsed += delta;
      score = Math.min(finishScore, score + delta * 10);
      speed = Math.min(570, 280 + score * .42);
      if (score >= finishScore) {
        finishVictory();
        render(delta);
        return;
      }
      spawnTimer -= delta;
      if (spawnTimer <= 0) spawnObstacle();
      dog.velocityY += 1750 * delta;
      dog.y = Math.min(groundY - dog.height, dog.y + dog.velocityY * delta);
      if (dog.y >= groundY - dog.height) dog.velocityY = 0;
      obstacles.forEach((obstacle) => { obstacle.x -= speed * delta; });
      obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.width > -10);
      if (obstacles.some(collides)) {
        finishGame();
        render(delta);
        updateScores();
        return;
      }
      if (Math.floor(score) !== lastScoreUpdate) {
        lastScoreUpdate = Math.floor(score);
        updateScores();
      }
    }
    render(delta);
    animationId = requestAnimationFrame(frame);
  }

  function startGame() {
    if (state === "running") return;
    gameScene.append(overlay);
    window.clearTimeout(confettiTimer);
    victoryConfetti.replaceChildren();
    overlay.classList.remove("is-victory");
    resultContent.hidden = false;
    victoryContent.hidden = true;
    score = 0;
    speed = 280;
    elapsed = 0;
    spawnTimer = .9;
    obstacles = [];
    dog.y = groundY - dog.height;
    dog.velocityY = 0;
    dog.ducking = false;
    lastScoreUpdate = -1;
    state = "running";
    overlay.classList.add("is-hidden");
    hint.classList.add("is-hidden");
    updateScores();
    previousTime = performance.now();
    cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(frame);
  }

  function jump() {
    if (state !== "running" || dog.y < groundY - dog.height - 1) return;
    dog.ducking = false;
    dog.velocityY = -660;
  }

  function setDucking(value) {
    if (state === "running") dog.ducking = value && dog.y >= groundY - dog.height - 1;
  }

  startButton.addEventListener("click", startGame);
  document.querySelector("#jump-button").addEventListener("pointerdown", (event) => {
    event.preventDefault();
    jump();
  });
  const duckButton = document.querySelector("#duck-button");
  duckButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    setDucking(true);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((eventName) => {
    duckButton.addEventListener(eventName, () => setDucking(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      if (state === "ready" || state === "over") startGame();
      else jump();
    } else if (event.code === "ArrowDown") {
      event.preventDefault();
      setDucking(true);
    }
  });
  document.addEventListener("keyup", (event) => {
    if (event.code === "ArrowDown") setDucking(false);
  });
  canvas.addEventListener("pointerdown", () => {
    if (state === "running") jump();
  });

  updateScores();
  render(0);
  animationId = requestAnimationFrame(frame);
})();
