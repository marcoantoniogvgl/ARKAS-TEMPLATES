"use strict";

(() => {
    const canvas = document.getElementById("invadersCanvas");
    const status = document.getElementById("invadersStatus");
    const waveLabel = document.getElementById("invadersWave");
    const scoreLabel = document.getElementById("invadersScore");
    const livesLabel = document.getElementById("invadersLives");
    const fireButton = document.getElementById("invadersFire");
    const restartButton = document.getElementById("invadersRestart");
    if (!canvas || !status || !waveLabel || !scoreLabel || !livesLabel || !fireButton || !restartButton) return;
    const context = canvas.getContext("2d");
    if (!context) {
        status.textContent = "Este navegador no permite dibujar el campo espacial.";
        return;
    }

    const width = canvas.width;
    const height = canvas.height;
    const heldKeys = new Set();
    let player;
    let aliens;
    let bullets;
    let enemyShots;
    let shields;
    let wave;
    let score;
    let lives;
    let direction;
    let fireCooldown;
    let enemyFireCooldown;
    let state;
    let lastTime = 0;
    let stars = [];

    function createAliens() {
        const formation = [];
        for (let row = 0; row < 5; row += 1) {
            for (let column = 0; column < 10; column += 1) {
                formation.push({
                    x: 120 + column * 80,
                    y: 82 + row * 53,
                    row,
                    column,
                    phase: Math.random() * Math.PI * 2,
                    alive: true
                });
            }
        }
        return formation;
    }

    function createShields() {
        return [180, 380, 580, 780].flatMap((baseX) =>
            Array.from({ length: 10 }, (_, index) => ({
                x: baseX + (index % 5) * 13,
                y: 458 + Math.floor(index / 5) * 13,
                health: 2
            }))
        );
    }

    function reset() {
        player = { x: width / 2, y: height - 42 };
        wave = 1;
        score = 0;
        lives = 3;
        aliens = createAliens();
        bullets = [];
        enemyShots = [];
        shields = createShields();
        direction = 1;
        fireCooldown = 0;
        enemyFireCooldown = 1.2;
        state = "playing";
        stars = Array.from({ length: 90 }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 2 + 0.4,
            alpha: Math.random() * 0.7 + 0.2
        }));
        status.textContent = "La formación se acerca. ¡Defiende la base!";
        updateHud();
        canvas.focus();
    }

    function updateHud() {
        waveLabel.textContent = String(wave);
        scoreLabel.textContent = String(score);
        livesLabel.textContent = String(lives);
    }

    function shoot() {
        if (state !== "playing" || fireCooldown > 0) return;
        bullets.push({ x: player.x, y: player.y - 20, speed: 500 });
        fireCooldown = 0.28;
    }

    function loseLife() {
        lives -= 1;
        player.x = width / 2;
        enemyShots = [];
        if (lives <= 0) {
            state = "over";
            status.textContent = `Fin de la partida. Puntuación: ${score}. Pulsa «Nueva partida» para volver a jugar.`;
        } else {
            status.textContent = `Impacto en la nave. Quedan ${lives} vidas.`;
        }
        updateHud();
    }

    function nextWave() {
        wave += 1;
        aliens = createAliens();
        bullets = [];
        enemyShots = [];
        direction = wave % 2 ? 1 : -1;
        enemyFireCooldown = Math.max(0.35, 1.2 - wave * 0.07);
        status.textContent = `Oleada ${wave}: la formación se mueve más rápido.`;
        updateHud();
    }

    function update(delta) {
        if (state !== "playing") return;
        const step = Math.min(delta, 0.05);
        const movement = Number(heldKeys.has("arrowright") || heldKeys.has("d")) -
            Number(heldKeys.has("arrowleft") || heldKeys.has("a"));
        player.x = Math.max(30, Math.min(width - 30, player.x + movement * step * 380));
        if (heldKeys.has("space")) shoot();
        fireCooldown = Math.max(0, fireCooldown - step);
        enemyFireCooldown -= step;

        const living = aliens.filter((alien) => alien.alive);
        const pace = (46 + wave * 9) * step * direction;
        living.forEach((alien) => { alien.x += pace; alien.phase += step * 4; });
        if (living.some((alien) => alien.x < 34 || alien.x > width - 34)) {
            direction *= -1;
            living.forEach((alien) => { alien.y += 15; });
        }
        if (living.some((alien) => alien.y > player.y - 45)) {
            state = "over";
            status.textContent = "La formación alcanzó la base. Pulsa «Nueva partida» para reintentar.";
            return;
        }

        if (enemyFireCooldown <= 0 && living.length) {
            const shooter = living[Math.floor(Math.random() * living.length)];
            enemyShots.push({ x: shooter.x, y: shooter.y + 15, speed: 190 + wave * 12 });
            enemyFireCooldown = Math.max(0.35, 1.35 - wave * 0.08) + Math.random() * 0.8;
        }

        bullets.forEach((bullet) => { bullet.y -= bullet.speed * step; });
        enemyShots.forEach((shot) => { shot.y += shot.speed * step; });
        bullets = bullets.filter((bullet) => bullet.y > 0);
        enemyShots = enemyShots.filter((shot) => shot.y < height);

        bullets.forEach((bullet) => {
            const alien = living.find((item) => item.alive && Math.abs(item.x - bullet.x) < 23 && Math.abs(item.y - bullet.y) < 20);
            if (alien) {
                alien.alive = false;
                bullet.y = -1;
                score += (5 - alien.row) * 10;
                updateHud();
            }
            const shield = shields.find((item) => item.health > 0 && Math.abs(item.x - bullet.x) < 8 && Math.abs(item.y - bullet.y) < 8);
            if (!alien && shield) {
                shield.health -= 1;
                bullet.y = -1;
            }
        });
        enemyShots.forEach((shot) => {
            const shield = shields.find((item) => item.health > 0 && Math.abs(item.x - shot.x) < 8 && Math.abs(item.y - shot.y) < 8);
            if (shield) {
                shield.health -= 1;
                shot.y = height + 1;
            } else if (Math.abs(player.x - shot.x) < 24 && Math.abs(player.y - shot.y) < 18) {
                shot.y = height + 1;
                loseLife();
            }
        });
        bullets = bullets.filter((bullet) => bullet.y > 0);
        enemyShots = enemyShots.filter((shot) => shot.y < height);
        if (aliens.every((alien) => !alien.alive)) nextWave();
    }

    function drawAlien(alien, now) {
        const colors = ["#9bf36a", "#69e7dc", "#e7a5ff", "#ffcb6b", "#ff8b79"];
        const color = colors[alien.row];
        const bounce = Math.sin(now * 0.008 + alien.phase) * 2;
        const x = alien.x;
        const y = alien.y + bounce;
        context.fillStyle = color;
        context.fillRect(x - 15, y - 9, 30, 18);
        context.fillRect(x - 22, y - 3, 7, 9);
        context.fillRect(x + 15, y - 3, 7, 9);
        context.fillRect(x - 11, y + 9, 6, 6);
        context.fillRect(x + 5, y + 9, 6, 6);
        context.fillStyle = "#10202a";
        context.fillRect(x - 9, y - 4, 5, 6);
        context.fillRect(x + 4, y - 4, 5, 6);
        context.fillStyle = "#fff4d1";
        context.fillRect(x - 8, y - 4, 2, 2);
        context.fillRect(x + 5, y - 4, 2, 2);
        context.fillStyle = `${color}66`;
        context.fillRect(x - 24, y + 16, 48, 2);
    }

    function render(now) {
        context.fillStyle = "#07131d";
        context.fillRect(0, 0, width, height);
        stars.forEach((star) => {
            context.globalAlpha = star.alpha * (0.75 + Math.sin(now * 0.001 + star.y) * 0.25);
            context.fillStyle = "#c8f4ff";
            context.fillRect(star.x, star.y, star.size, star.size);
        });
        context.globalAlpha = 1;
        context.strokeStyle = "#4b8c8a55";
        context.setLineDash([6, 9]);
        context.beginPath();
        context.moveTo(20, height - 24);
        context.lineTo(width - 20, height - 24);
        context.stroke();
        context.setLineDash([]);

        aliens.forEach((alien) => { if (alien.alive) drawAlien(alien, now); });
        shields.forEach((shield) => {
            if (!shield.health) return;
            context.fillStyle = shield.health === 2 ? "#50c49c" : "#b5d77b";
            context.fillRect(shield.x, shield.y, 10, 9);
        });
        context.fillStyle = "#84f4d0";
        context.beginPath();
        context.moveTo(player.x, player.y - 20);
        context.lineTo(player.x - 22, player.y + 14);
        context.lineTo(player.x - 13, player.y + 10);
        context.lineTo(player.x - 7, player.y + 18);
        context.lineTo(player.x + 7, player.y + 18);
        context.lineTo(player.x + 13, player.y + 10);
        context.lineTo(player.x + 22, player.y + 14);
        context.closePath();
        context.fill();
        context.fillStyle = "#e8fff5";
        context.fillRect(player.x - 4, player.y - 5, 8, 14);

        bullets.forEach((bullet) => {
            context.fillStyle = "#fff2a1";
            context.shadowColor = "#fff2a1";
            context.shadowBlur = 12;
            context.fillRect(bullet.x - 2, bullet.y - 10, 4, 16);
        });
        context.shadowBlur = 0;
        enemyShots.forEach((shot) => {
            context.fillStyle = "#ff758b";
            context.beginPath();
            context.moveTo(shot.x, shot.y + 8);
            context.lineTo(shot.x - 5, shot.y - 4);
            context.lineTo(shot.x + 5, shot.y - 4);
            context.closePath();
            context.fill();
        });

        if (state === "over") {
            context.fillStyle = "rgba(4,10,16,.72)";
            context.fillRect(0, 0, width, height);
            context.textAlign = "center";
            context.fillStyle = "#ff9ba7";
            context.font = "900 42px system-ui, sans-serif";
            context.fillText("DEFENSA TERMINADA", width / 2, height / 2);
            context.fillStyle = "#d9eff0";
            context.font = "600 21px system-ui, sans-serif";
            context.fillText(`Puntuación ${score} · Oleada ${wave}`, width / 2, height / 2 + 40);
        }
    }

    function keyDown(event) {
        if (document.activeElement !== canvas) return;
        const key = event.key === " " ? "space" : event.key.toLowerCase();
        if (["ArrowLeft", "ArrowRight", " ", "a", "A", "d", "D"].includes(event.key)) event.preventDefault();
        if (key === "space" && !event.repeat) shoot();
        heldKeys.add(key);
    }

    canvas.addEventListener("keydown", keyDown);
    canvas.addEventListener("keyup", (event) => heldKeys.delete(event.key === " " ? "space" : event.key));
    window.addEventListener("keyup", (event) => heldKeys.delete(event.key === " " ? "space" : event.key));
    window.addEventListener("blur", () => heldKeys.clear());
    canvas.addEventListener("click", (event) => {
        canvas.focus();
        const bounds = canvas.getBoundingClientRect();
        player.x = Math.max(30, Math.min(width - 30, (event.clientX - bounds.left) / bounds.width * width));
        shoot();
    });
    fireButton.addEventListener("click", () => { canvas.focus(); shoot(); });
    restartButton.addEventListener("click", reset);
    document.querySelectorAll("[data-invaders-key]").forEach((button) => {
        const key = button.dataset.invadersKey.toLowerCase();
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            heldKeys.add(key);
            if (key === "space") shoot();
        });
        ["pointerup", "pointerleave", "pointercancel"].forEach((type) => {
            button.addEventListener(type, () => heldKeys.delete(key));
        });
    });
    function frame(time) {
        const delta = lastTime ? (time - lastTime) / 1000 : 0;
        lastTime = time;
        update(delta);
        render(time);
        window.requestAnimationFrame(frame);
    }
    reset();
    window.requestAnimationFrame(frame);
})();
