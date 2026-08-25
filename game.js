(() => {
  const canvas = document.getElementById("court");
  const ctx = canvas.getContext("2d");
  const menu = document.getElementById("menu");
  const startButton = document.getElementById("btn-start");
  const speedButtons = [...document.querySelectorAll("[data-speed]")];
  const upButton = document.getElementById("btn-up");
  const downButton = document.getElementById("btn-down");

  const W = canvas.width;
  const H = canvas.height;
  const PADDLE_W = 16;
  const PADDLE_H = 110;
  const MARGIN = 32;
  const BALL = 14;
  const WIN_SCORE = 11;
  const PADDLE_SPEED = 420;
  const BASE_AI_SPEED = 120;
  const BASE_SERVE_SPEED = 105;
  const BASE_MAX_SPEED = 215;
  const PHOSPHOR = "#d7ff6b";
  const PLAYER_COLOR = "#62d9ff";
  const COMPUTER_COLOR = "#ff3b30";
  const COMPUTER_ACCURACY = 0.95;

  const state = {
    mode: "menu",
    left: { y: (H - PADDLE_H) / 2, score: 0 },
    right: { y: (H - PADDLE_H) / 2, score: 0 },
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    keys: new Set(),
    serveToRight: true,
    serveAt: 0,
    winner: null,
    lastTs: 0,
    aiDecisionMade: false,
    aiWillReturn: true,
    speedLevel: 1,
    speedMultiplier: 1,
  };

  let audioCtx = null;

  function beep(freq, duration) {
    try {
      audioCtx = audioCtx || new AudioContext();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.07, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      /* ignore autoplay limits until the player clicks */
    }
  }

  function leftX() {
    return MARGIN;
  }

  function rightX() {
    return W - MARGIN - PADDLE_W;
  }

  function clampPaddle(y) {
    return Math.max(8, Math.min(H - PADDLE_H - 8, y));
  }

  function holdForServe(resetPaddles) {
    state.mode = "serve";
    if (resetPaddles) {
      state.left.y = (H - PADDLE_H) / 2;
      state.right.y = (H - PADDLE_H) / 2;
    }
    state.ball.x = state.serveToRight ? W / 2 + 20 : W / 2 - 20 - BALL;
    state.ball.y = H / 2 - BALL / 2;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.serveAt = performance.now() + 1600;
  }

  function serve() {
    if (state.mode !== "serve") return;
    const dir = state.serveToRight ? 1 : -1;
    const angle = (Math.random() * 0.7 - 0.35) * Math.PI * 0.35;
    const serveSpeed = BASE_SERVE_SPEED * state.speedMultiplier;
    state.ball.vx = Math.cos(angle) * serveSpeed * dir;
    state.ball.vy = Math.sin(angle) * serveSpeed;
    state.aiDecisionMade = false;
    state.mode = "play";
    beep(440, 0.08);
  }

  function startGame() {
    state.left.score = 0;
    state.right.score = 0;
    state.winner = null;
    state.serveToRight = Math.random() < 0.5;
    menu.classList.add("hidden");
    startButton.blur();
    canvas.focus();
    state.lastTs = 0;
    holdForServe(true);
    beep(220, 0.12);
  }

  function scorePoint(toRight) {
    if (toRight) state.right.score += 1;
    else state.left.score += 1;
    beep(160, 0.18);

    if (state.left.score >= WIN_SCORE || state.right.score >= WIN_SCORE) {
      state.mode = "win";
      state.winner = state.left.score > state.right.score ? "LEFT" : "RIGHT";
      state.ball.vx = 0;
      state.ball.vy = 0;
      beep(520, 0.25);
      return;
    }

    state.serveToRight = !toRight;
    holdForServe(false);
  }

  function bounceFromPaddle(paddleY, goingRight) {
    const ballCenter = state.ball.y + BALL / 2;
    const paddleCenter = paddleY + PADDLE_H / 2;
    const offset = (ballCenter - paddleCenter) / (PADDLE_H / 2);
    const clamped = Math.max(-0.85, Math.min(0.85, offset));
    const speed = Math.min(
      BASE_MAX_SPEED * state.speedMultiplier,
      Math.hypot(state.ball.vx, state.ball.vy) * 1.035 + 8 * state.speedMultiplier
    );
    const angle = clamped * (Math.PI / 3.4);
    const dir = goingRight ? 1 : -1;
    state.ball.vx = Math.cos(angle) * speed * dir;
    state.ball.vy = Math.sin(angle) * speed;
    if (goingRight) state.aiDecisionMade = false;
    if (goingRight) state.ball.x = leftX() + PADDLE_W;
    else state.ball.x = rightX() - BALL;
    beep(goingRight ? 620 : 700, 0.05);
  }

  function movePaddle(side, dir, dt) {
    side.y = clampPaddle(side.y + dir * PADDLE_SPEED * dt);
  }

  function updateAi(dt) {
    if (state.mode === "win") return;
    if (state.mode === "play" && state.ball.vx < 0) {
      state.aiDecisionMade = false;
      const rest = (H - PADDLE_H) / 2;
      const delta = rest - state.right.y;
      state.right.y = clampPaddle(
        state.right.y + Math.sign(delta) * Math.min(Math.abs(delta), 70 * dt)
      );
      return;
    }
    if (state.mode === "play" && !state.aiDecisionMade) {
      state.aiWillReturn = Math.random() < COMPUTER_ACCURACY;
      state.aiDecisionMade = true;
    }
    const accurateTarget = state.ball.y + BALL / 2 - PADDLE_H / 2;
    const missTarget = state.ball.y < H / 2 ? H - PADDLE_H - 8 : 8;
    const target = state.aiWillReturn ? accurateTarget : missTarget;
    const error = state.aiWillReturn ? (Math.random() - 0.5) * 16 : 0;
    const delta = target + error - state.right.y;
    const aiSpeed = BASE_AI_SPEED * state.speedMultiplier;
    const step = Math.sign(delta) * Math.min(Math.abs(delta), aiSpeed * dt);
    state.right.y = clampPaddle(state.right.y + step);
  }

  function update(dt) {
    if (state.keys.has("w") || state.keys.has("arrowup")) movePaddle(state.left, -1, dt);
    if (state.keys.has("s") || state.keys.has("arrowdown")) movePaddle(state.left, 1, dt);

    if (state.mode === "serve" && performance.now() >= state.serveAt) {
      serve();
    }

    if (state.mode !== "play") {
      updateAi(dt);
      return;
    }

    updateAi(dt);
    state.ball.x += state.ball.vx * dt;
    state.ball.y += state.ball.vy * dt;

    if (state.ball.y <= 8) {
      state.ball.y = 8;
      state.ball.vy *= -1;
      beep(300, 0.04);
    } else if (state.ball.y + BALL >= H - 8) {
      state.ball.y = H - 8 - BALL;
      state.ball.vy *= -1;
      beep(300, 0.04);
    }

    const ly1 = state.left.y;
    const ly2 = state.left.y + PADDLE_H;
    const ry1 = state.right.y;
    const ry2 = state.right.y + PADDLE_H;

    if (
      state.ball.vx < 0 &&
      state.ball.x <= leftX() + PADDLE_W &&
      state.ball.x + BALL >= leftX() &&
      state.ball.y + BALL >= ly1 &&
      state.ball.y <= ly2
    ) {
      bounceFromPaddle(state.left.y, true);
    }

    if (
      state.ball.vx > 0 &&
      state.ball.x + BALL >= rightX() &&
      state.ball.x <= rightX() + PADDLE_W &&
      state.ball.y + BALL >= ry1 &&
      state.ball.y <= ry2
    ) {
      bounceFromPaddle(state.right.y, false);
    }

    if (state.mode === "play" && state.ball.x + BALL < 0) scorePoint(true);
    if (state.mode === "play" && state.ball.x > W) scorePoint(false);
  }

  function drawNet() {
    ctx.fillStyle = PHOSPHOR;
    const dash = 16;
    const gap = 14;
    for (let y = 12; y < H - 12; y += dash + gap) {
      ctx.fillRect(W / 2 - 3, y, 6, dash);
    }
  }

  function drawScore() {
    ctx.fillStyle = PHOSPHOR;
    ctx.font = "72px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(state.left.score), W * 0.28, 86);
    ctx.fillText(String(state.right.score), W * 0.72, 86);
  }

  function drawPaddle(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, PADDLE_W, PADDLE_H);
  }

  function drawHud() {
    ctx.fillStyle = "#050805";
    ctx.fillRect(W / 2 - 180, H - 48, 360, 34);
    ctx.fillStyle = PHOSPHOR;
    ctx.font = "18px 'Courier New', monospace";
    ctx.textAlign = "center";
    if (state.mode === "serve") {
      ctx.fillText("GET READY", W / 2, H - 28);
    } else if (state.mode === "win") {
      const winner = state.winner === "LEFT" ? "YOU" : "COMPUTER";
      ctx.fillText(`${winner} WINS  ·  PRESS SPACE`, W / 2, H - 28);
    } else if (state.mode === "play") {
      ctx.font = "14px 'Courier New', monospace";
      ctx.fillText(`SPEED ${state.speedLevel} · COMPUTER 95%`, W / 2, H - 22);
    }
  }

  function draw() {
    ctx.fillStyle = "#050805";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PHOSPHOR;
    ctx.fillRect(0, 0, W, 6);
    ctx.fillRect(0, H - 6, W, 6);
    drawNet();
    if (state.mode !== "menu") {
      drawScore();
      drawPaddle(leftX(), state.left.y, PLAYER_COLOR);
      drawPaddle(rightX(), state.right.y, COMPUTER_COLOR);
      ctx.fillStyle = PHOSPHOR;
      ctx.fillRect(state.ball.x, state.ball.y, BALL, BALL);
      drawHud();
    }
  }

  function frame(ts) {
    const dt = state.lastTs ? Math.min(0.033, (ts - state.lastTs) / 1000) : 0.016;
    state.lastTs = ts;
    if (state.mode !== "menu") update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function controlFromEvent(event) {
    const code = event.code || "";
    const key = (event.key || "").toLowerCase();
    const which = event.keyCode || event.which || 0;

    if (code === "ArrowUp" || code === "ArrowLeft" || key === "arrowup" || key === "arrowleft" || key === "up" || key === "left" || which === 38 || which === 37) return "arrowup";
    if (code === "ArrowDown" || code === "ArrowRight" || key === "arrowdown" || key === "arrowright" || key === "down" || key === "right" || which === 40 || which === 39) return "arrowdown";
    if (code === "KeyW" || key === "w") return "w";
    if (code === "KeyS" || key === "s") return "s";
    if (code === "Space" || key === " " || key === "spacebar" || which === 32) return "space";
    if (code === "Enter" || key === "enter") return "enter";
    if (code === "Escape" || key === "escape") return "escape";
    return null;
  }

  function onKey(down, event) {
    const control = controlFromEvent(event);
    if (!control) return;

    event.preventDefault();
    if (down) state.keys.add(control);
    else state.keys.delete(control);

    if (!down) return;
    if (!event.repeat && (control === "arrowup" || control === "w")) {
      state.left.y = clampPaddle(state.left.y - 60);
    }
    if (!event.repeat && (control === "arrowdown" || control === "s")) {
      state.left.y = clampPaddle(state.left.y + 60);
    }
    if (control === "space" || control === "enter") {
      if (state.mode === "serve") serve();
      if (state.mode === "win") {
        menu.classList.remove("hidden");
        state.mode = "menu";
      }
    }
    if (control === "escape") {
      menu.classList.remove("hidden");
      state.mode = "menu";
    }
  }

  function keepCourtFocused() {
    if (state.mode !== "menu") canvas.focus();
  }

  function movePlayerToPointer(event) {
    if (state.mode === "menu" || state.mode === "win") return;
    const rect = canvas.getBoundingClientRect();
    const insideCourt =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!insideCourt) return;
    const canvasY = (event.clientY - rect.top) * (H / rect.height);
    state.keys.delete("arrowup");
    state.keys.delete("arrowdown");
    state.keys.delete("w");
    state.keys.delete("s");
    state.left.y = clampPaddle(canvasY - PADDLE_H / 2);
  }

  function bindMoveButton(button, control) {
    const press = (event) => {
      event.preventDefault();
      state.keys.add(control);
      canvas.focus();
    };
    const release = (event) => {
      event.preventDefault();
      state.keys.delete(control);
    };
    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("pointerleave", release);
  }

  function selectSpeed(level) {
    state.speedLevel = level;
    state.speedMultiplier = 1.5 ** (level - 1);
    speedButtons.forEach((button) => {
      const selected = Number(button.dataset.speed) === level;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  startButton.addEventListener("click", startGame);
  speedButtons.forEach((button) => {
    button.addEventListener("click", () => selectSpeed(Number(button.dataset.speed)));
  });
  bindMoveButton(upButton, "arrowup");
  bindMoveButton(downButton, "arrowdown");
  document.addEventListener("keydown", (event) => onKey(true, event), true);
  document.addEventListener("keyup", (event) => onKey(false, event), true);
  window.addEventListener("blur", () => state.keys.clear());
  window.addEventListener("pointermove", movePlayerToPointer, true);
  window.addEventListener("mousemove", movePlayerToPointer, true);
  canvas.addEventListener("click", () => {
    canvas.focus();
    if (state.mode === "serve") serve();
  });
  document.querySelector(".crt").addEventListener("mousedown", keepCourtFocused);

  requestAnimationFrame(frame);
})();
