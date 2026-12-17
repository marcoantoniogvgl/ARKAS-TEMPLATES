"use strict";

(() => {
    const canvas = document.getElementById("doomCanvas");
    const status = document.getElementById("doomStatus");
    const ammoLabel = document.getElementById("doomAmmo");
    const targetsLabel = document.getElementById("doomTargets");
    const healthLabel = document.getElementById("doomHealth");
    const levelLabel = document.getElementById("doomLevel");
    const fireButton = document.getElementById("doomFire");
    const nextLevelButton = document.getElementById("doomNextLevel");
    const reloadButton = document.getElementById("doomReload");
    const restartButton = document.getElementById("doomRestart");
    if (!canvas || !status || !ammoLabel || !targetsLabel || !healthLabel || !levelLabel || !fireButton || !nextLevelButton || !reloadButton || !restartButton) return;

    const context = canvas.getContext("2d");
    if (!context) {
        status.textContent = "Este navegador no permite dibujar la arena.";
        return;
    }

    const map = [
        "111111111111",
        "100000000001",
        "101101100101",
        "100001000001",
        "101001011101",
        "100000000001",
        "101110010101",
        "100000000001",
        "100101000101",
        "100000000001",
        "100000000001",
        "111111111111"
    ];
    const fov = Math.PI / 3;
    const levelCount = 10;
    const spawnPoints = [
        [9.5, 1.5], [7.5, 3.5], [3.5, 3.5], [6.5, 5.5],
        [8.5, 5.5], [2.5, 7.5], [9.5, 9.5], [5.5, 9.5],
        [1.5, 9.5], [7.5, 7.5], [5.5, 7.5], [2.5, 5.5]
    ];
    const heldKeys = new Set();
    let player;
    let targets;
    let projectiles;
    let ammo;
    let health;
    let damageCooldown = 0;
    let cameraMotion = 0;
    let level = 1;
    let phase = "playing";
    let lastTime = 0;
    let muzzleFlash = 0;
    let celebration = [];

    function createTargets() {
        const count = Math.min(3 + level, spawnPoints.length);
        const kinds = ["scout", "guard", "brute"];
        return spawnPoints.slice(0, count).map(([x, y], index) => {
            const kind = kinds[(index + level - 1) % kinds.length];
            return {
                x, y, kind,
                color: kind === "scout" ? "#51c9c2" : kind === "brute" ? "#bf6247" : "#c99b52",
                health: kind === "brute" ? 2 : 1,
                hitFlash: 0,
                attackFlash: 0,
                attackCooldown: 2.4 + Math.random() * 1.8,
                phase: Math.random() * Math.PI * 2,
                active: true
            };
        });
    }

    function reset() {
        level = 1;
        phase = "playing";
        celebration = [];
        health = 100;
        damageCooldown = 0;
        projectiles = [];
        cameraMotion = 0;
        nextLevelButton.hidden = true;
        startLevel();
    }

    function startLevel() {
        player = { x: 1.5, y: 1.5, angle: 0 };
        targets = createTargets();
        projectiles = [];
        ammo = 12;
        muzzleFlash = 0;
        phase = "playing";
        nextLevelButton.hidden = true;
        status.textContent = `Nivel ${level}: despeja la arena. Los enemigos acorazados necesitan dos impactos.`;
        updateHud();
        canvas.focus();
    }

    function updateHud() {
        ammoLabel.textContent = String(ammo);
        targetsLabel.textContent = String(targets.filter((target) => target.active).length);
        levelLabel.textContent = `${level} / ${levelCount}`;
        healthLabel.textContent = `${Math.max(0, Math.ceil(health))}%`;
    }

    function clearLevel() {
        if (phase !== "playing") return;
        if (level === levelCount) {
            phase = "complete";
            celebration = Array.from({ length: 110 }, () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                speed: 1 + Math.random() * 3,
                size: 3 + Math.random() * 6,
                hue: Math.floor(Math.random() * 360),
                spin: Math.random() * Math.PI
            }));
            nextLevelButton.hidden = true;
            status.textContent = "¡Campaña completada! Has superado los diez niveles.";
            return;
        }
        phase = "intermission";
        health = Math.min(100, health + 18);
        updateHud();
        nextLevelButton.hidden = false;
        status.textContent = `¡Nivel ${level} superado! Pulsa «Siguiente nivel» para continuar.`;
    }

    function advanceLevel() {
        if (phase !== "intermission") return;
        level += 1;
        startLevel();
    }

    function normalizeAngle(angle) {
        while (angle > Math.PI) angle -= Math.PI * 2;
        while (angle < -Math.PI) angle += Math.PI * 2;
        return angle;
    }

    function wallAt(x, y) {
        const row = map[Math.floor(y)];
        return !row || row[Math.floor(x)] !== "0";
    }

    function castRay(angle) {
        const directionX = Math.cos(angle);
        const directionY = Math.sin(angle);
        let mapX = Math.floor(player.x);
        let mapY = Math.floor(player.y);
        const deltaX = Math.abs(1 / (directionX || 0.000001));
        const deltaY = Math.abs(1 / (directionY || 0.000001));
        const stepX = directionX < 0 ? -1 : 1;
        const stepY = directionY < 0 ? -1 : 1;
        let sideX = (directionX < 0 ? player.x - mapX : mapX + 1 - player.x) * deltaX;
        let sideY = (directionY < 0 ? player.y - mapY : mapY + 1 - player.y) * deltaY;
        let side = 0;
        for (let count = 0; count < 32; count += 1) {
            if (sideX < sideY) {
                sideX += deltaX;
                mapX += stepX;
                side = 0;
            } else {
                sideY += deltaY;
                mapY += stepY;
                side = 1;
            }
            if (!map[mapY] || map[mapY][mapX] !== "0") break;
        }
        const distance = Math.max(0.001, side === 0 ? sideX - deltaX : sideY - deltaY);
        const hit = side === 0
            ? player.y + distance * directionY
            : player.x + distance * directionX;
        return { distance, side, wallPosition: hit - Math.floor(hit) };
    }

    function drawEnemy(target, focalLength, zBuffer, now) {
        const dx = target.x - player.x;
        const dy = target.y - player.y;
        const distance = Math.hypot(dx, dy);
        const relative = normalizeAngle(Math.atan2(dy, dx) - player.angle);
        if (Math.abs(relative) > fov * 0.62) return;
        const screenX = canvas.width / 2 + Math.tan(relative) * focalLength;
        const column = Math.max(0, Math.min(zBuffer.length - 1, Math.floor(screenX / canvas.width * zBuffer.length)));
        if (distance > zBuffer[column] + 0.2) return;

        const height = Math.min(canvas.height * 1.1, focalLength / Math.max(distance, 0.2));
        const widthFactor = target.kind === "brute" ? 0.68 : target.kind === "scout" ? 0.38 : 0.5;
        const width = height * widthFactor;
        const bob = Math.sin(now * 0.004 + target.phase) * 3.5;
        const sway = Math.sin(now * 0.002 + target.phase) * 2;
        const top = canvas.height / 2 - height * 0.56 + bob;
        context.save();
        context.translate(screenX + sway, top);
        context.scale(width / 100, height / 100);
        context.fillStyle = "#09090977";
        context.beginPath();
        context.ellipse(0, 94, target.kind === "brute" ? 48 : 38, 7, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = target.color;
        context.strokeStyle = "#241816";
        context.lineWidth = target.kind === "brute" ? 7 : 5;
        context.beginPath();
        context.moveTo(target.kind === "brute" ? -45 : -34, 91);
        context.lineTo(target.kind === "brute" ? -42 : -29, 56);
        context.lineTo(target.kind === "brute" ? -26 : -19, 42);
        context.lineTo(-14, 28);
        context.lineTo(14, 28);
        context.lineTo(target.kind === "brute" ? 27 : 19, 42);
        context.lineTo(target.kind === "brute" ? 42 : 30, 56);
        context.lineTo(target.kind === "brute" ? 45 : 35, 91);
        context.closePath();
        context.fill();
        context.stroke();
        context.fillStyle = target.kind === "brute" ? "#4c2b27" : "#59322b";
        context.beginPath();
        context.moveTo(-22, 46);
        context.lineTo(0, 59);
        context.lineTo(22, 46);
        context.lineTo(17, 83);
        context.lineTo(0, 90);
        context.lineTo(-17, 83);
        context.closePath();
        context.fill();
        context.strokeStyle = "#e4bd70";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(-20, 53);
        context.lineTo(0, 65);
        context.lineTo(20, 53);
        context.stroke();
        if (target.kind === "brute") {
            context.fillStyle = "#4b3027";
            context.beginPath();
            context.moveTo(-26, 34);
            context.lineTo(-45, 10);
            context.lineTo(-39, 43);
            context.closePath();
            context.fill();
            context.strokeStyle = "#e0a45f";
            context.lineWidth = 3;
            context.stroke();
            context.beginPath();
            context.moveTo(26, 34);
            context.lineTo(45, 10);
            context.lineTo(39, 43);
            context.closePath();
            context.fill();
            context.stroke();
            context.fillStyle = "#332220";
            context.fillRect(-21, 70, 42, 16);
            context.fillStyle = "#ffb15e";
            context.fillRect(-5, 72, 10, 10);
        } else if (target.kind === "guard") {
            context.fillStyle = "#72533a";
            context.fillRect(-42, 48, 17, 26);
            context.fillRect(25, 48, 17, 26);
            context.strokeStyle = "#e6bc74";
            context.lineWidth = 3;
            context.strokeRect(-42, 48, 17, 26);
            context.strokeRect(25, 48, 17, 26);
            context.fillStyle = "#d1a45c";
            context.fillRect(-23, 36, 46, 7);
        } else {
            context.strokeStyle = "#9effe9";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(0, 9);
            context.lineTo(0, -4 - Math.sin(now * 0.01 + target.phase) * 2);
            context.stroke();
            context.fillStyle = "#b8fff0";
            context.beginPath();
            context.arc(0, -6, 3, 0, Math.PI * 2);
            context.fill();
        }
        if (target.kind === "brute") {
            context.fillStyle = "#8b4937";
            context.fillRect(-47, 48, 23, 24);
            context.fillRect(24, 48, 23, 24);
            context.strokeStyle = "#e8b465";
            context.lineWidth = 3;
            context.strokeRect(-43, 52, 15, 15);
            context.strokeRect(28, 52, 15, 15);
        } else if (target.kind === "scout") {
            context.strokeStyle = "#9effe9";
            context.lineWidth = 4;
            context.beginPath();
            context.moveTo(-13, 30);
            context.lineTo(-24, 12);
            context.moveTo(13, 30);
            context.lineTo(24, 12);
            context.stroke();
        }
        context.fillStyle = "#d69768";
        context.beginPath();
        context.arc(0, 22, target.kind === "brute" ? 19 : 16, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = target.kind === "scout" ? "#173b3b" : "#33201d";
        context.fillRect(-15, 16, 30, 8);
        context.fillStyle = target.hitFlash > 0 ? "#fff7c6" : target.kind === "scout" ? "#76fff0" : "#ffb15e";
        const eyePulse = 2.5 + Math.sin(now * 0.01 + target.phase) * 1.4;
        context.fillRect(-10, 18, 5, eyePulse);
        context.fillRect(5, 18, 5, eyePulse);
        context.strokeStyle = target.kind === "brute" ? "#e4bd70" : "#e3a06a";
        context.lineWidth = target.kind === "brute" ? 9 : 7;
        context.beginPath();
        context.moveTo(-14, 34);
        context.lineTo(-25, target.kind === "brute" ? 43 : 19);
        context.moveTo(14, 34);
        context.lineTo(25, target.kind === "brute" ? 43 : 19);
        context.stroke();
        context.fillStyle = "#292624";
        context.fillRect(15, 58, target.kind === "brute" ? 28 : 24, 9);
        context.fillStyle = "#d78354";
        context.fillRect(20, 55, 7, 18);
        context.fillStyle = target.attackFlash > 0 ? "#fff6be" : "#3a2a27";
        context.fillRect(24, 58, 25, 9);
        context.fillStyle = target.attackFlash > 0 ? "#fff6be" : "#d96d43";
        context.fillRect(43, 60, 7, 5);
        if (target.kind === "brute") {
            context.fillStyle = "#271b19";
            context.fillRect(-38, -7, 76, 5);
            context.fillStyle = "#ffcf74";
            context.fillRect(-36, -6, 72 * target.health / 2, 3);
        }
        if (target.hitFlash > 0) {
            context.fillStyle = `rgba(255,255,255,${target.hitFlash})`;
            context.fillRect(-50, 0, 100, 100);
        }
        context.restore();
    }

    function launchEnemyProjectile(target) {
        const dx = player.x - target.x;
        const dy = player.y - target.y;
        const distance = Math.hypot(dx, dy) || 1;
        const speed = target.kind === "scout" ? 2.7 : target.kind === "brute" ? 1.9 : 2.2;
        projectiles.push({
            x: target.x,
            y: target.y,
            vx: dx / distance * speed,
            vy: dy / distance * speed,
            life: 4.5,
            color: target.kind === "brute" ? "#ff725d" : "#ffc15f",
            size: target.kind === "brute" ? 0.11 : 0.08
        });
        target.attackFlash = 0.28;
    }

    function drawProjectile(projectile, focalLength, zBuffer, now) {
        const dx = projectile.x - player.x;
        const dy = projectile.y - player.y;
        const distance = Math.hypot(dx, dy);
        const relative = normalizeAngle(Math.atan2(dy, dx) - player.angle);
        if (Math.abs(relative) > fov * 0.58) return;
        const screenX = canvas.width / 2 + Math.tan(relative) * focalLength;
        const column = Math.max(0, Math.min(zBuffer.length - 1, Math.floor(screenX / canvas.width * zBuffer.length)));
        if (distance > zBuffer[column] + 0.05) return;
        const size = Math.max(3, Math.min(26, focalLength * projectile.size / Math.max(distance, 0.2)));
        const screenY = canvas.height / 2 + Math.sin(now * 0.02 + distance) * size * 0.12;
        const glow = context.createRadialGradient(screenX, screenY, 1, screenX, screenY, size * 1.8);
        glow.addColorStop(0, "#fff8d6");
        glow.addColorStop(0.28, projectile.color);
        glow.addColorStop(1, `${projectile.color}00`);
        context.fillStyle = glow;
        context.beginPath();
        context.arc(screenX, screenY, size * 1.8, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#fff8df";
        context.beginPath();
        context.arc(screenX, screenY, size * 0.48, 0, Math.PI * 2);
        context.fill();
    }

    function render(now) {
        const width = canvas.width;
        const height = canvas.height;
        const horizon = height / 2 + Math.sin(cameraMotion) * 2.5;
        const sky = context.createLinearGradient(0, 0, 0, horizon);
        sky.addColorStop(0, "#11191c");
        sky.addColorStop(1, "#594035");
        context.fillStyle = sky;
        context.fillRect(0, 0, width, horizon);
        const floor = context.createLinearGradient(0, horizon, 0, height);
        floor.addColorStop(0, "#57382e");
        floor.addColorStop(1, "#100f10");
        context.fillStyle = floor;
        context.fillRect(0, horizon, width, height - horizon);

        const rayCount = 320;
        const zBuffer = new Array(rayCount);
        const focalLength = width / (2 * Math.tan(fov / 2));
        const stripWidth = width / rayCount;
        for (let ray = 0; ray < rayCount; ray += 1) {
            const cameraAngle = ((ray + 0.5) / rayCount - 0.5) * fov;
            const hit = castRay(player.angle + cameraAngle);
            const correctedDistance = hit.distance * Math.cos(cameraAngle);
            zBuffer[ray] = correctedDistance;
            const wallHeight = Math.min(height * 1.6, focalLength / correctedDistance);
            const wallTop = horizon - wallHeight / 2;
            const shade = Math.max(0.18, 1 - correctedDistance / 14) * (hit.side ? 0.76 : 1);
            const band = Math.floor(hit.wallPosition * 8) % 2;
            const red = Math.floor((band ? 112 : 137) * shade);
            const green = Math.floor((band ? 57 : 68) * shade);
            const blue = Math.floor((band ? 43 : 48) * shade);
            context.fillStyle = `rgb(${red},${green},${blue})`;
            context.fillRect(ray * stripWidth, wallTop, stripWidth + 1, wallHeight);
            context.fillStyle = `rgba(15,10,9,${0.18 + band * 0.1})`;
            context.fillRect(ray * stripWidth, wallTop, 1, wallHeight);
        }

        targets.filter((target) => target.active)
            .slice()
            .sort((a, b) => Math.hypot(b.x - player.x, b.y - player.y) - Math.hypot(a.x - player.x, a.y - player.y))
        .forEach((target) => drawEnemy(target, focalLength, zBuffer, now));
        projectiles.forEach((projectile) => drawProjectile(projectile, focalLength, zBuffer, now));

        const centerX = width / 2;
        const centerY = height / 2;
        context.strokeStyle = "#fff0d6";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(centerX - 13, centerY);
        context.lineTo(centerX - 5, centerY);
        context.moveTo(centerX + 5, centerY);
        context.lineTo(centerX + 13, centerY);
        context.moveTo(centerX, centerY - 13);
        context.lineTo(centerX, centerY - 5);
        context.moveTo(centerX, centerY + 5);
        context.lineTo(centerX, centerY + 13);
        context.stroke();
        if (muzzleFlash > 0) {
            context.fillStyle = `rgba(255,195,112,${Math.min(0.4, muzzleFlash)})`;
            context.fillRect(0, 0, width, height);
            muzzleFlash = Math.max(0, muzzleFlash - 0.035);
        }
        if (damageCooldown > 0) {
            const vignette = context.createRadialGradient(width / 2, height / 2, height * 0.12, width / 2, height / 2, width * 0.62);
            vignette.addColorStop(0, "rgba(255,24,18,0)");
            vignette.addColorStop(1, `rgba(255,24,18,${Math.min(0.52, damageCooldown * 0.48)})`);
            context.fillStyle = vignette;
            context.fillRect(0, 0, width, height);
        }
        if (phase === "intermission") {
            context.fillStyle = "rgba(14,12,14,.78)";
            context.fillRect(width * 0.2, height * 0.39, width * 0.6, height * 0.22);
            context.textAlign = "center";
            context.fillStyle = "#ffd98b";
            context.font = "900 38px system-ui, sans-serif";
            context.fillText(`NIVEL ${level} SUPERADO`, width / 2, height * 0.49);
            context.fillStyle = "#fff1d5";
            context.font = "600 20px system-ui, sans-serif";
            context.fillText("La siguiente arena te espera", width / 2, height * 0.55);
        } else if (phase === "complete") {
            context.fillStyle = "rgba(10,9,13,.72)";
            context.fillRect(0, 0, width, height);
            celebration.forEach((particle) => {
                particle.y += particle.speed;
                particle.x += Math.sin(now * 0.002 + particle.spin) * 0.8;
                particle.spin += 0.025;
                if (particle.y > height + particle.size) {
                    particle.y = -particle.size;
                    particle.x = Math.random() * width;
                }
                context.save();
                context.translate(particle.x, particle.y);
                context.rotate(particle.spin);
                context.fillStyle = `hsl(${particle.hue} 90% 65%)`;
                context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 1.8);
                context.restore();
            });
            context.textAlign = "center";
            context.shadowColor = "#ffb05e";
            context.shadowBlur = 28;
            context.fillStyle = "#fff0bc";
            context.font = "1000 48px system-ui, sans-serif";
            context.fillText("CAMPAÑA COMPLETADA", width / 2, height * 0.46);
            context.shadowBlur = 0;
            context.fillStyle = "#ffffff";
            context.font = "700 24px system-ui, sans-serif";
            context.fillText("10 NIVELES SUPERADOS", width / 2, height * 0.54);
        } else if (phase === "dead") {
            context.fillStyle = "rgba(20,4,5,.78)";
            context.fillRect(width * 0.18, height * 0.37, width * 0.64, height * 0.26);
            context.textAlign = "center";
            context.fillStyle = "#ff9889";
            context.font = "1000 42px system-ui, sans-serif";
            context.fillText("HAS CAÍDO", width / 2, height * 0.48);
            context.fillStyle = "#fff1d5";
            context.font = "600 19px system-ui, sans-serif";
            context.fillText("Reinicia la arena para volver al combate", width / 2, height * 0.55);
        }
    }

    function moveForward(distance) {
        const nextX = player.x + Math.cos(player.angle) * distance;
        const nextY = player.y + Math.sin(player.angle) * distance;
        if (!wallAt(nextX, player.y)) player.x = nextX;
        if (!wallAt(player.x, nextY)) player.y = nextY;
    }

    function moveSideways(distance) {
        const nextX = player.x + Math.cos(player.angle + Math.PI / 2) * distance;
        const nextY = player.y + Math.sin(player.angle + Math.PI / 2) * distance;
        if (!wallAt(nextX, player.y)) player.x = nextX;
        if (!wallAt(player.x, nextY)) player.y = nextY;
    }

    function update(delta) {
        targets.forEach((target) => {
            target.hitFlash = Math.max(0, target.hitFlash - delta * 2.5);
            target.attackFlash = Math.max(0, target.attackFlash - delta * 3);
        });
        if (phase !== "playing") return;
        const step = Math.min(delta, 0.04);
        damageCooldown = Math.max(0, damageCooldown - step);
        const forward = Number(heldKeys.has("w") || heldKeys.has("arrowup")) - Number(heldKeys.has("s") || heldKeys.has("arrowdown"));
        const sideways = Number(heldKeys.has("d")) - Number(heldKeys.has("a"));
        const turn = Number(heldKeys.has("arrowright")) - Number(heldKeys.has("arrowleft"));
        if (forward) moveForward(forward * step * 2.5);
        if (sideways) moveSideways(sideways * step * 2.2);
        player.angle = normalizeAngle(player.angle + turn * step * 2.3);
        cameraMotion = forward || sideways ? cameraMotion + step * 10 : cameraMotion * 0.9;

        targets.filter((target) => target.active).forEach((target) => {
            target.attackCooldown -= step;
            if (target.attackCooldown > 0) return;
            const dx = target.x - player.x;
            const dy = target.y - player.y;
            const distance = Math.hypot(dx, dy);
            const targetAngle = Math.atan2(dy, dx);
            const canSeePlayer = distance < 8.5
                && distance < castRay(targetAngle).distance + 0.2
                && Math.abs(normalizeAngle(targetAngle - player.angle)) < 1.05;
            if (canSeePlayer && projectiles.length < 5) {
                launchEnemyProjectile(target);
                target.attackCooldown = target.kind === "scout" ? 2.2 : target.kind === "brute" ? 3 : 2.6;
            } else {
                target.attackCooldown = 0.35;
            }
        });

        projectiles = projectiles.filter((projectile) => {
            projectile.life -= step;
            const nextX = projectile.x + projectile.vx * step;
            const nextY = projectile.y + projectile.vy * step;
            if (projectile.life <= 0 || wallAt(nextX, nextY)) return false;
            projectile.x = nextX;
            projectile.y = nextY;
            if (Math.hypot(projectile.x - player.x, projectile.y - player.y) < 0.24) {
                if (damageCooldown <= 0) {
                    health = Math.max(0, health - 12);
                    damageCooldown = 1.15;
                    updateHud();
                    if (health === 0) {
                        phase = "dead";
                        status.textContent = "Te han derribado. Reinicia la arena para intentarlo de nuevo.";
                    } else {
                        status.textContent = `¡Impacto! Blindaje al ${health}%. Muévete para esquivar los disparos.`;
                    }
                }
                return false;
            }
            return true;
        });
    }

    function fire(screenOffset = 0) {
        if (phase !== "playing") return;
        if (!ammo) {
            status.textContent = "Sin munición. Pulsa R o Recargar para continuar.";
            return;
        }
        ammo -= 1;
        muzzleFlash = 0.35;
        const shotAngle = player.angle + screenOffset;
        const wallDistance = castRay(shotAngle).distance;
        let closest = null;
        let closestDistance = Infinity;
        targets.forEach((target) => {
            if (!target.active) return;
            const distance = Math.hypot(target.x - player.x, target.y - player.y);
            const targetAngle = Math.atan2(target.y - player.y, target.x - player.x);
            if (Math.abs(normalizeAngle(targetAngle - shotAngle)) < 0.085 && distance < wallDistance + 0.25 && distance < closestDistance) {
                closest = target;
                closestDistance = distance;
            }
        });
        if (closest) {
            closest.health -= 1;
            const remaining = targets.filter((target) => target.active).length;
            closest.hitFlash = 1;
            if (closest.health <= 0) {
                closest.active = false;
                const left = targets.filter((target) => target.active).length;
                status.textContent = left ? `Enemigo abatido. Quedan ${left} objetivos.` : "¡Arena despejada!";
                if (!left) clearLevel();
            } else {
                status.textContent = `Blindaje dañado. El objetivo aún resiste; quedan ${remaining} enemigos.`;
            }
        } else {
            status.textContent = "Disparo fallido. Ajusta la mira y prueba otra vez.";
        }
        updateHud();
    }

    function onKeyDown(event) {
        if (document.activeElement !== canvas) return;
        const key = event.key.toLowerCase();
        if (["w", "a", "s", "d", "r", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
        if (key === " " && !event.repeat) fire();
        else if (key === "r" && !event.repeat) reload();
        heldKeys.add(key);
    }

    function reload() {
        ammo = 12;
        updateHud();
        status.textContent = "Cargador listo. Vuelve a la arena.";
    }

    function frame(time) {
        const delta = lastTime ? (time - lastTime) / 1000 : 0;
        lastTime = time;
        update(delta);
        render(time);
        window.requestAnimationFrame(frame);
    }

    canvas.addEventListener("click", (event) => {
        canvas.focus();
        const bounds = canvas.getBoundingClientRect();
        const offset = ((event.clientX - bounds.left) / bounds.width - 0.5) * fov;
        fire(offset);
    });
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("keyup", (event) => heldKeys.delete(event.key.toLowerCase()));
    window.addEventListener("keyup", (event) => heldKeys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => heldKeys.clear());
    fireButton.addEventListener("click", () => {
        canvas.focus();
        fire();
    });
    reloadButton.addEventListener("click", reload);
    nextLevelButton.addEventListener("click", advanceLevel);
    restartButton.addEventListener("click", reset);
    document.querySelectorAll("[data-doom-key]").forEach((button) => {
        const key = button.dataset.doomKey;
        button.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            heldKeys.add(key);
        });
        ["pointerup", "pointerleave", "pointercancel"].forEach((type) => {
            button.addEventListener(type, () => heldKeys.delete(key));
        });
    });

    reset();
    window.requestAnimationFrame(frame);
})();
