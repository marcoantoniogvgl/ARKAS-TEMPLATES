"use strict";

(() => {
    const canvas = document.getElementById("mazeCanvas");
    const status = document.getElementById("mazeStatus");
    const pelletsLabel = document.getElementById("mazePellets");
    const livesLabel = document.getElementById("mazeLives");
    const powerLabel = document.getElementById("mazePower");
    const restartButton = document.getElementById("mazeRestart");
    if (!canvas || !status || !pelletsLabel || !livesLabel || !restartButton) return;
    const context = canvas.getContext("2d");
    if (!context) {
        status.textContent = "Este navegador no permite dibujar el laberinto.";
        return;
    }

    const columns = 19;
    const rows = 15;
    const tile = 32;
    const heldKeys = new Set();
    const sentryColors = ["#ff758e", "#6be3d3", "#a893ff"];
    let maze;
    let pellets;
    let player;
    let sentries;
    let powerPellets;
    let lives;
    let state;
    let playerTimer = 0;
    let sentryTimer = 0;
    let frightenedTime = 0;
    let lastTime = 0;

    function keyOf(x, y) { return `${x},${y}`; }

    function createMaze() {
        const grid = Array.from({ length: rows }, () => Array(columns).fill(1));
        const stack = [{ x: 1, y: 1 }];
        grid[1][1] = 0;
        while (stack.length) {
            const current = stack[stack.length - 1];
            const options = [
                { x: current.x + 2, y: current.y },
                { x: current.x - 2, y: current.y },
                { x: current.x, y: current.y + 2 },
                { x: current.x, y: current.y - 2 }
            ].filter((next) => next.x > 0 && next.x < columns - 1 && next.y > 0 && next.y < rows - 1 && grid[next.y][next.x] === 1);
            if (!options.length) {
                stack.pop();
                continue;
            }
            const next = options[Math.floor(Math.random() * options.length)];
            grid[(current.y + next.y) / 2][(current.x + next.x) / 2] = 0;
            grid[next.y][next.x] = 0;
            stack.push(next);
        }
        return grid;
    }

    function openCells() {
        const cells = [];
        for (let y = 1; y < rows - 1; y += 1) {
            for (let x = 1; x < columns - 1; x += 1) {
                if (!maze[y][x]) cells.push({ x, y });
            }
        }
        return cells;
    }

    function distanceMap(start) {
        const distances = new Map([[keyOf(start.x, start.y), 0]]);
        const queue = [start];
        for (let index = 0; index < queue.length; index += 1) {
            const current = queue[index];
            const distance = distances.get(keyOf(current.x, current.y));
            [
                { x: current.x + 1, y: current.y },
                { x: current.x - 1, y: current.y },
                { x: current.x, y: current.y + 1 },
                { x: current.x, y: current.y - 1 }
            ].forEach((next) => {
                const key = keyOf(next.x, next.y);
                if (maze[next.y] && maze[next.y][next.x] === 0 && !distances.has(key)) {
                    distances.set(key, distance + 1);
                    queue.push(next);
                }
            });
        }
        return distances;
    }

    function createSentries() {
        const fromStart = distanceMap({ x: 1, y: 1 });
        const available = openCells()
            .filter((cell) => fromStart.get(keyOf(cell.x, cell.y)) >= 8)
            .sort((a, b) => fromStart.get(keyOf(b.x, b.y)) - fromStart.get(keyOf(a.x, a.y)));
        const starts = [];
        available.forEach((cell) => {
            if (starts.length === 3) return;
            if (starts.every((item) => {
                const fromSentry = distanceMap(item);
                return (fromSentry.get(keyOf(cell.x, cell.y)) || 0) > 5;
            })) starts.push(cell);
        });
        if (starts.length < 3) {
            openCells().forEach((cell) => {
                if (starts.length < 3 && (cell.x !== 1 || cell.y !== 1)
                    && !starts.some((item) => item.x === cell.x && item.y === cell.y)) starts.push(cell);
            });
        }
        return starts.map((cell, index) => ({ ...cell, color: sentryColors[index], index, mood: Math.random() * Math.PI * 2 }));
    }

    function createPowerPellets(sentryKeys) {
        const distances = distanceMap(player);
        const candidates = openCells()
            .filter((cell) => distances.get(keyOf(cell.x, cell.y)) >= 7 && !sentryKeys.has(keyOf(cell.x, cell.y)))
            .sort((a, b) => distances.get(keyOf(b.x, b.y)) - distances.get(keyOf(a.x, a.y)));
        const selected = [];
        candidates.forEach((cell) => {
            if (selected.length >= 4) return;
            const fromCell = distanceMap(cell);
            if (selected.every((item) => (fromCell.get(keyOf(item.x, item.y)) || 0) >= 6)) selected.push(cell);
        });
        return new Set(selected.map((cell) => keyOf(cell.x, cell.y)));
    }

    function reset() {
        maze = createMaze();
        for (let opening = 0; opening < 16; opening += 1) {
            const x = 1 + Math.floor(Math.random() * (columns - 2));
            const y = 1 + Math.floor(Math.random() * (rows - 2));
            if (maze[y][x]) {
                const horizontal = maze[y][x - 1] === 0 && maze[y][x + 1] === 0;
                const vertical = maze[y - 1][x] === 0 && maze[y + 1][x] === 0;
                if (horizontal || vertical) maze[y][x] = 0;
            }
        }
        const cells = openCells();
        player = { x: 1, y: 1 };
        sentries = createSentries();
        const sentryKeys = new Set(sentries.map((sentry) => keyOf(sentry.x, sentry.y)));
        pellets = new Set(cells.filter((cell) => (cell.x !== 1 || cell.y !== 1) && !sentryKeys.has(keyOf(cell.x, cell.y))).map((cell) => keyOf(cell.x, cell.y)));
        powerPellets = createPowerPellets(sentryKeys);
        lives = 3;
        state = "playing";
        playerTimer = 0;
        sentryTimer = 0;
        frightenedTime = 0;
        status.textContent = "Recoge todos los núcleos y evita a los centinelas.";
        updateHud();
        canvas.focus();
    }

    function updateHud() {
        pelletsLabel.textContent = String(pellets.size);
        livesLabel.textContent = String(lives);
        if (powerLabel) powerLabel.textContent = frightenedTime > 0 ? `${Math.ceil(frightenedTime)} s` : "—";
    }

    function findPathStep(start, goal, flee = false, distancesFromGoal = null) {
        if (flee) {
            const options = [
                { x: start.x + 1, y: start.y },
                { x: start.x - 1, y: start.y },
                { x: start.x, y: start.y + 1 },
                { x: start.x, y: start.y - 1 }
            ].filter((next) => maze[next.y] && maze[next.y][next.x] === 0);
            if (options.length) {
                options.sort((a, b) => (distancesFromGoal.get(keyOf(b.x, b.y)) || 0) - (distancesFromGoal.get(keyOf(a.x, a.y)) || 0));
                const bestDistance = distancesFromGoal.get(keyOf(options[0].x, options[0].y)) || 0;
                const safest = options.filter((next) => (distancesFromGoal.get(keyOf(next.x, next.y)) || 0) === bestDistance);
                return safest[Math.floor(Math.random() * safest.length)];
            }
        }
        const queue = [start];
        const previous = new Map([[keyOf(start.x, start.y), null]]);
        while (queue.length) {
            const current = queue.shift();
            if (current.x === goal.x && current.y === goal.y) break;
            [
                { x: current.x + 1, y: current.y },
                { x: current.x - 1, y: current.y },
                { x: current.x, y: current.y + 1 },
                { x: current.x, y: current.y - 1 }
            ].forEach((next) => {
                const key = keyOf(next.x, next.y);
                if (maze[next.y] && maze[next.y][next.x] === 0 && !previous.has(key)) {
                    previous.set(key, keyOf(current.x, current.y));
                    queue.push(next);
                }
            });
        }
        let currentKey = keyOf(goal.x, goal.y);
        if (!previous.has(currentKey)) return start;
        let parent = previous.get(currentKey);
        while (parent && parent !== keyOf(start.x, start.y)) {
            currentKey = parent;
            parent = previous.get(currentKey);
        }
        const [x, y] = currentKey.split(",").map(Number);
        return { x, y };
    }

    function checkCapture() {
        if (state !== "playing") return;
        const captured = sentries.filter((sentry) => sentry.x === player.x && sentry.y === player.y);
        if (!captured.length) return;
        if (frightenedTime > 0) {
            const replacements = createSentries();
            captured.forEach((sentry, index) => Object.assign(sentry, replacements[index]));
            status.textContent = "¡Centinela neutralizado! Aprovecha el pulso para seguir avanzando.";
            return;
        }
        lives -= 1;
        player = { x: 1, y: 1 };
        sentries = createSentries();
        status.textContent = lives ? `Un centinela te alcanzó. Quedan ${lives} vidas.` : "Fin de la partida. Pulsa «Nuevo laberinto» para volver a intentarlo.";
        if (!lives) state = "over";
        updateHud();
    }

    function collectPellet() {
        pellets.delete(keyOf(player.x, player.y));
        if (powerPellets.delete(keyOf(player.x, player.y))) {
            frightenedTime = 7;
            status.textContent = "¡Pulso de energía! Los centinelas huyen durante unos segundos.";
        }
        if (!pellets.size) {
            state = "won";
            status.textContent = "¡Laberinto despejado! Has recogido todos los núcleos.";
        }
        updateHud();
    }

    function update(delta) {
        if (state !== "playing") return;
        frightenedTime = Math.max(0, frightenedTime - delta);
        if (powerLabel) powerLabel.textContent = frightenedTime > 0 ? `${Math.ceil(frightenedTime)} s` : "—";
        playerTimer += delta;
        sentryTimer += delta;
        if (playerTimer >= 0.13) {
            playerTimer = 0;
            const dx = Number(heldKeys.has("arrowright") || heldKeys.has("d")) - Number(heldKeys.has("arrowleft") || heldKeys.has("a"));
            const dy = Number(heldKeys.has("arrowdown") || heldKeys.has("s")) - Number(heldKeys.has("arrowup") || heldKeys.has("w"));
            if (dx || dy) {
                const nextX = player.x + dx;
                const nextY = player.y + dy;
                if (maze[nextY] && maze[nextY][nextX] === 0) player = { x: nextX, y: nextY };
                collectPellet();
                checkCapture();
            }
        }
        const sentryInterval = frightenedTime > 0 ? 0.68 : 0.55;
        if (sentryTimer >= sentryInterval) {
            sentryTimer = 0;
            const distancesFromPlayer = distanceMap(player);
            sentries.forEach((sentry) => {
                const next = findPathStep(sentry, player, frightenedTime > 0, distancesFromPlayer);
                sentry.x = next.x;
                sentry.y = next.y;
                sentry.mood += 0.5;
            });
            checkCapture();
        }
    }

    function drawDrone(x, y, now) {
        const centerX = (x + 0.5) * tile;
        const centerY = (y + 0.5) * tile;
        const pulse = Math.sin(now * 0.008) * 1.5;
        context.save();
        context.translate(centerX, centerY);
        context.rotate(Math.PI / 4);
        context.fillStyle = "#ffca72";
        context.shadowColor = "#ff9f54";
        context.shadowBlur = 16;
        context.fillRect(-8 - pulse, -8 - pulse, 16 + pulse * 2, 16 + pulse * 2);
        context.shadowBlur = 0;
        context.fillStyle = "#36264a";
        context.fillRect(-4, -4, 8, 8);
        context.restore();
        context.fillStyle = "#fff1bd";
        context.beginPath();
        context.arc(centerX, centerY, 2.5, 0, Math.PI * 2);
        context.fill();
    }

    function drawSentry(sentry, now) {
        const x = (sentry.x + 0.5) * tile;
        const y = (sentry.y + 0.5) * tile;
        const bob = Math.sin(now * 0.006 + sentry.mood) * 2;
        context.save();
        context.translate(x, y + bob);
        context.rotate(Math.PI / 8 + Math.sin(now * 0.002 + sentry.mood) * 0.1);
        const color = frightenedTime > 0 ? "#72bcff" : sentry.color;
        context.fillStyle = color;
        context.shadowColor = color;
        context.shadowBlur = 14;
        context.beginPath();
        context.moveTo(0, -13);
        context.lineTo(12, -6);
        context.lineTo(9, 8);
        context.lineTo(0, 13);
        context.lineTo(-9, 8);
        context.lineTo(-12, -6);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;
        context.fillStyle = frightenedTime > 0 ? "#18365c" : "#211b38";
        context.fillRect(-6, -3, 12, 6);
        context.fillStyle = "#fff4d2";
        context.fillRect(-4, -1, 3, 2);
        context.fillRect(2, -1, 3, 2);
        context.restore();
    }

    function render(now) {
        context.fillStyle = "#101028";
        context.fillRect(0, 0, canvas.width, canvas.height);
        for (let y = 0; y < rows; y += 1) {
            for (let x = 0; x < columns; x += 1) {
                const px = x * tile;
                const py = y * tile;
                if (maze[y][x]) {
                    context.fillStyle = "#292653";
                    context.fillRect(px + 2, py + 2, tile - 4, tile - 4);
                    context.strokeStyle = "#6b60a9";
                    context.lineWidth = 2;
                    context.strokeRect(px + 5, py + 5, tile - 10, tile - 10);
                } else {
                    context.fillStyle = "#171735";
                    context.fillRect(px, py, tile, tile);
                    if (pellets.has(keyOf(x, y))) {
                        context.fillStyle = "#e9c2ff";
                        context.shadowColor = "#c879ff";
                        context.shadowBlur = 7;
                        context.beginPath();
                        context.arc(px + tile / 2, py + tile / 2, 3.2, 0, Math.PI * 2);
                        context.fill();
                        context.shadowBlur = 0;
                    }
                    if (powerPellets.has(keyOf(x, y))) {
                        const pulse = 7 + Math.sin(now * 0.008 + x + y) * 1.2;
                        context.fillStyle = "#ffe27a";
                        context.shadowColor = "#ffb84d";
                        context.shadowBlur = 16;
                        context.beginPath();
                        context.arc(px + tile / 2, py + tile / 2, pulse, 0, Math.PI * 2);
                        context.fill();
                        context.shadowBlur = 0;
                        context.strokeStyle = "#fff4b8";
                        context.lineWidth = 2;
                        context.stroke();
                    }
                }
            }
        }
        sentries.forEach((sentry) => drawSentry(sentry, now));
        drawDrone(player.x, player.y, now);
        if (state === "won" || state === "over") {
            context.fillStyle = "rgba(10,9,24,.76)";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.textAlign = "center";
            context.fillStyle = state === "won" ? "#ffe39b" : "#ff9ba7";
            context.font = "900 36px system-ui, sans-serif";
            context.fillText(state === "won" ? "LABERINTO DESPEJADO" : "PARTIDA TERMINADA", canvas.width / 2, canvas.height / 2);
        }
    }

    function onKeyDown(event) {
        if (document.activeElement !== canvas) return;
        const key = event.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) event.preventDefault();
        heldKeys.add(key);
    }

    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("keyup", (event) => heldKeys.delete(event.key.toLowerCase()));
    window.addEventListener("keyup", (event) => heldKeys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => heldKeys.clear());
    document.querySelectorAll("[data-maze-key]").forEach((button) => {
        const key = button.dataset.mazeKey.toLowerCase();
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            heldKeys.add(key);
        });
        ["pointerup", "pointerleave", "pointercancel"].forEach((type) => {
            button.addEventListener(type, () => heldKeys.delete(key));
        });
    });
    restartButton.addEventListener("click", reset);

    function frame(time) {
        const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
        lastTime = time;
        update(delta);
        render(time);
        window.requestAnimationFrame(frame);
    }
    reset();
    window.requestAnimationFrame(frame);
})();
