"use strict";

(() => {
    const DIFFICULTIES = {
        easy: { label: "Fácil", speed: 220, error: 110, react: 280, serve: 280 },
        normal: { label: "Normal", speed: 310, error: 50, react: 160, serve: 320 },
        hard: { label: "Difícil", speed: 430, error: 16, react: 70, serve: 370 }
    };
    const MODES = { cpu: "1 jugador", two: "2 jugadores", practice: "Práctica (frontón)" };
    const TARGETS = { 5: "5 puntos", 7: "7 puntos", 10: "10 puntos" };
    const THEMES = {
        neon: { label: "Neón", bg: "#0c1420", line: "rgba(206,225,238,.22)", left: "#6be6b2", right: "#f3cb73", ball: "#f4f7fb", text: "rgba(244,247,251,.09)" },
        retro: { label: "Retro", bg: "#101f0e", line: "rgba(139,172,15,.3)", left: "#8bac0f", right: "#8bac0f", ball: "#e3fa9a", text: "rgba(139,172,15,.14)" },
        sunset: { label: "Atardecer", bg: "#1d1226", line: "rgba(255,180,140,.22)", left: "#ff7a59", right: "#ffd166", ball: "#fff1e6", text: "rgba(255,230,210,.09)" },
        ocean: { label: "Océano", bg: "#08182b", line: "rgba(130,200,255,.22)", left: "#3fa7ff", right: "#7df3e1", ball: "#eaf6ff", text: "rgba(200,230,255,.09)" }
    };
    const ORBS = {
        big: { emoji: "📏", label: "Pala grande" },
        shrink: { emoji: "✂️", label: "Pala rival pequeña" },
        slow: { emoji: "🐢", label: "Bola lenta" }
    };
    const MAX_BALL_SPEED = 700;
    const BASE_PADDLE_SPEED = 430;
    const SERVE_DELAY = 1200;
    const SETTINGS_KEY = "pong-settings";

    function injectStyles() {
        if (document.getElementById("gameOptionsStyles")) return;
        const style = document.createElement("style");
        style.id = "gameOptionsStyles";
        style.textContent = `
            .game-options{display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;margin:0 0 .8rem}
            .game-option{display:inline-flex;align-items:center;gap:.4rem;font-size:.9rem}
            .game-option select{background:#0c1420;color:#f4f7fb;border:1px solid rgba(107,230,178,.35);border-radius:8px;padding:.3rem .5rem;font:inherit}
            .game-option input[type=checkbox]{accent-color:#6be6b2;width:1.05rem;height:1.05rem}
            .game-stat{font-size:.9rem;opacity:.85}
            .game-button{background:#0c1420;color:#f4f7fb;border:1px solid rgba(107,230,178,.35);border-radius:8px;padding:.3rem .7rem;font:inherit;cursor:pointer}
        `;
        document.head.append(style);
    }

    function createSelect(labelText, entries, value) {
        const wrapper = document.createElement("label");
        wrapper.className = "game-option";
        wrapper.append(document.createTextNode(labelText));
        const select = document.createElement("select");
        entries.forEach(([key, label]) => {
            const option = document.createElement("option");
            option.value = key;
            option.textContent = label;
            select.append(option);
        });
        select.value = value;
        wrapper.append(select);
        return { wrapper, select };
    }

    function createCheckbox(labelText, checked) {
        const wrapper = document.createElement("label");
        wrapper.className = "game-option";
        const box = document.createElement("input");
        box.type = "checkbox";
        box.checked = checked;
        wrapper.append(box, document.createTextNode(labelText));
        return { wrapper, box };
    }

    function loadJSON(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value && typeof value === "object" ? value : fallback;
        } catch { return fallback; }
    }

    function saveJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento */ }
    }

    function createSound(isOn) {
        let audio = null;
        return (freq, duration, type = "square", volume = .05, slideTo = 0, delay = 0) => {
            if (!isOn()) return;
            try {
                audio = audio || new (window.AudioContext || window.webkitAudioContext)();
                if (audio.state === "suspended") audio.resume();
                const start = audio.currentTime + delay;
                const oscillator = audio.createOscillator();
                const gain = audio.createGain();
                oscillator.type = type;
                oscillator.frequency.setValueAtTime(freq, start);
                if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
                gain.gain.setValueAtTime(volume, start);
                gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
                oscillator.connect(gain).connect(audio.destination);
                oscillator.start(start);
                oscillator.stop(start + duration + .02);
            } catch { /* audio no disponible */ }
        };
    }

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    function setupPong() {
        const canvas = document.getElementById("pongCanvas");
        if (!canvas) return;
        const context = canvas.getContext("2d");
        const playerLabel = document.getElementById("pongPlayerScore");
        const cpuLabel = document.getElementById("pongCpuScore");
        const status = document.getElementById("pongStatus");
        const startButton = document.getElementById("pongStart");
        const W = canvas.width;
        const H = canvas.height;
        const BASE_H = 86;
        const paddleWidth = 12;
        const margin = 25;
        const radius = 9;

        const settings = Object.assign(
            { mode: "cpu", difficulty: "normal", target: 5, theme: "neon", powerups: false, sound: true },
            loadJSON(SETTINGS_KEY, {})
        );
        if (!MODES[settings.mode]) settings.mode = "cpu";
        if (!DIFFICULTIES[settings.difficulty]) settings.difficulty = "normal";
        if (!TARGETS[settings.target]) settings.target = 5;
        if (!THEMES[settings.theme]) settings.theme = "neon";

        const beep = createSound(() => settings.sound);
        const sfx = {
            paddle: (rally) => beep(380 + Math.min(rally, 20) * 14, .07, "square", .06),
            wall: () => beep(200, .05, "triangle", .06),
            score: () => beep(520, .35, "sawtooth", .06, 140),
            orb: () => { beep(600, .08, "triangle", .07); beep(900, .12, "triangle", .07, 0, .08); },
            tick: () => beep(660, .06, "sine", .05),
            win: () => [523, 659, 784, 1047].forEach((freq, index) => beep(freq, .18, "triangle", .07, 0, index * .12))
        };

        const makePaddle = () => ({ y: (H - BASE_H) / 2, h: BASE_H, mult: 1, effect: 0, vy: 0 });
        let left = makePaddle();
        let right = makePaddle();
        let ball = null;
        let trail = [];
        let particles = [];
        let orb = null;
        let orbTimer = 0;
        let leftScore = 0;
        let rightScore = 0;
        let rally = 0;
        let bestRally = Number(loadJSON("pong-best", {}).rally) || 0;
        let serveWait = 0;
        let lastTickSecond = 0;
        let shake = 0;
        let aimY = H / 2;
        let aiTimer = 0;
        let cpuError = 0;
        let touchDirection = 0;
        let running = false;
        let paused = false;
        let over = false;
        let lastFrame = 0;
        const keys = new Set();

        /* ---------- Panel de opciones ---------- */
        injectStyles();
        const panel = document.createElement("div");
        panel.className = "game-options";
        const modeControl = createSelect("Modo", Object.entries(MODES), settings.mode);
        const difficultyControl = createSelect("Máquina", Object.entries(DIFFICULTIES).map(([key, level]) => [key, level.label]), settings.difficulty);
        const targetControl = createSelect("Partida a", Object.entries(TARGETS), String(settings.target));
        const themeControl = createSelect("Tema", Object.entries(THEMES).map(([key, theme]) => [key, theme.label]), settings.theme);
        const powerControl = createCheckbox("Poderes", settings.powerups);
        const soundControl = createCheckbox("Sonido", settings.sound);
        const recordLabel = document.createElement("span");
        recordLabel.className = "game-stat";
        panel.append(modeControl.wrapper, difficultyControl.wrapper, targetControl.wrapper, themeControl.wrapper,
            powerControl.wrapper, soundControl.wrapper, recordLabel);
        canvas.parentNode.insertBefore(panel, canvas);
        canvas.style.touchAction = "none";

        function syncPanel() {
            difficultyControl.wrapper.style.display = settings.mode === "cpu" ? "" : "none";
            targetControl.wrapper.style.display = settings.mode === "practice" ? "none" : "";
            recordLabel.textContent = `Mejor racha: ${bestRally}`;
        }

        function hint() {
            if (settings.mode === "two") return "Jugador 1: W/S · Jugador 2: ↑/↓ (o toca cada mitad).";
            if (settings.mode === "practice") return "Devuelve la bola contra la pared cuantas veces puedas.";
            return "Mueve con W/S, las flechas o el puntero.";
        }

        /* ---------- Utilidades ---------- */
        function movePaddle(paddle, newY, seconds) {
            const old = paddle.y;
            paddle.y = clamp(newY, 0, H - paddle.h);
            if (seconds > 0) paddle.vy = paddle.vy * .6 + ((paddle.y - old) / seconds) * .4;
        }

        function burst(x, y, color, count = 12, speedBase = 120) {
            for (let index = 0; index < count; index += 1) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 40 + Math.random() * speedBase;
                particles.push({
                    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                    life: 350 + Math.random() * 350, max: 700, color, size: 2 + Math.random() * 3
                });
            }
        }

        function resetBall(direction) {
            const speed = DIFFICULTIES[settings.mode === "cpu" ? settings.difficulty : "normal"].serve;
            const angle = (Math.random() - .5) * 1.0;
            ball = { x: W / 2, y: H / 2, vx: direction * speed * Math.cos(angle), vy: speed * Math.sin(angle), r: radius, lastHit: 0 };
            trail = [];
            serveWait = SERVE_DELAY;
            lastTickSecond = 0;
            rally = 0;
            cpuError = (Math.random() - .5) * 2 * DIFFICULTIES[settings.difficulty].error;
        }

        function predictY() {
            const targetX = W - margin - paddleWidth - ball.r;
            if (ball.vx <= 0) return H / 2;
            const time = (targetX - ball.x) / ball.vx;
            const range = H - 2 * ball.r;
            let y = ball.y + ball.vy * time - ball.r;
            y = ((y % (2 * range)) + 2 * range) % (2 * range);
            if (y > range) y = 2 * range - y;
            return y + ball.r;
        }

        function updateLabels() {
            if (settings.mode === "practice") {
                playerLabel.textContent = String(rally);
                cpuLabel.textContent = String(bestRally);
            } else {
                playerLabel.textContent = String(leftScore);
                cpuLabel.textContent = String(rightScore);
            }
        }

        function registerRally() {
            if (rally > bestRally) {
                bestRally = rally;
                saveJSON("pong-best", { rally: bestRally });
                syncPanel();
            }
        }

        /* ---------- Dibujo ---------- */
        function draw() {
            const theme = THEMES[settings.theme];
            context.save();
            if (shake > 0) {
                const amount = Math.min(shake / 25, 10);
                context.translate((Math.random() - .5) * amount, (Math.random() - .5) * amount);
            }
            context.fillStyle = theme.bg;
            context.fillRect(-20, -20, W + 40, H + 40);

            context.fillStyle = theme.text;
            context.font = "700 110px system-ui, sans-serif";
            context.textAlign = "center";
            context.textBaseline = "middle";
            if (settings.mode === "practice") {
                context.fillText(String(rally), W / 2, H / 2);
            } else {
                context.fillText(String(leftScore), W * .25, H / 2);
                context.fillText(String(rightScore), W * .75, H / 2);
            }

            context.strokeStyle = theme.line;
            context.lineWidth = 2;
            if (settings.mode === "practice") {
                context.setLineDash([]);
                context.strokeRect(W - 3, 0, 3, H);
            } else {
                context.setLineDash([9, 12]);
                context.beginPath();
                context.moveTo(W / 2, 0);
                context.lineTo(W / 2, H);
                context.stroke();
                context.setLineDash([]);
            }

            if (orb) {
                const pulse = 1 + Math.sin(performance.now() / 150) * .1;
                context.font = `${Math.floor(26 * pulse)}px system-ui, sans-serif`;
                context.fillStyle = theme.ball;
                context.fillText(ORBS[orb.type].emoji, orb.x, orb.y);
            }

            context.save();
            context.shadowBlur = 16;
            context.shadowColor = theme.left;
            context.fillStyle = theme.left;
            context.fillRect(margin, left.y, paddleWidth, left.h);
            if (settings.mode !== "practice") {
                context.shadowColor = theme.right;
                context.fillStyle = theme.right;
                context.fillRect(W - margin - paddleWidth, right.y, paddleWidth, right.h);
            }
            context.restore();

            trail.forEach((point, index) => {
                context.globalAlpha = (index / trail.length) * .35;
                context.fillStyle = theme.ball;
                context.beginPath();
                context.arc(point.x, point.y, ball.r * (index / trail.length), 0, Math.PI * 2);
                context.fill();
            });
            context.globalAlpha = 1;

            context.save();
            context.shadowBlur = 18;
            context.shadowColor = theme.ball;
            context.fillStyle = theme.ball;
            context.beginPath();
            context.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
            context.fill();
            context.restore();

            particles.forEach((particle) => {
                context.globalAlpha = Math.max(0, particle.life / particle.max);
                context.fillStyle = particle.color;
                context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
            });
            context.globalAlpha = 1;
            context.restore();

            if (running && !paused && serveWait > 0) {
                context.fillStyle = theme.ball;
                context.font = "700 54px system-ui, sans-serif";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.fillText(String(Math.ceil(serveWait / 600)), W / 2, H / 2 - 70);
            }
            if (rally >= 3 && running) {
                context.fillStyle = theme.ball;
                context.globalAlpha = .7;
                context.font = "600 14px system-ui, sans-serif";
                context.textAlign = "center";
                context.fillText(`Racha ${rally}`, W / 2, H - 16);
                context.globalAlpha = 1;
            }
            if (paused || over) {
                context.fillStyle = "rgba(12,20,32,.62)";
                context.fillRect(0, 0, W, H);
                context.fillStyle = "#f4f7fb";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.font = "700 30px system-ui, sans-serif";
                context.fillText(paused ? "PAUSA" : "FIN", W / 2, H / 2);
            }
        }

        /* ---------- Lógica ---------- */
        function hitPaddle(paddle, who, outward) {
            const relative = clamp((ball.y - (paddle.y + paddle.h / 2)) / (paddle.h / 2), -1, 1);
            const angle = relative * .95;
            let speed = Math.min(Math.hypot(ball.vx, ball.vy) * 1.045, MAX_BALL_SPEED);
            let vx = outward * speed * Math.cos(angle);
            let vy = speed * Math.sin(angle) + paddle.vy * .25;
            const corrected = Math.hypot(vx, vy);
            if (corrected > MAX_BALL_SPEED) { vx *= MAX_BALL_SPEED / corrected; vy *= MAX_BALL_SPEED / corrected; }
            ball.vx = vx;
            ball.vy = vy;
            ball.x = outward === 1 ? margin + paddleWidth + ball.r : W - margin - paddleWidth - ball.r;
            ball.lastHit = who;
            rally += 1;
            registerRally();
            updateLabels();
            sfx.paddle(rally);
            burst(ball.x, ball.y, THEMES[settings.theme][who === 1 ? "left" : "right"], 8);
            shake = Math.max(shake, 60);
            if (who === 1) {
                cpuError = (Math.random() - .5) * 2 * DIFFICULTIES[settings.difficulty].error;
                aiTimer = 0;
            }
        }

        function spawnOrb() {
            const types = settings.mode === "practice" ? ["big", "slow"] : Object.keys(ORBS);
            orb = {
                type: types[Math.floor(Math.random() * types.length)],
                x: W * (.35 + Math.random() * .3), y: 40 + Math.random() * (H - 80), ttl: 8000
            };
        }

        function collectOrb() {
            const who = ball.lastHit;
            const own = who === 1 ? left : right;
            const other = who === 1 ? right : left;
            if (orb.type === "big") { own.mult = 1.55; own.effect = 9000; }
            if (orb.type === "shrink") { other.mult = .65; other.effect = 9000; }
            if (orb.type === "slow") {
                const speed = Math.hypot(ball.vx, ball.vy);
                const factor = Math.max(250, speed * .7) / speed;
                ball.vx *= factor;
                ball.vy *= factor;
            }
            burst(orb.x, orb.y, "#ffffff", 16);
            sfx.orb();
            orb = null;
        }

        function finishPoint(leftScored) {
            shake = 320;
            burst(ball.x < W / 2 ? 6 : W - 6, ball.y, leftScored ? THEMES[settings.theme].left : THEMES[settings.theme].right, 24, 220);
            sfx.score();

            if (settings.mode === "practice") {
                running = false;
                over = true;
                startButton.textContent = "Jugar otra vez";
                status.textContent = `Racha final: ${rally} devoluciones. Mejor racha: ${bestRally}.`;
                return;
            }
            if (leftScored) leftScore += 1; else rightScore += 1;
            updateLabels();
            if (leftScore >= settings.target || rightScore >= settings.target) {
                running = false;
                over = true;
                startButton.textContent = "Jugar otra vez";
                if (settings.mode === "cpu") {
                    status.textContent = leftScored ? "¡Has ganado la partida!" : "La máquina se lleva esta partida. ¡Inténtalo de nuevo!";
                } else {
                    status.textContent = `¡Gana el jugador ${leftScored ? 1 : 2}!`;
                }
                if (leftScored || settings.mode === "two") sfx.win();
                return;
            }
            resetBall(leftScored ? 1 : -1);
        }

        function update(seconds) {
            const leftUp = keys.has("KeyW") || (settings.mode !== "two" && keys.has("ArrowUp"));
            const leftDown = keys.has("KeyS") || (settings.mode !== "two" && keys.has("ArrowDown"));
            let leftDirection = (leftDown ? 1 : 0) - (leftUp ? 1 : 0);
            if (touchDirection) leftDirection = touchDirection;
            if (leftDirection) movePaddle(left, left.y + leftDirection * BASE_PADDLE_SPEED * seconds, seconds);
            else left.vy *= .8;

            [left, right].forEach((paddle) => {
                const center = paddle.y + paddle.h / 2;
                paddle.h += (BASE_H * paddle.mult - paddle.h) * Math.min(1, seconds * 8);
                paddle.y = clamp(center - paddle.h / 2, 0, H - paddle.h);
                if (paddle.effect > 0) {
                    paddle.effect -= seconds * 1000;
                    if (paddle.effect <= 0) paddle.mult = 1;
                }
            });

            if (settings.mode === "two") {
                const rightDirection = (keys.has("ArrowDown") ? 1 : 0) - (keys.has("ArrowUp") ? 1 : 0);
                if (rightDirection) movePaddle(right, right.y + rightDirection * BASE_PADDLE_SPEED * seconds, seconds);
                else right.vy *= .8;
            } else if (settings.mode === "cpu") {
                const level = DIFFICULTIES[settings.difficulty];
                aiTimer -= seconds * 1000;
                if (aiTimer <= 0) {
                    aiTimer = level.react;
                    aimY = ball.vx > 0 ? predictY() + cpuError : H / 2;
                }
                const difference = aimY - right.h / 2 - right.y;
                if (Math.abs(difference) > 4) {
                    const maxMove = level.speed * seconds * (ball.vx > 0 ? 1 : .55);
                    movePaddle(right, right.y + clamp(difference, -maxMove, maxMove), seconds);
                }
            }

            if (serveWait > 0) {
                serveWait -= seconds * 1000;
                const tickSecond = Math.ceil(serveWait / 600);
                if (tickSecond !== lastTickSecond && tickSecond > 0) { lastTickSecond = tickSecond; sfx.tick(); }
                return;
            }

            if (settings.powerups) {
                if (orb) {
                    orb.ttl -= seconds * 1000;
                    if (orb.ttl <= 0) orb = null;
                } else {
                    orbTimer -= seconds * 1000;
                    if (orbTimer <= 0) { spawnOrb(); orbTimer = 6000 + Math.random() * 5000; }
                }
            } else {
                orb = null;
            }

            ball.x += ball.vx * seconds;
            ball.y += ball.vy * seconds;
            trail.push({ x: ball.x, y: ball.y });
            if (trail.length > 14) trail.shift();

            if (ball.y - ball.r < 0) {
                ball.y = ball.r;
                ball.vy = Math.abs(ball.vy);
                sfx.wall();
                burst(ball.x, 0, "#ffffff", 5, 70);
            } else if (ball.y + ball.r > H) {
                ball.y = H - ball.r;
                ball.vy = -Math.abs(ball.vy);
                sfx.wall();
                burst(ball.x, H, "#ffffff", 5, 70);
            }

            if (orb && ball.lastHit && Math.hypot(ball.x - orb.x, ball.y - orb.y) < ball.r + 16) collectOrb();

            if (ball.vx < 0 && ball.x - ball.r <= margin + paddleWidth && ball.x + ball.r >= margin &&
                ball.y + ball.r >= left.y && ball.y - ball.r <= left.y + left.h) {
                hitPaddle(left, 1, 1);
            } else if (settings.mode === "practice") {
                if (ball.x + ball.r >= W - 3) {
                    ball.x = W - 3 - ball.r;
                    ball.vx = -Math.abs(ball.vx);
                    sfx.wall();
                }
            } else if (ball.vx > 0 && ball.x + ball.r >= W - margin - paddleWidth && ball.x - ball.r <= W - margin &&
                ball.y + ball.r >= right.y && ball.y - ball.r <= right.y + right.h) {
                hitPaddle(right, 2, -1);
            }

            if (ball.x < -ball.r) finishPoint(false);
            else if (ball.x > W + ball.r) finishPoint(true);
        }

        function frame(time) {
            window.requestAnimationFrame(frame);
            const delta = Math.min(lastFrame ? time - lastFrame : 16, 40);
            lastFrame = time;
            if (running && !paused) update(delta / 1000);
            if (shake > 0) shake = Math.max(0, shake - delta);
            particles.forEach((particle) => {
                particle.life -= delta;
                particle.x += particle.vx * delta / 1000;
                particle.y += particle.vy * delta / 1000;
            });
            particles = particles.filter((particle) => particle.life > 0);
            draw();
        }

        function reset() {
            running = false;
            paused = false;
            over = false;
            leftScore = 0;
            rightScore = 0;
            rally = 0;
            left = makePaddle();
            right = makePaddle();
            orb = null;
            orbTimer = 4000;
            particles = [];
            aiTimer = 0;
            aimY = H / 2;
            startButton.textContent = "Empezar";
            status.textContent = `Pulsa «Empezar» para sacar. ${hint()}`;
            resetBall(Math.random() > .5 ? 1 : -1);
            syncPanel();
            updateLabels();
        }

        function start() {
            if (running) return;
            if (over) reset();
            running = true;
            paused = false;
            startButton.textContent = "Pausa";
            status.textContent = settings.mode === "practice" ? "¡Aguanta la racha!" : "¡En juego!";
        }

        function togglePause() {
            if (!running) return;
            paused = !paused;
            startButton.textContent = paused ? "Continuar" : "Pausa";
            status.textContent = paused ? "En pausa." : "¡En juego!";
        }

        /* ---------- Eventos ---------- */
        function applySettings() {
            saveJSON(SETTINGS_KEY, settings);
            reset();
        }
        modeControl.select.addEventListener("change", () => { settings.mode = modeControl.select.value; applySettings(); });
        difficultyControl.select.addEventListener("change", () => { settings.difficulty = difficultyControl.select.value; applySettings(); });
        targetControl.select.addEventListener("change", () => { settings.target = Number(targetControl.select.value); applySettings(); });
        themeControl.select.addEventListener("change", () => { settings.theme = themeControl.select.value; saveJSON(SETTINGS_KEY, settings); });
        powerControl.box.addEventListener("change", () => { settings.powerups = powerControl.box.checked; applySettings(); });
        soundControl.box.addEventListener("change", () => { settings.sound = soundControl.box.checked; saveJSON(SETTINGS_KEY, settings); });

        startButton.addEventListener("click", () => {
            if (running) togglePause();
            else start();
        });
        const resetButton = document.getElementById("pongReset");
        if (resetButton) resetButton.addEventListener("click", reset);

        function pointerMove(event) {
            if (paused) return;
            const bounds = canvas.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width;
            const y = ((event.clientY - bounds.top) / bounds.height) * H;
            if (settings.mode === "two" && x > .5) movePaddle(right, y - right.h / 2, .016);
            else movePaddle(left, y - left.h / 2, .016);
        }
        canvas.addEventListener("pointermove", pointerMove);
        canvas.addEventListener("pointerdown", pointerMove);

        const controlCodes = ["KeyW", "KeyS", "ArrowUp", "ArrowDown"];
        document.addEventListener("keydown", (event) => {
            if (typeof game !== "undefined" && game !== "pong") return;
            const target = event.target;
            if (target && target.closest && target.closest("select, input, textarea")) return;
            if (event.code === "KeyP" || (event.code === "Space" && !(target && target.tagName === "BUTTON"))) {
                event.preventDefault();
                if (running) togglePause();
                else start();
                return;
            }
            if (controlCodes.includes(event.code)) {
                event.preventDefault();
                keys.add(event.code);
            }
        });
        document.addEventListener("keyup", (event) => { keys.delete(event.code); });
        window.addEventListener("blur", () => { keys.clear(); touchDirection = 0; });
        document.addEventListener("visibilitychange", () => {
            if (document.hidden && running && !paused) togglePause();
        });

        document.querySelectorAll("[data-pong-direction]").forEach((button) => {
            const setDirection = () => { touchDirection = Number(button.dataset.pongDirection); };
            const stopDirection = () => { touchDirection = 0; };
            button.addEventListener("pointerdown", setDirection);
            button.addEventListener("pointerup", stopDirection);
            button.addEventListener("pointerleave", stopDirection);
            button.addEventListener("pointercancel", stopDirection);
        });

        reset();
        window.requestAnimationFrame(frame);
    }

    setupPong();
})();