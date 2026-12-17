"use strict";

(() => {
    const MODES = {
        classic: { label: "Clásico", hint: "Las paredes son mortales." },
        wrap: { label: "Sin muros", hint: "Los bordes te llevan al lado contrario." },
        timed: { label: "Contrarreloj", hint: "60 segundos: ¡suma todo lo que puedas!" },
        turbo: { label: "Turbo", hint: "Cada 3 manzanas la serpiente acelera." }
    };
    const DIFFICULTIES = {
        easy: { label: "Fácil", delay: 160 },
        normal: { label: "Normal", delay: 115 },
        hard: { label: "Difícil", delay: 75 }
    };
    const THEMES = {
        neon: { label: "Neón", bg: "#0c1420", grid: "rgba(107,230,178,.08)", head: "#a4ffd4", body: "#52d49e", food: "#f3cb73", rock: "#5a6b7d", rockTop: "#7f93a8", wall: "rgba(243,203,115,.45)" },
        retro: { label: "Retro", bg: "#16240f", grid: "rgba(139,172,15,.12)", head: "#e3fa9a", body: "#8bac0f", food: "#ff6b6b", rock: "#306230", rockTop: "#4f8f4f", wall: "rgba(139,172,15,.6)" },
        ocean: { label: "Océano", bg: "#08182b", grid: "rgba(90,170,255,.10)", head: "#c8ebff", body: "#3fa7ff", food: "#ff9f6b", rock: "#3b4f6b", rockTop: "#5c7aa3", wall: "rgba(90,170,255,.5)" },
        sunset: { label: "Atardecer", bg: "#1d1226", grid: "rgba(255,140,100,.09)", head: "#ffe2bd", body: "#ff7a59", food: "#ffe66d", rock: "#5b3b52", rockTop: "#845a78", wall: "rgba(255,140,100,.5)" }
    };
    const ITEM_TYPES = {
        bonus: { emoji: "⭐", label: "+3 puntos" },
        slow: { emoji: "🐢", label: "Cámara lenta" },
        ghost: { emoji: "👻", label: "Fantasma" }
    };
    const TIME_LIMIT = 60000;
    const OBSTACLES_START = 8;
    const OBSTACLES_MAX = 20;
    const COMBO_WINDOW = 3000;
    const ITEM_TTL = 7000;
    const POWER_TIME = 5000;
    const SETTINGS_KEY = "snake-settings";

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

    function roundRect(context, x, y, width, height, radius) {
        context.beginPath();
        context.moveTo(x + radius, y);
        context.arcTo(x + width, y, x + width, y + height, radius);
        context.arcTo(x + width, y + height, x, y + height, radius);
        context.arcTo(x, y + height, x, y, radius);
        context.arcTo(x, y, x + width, y, radius);
        context.closePath();
    }

    function setupSnake() {
        const canvas = document.getElementById("snakeCanvas");
        if (!canvas) return;
        const context = canvas.getContext("2d");
        const scoreLabel = document.getElementById("snakeScore");
        const bestLabel = document.getElementById("snakeBest");
        const status = document.getElementById("snakeStatus");
        const startButton = document.getElementById("snakeStart");
        const gridSize = 20;
        const cellSize = canvas.width / gridSize;
        const width = canvas.width;
        const height = canvas.height;

        const settings = Object.assign(
            { mode: "classic", difficulty: "normal", theme: "neon", obstacles: false, powerups: true, sound: true },
            loadJSON(SETTINGS_KEY, {})
        );
        if (!MODES[settings.mode]) settings.mode = "classic";
        if (!DIFFICULTIES[settings.difficulty]) settings.difficulty = "normal";
        if (!THEMES[settings.theme]) settings.theme = "neon";

        const beep = createSound(() => settings.sound);
        const sfx = {
            eat: () => beep(520, .08, "square", .05, 780),
            bonus: () => { beep(660, .08, "triangle", .07); beep(990, .12, "triangle", .07, 0, .08); },
            power: () => beep(300, .25, "sawtooth", .05, 900),
            die: () => beep(220, .5, "sawtooth", .08, 50),
            start: () => beep(440, .1, "triangle", .06, 660)
        };

        let snake = [];
        let fromPositions = [];
        let direction = { x: 1, y: 0 };
        let queue = [];
        let food = null;
        let item = null;
        let obstacles = [];
        let particles = [];
        let floaters = [];
        let score = 0;
        let apples = 0;
        let bestScore = 0;
        let combo = 1;
        let comboTimer = 0;
        let slowTimer = 0;
        let ghostTimer = 0;
        let shake = 0;
        let remaining = TIME_LIMIT;
        let accumulator = 0;
        let lastAlpha = 1;
        let lastFrame = 0;
        let running = false;
        let paused = false;
        let gameOver = false;
        let overlayTitle = "";
        let overlayText = "";

        /* ---------- Panel de opciones ---------- */
        injectStyles();
        const panel = document.createElement("div");
        panel.className = "game-options";
        const modeControl = createSelect("Modo", Object.entries(MODES).map(([key, mode]) => [key, mode.label]), settings.mode);
        const difficultyControl = createSelect("Dificultad", Object.entries(DIFFICULTIES).map(([key, level]) => [key, level.label]), settings.difficulty);
        const themeControl = createSelect("Tema", Object.entries(THEMES).map(([key, theme]) => [key, theme.label]), settings.theme);
        const obstacleControl = createCheckbox("Obstáculos", settings.obstacles);
        const powerControl = createCheckbox("Poderes", settings.powerups);
        const soundControl = createCheckbox("Sonido", settings.sound);
        const timeLabel = document.createElement("span");
        timeLabel.className = "game-stat";
        panel.append(modeControl.wrapper, difficultyControl.wrapper, themeControl.wrapper,
            obstacleControl.wrapper, powerControl.wrapper, soundControl.wrapper, timeLabel);
        canvas.parentNode.insertBefore(panel, canvas);
        canvas.style.touchAction = "none";

        /* ---------- Utilidades ---------- */
        const storageKey = () => `snake-best:${settings.mode}:${settings.difficulty}:${settings.obstacles ? "obs" : "free"}:${settings.powerups ? "pw" : "nopw"}`;

        function loadBest() {
            try { return Number(localStorage.getItem(storageKey())) || 0; } catch { return 0; }
        }

        function saveBest() {
            try { localStorage.setItem(storageKey(), String(bestScore)); } catch { /* sin almacenamiento */ }
        }

        function currentDelay() {
            let delay = DIFFICULTIES[settings.difficulty].delay;
            if (settings.mode === "turbo") delay = Math.max(45, delay - Math.floor(apples / 3) * 6);
            if (slowTimer > 0) delay *= 1.6;
            return delay;
        }

        function isOccupied(x, y) {
            return snake.some((segment) => segment.x === x && segment.y === y) ||
                obstacles.some((rock) => rock.x === x && rock.y === y) ||
                (food !== null && food.x === x && food.y === y) ||
                (item !== null && item.x === x && item.y === y);
        }

        function randomFreeCell(filter) {
            const free = [];
            for (let y = 0; y < gridSize; y += 1) {
                for (let x = 0; x < gridSize; x += 1) {
                    if (!isOccupied(x, y) && (!filter || filter(x, y))) free.push({ x, y });
                }
            }
            return free.length ? free[Math.floor(Math.random() * free.length)] : null;
        }

        function addObstacle() {
            const head = snake[0];
            const cell = randomFreeCell((x, y) =>
                !(y >= 8 && y <= 12 && x <= 14) && Math.abs(x - head.x) + Math.abs(y - head.y) > 4);
            if (cell) obstacles.push(cell);
        }

        function placeFood() {
            food = null;
            food = randomFreeCell();
        }

        function spawnItem() {
            const cell = randomFreeCell();
            if (!cell) return;
            const types = Object.keys(ITEM_TYPES);
            item = { x: cell.x, y: cell.y, type: types[Math.floor(Math.random() * types.length)], ttl: ITEM_TTL };
        }

        function burst(cellX, cellY, color, count = 14) {
            for (let index = 0; index < count; index += 1) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 40 + Math.random() * 140;
                particles.push({
                    x: (cellX + .5) * cellSize, y: (cellY + .5) * cellSize,
                    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                    life: 500 + Math.random() * 300, max: 800, color, size: 2 + Math.random() * 3
                });
            }
        }

        function floatText(cellX, cellY, text, color) {
            floaters.push({ x: (cellX + .5) * cellSize, y: cellY * cellSize, text, color, life: 900 });
        }

        function updateTimeLabel() {
            timeLabel.textContent = settings.mode === "timed" ? `Tiempo: ${Math.max(0, Math.ceil(remaining / 1000))} s` : "";
        }

        /* ---------- Dibujo ---------- */
        function drawSnake(alpha, theme) {
            const length = snake.length;
            for (let index = length - 1; index >= 0; index -= 1) {
                const to = snake[index];
                const from = fromPositions[index] || to;
                const adjacent = Math.abs(to.x - from.x) + Math.abs(to.y - from.y) === 1;
                const x = adjacent ? from.x + (to.x - from.x) * alpha : to.x;
                const y = adjacent ? from.y + (to.y - from.y) * alpha : to.y;
                const inset = index === 0 ? 1 : 2;
                context.globalAlpha = (ghostTimer > 0 ? .55 : 1) * (1 - .45 * (index / Math.max(length, 1)));
                context.fillStyle = index === 0 ? theme.head : theme.body;
                roundRect(context, x * cellSize + inset, y * cellSize + inset, cellSize - inset * 2, cellSize - inset * 2, 6);
                context.fill();
                if (index === 0) {
                    context.globalAlpha = 1;
                    const centerX = (x + .5) * cellSize;
                    const centerY = (y + .5) * cellSize;
                    [-1, 1].forEach((side) => {
                        const eyeX = centerX + direction.x * cellSize * .18 - direction.y * side * cellSize * .2;
                        const eyeY = centerY + direction.y * cellSize * .18 + direction.x * side * cellSize * .2;
                        context.fillStyle = "#fff";
                        context.beginPath();
                        context.arc(eyeX, eyeY, cellSize * .11, 0, Math.PI * 2);
                        context.fill();
                        context.fillStyle = "#0c1420";
                        context.beginPath();
                        context.arc(eyeX + direction.x * 1.5, eyeY + direction.y * 1.5, cellSize * .055, 0, Math.PI * 2);
                        context.fill();
                    });
                }
            }
            context.globalAlpha = 1;
        }

        function draw(alpha) {
            const theme = THEMES[settings.theme];
            context.save();
            if (shake > 0) {
                const amount = Math.min(shake / 30, 9);
                context.translate((Math.random() - .5) * amount, (Math.random() - .5) * amount);
            }
            context.fillStyle = theme.bg;
            context.fillRect(-20, -20, width + 40, height + 40);

            context.strokeStyle = theme.grid;
            context.lineWidth = 1;
            for (let index = 0; index <= gridSize; index += 1) {
                const position = index * cellSize;
                context.beginPath();
                context.moveTo(position, 0);
                context.lineTo(position, height);
                context.moveTo(0, position);
                context.lineTo(width, position);
                context.stroke();
            }
            if (settings.mode !== "wrap") {
                context.strokeStyle = theme.wall;
                context.lineWidth = 3;
                context.strokeRect(1.5, 1.5, width - 3, height - 3);
            }

            obstacles.forEach((rock) => {
                context.fillStyle = theme.rock;
                roundRect(context, rock.x * cellSize + 1, rock.y * cellSize + 1, cellSize - 2, cellSize - 2, 4);
                context.fill();
                context.fillStyle = theme.rockTop;
                roundRect(context, rock.x * cellSize + 4, rock.y * cellSize + 4, cellSize - 8, cellSize - 8, 3);
                context.fill();
            });

            const pulse = 1 + Math.sin(performance.now() / 180) * .08;
            if (food) {
                context.save();
                context.shadowColor = theme.food;
                context.shadowBlur = 14;
                context.fillStyle = theme.food;
                context.beginPath();
                context.arc((food.x + .5) * cellSize, (food.y + .5) * cellSize, cellSize * .34 * pulse, 0, Math.PI * 2);
                context.fill();
                context.restore();
            }

            if (item && (item.ttl > 2000 || Math.floor(item.ttl / 150) % 2 === 0)) {
                context.font = `${Math.floor(cellSize * .85 * pulse)}px system-ui, sans-serif`;
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.fillText(ITEM_TYPES[item.type].emoji, (item.x + .5) * cellSize, (item.y + .55) * cellSize);
            }

            drawSnake(alpha, theme);

            particles.forEach((particle) => {
                context.globalAlpha = Math.max(0, particle.life / particle.max);
                context.fillStyle = particle.color;
                context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
            });
            context.globalAlpha = 1;

            floaters.forEach((floater) => {
                context.globalAlpha = Math.max(0, Math.min(1, floater.life / 400));
                context.fillStyle = floater.color;
                context.font = "700 15px system-ui, sans-serif";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.fillText(floater.text, floater.x, floater.y);
            });
            context.globalAlpha = 1;
            context.restore();

            /* HUD */
            if (settings.mode === "timed") {
                context.fillStyle = theme.food;
                context.fillRect(0, 0, width * Math.max(0, remaining / TIME_LIMIT), 4);
            }
            context.textBaseline = "top";
            context.font = "700 14px system-ui, sans-serif";
            if (running && combo > 1 && comboTimer > 0) {
                context.textAlign = "left";
                context.fillStyle = theme.food;
                context.fillText(`Combo x${combo}`, 10, 10);
                context.fillRect(10, 30, 70 * (comboTimer / COMBO_WINDOW), 3);
            }
            context.textAlign = "right";
            let hudY = 10;
            if (slowTimer > 0) {
                context.fillStyle = "#f4f7fb";
                context.fillText(`🐢 ${(slowTimer / 1000).toFixed(1)}s`, width - 10, hudY);
                hudY += 18;
            }
            if (ghostTimer > 0) {
                context.fillStyle = "#f4f7fb";
                context.fillText(`👻 ${(ghostTimer / 1000).toFixed(1)}s`, width - 10, hudY);
            }

            if (paused || gameOver) {
                context.fillStyle = "rgba(12,20,32,.66)";
                context.fillRect(0, 0, width, height);
                context.fillStyle = "#f4f7fb";
                context.textAlign = "center";
                context.textBaseline = "middle";
                context.font = "700 30px system-ui, sans-serif";
                context.fillText(paused ? "PAUSA" : overlayTitle, width / 2, height / 2 - 14);
                context.font = "500 15px system-ui, sans-serif";
                context.fillText(paused ? "Pulsa P o Espacio para continuar" : overlayText, width / 2, height / 2 + 20);
            }
        }

        /* ---------- Control de partida ---------- */
        function updateLabels() {
            scoreLabel.textContent = String(score);
            bestLabel.textContent = String(bestScore);
        }

        function reset() {
            running = false;
            paused = false;
            gameOver = false;
            score = 0;
            apples = 0;
            combo = 1;
            comboTimer = 0;
            slowTimer = 0;
            ghostTimer = 0;
            shake = 0;
            accumulator = 0;
            lastAlpha = 1;
            remaining = TIME_LIMIT;
            direction = { x: 1, y: 0 };
            queue = [];
            particles = [];
            floaters = [];
            item = null;
            snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
            fromPositions = snake.map((segment) => ({ ...segment }));
            obstacles = [];
            food = null;
            if (settings.obstacles) {
                for (let count = 0; count < OBSTACLES_START; count += 1) addObstacle();
            }
            placeFood();
            bestScore = loadBest();
            updateLabels();
            startButton.textContent = "Empezar";
            status.textContent = `${MODES[settings.mode].hint} Pulsa «Empezar» o una flecha.`;
            updateTimeLabel();
        }

        function begin() {
            running = true;
            paused = false;
            accumulator = 0;
            startButton.textContent = "Pausa";
            status.textContent = "¡A por la energía!";
            sfx.start();
        }

        function togglePause() {
            if (!running) return;
            paused = !paused;
            startButton.textContent = paused ? "Continuar" : "Pausa";
            status.textContent = paused ? "En pausa." : "¡A por la energía!";
        }

        function endGame(title, message) {
            running = false;
            gameOver = true;
            overlayTitle = title;
            overlayText = `${score} puntos${score >= bestScore && score > 0 ? " · ¡Récord!" : ""}`;
            saveBest();
            startButton.textContent = "Volver a jugar";
            status.textContent = message;
        }

        function die(cause) {
            shake = 450;
            burst(snake[0].x, snake[0].y, "#ff6b6b", 26);
            sfx.die();
            endGame("FIN", `${cause}. Has conseguido ${score} puntos.`);
        }

        function eatFood(head) {
            apples += 1;
            combo = comboTimer > 0 ? Math.min(4, combo + 1) : 1;
            comboTimer = COMBO_WINDOW;
            score += combo;
            if (score > bestScore) bestScore = score;
            burst(head.x, head.y, THEMES[settings.theme].food);
            floatText(head.x, head.y, combo > 1 ? `+${combo} (x${combo})` : "+1", THEMES[settings.theme].food);
            sfx.eat();
            updateLabels();
            if (settings.obstacles && obstacles.length < OBSTACLES_MAX && apples % 5 === 0) addObstacle();
            placeFood();
            if (settings.powerups && !item && Math.random() < .18) spawnItem();
        }

        function collectItem(head) {
            const type = item.type;
            burst(head.x, head.y, "#ffffff", 18);
            floatText(head.x, head.y, ITEM_TYPES[type].label, "#ffffff");
            if (type === "bonus") {
                score += 3;
                if (score > bestScore) bestScore = score;
                updateLabels();
                sfx.bonus();
            } else {
                if (type === "slow") slowTimer = POWER_TIME;
                if (type === "ghost") ghostTimer = POWER_TIME;
                sfx.power();
            }
            item = null;
        }

        function step() {
            const previous = snake.map((segment) => ({ ...segment }));
            if (queue.length) direction = queue.shift();
            let headX = snake[0].x + direction.x;
            let headY = snake[0].y + direction.y;
            if (settings.mode === "wrap") {
                headX = (headX + gridSize) % gridSize;
                headY = (headY + gridSize) % gridSize;
            }
            const head = { x: headX, y: headY };
            const ateFood = food !== null && head.x === food.x && head.y === food.y;
            const body = ateFood ? snake : snake.slice(0, -1);
            const ghost = ghostTimer > 0;

            const hitWall = head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize;
            const hitSelf = !ghost && body.some((segment) => segment.x === head.x && segment.y === head.y);
            const hitRock = !ghost && obstacles.some((rock) => rock.x === head.x && rock.y === head.y);
            if (hitWall || hitSelf || hitRock) {
                die(hitRock ? "Has chocado con un obstáculo" : hitSelf ? "Te has mordido la cola" : "Has chocado con la pared");
                return;
            }

            snake.unshift(head);
            if (!ateFood) snake.pop();
            fromPositions = snake.map((_, index) => previous[Math.min(index, previous.length - 1)]);

            if (ateFood) eatFood(head);
            if (item && head.x === item.x && head.y === item.y) collectItem(head);
            if (ateFood && (food === null || snake.length + obstacles.length >= gridSize * gridSize)) {
                endGame("¡VICTORIA!", "¡Has llenado todo el tablero!");
            }
        }

        function changeDirection(name) {
            const directions = {
                up: { x: 0, y: -1 },
                down: { x: 0, y: 1 },
                left: { x: -1, y: 0 },
                right: { x: 1, y: 0 }
            };
            const requested = directions[name];
            if (!requested) return;
            const last = queue.length ? queue[queue.length - 1] : direction;
            const isOpposite = requested.x + last.x === 0 && requested.y + last.y === 0;
            const isSame = requested.x === last.x && requested.y === last.y;
            if (!isOpposite && !isSame && queue.length < 2) queue.push(requested);
        }

        function startIfIdle() {
            if (running) return;
            if (gameOver) reset();
            begin();
        }

        /* ---------- Bucle principal ---------- */
        function frame(time) {
            window.requestAnimationFrame(frame);
            const delta = Math.min(lastFrame ? time - lastFrame : 16, 100);
            lastFrame = time;

            if (running && !paused) {
                if (comboTimer > 0) comboTimer = Math.max(0, comboTimer - delta);
                if (slowTimer > 0) slowTimer = Math.max(0, slowTimer - delta);
                if (ghostTimer > 0) ghostTimer = Math.max(0, ghostTimer - delta);
                if (item) {
                    item.ttl -= delta;
                    if (item.ttl <= 0) item = null;
                }
                if (settings.mode === "timed") {
                    remaining -= delta;
                    updateTimeLabel();
                    if (remaining <= 0) {
                        remaining = 0;
                        updateTimeLabel();
                        endGame("¡TIEMPO!", `¡Se acabó el tiempo! Has conseguido ${score} puntos.`);
                    }
                }
                accumulator += delta;
                let guard = 0;
                while (running && accumulator >= currentDelay() && guard < 5) {
                    accumulator -= currentDelay();
                    step();
                    guard += 1;
                }
                lastAlpha = Math.min(1, accumulator / currentDelay());
            } else if (!paused) {
                lastAlpha = 1;
            }

            if (shake > 0) shake = Math.max(0, shake - delta);
            particles.forEach((particle) => {
                particle.life -= delta;
                particle.x += particle.vx * delta / 1000;
                particle.y += particle.vy * delta / 1000;
            });
            particles = particles.filter((particle) => particle.life > 0);
            floaters.forEach((floater) => {
                floater.life -= delta;
                floater.y -= 24 * delta / 1000;
            });
            floaters = floaters.filter((floater) => floater.life > 0);

            draw(lastAlpha);
        }

        /* ---------- Eventos ---------- */
        function applySettings() {
            saveJSON(SETTINGS_KEY, settings);
            reset();
        }
        modeControl.select.addEventListener("change", () => { settings.mode = modeControl.select.value; applySettings(); });
        difficultyControl.select.addEventListener("change", () => { settings.difficulty = difficultyControl.select.value; applySettings(); });
        themeControl.select.addEventListener("change", () => { settings.theme = themeControl.select.value; saveJSON(SETTINGS_KEY, settings); });
        obstacleControl.box.addEventListener("change", () => { settings.obstacles = obstacleControl.box.checked; applySettings(); });
        powerControl.box.addEventListener("change", () => { settings.powerups = powerControl.box.checked; applySettings(); });
        soundControl.box.addEventListener("change", () => { settings.sound = soundControl.box.checked; saveJSON(SETTINGS_KEY, settings); });

        startButton.addEventListener("click", () => {
            if (running) togglePause();
            else startIfIdle();
        });
        const resetButton = document.getElementById("snakeReset");
        if (resetButton) resetButton.addEventListener("click", reset);
        document.querySelectorAll("[data-snake-direction]").forEach((button) => {
            button.addEventListener("click", () => {
                changeDirection(button.dataset.snakeDirection);
                if (!running && !gameOver) startIfIdle();
            });
        });

        let swipeStart = null;
        canvas.addEventListener("pointerdown", (event) => { swipeStart = { x: event.clientX, y: event.clientY }; });
        canvas.addEventListener("pointerup", (event) => {
            if (!swipeStart) return;
            const dx = event.clientX - swipeStart.x;
            const dy = event.clientY - swipeStart.y;
            swipeStart = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            changeDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
            if (!running && !gameOver) startIfIdle();
        });

        document.addEventListener("keydown", (event) => {
            if (typeof game !== "undefined" && game !== "snake") return;
            const target = event.target;
            if (target && target.closest && target.closest("select, input, textarea")) return;

            if (event.key === "p" || event.key === "P" || (event.code === "Space" && !(target && target.tagName === "BUTTON"))) {
                event.preventDefault();
                if (running) togglePause();
                else startIfIdle();
                return;
            }

            const keyDirections = {
                ArrowUp: "up", w: "up", W: "up",
                ArrowDown: "down", s: "down", S: "down",
                ArrowLeft: "left", a: "left", A: "left",
                ArrowRight: "right", d: "right", D: "right"
            };
            const requested = keyDirections[event.key];
            if (requested) {
                event.preventDefault();
                if (paused) return;
                changeDirection(requested);
                if (!running && !gameOver) startIfIdle();
            }
        });

        document.addEventListener("visibilitychange", () => {
            if (document.hidden && running && !paused) togglePause();
        });

        reset();
        window.requestAnimationFrame(frame);
    }

    setupSnake();
})();