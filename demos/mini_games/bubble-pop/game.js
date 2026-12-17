"use strict";

(() => {
    const canvas = document.getElementById("bubbleCanvas");
    const status = document.getElementById("bubbleStatus");
    const scoreLabel = document.getElementById("bubbleScore");
    const levelLabel = document.getElementById("bubbleLevel");
    const fireButton = document.getElementById("bubbleFire");
    const restartButton = document.getElementById("bubbleRestart");
    if (!canvas || !status || !scoreLabel || !levelLabel || !fireButton || !restartButton) return;
    const context = canvas.getContext("2d");
    if (!context) {
        status.textContent = "Este navegador no permite dibujar las burbujas.";
        return;
    }

    const colors = ["#ff758e", "#69dcff", "#ffd36f", "#9bef8a", "#c89aff"];
    const levelDesigns = [
        { id: "sweep", name: "Oleaje cromático" },
        { id: "diamond", name: "Diamante" },
        { id: "split", name: "Islas gemelas" },
        { id: "spiral", name: "Circuito espiral" },
        { id: "orbit", name: "Anillos orbitales" },
        { id: "fortress", name: "Fortaleza" }
    ];
    const rows = 10;
    const columns = 15;
    const radius = 19;
    const heldKeys = new Set();
    let grid;
    let shot;
    let currentColor;
    let nextColor;
    let angle;
    let score;
    let level;
    let levelDesign;
    let state;
    let shotsSinceDrop;
    let circuitDropOffset = 0;
    let effects = [];
    let lastTime = 0;

    function bubblePosition(row, column) {
        const spacing = radius * 2.12;
        const rowOffset = row % 2 ? spacing / 2 : 0;
        const boardWidth = (columns - 1) * spacing + radius * 2 + spacing / 2;
        const left = (canvas.width - boardWidth) / 2 + radius + rowOffset;
        return { x: left + column * spacing, y: 38 + row * radius * 1.88 + circuitDropOffset };
    }

    function randomColor() {
        const available = grid ? grid.flat().filter(Boolean) : [];
        const palette = available.length ? [...new Set(available)] : colors;
        return palette[Math.floor(Math.random() * palette.length)];
    }

    function fillGrid() {
        levelDesign = levelDesigns[(level - 1) % levelDesigns.length];
        const rowCount = Math.min(5 + Math.floor((level - 1) / 2), 8);
        const paletteSize = Math.min(3 + Math.floor((level - 1) / 3), colors.length);
        const palette = colors.slice(0, paletteSize);
        const colorAt = (row, column, angle) => {
            const section = levelDesign.id === "spiral"
                ? Math.floor(((angle + Math.PI) / (Math.PI * 2)) * paletteSize)
                : Math.floor((column + Math.floor(row / 2) * 2 + level - 1) / 3);
            return palette[section % paletteSize];
        };
        return Array.from({ length: rows }, (_, row) =>
            Array.from({ length: columns }, (_, column) => {
                if (row >= rowCount) return null;
                const x = (column - (columns - 1) / 2) / ((columns - 1) / 2);
                const y = row / Math.max(1, rowCount - 1);
                const angle = Math.atan2((y - 0.53) * 1.55, x);
                const radialDistance = Math.hypot(x * 0.82, (y - 0.53) * 1.55);
                let occupied = true;
                if (levelDesign.id === "diamond") {
                    occupied = Math.abs(x) * 0.92 + Math.abs(y - 0.43) * 1.35 < 1.08;
                } else if (levelDesign.id === "split") {
                    occupied = Math.abs(x) > 0.2 || row < 2;
                } else if (levelDesign.id === "spiral") {
                    const spiralRadius = 0.12 + ((angle + Math.PI) / (Math.PI * 2)) * 0.78;
                    occupied = Math.abs(radialDistance - spiralRadius) < 0.155
                        || (row === 0 && column >= 5 && column <= 9);
                } else if (levelDesign.id === "orbit") {
                    occupied = Math.abs(radialDistance - 0.63) < 0.25
                        || (Math.abs(x) < 0.23 && y < 0.31);
                } else if (levelDesign.id === "fortress") {
                    occupied = row < 2 || column < 2 || column >= columns - 2 || row < rowCount - 2;
                    if (row >= rowCount - 2 && column % 4 === (level % 4)) occupied = false;
                } else if ((row + level) % 3 === 0 && (column + level) % 11 === 0) {
                    occupied = false;
                }
                return occupied ? colorAt(row, column, angle) : null;
            })
        );
    }

    function reset() {
        level = 1;
        grid = fillGrid();
        shot = null;
        currentColor = randomColor();
        nextColor = randomColor();
        angle = -Math.PI / 2;
        score = 0;
        state = "playing";
        shotsSinceDrop = 0;
        circuitDropOffset = 0;
        effects = [];
        status.textContent = `Nivel 1 · ${levelDesign.name}. Apunta a grupos del color de la burbuja.`;
        updateHud();
        canvas.focus();
    }

    function updateHud() {
        scoreLabel.textContent = String(score);
        levelLabel.textContent = String(level);
    }

    function neighbors(row, column) {
        const diagonal = row % 2
            ? [[-1, 0], [-1, 1], [1, 0], [1, 1]]
            : [[-1, -1], [-1, 0], [1, -1], [1, 0]];
        return [[row, column - 1], [row, column + 1], ...diagonal]
            .filter(([nextRow, nextColumn]) => nextRow >= 0 && nextRow < rows && nextColumn >= 0 && nextColumn < columns);
    }

    function sameColorGroup(startRow, startColumn, color) {
        const queue = [[startRow, startColumn]];
        const visited = new Set([`${startRow},${startColumn}`]);
        const group = [];
        while (queue.length) {
            const [row, column] = queue.pop();
            if (grid[row][column] !== color) continue;
            group.push([row, column]);
            neighbors(row, column).forEach(([nextRow, nextColumn]) => {
                const key = `${nextRow},${nextColumn}`;
                if (!visited.has(key) && grid[nextRow][nextColumn] === color) {
                    visited.add(key);
                    queue.push([nextRow, nextColumn]);
                }
            });
        }
        return group;
    }

    function removeFloatingBubbles() {
        const connected = new Set();
        const queue = [];
        grid[0].forEach((bubble, column) => {
            if (bubble) {
                queue.push([0, column]);
                connected.add(`0,${column}`);
            }
        });
        while (queue.length) {
            const [row, column] = queue.pop();
            neighbors(row, column).forEach(([nextRow, nextColumn]) => {
                const key = `${nextRow},${nextColumn}`;
                if (grid[nextRow][nextColumn] && !connected.has(key)) {
                    connected.add(key);
                    queue.push([nextRow, nextColumn]);
                }
            });
        }
        let removed = 0;
        grid.forEach((line, row) => line.forEach((bubble, column) => {
            if (bubble && !connected.has(`${row},${column}`)) {
                addBurst(bubblePosition(row, column), bubble);
                grid[row][column] = null;
                removed += 1;
            }
        }));
        return removed;
    }

    function addBurst(position, color) {
        for (let index = 0; index < 7; index += 1) {
            const rotation = Math.random() * Math.PI * 2;
            const speed = 25 + Math.random() * 100;
            effects.push({
                x: position.x,
                y: position.y,
                vx: Math.cos(rotation) * speed,
                vy: Math.sin(rotation) * speed,
                life: 0.55,
                color
            });
        }
    }

    function finishBoard() {
        if (grid.every((line) => line.every((bubble) => !bubble))) {
            state = "level-clear";
            status.textContent = `¡Nivel ${level} despejado! Pulsa para preparar el siguiente.`;
        }
    }

    function findAttachmentTarget(position, anchor = null) {
        const candidates = new Map();
        const addEmptyNeighbors = (row, column) => {
            neighbors(row, column).forEach(([nextRow, nextColumn]) => {
                if (!grid[nextRow][nextColumn]) candidates.set(nextRow + "," + nextColumn, { row: nextRow, column: nextColumn });
            });
        };

        if (anchor) {
            addEmptyNeighbors(anchor.row, anchor.column);
        } else {
            grid[0].forEach((bubble, column) => {
                if (bubble) addEmptyNeighbors(0, column);
                else candidates.set("0," + column, { row: 0, column });
            });
        }

        let nearest = null;
        let nearestDistance = Infinity;
        candidates.forEach((candidate) => {
            const center = bubblePosition(candidate.row, candidate.column);
            const distance = Math.hypot(center.x - position.x, center.y - position.y);
            if (distance < nearestDistance) {
                nearest = candidate;
                nearestDistance = distance;
            }
        });
        return nearest;
    }

    function attachShot(anchor = null) {
        if (!shot || state !== "playing") return;
        const target = findAttachmentTarget(shot, anchor);
        if (!target) {
            state = "over";
            status.textContent = "No hay espacio para colocar la burbuja.";
            shot = null;
            return;
        }
        shot.settling = {
            row: target.row,
            column: target.column,
            fromX: shot.x,
            fromY: shot.y,
            elapsed: 0,
            duration: 0.12
        };
        shot.vx = 0;
        shot.vy = 0;
    }

    function dropBubble(row, column) {
        if (!shot || state !== "playing" || grid[row][column]) return;
        const bubbleColor = shot.color;
        grid[row][column] = bubbleColor;
        const group = sameColorGroup(row, column, bubbleColor);
        if (group.length >= 3) {
            group.forEach(([row, column]) => {
                addBurst(bubblePosition(row, column), grid[row][column]);
                grid[row][column] = null;
            });
            const floating = removeFloatingBubbles();
            score += group.length * 10 + floating * 15;
            shotsSinceDrop = 0;
            status.textContent = floating ? `¡Grupo eliminado y ${floating} burbujas desprendidas!` : "¡Buen disparo! Has eliminado el grupo.";
            finishBoard();
        } else {
            shotsSinceDrop += 1;
            status.textContent = "Necesitas unir al menos tres burbujas del mismo color.";
            const dropEvery = levelDesign.id === "spiral" ? 5 : 7;
            if (shotsSinceDrop >= dropEvery) {
                const overflow = grid[rows - 1].some(Boolean);
                if (overflow) {
                    state = "over";
                    status.textContent = `Las burbujas alcanzaron el lanzador. Puntuación: ${score}.`;
                } else {
                    grid.pop();
                    const topRow = Array.from({ length: columns }, (_, column) => {
                        if (levelDesign.id === "spiral") {
                            const x = (column - (columns - 1) / 2) / ((columns - 1) / 2);
                            const spiral = Math.sin((column + level + shotsSinceDrop) * 0.82);
                            return Math.abs(x - spiral * 0.48) < 0.88 ? randomColor() : null;
                        }
                        return randomColor();
                    });
                    grid.unshift(topRow);
                    if (levelDesign.id === "spiral") circuitDropOffset = -radius * 1.88;
                    shotsSinceDrop = 0;
                    if (grid[rows - 1].some(Boolean)) state = "over";
                    status.textContent = state === "over" ? `Las burbujas alcanzaron el lanzador. Puntuación: ${score}.` : "La presión aumenta: ha bajado una nueva fila.";
                }
            }
        }
        shot = null;
        currentColor = nextColor;
        if (!grid.flat().includes(currentColor)) currentColor = randomColor();
        nextColor = randomColor();
        updateHud();
    }

    function fire() {
        if (state === "level-clear") {
            level += 1;
            grid = fillGrid();
            currentColor = randomColor();
            nextColor = randomColor();
            state = "playing";
            shotsSinceDrop = 0;
            circuitDropOffset = 0;
            status.textContent = `Nivel ${level} · ${levelDesign.name}. ¡Nuevo circuito!`;
            updateHud();
            return;
        }
        if (state !== "playing" || shot) return;
        const origin = { x: canvas.width / 2, y: canvas.height - 44 };
        shot = {
            x: origin.x,
            y: origin.y,
            vx: Math.cos(angle) * 470,
            vy: Math.sin(angle) * 470,
            color: currentColor
        };
    }

    function update(delta) {
        if (state === "playing") {
            const turn = Number(heldKeys.has("arrowright")) - Number(heldKeys.has("arrowleft"));
            angle = Math.max(-Math.PI + 0.22, Math.min(-0.22, angle + turn * delta * 1.6));
            if (heldKeys.has("space")) fire();
            if (shot && shot.settling) {
                const settle = shot.settling;
                settle.elapsed += delta;
                const progress = Math.min(1, settle.elapsed / settle.duration);
                const eased = progress * progress * (3 - 2 * progress);
                const target = bubblePosition(settle.row, settle.column);
                shot.x = settle.fromX + (target.x - settle.fromX) * eased;
                shot.y = settle.fromY + (target.y - settle.fromY) * eased;
                if (progress >= 1) dropBubble(settle.row, settle.column);
            } else if (shot) {
                shot.x += shot.vx * delta;
                shot.y += shot.vy * delta;
                if (shot.x <= radius || shot.x >= canvas.width - radius) {
                    shot.vx *= -1;
                    shot.x = Math.max(radius, Math.min(canvas.width - radius, shot.x));
                }
                let collision = null;
                let nearestCollisionDistance = radius * 2;
                grid.forEach((line, row) => line.forEach((bubble, column) => {
                    if (!bubble) return;
                    const position = bubblePosition(row, column);
                    const distance = Math.hypot(position.x - shot.x, position.y - shot.y);
                    if (distance <= nearestCollisionDistance) {
                        collision = { row, column };
                        nearestCollisionDistance = distance;
                    }
                }));
                if (collision) attachShot(collision);
                else if (shot.y < 38 + radius) attachShot();
            }
        }
        effects.forEach((effect) => {
            effect.life -= delta;
            effect.x += effect.vx * delta;
            effect.y += effect.vy * delta;
            effect.vy += 90 * delta;
        });
        effects = effects.filter((effect) => effect.life > 0);
        circuitDropOffset = Math.min(0, circuitDropOffset + delta * radius * 7);
    }

    function drawBubble(position, color, size = radius) {
        const gradient = context.createRadialGradient(position.x - size * 0.35, position.y - size * 0.4, 2, position.x, position.y, size);
        gradient.addColorStop(0, "#ffffffd8");
        gradient.addColorStop(0.18, color);
        gradient.addColorStop(1, "#140f22");
        context.fillStyle = gradient;
        context.shadowColor = color;
        context.shadowBlur = 9;
        context.beginPath();
        context.arc(position.x, position.y, size, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
        context.fillStyle = "#ffffff99";
        context.beginPath();
        context.ellipse(position.x - size * 0.35, position.y - size * 0.4, size * 0.2, size * 0.11, -0.6, 0, Math.PI * 2);
        context.fill();
    }

    function render(time) {
        const background = context.createLinearGradient(0, 0, 0, canvas.height);
        background.addColorStop(0, "#21163d");
        background.addColorStop(1, "#110f25");
        context.fillStyle = background;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.strokeStyle = "#ab82db36";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(20, canvas.height - 92);
        context.lineTo(canvas.width - 20, canvas.height - 92);
        context.stroke();
        grid.forEach((line, row) => line.forEach((bubble, column) => {
            if (bubble) drawBubble(bubblePosition(row, column), bubble);
        }));
        if (shot) drawBubble(shot, shot.color, radius);
        effects.forEach((effect) => {
            context.globalAlpha = Math.max(0, effect.life / 0.55);
            context.fillStyle = effect.color;
            context.beginPath();
            context.arc(effect.x, effect.y, 3, 0, Math.PI * 2);
            context.fill();
        });
        context.globalAlpha = 1;
        if (levelDesign.id === "spiral") drawSpiralCircuit(time);
        drawLauncher();
        if (state === "over" || state === "level-clear") {
            context.fillStyle = "rgba(14,10,26,.76)";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.textAlign = "center";
            context.fillStyle = state === "level-clear" ? "#ffe39b" : "#ff9ba7";
            context.font = "900 38px system-ui, sans-serif";
            context.fillText(state === "level-clear" ? "NIVEL DESPEJADO" : "PARTIDA TERMINADA", canvas.width / 2, canvas.height / 2);
            if (state === "level-clear") {
                context.fillStyle = "#fff";
                context.font = "600 19px system-ui, sans-serif";
                context.fillText("Pulsa Disparar para continuar", canvas.width / 2, canvas.height / 2 + 38);
            }
        }
    }

    function drawLauncher() {
        const origin = { x: canvas.width / 2, y: canvas.height - 44 };
        const base = context.createRadialGradient(origin.x, origin.y + 23, 5, origin.x, origin.y + 23, 50);
        base.addColorStop(0, "#ffe8ff");
        base.addColorStop(0.35, "#d8a8ff");
        base.addColorStop(0.72, "#744a9d");
        base.addColorStop(1, "#281b42");
        context.save();
        context.translate(origin.x, origin.y);
        context.rotate(angle + Math.PI / 2);
        context.shadowColor = "#e7a5ff";
        context.shadowBlur = 20;
        context.fillStyle = "#34234d";
        context.beginPath();
        context.moveTo(-22, -9);
        context.lineTo(-20, -54);
        context.quadraticCurveTo(-18, -70, 0, -76);
        context.quadraticCurveTo(18, -70, 20, -54);
        context.lineTo(22, -9);
        context.closePath();
        context.fill();
        context.fillStyle = "#573a78";
        context.beginPath();
        context.moveTo(-22, -28);
        context.lineTo(-32, -14);
        context.lineTo(-22, -8);
        context.lineTo(-14, -28);
        context.closePath();
        context.fill();
        context.beginPath();
        context.moveTo(22, -28);
        context.lineTo(32, -14);
        context.lineTo(22, -8);
        context.lineTo(14, -28);
        context.closePath();
        context.fill();
        const barrel = context.createLinearGradient(-18, 0, 18, 0);
        barrel.addColorStop(0, "#56406f");
        barrel.addColorStop(0.24, "#f5d6ff");
        barrel.addColorStop(0.5, "#a971d4");
        barrel.addColorStop(0.78, "#f3d0ff");
        barrel.addColorStop(1, "#49345f");
        context.fillStyle = barrel;
        context.fillRect(-17, -63, 34, 45);
        context.fillStyle = "#44285b";
        context.fillRect(-21, -28, 42, 8);
        context.fillStyle = "#ffe9ff";
        context.fillRect(-15, -25, 30, 2);
        context.fillStyle = "#261a36";
        context.beginPath();
        context.ellipse(0, -63, 17, 7, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "#ffe0ff";
        context.lineWidth = 3;
        context.beginPath();
        context.ellipse(0, -63, 17, 7, 0, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = "#f4d0ff";
        context.fillRect(-10, -48, 4, 12);
        context.fillRect(6, -48, 4, 12);
        context.restore();

        context.shadowColor = "#e5a2ff";
        context.shadowBlur = 18;
        context.fillStyle = base;
        context.beginPath();
        context.ellipse(origin.x, origin.y + 17, 58, 25, 0, Math.PI, 0);
        context.lineTo(origin.x + 46, origin.y + 25);
        context.quadraticCurveTo(origin.x, origin.y + 47, origin.x - 46, origin.y + 25);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;
        context.strokeStyle = "#ffe3ff";
        context.lineWidth = 2;
        context.beginPath();
        context.ellipse(origin.x, origin.y + 16, 53, 16, 0, Math.PI, 0);
        context.stroke();
        [-1, 1].forEach((side) => {
            context.fillStyle = "#fff4ff";
            context.beginPath();
            context.arc(origin.x + side * 31, origin.y + 20, 3, 0, Math.PI * 2);
            context.fill();
        });
        drawBubble({ x: origin.x - 42, y: origin.y + 4 }, currentColor, 14);
        drawBubble({ x: origin.x + 42, y: origin.y + 4 }, nextColor, 11);
    }

    function drawSpiralCircuit(time) {
        const origin = { x: canvas.width / 2, y: canvas.height - 72 };
        context.save();
        context.globalAlpha = 0.6;
        context.lineWidth = 2;
        for (let strand = 0; strand < 3; strand += 1) {
            context.beginPath();
            for (let step = 0; step <= 48; step += 1) {
                const progress = step / 48;
                const phase = time * 0.0016 + strand * Math.PI * 2 / 3 + progress * Math.PI * 5;
                const radiusNow = 8 + progress * 56;
                const x = origin.x + Math.cos(phase) * radiusNow;
                const y = origin.y - progress * 116 + Math.sin(phase) * radiusNow * 0.45;
                if (step === 0) context.moveTo(x, y);
                else context.lineTo(x, y);
            }
            context.strokeStyle = colors[strand % colors.length];
            context.stroke();
        }
        for (let bead = 0; bead < 6; bead += 1) {
            const progress = (time * 0.00011 + bead / 6) % 1;
            const phase = time * 0.0016 + progress * Math.PI * 5;
            const radiusNow = 8 + progress * 56;
            const position = {
                x: origin.x + Math.cos(phase) * radiusNow,
                y: origin.y - progress * 116 + Math.sin(phase) * radiusNow * 0.45
            };
            drawBubble(position, colors[bead % colors.length], 5);
        }
        context.restore();
    }

    function keyDown(event) {
        if (document.activeElement !== canvas) return;
        const key = event.key.toLowerCase();
        if (["arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
        if (key === " " && !event.repeat) fire();
        heldKeys.add(key === " " ? "space" : key);
    }

    canvas.addEventListener("keydown", keyDown);
    canvas.addEventListener("keyup", (event) => heldKeys.delete(event.key === " " ? "space" : event.key.toLowerCase()));
    window.addEventListener("keyup", (event) => heldKeys.delete(event.key === " " ? "space" : event.key.toLowerCase()));
    window.addEventListener("blur", () => heldKeys.clear());
    canvas.addEventListener("pointermove", (event) => {
        const bounds = canvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width * canvas.width;
        const y = (event.clientY - bounds.top) / bounds.height * canvas.height;
        const dx = x - canvas.width / 2;
        const dy = y - (canvas.height - 44);
        if (dy < -4) angle = Math.max(-Math.PI + 0.22, Math.min(-0.22, Math.atan2(dy, dx)));
    });
    canvas.addEventListener("click", (event) => {
        canvas.focus();
        const bounds = canvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width * canvas.width;
        const y = (event.clientY - bounds.top) / bounds.height * canvas.height;
        const dx = x - canvas.width / 2;
        const dy = y - (canvas.height - 44);
        if (dy < -4) angle = Math.max(-Math.PI + 0.22, Math.min(-0.22, Math.atan2(dy, dx)));
        fire();
    });
    fireButton.addEventListener("click", () => { canvas.focus(); fire(); });
    restartButton.addEventListener("click", reset);
    document.querySelectorAll("[data-bubble-key]").forEach((button) => {
        const key = button.dataset.bubbleKey.toLowerCase();
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            heldKeys.add(key);
            if (key === "space") fire();
        });
        ["pointerup", "pointerleave", "pointercancel"].forEach((type) => {
            button.addEventListener(type, () => heldKeys.delete(key));
        });
    });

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
