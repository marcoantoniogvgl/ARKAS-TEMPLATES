"use strict";

/*
 * Simon. Solo necesita un contenedor vacío en el HTML:
 *     <div id="simonBoard"></div>
 * El script construye dentro los botones, los ajustes, las puntuaciones y el estado.
 */
(() => {
    /* ======================================================================
     * Kit compartido (idéntico en los cuatro juegos: el primero que carga lo define)
     * ==================================================================== */
    const Kit = (window.GameKit = window.GameKit || (() => {
        const kit = {};
        kit.injectStyles = () => {
            if (document.getElementById("gameKitStyles")) return;
            const style = document.createElement("style");
            style.id = "gameKitStyles";
            style.textContent = `
                .game-options{display:flex;flex-wrap:wrap;gap:.55rem 1rem;align-items:center;margin:0 0 .7rem}
                .game-option{display:inline-flex;align-items:center;gap:.4rem;font-size:.9rem}
                .game-option select{background:#0c1420;color:#f4f7fb;border:1px solid rgba(107,230,178,.35);border-radius:8px;padding:.3rem .5rem;font:inherit}
                .game-option input[type=checkbox]{accent-color:#6be6b2;width:1.05rem;height:1.05rem}
                .game-stats{display:flex;flex-wrap:wrap;gap:.3rem 1.2rem;margin:0 0 .6rem;font-size:.92rem}
                .game-stat{opacity:.92}
                .game-stat strong{color:#f3cb73}
                .game-chip{background:#0c1420;color:#f4f7fb;border:1px solid rgba(107,230,178,.35);border-radius:999px;padding:.3rem .8rem;font:inherit;font-size:.88rem;cursor:pointer}
                .game-chip:disabled{opacity:.45;cursor:default}
                @media (prefers-reduced-motion: reduce){*{animation-duration:.01ms !important}}
            `;
            document.head.append(style);
        };
        kit.select = (labelText, entries, value, onChange) => {
            const wrapper = document.createElement("label");
            wrapper.className = "game-option";
            wrapper.append(document.createTextNode(labelText));
            const select = document.createElement("select");
            entries.forEach(([key, text]) => {
                const option = document.createElement("option");
                option.value = key;
                option.textContent = text;
                select.append(option);
            });
            select.value = value;
            select.addEventListener("change", () => onChange(select.value));
            wrapper.append(select);
            return { wrapper, select };
        };
        kit.toggle = (labelText, checked, onChange) => {
            const wrapper = document.createElement("label");
            wrapper.className = "game-option";
            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = checked;
            input.addEventListener("change", () => onChange(input.checked));
            wrapper.append(input, document.createTextNode(labelText));
            return { wrapper, input };
        };
        kit.store = {
            get(key, fallback) {
                try {
                    const raw = localStorage.getItem(key);
                    return raw === null ? fallback : JSON.parse(raw);
                } catch { return fallback; }
            },
            set(key, value) {
                try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento */ }
            }
        };
        kit.sound = {
            enabled: true,
            context: null,
            tone(freq, ms, type = "sine", volume = .15, slideTo = 0) {
                if (!kit.sound.enabled) return;
                try {
                    const Context = window.AudioContext || window.webkitAudioContext;
                    kit.sound.context = kit.sound.context || new Context();
                    const audio = kit.sound.context;
                    if (audio.state === "suspended") audio.resume();
                    const oscillator = audio.createOscillator();
                    const gain = audio.createGain();
                    const now = audio.currentTime;
                    const end = now + ms / 1000;
                    oscillator.type = type;
                    oscillator.frequency.setValueAtTime(freq, now);
                    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, end);
                    gain.gain.setValueAtTime(.0001, now);
                    gain.gain.exponentialRampToValueAtTime(volume, now + .015);
                    gain.gain.exponentialRampToValueAtTime(.0001, end);
                    oscillator.connect(gain).connect(audio.destination);
                    oscillator.start(now);
                    oscillator.stop(end + .03);
                } catch { /* audio no disponible */ }
            },
            arpeggio(freqs, stepMs, type = "triangle", volume = .12) {
                freqs.forEach((freq, index) => {
                    window.setTimeout(() => kit.sound.tone(freq, stepMs * 1.6, type, volume), index * stepMs);
                });
            }
        };
        return kit;
    })());

    /* ======================================================================
     * Simon
     * ==================================================================== */
    const FREQUENCIES = [392, 330, 262, 523, 440, 349, 587, 294];
    const PAD_NAMES = ["Verde", "Rojo", "Amarillo", "Azul", "Naranja", "Violeta", "Cian", "Rosa"];
    const PAD_KEYS = [
        ["Digit1", "KeyQ"], ["Digit2", "KeyW"], ["Digit3", "KeyA"], ["Digit4", "KeyS"],
        ["Digit5", "KeyE"], ["Digit6", "KeyR"], ["Digit7", "KeyD"], ["Digit8", "KeyF"]
    ];
    const PALETTES = {
        clasico: { label: "Clásico", colors: ["#52d49e", "#ff7a8a", "#f3cb73", "#6bb8ff", "#ff9f43", "#b58cff", "#55d9e8", "#f47bb7"] },
        pastel: { label: "Pastel", colors: ["#9be7c4", "#ffb3c1", "#ffe29a", "#a9d4ff", "#ffd0a1", "#d0b8ff", "#a7e9e9", "#ffc0db"] },
        neon: { label: "Neón", colors: ["#39ff88", "#ff3b6b", "#fff23a", "#3ab8ff", "#ff8c24", "#bd51ff", "#00f5e9", "#ff4fd8"] }
    };
    const MODES = {
        classic: { label: "Clásico", hint: "Repite la secuencia en el mismo orden." },
        reverse: { label: "Inverso", hint: "Repite la secuencia empezando por el final." },
        fresh: { label: "Nuevo patrón", hint: "Cada ronda trae una secuencia nueva y más larga." },
        lightning: { label: "Relámpago", hint: "Como el clásico, pero con tiempo límite para cada pulsación." },
        eight: { label: "8 colores", hint: "Repite la secuencia con ocho colores distintos." }
    };
    const DIFFICULTIES = {
        easy: { label: "Fácil", gap: 850, flash: 550, limit: 4000, multiplier: 1 },
        normal: { label: "Normal", gap: 600, flash: 380, limit: 3000, multiplier: 2 },
        hard: { label: "Difícil", gap: 380, flash: 240, limit: 2200, multiplier: 3 },
        extreme: { label: "Extremo", gap: 260, flash: 160, limit: 1500, multiplier: 4 }
    };
    const LIVES = { 1: "1 vida", 3: "3 vidas", 5: "5 vidas" };
    const REPEATS_PER_GAME = 2;

    function injectSimonStyles() {
        if (document.getElementById("simonStyles")) return;
        const style = document.createElement("style");
        style.id = "simonStyles";
        style.textContent = `
            .simon-wrap{position:relative;width:100%;max-width:340px;margin:.8rem auto}
            .simon-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
            .simon-pad{aspect-ratio:1;border:0;border-radius:20px;opacity:.5;cursor:pointer;transition:opacity .08s,transform .08s,box-shadow .08s}
            .simon-pad.is-lit{opacity:1;transform:scale(.96);box-shadow:0 0 32px currentColor}
            .simon-pad:disabled{cursor:default}
            .simon-hub{position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#0c1420;border:3px solid rgba(107,230,178,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;color:#f4f7fb}
            .simon-hub small{font-size:.7rem;opacity:.7;text-transform:uppercase;letter-spacing:.06em}
            .simon-hub strong{font-size:1.7rem;line-height:1.1}
            .simon-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;min-height:12px;margin-top:.7rem}
            .simon-dots span{width:9px;height:9px;border-radius:50%;background:rgba(244,247,251,.25)}
            .simon-dots span.is-done{background:#6be6b2}
            .simon-timebar{height:6px;border-radius:3px;background:rgba(244,247,251,.12);margin-top:.5rem;overflow:hidden;visibility:hidden}
            .simon-timebar.is-active{visibility:visible}
            .simon-timebar div{height:100%;width:100%;background:#f3cb73}
            .simon-footer{text-align:center}
            .simon-status{min-height:1.4em;margin:.6rem 0}
            .simon-buttons{display:flex;gap:.6rem;justify-content:center}
            .simon-shake{animation:simon-shake .4s}
            @keyframes simon-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
        `;
        document.head.append(style);
    }

    function setupSimon() {
        const root = document.getElementById("simonBoard");
        if (!root) return;
        Kit.injectStyles();
        injectSimonStyles();

        const settings = Object.assign(
            { mode: "classic", difficulty: "normal", lives: 3, theme: "clasico", accelerate: true, sound: true },
            Kit.store.get("simon-settings", {})
        );
        if (!MODES[settings.mode]) settings.mode = "classic";
        if (!DIFFICULTIES[settings.difficulty]) settings.difficulty = "normal";
        if (!LIVES[settings.lives]) settings.lives = 3;
        if (!PALETTES[settings.theme]) settings.theme = "clasico";
        Kit.sound.enabled = settings.sound;

        let sequence = [];
        let playerIndex = 0;
        let round = 0;
        let score = 0;
        let lives = 0;
        let repeatsLeft = 0;
        let state = "idle"; // idle | showing | input | waiting | over
        let runToken = 0;
        let best = 0;
        let limitTimer = 0;

        /* ---------- Interfaz ---------- */
        function persist() { Kit.store.set("simon-settings", settings); }
        const options = document.createElement("div");
        options.className = "game-options";
        const modeControl = Kit.select("Modo", Object.entries(MODES).map(([key, mode]) => [key, mode.label]), settings.mode, (value) => { settings.mode = value; persist(); reset(); });
        const difficultyControl = Kit.select("Velocidad", Object.entries(DIFFICULTIES).map(([key, level]) => [key, level.label]), settings.difficulty, (value) => { settings.difficulty = value; persist(); reset(); });
        const livesControl = Kit.select("Vidas", Object.entries(LIVES), String(settings.lives), (value) => { settings.lives = Number(value); persist(); reset(); });
        const themeControl = Kit.select("Colores", Object.entries(PALETTES).map(([key, palette]) => [key, palette.label]), settings.theme, (value) => { settings.theme = value; persist(); applyPalette(); });
        const accelerateControl = Kit.toggle("Acelerar", settings.accelerate, (value) => { settings.accelerate = value; persist(); });
        const soundControl = Kit.toggle("Sonido", settings.sound, (value) => { settings.sound = value; Kit.sound.enabled = value; persist(); });
        options.append(modeControl.wrapper, difficultyControl.wrapper, livesControl.wrapper, themeControl.wrapper, accelerateControl.wrapper, soundControl.wrapper);

        const stats = document.createElement("div");
        stats.className = "game-stats";
        stats.style.justifyContent = "center";
        const roundStat = document.createElement("span");
        const scoreStat = document.createElement("span");
        const livesStat = document.createElement("span");
        const bestStat = document.createElement("span");
        [roundStat, scoreStat, livesStat, bestStat].forEach((element) => {
            element.className = "game-stat";
            stats.append(element);
        });

        const wrap = document.createElement("div");
        wrap.className = "simon-wrap";
        const grid = document.createElement("div");
        grid.className = "simon-grid";
        const padButtons = PAD_NAMES.map((name, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "simon-pad";
            button.setAttribute("aria-label", name);
            button.addEventListener("click", () => press(index));
            grid.append(button);
            return button;
        });
        const hub = document.createElement("div");
        hub.className = "simon-hub";
        const hubLabel = document.createElement("small");
        hubLabel.textContent = "Ronda";
        const hubValue = document.createElement("strong");
        hub.append(hubLabel, hubValue);
        wrap.append(grid, hub);

        const dots = document.createElement("div");
        dots.className = "simon-dots";
        const timeBar = document.createElement("div");
        timeBar.className = "simon-timebar";
        const timeFill = document.createElement("div");
        timeBar.append(timeFill);
        const footer = document.createElement("div");
        footer.className = "simon-footer";
        const status = document.createElement("p");
        status.className = "simon-status";
        status.setAttribute("aria-live", "polite");
        const buttons = document.createElement("div");
        buttons.className = "simon-buttons";
        const startButton = document.createElement("button");
        startButton.type = "button";
        startButton.id = "simonStart";
        startButton.className = "game-chip";
        const repeatButton = document.createElement("button");
        repeatButton.type = "button";
        repeatButton.className = "game-chip";
        buttons.append(startButton, repeatButton);
        footer.append(status, buttons);

        root.replaceChildren(options, stats, wrap, dots, timeBar, footer);
        timeBar.style.maxWidth = "340px";
        timeBar.style.marginInline = "auto";
        dots.style.maxWidth = "340px";
        dots.style.marginInline = "auto";

        function applyPalette() {
            const colors = PALETTES[settings.theme].colors;
            const padCount = settings.mode === "eight" ? 8 : 4;
            grid.style.gridTemplateColumns = `repeat(${padCount === 8 ? 4 : 2}, minmax(0, 1fr))`;
            wrap.style.maxWidth = padCount === 8 ? "430px" : "340px";
            padButtons.forEach((button, index) => {
                button.hidden = index >= padCount;
                button.style.background = colors[index];
                button.style.color = colors[index];
            });
        }

        /* ---------- Utilidades ---------- */
        const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
        const storageKey = () => `simon-best:${settings.mode}:${settings.difficulty}`;

        function timing() {
            const config = DIFFICULTIES[settings.difficulty];
            const factor = settings.accelerate ? Math.max(.55, 1 - Math.floor((round - 1) / 4) * .08) : 1;
            return { gap: config.gap * factor, flash: config.flash * factor };
        }

        function updateStats() {
            hubValue.textContent = String(round);
            roundStat.textContent = `Rondas: ${Math.max(0, round - (state === "idle" ? 0 : 1))}`;
            scoreStat.innerHTML = `Puntos: <strong>${score}</strong>`;
            livesStat.textContent = state === "idle" && round === 0 ? `Vidas: ${"♥".repeat(settings.lives)}` : `Vidas: ${"♥".repeat(Math.max(0, lives)) || "—"}`;
            bestStat.textContent = `Récord: ${best}`;
            repeatButton.textContent = `Repetir (${repeatsLeft})`;
            repeatButton.disabled = state !== "input" || repeatsLeft <= 0;
        }

        function renderDots() {
            dots.replaceChildren();
            sequence.forEach((value, index) => {
                const dot = document.createElement("span");
                if (index < playerIndex) dot.className = "is-done";
                dots.append(dot);
            });
        }

        function setPadsEnabled(enabled) {
            padButtons.forEach((button) => { button.disabled = !enabled; });
        }

        async function lightPad(index, ms) {
            padButtons[index].classList.add("is-lit");
            Kit.sound.tone(FREQUENCIES[index], ms, "sine", .16);
            await sleep(ms);
            padButtons[index].classList.remove("is-lit");
        }

        function clearLimit() {
            window.clearTimeout(limitTimer);
            limitTimer = 0;
            timeBar.classList.remove("is-active");
            timeFill.style.transition = "none";
            timeFill.style.width = "100%";
        }

        function startLimit(token) {
            if (settings.mode !== "lightning") return;
            const limit = DIFFICULTIES[settings.difficulty].limit;
            clearLimit();
            timeBar.classList.add("is-active");
            void timeFill.offsetWidth;
            timeFill.style.transition = `width ${limit}ms linear`;
            timeFill.style.width = "0%";
            limitTimer = window.setTimeout(() => {
                if (token === runToken && state === "input") mistake("¡Tiempo agotado!", token);
            }, limit);
        }

        /* ---------- Lógica ---------- */
        function reset() {
            runToken += 1;
            clearLimit();
            state = "idle";
            sequence = [];
            playerIndex = 0;
            round = 0;
            score = 0;
            lives = settings.lives;
            repeatsLeft = REPEATS_PER_GAME;
            best = Number(Kit.store.get(storageKey(), 0)) || 0;
            padButtons.forEach((button) => button.classList.remove("is-lit"));
            setPadsEnabled(false);
            applyPalette();
            dots.replaceChildren();
            startButton.textContent = "Empezar";
            status.textContent = `${MODES[settings.mode].hint} Teclas: ${settings.mode === "eight" ? "1-8 o Q W A S E R D F" : "1-4 o Q W A S"}.`;
            updateStats();
        }

        async function playSequence(token) {
            state = "showing";
            setPadsEnabled(false);
            clearLimit();
            playerIndex = 0;
            renderDots();
            updateStats();
            await sleep(550);
            for (const index of sequence) {
                if (token !== runToken) return;
                const { gap, flash } = timing();
                await lightPad(index, flash);
                await sleep(Math.max(60, gap - flash));
            }
            if (token !== runToken) return;
            state = "input";
            setPadsEnabled(true);
            status.textContent = settings.mode === "reverse" ? "Tu turno: ¡al revés!" : "Tu turno.";
            updateStats();
            startLimit(token);
        }

        function startRound(token) {
            round += 1;
            const padCount = settings.mode === "eight" ? 8 : 4;
            if (settings.mode === "fresh") {
                sequence = Array.from({ length: round }, () => Math.floor(Math.random() * padCount));
            } else {
                sequence.push(Math.floor(Math.random() * padCount));
            }
            status.textContent = `Ronda ${round}: mira con atención…`;
            playSequence(token);
        }

        function fail() {
            state = "over";
            clearLimit();
            setPadsEnabled(false);
            const completed = round - 1;
            if (completed > best) {
                best = completed;
                Kit.store.set(storageKey(), best);
            }
            Kit.sound.tone(150, 520, "sawtooth", .14, 60);
            status.textContent = `Fin de la partida en la ronda ${round}. Rondas completadas: ${completed} · ${score} puntos.`;
            startButton.textContent = "Volver a jugar";
            updateStats();
        }

        async function mistake(reason, token) {
            state = "waiting";
            clearLimit();
            setPadsEnabled(false);
            lives -= 1;
            wrap.classList.remove("simon-shake");
            void wrap.offsetWidth;
            wrap.classList.add("simon-shake");
            if (navigator.vibrate) navigator.vibrate(120);
            Kit.sound.tone(150, 360, "sawtooth", .13, 70);
            updateStats();
            if (lives <= 0) {
                fail();
                return;
            }
            status.textContent = `${reason} Te quedan ${lives} ${lives === 1 ? "vida" : "vidas"}: se repite la secuencia.`;
            await sleep(1100);
            if (token === runToken) playSequence(token);
        }

        async function press(index) {
            if (state !== "input") return;
            const token = runToken;
            const expected = settings.mode === "reverse"
                ? sequence[sequence.length - 1 - playerIndex]
                : sequence[playerIndex];
            if (index !== expected) {
                lightPad(index, 180);
                mistake("¡Fallo!", token);
                return;
            }
            clearLimit();
            playerIndex += 1;
            score += 10 * DIFFICULTIES[settings.difficulty].multiplier;
            const finished = playerIndex === sequence.length;
            if (finished) {
                state = "waiting";
                setPadsEnabled(false);
            } else {
                startLimit(token);
            }
            renderDots();
            updateStats();
            await lightPad(index, 200);
            if (!finished || token !== runToken) return;
            score += round * 5 * DIFFICULTIES[settings.difficulty].multiplier;
            if (round > best) {
                best = round;
                Kit.store.set(storageKey(), best);
            }
            Kit.sound.arpeggio([523, 659, 784], 70);
            status.textContent = "¡Ronda superada!";
            updateStats();
            await sleep(800);
            if (token === runToken) startRound(token);
        }

        function useRepeat() {
            if (state !== "input" || repeatsLeft <= 0) return;
            repeatsLeft -= 1;
            score = Math.max(0, score - 15);
            status.textContent = "Repetición (−15 puntos).";
            playSequence(runToken);
        }

        function start() {
            if (state !== "idle" && state !== "over") return;
            reset();
            startButton.textContent = "Reiniciar";
            startRound(runToken);
        }

        /* ---------- Eventos ---------- */
        startButton.addEventListener("click", () => {
            if (state === "idle" || state === "over") start();
            else reset();
        });
        repeatButton.addEventListener("click", useRepeat);
        document.addEventListener("keydown", (event) => {
            if (!root.offsetParent) return;
            const target = event.target;
            if (target && target.closest && target.closest("select, input, textarea")) return;
            const index = PAD_KEYS.findIndex((codes) => codes.includes(event.code));
            if (index !== -1 && !event.repeat) {
                event.preventDefault();
                press(index);
            }
        });

        reset();
    }

    setupSimon();
})();