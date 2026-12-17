"use strict";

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
     * Memoria
     * ==================================================================== */
    const THEMES = {
        formas: { label: "Formas", symbols: ["✦", "◆", "●", "▲", "☾", "✿", "⬟", "★", "☀", "♥", "♣", "⚑", "♞", "✚", "☂"] },
        animales: { label: "Animales", symbols: ["🐶", "🐱", "🦊", "🐼", "🐸", "🦁", "🐙", "🦋", "🐢", "🐧", "🦄", "🐝", "🐬", "🦉", "🐞"] },
        comida: { label: "Comida", symbols: ["🍎", "🍌", "🍇", "🍓", "🍒", "🍉", "🍕", "🍔", "🍩", "🍪", "🥑", "🌮", "🍦", "🥐", "🍋"] },
        espacio: { label: "Espacio", symbols: ["🚀", "🪐", "🌙", "⭐", "☄️", "👽", "🛸", "🌍", "☀️", "🌌", "🔭", "🛰️", "🌠", "🌑", "🧑‍🚀"] }
    };
    const LEVELS = {
        easy: { label: "Fácil · 6 parejas", pairs: 6, columns: 4, hide: 900, time: 80 },
        normal: { label: "Normal · 8 parejas", pairs: 8, columns: 4, hide: 750, time: 100 },
        hard: { label: "Difícil · 12 parejas", pairs: 12, columns: 6, hide: 650, time: 140 },
        expert: { label: "Experto · 15 parejas", pairs: 15, columns: 6, hide: 600, time: 170 }
    };
    const MODES = {
        classic: { label: "Clásico", hint: "Sin límites: busca todas las parejas." },
        timed: { label: "Contrarreloj", hint: "Encuentra todas las parejas antes de que se acabe el tiempo." },
        duel: { label: "Duelo 2 jugadores", hint: "Si aciertas, repites turno. Gana quien reúna más parejas." },
        challenge: { label: "Reto: fallos limitados", hint: "Tienes un número máximo de fallos." }
    };
    const HINTS_PER_GAME = 2;
    const CONFETTI_COLORS = ["#6be6b2", "#f3cb73", "#ff7a8a", "#6bb8ff", "#c79bff"];

    function injectMemoryStyles() {
        if (document.getElementById("memoryStyles")) return;
        const style = document.createElement("style");
        style.id = "memoryStyles";
        style.textContent = `
            .memory-card.is-open{animation:memory-pop .22s ease-out}
            .memory-card.is-matched{animation:memory-glow .6s ease-out}
            .memory-card.is-wrong{animation:memory-shake .4s}
            .memory-card.is-hint{box-shadow:0 0 0 3px #f3cb73,0 0 18px #f3cb73}
            .memory-card.is-missed{opacity:.55}
            .memory-card[aria-disabled=true]{cursor:default}
            .memory-confetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:50}
            .memory-confetti span{position:absolute;top:-16px;width:8px;height:14px;border-radius:2px;animation:memory-fall 2.4s ease-in forwards}
            @keyframes memory-pop{0%{transform:scale(.82)}60%{transform:scale(1.08)}100%{transform:scale(1)}}
            @keyframes memory-glow{0%{transform:scale(1)}40%{transform:scale(1.12)}100%{transform:scale(1)}}
            @keyframes memory-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
            @keyframes memory-fall{to{transform:translate(var(--drift),110vh) rotate(720deg)}}
        `;
        document.head.append(style);
    }

    function formatTime(totalSeconds) {
        const safe = Math.max(0, totalSeconds);
        return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
    }

    function setupMemory() {
        const board = document.getElementById("memoryBoard");
        if (!board) return;
        const pairsLabel = document.getElementById("memoryPairs");
        const movesLabel = document.getElementById("memoryMoves");
        const status = document.getElementById("memoryStatus");

        const settings = Object.assign(
            { mode: "classic", level: "normal", theme: "formas", preview: true, sound: true },
            Kit.store.get("memory-settings", {})
        );
        if (!MODES[settings.mode]) settings.mode = "classic";
        if (!LEVELS[settings.level]) settings.level = "normal";
        if (!THEMES[settings.theme]) settings.theme = "formas";
        Kit.sound.enabled = settings.sound;

        let level = LEVELS[settings.level];
        let cards = [];
        let selected = [];
        let moves = 0;
        let matchedPairs = 0;
        let mistakes = 0;
        let score = 0;
        let combo = 1;
        let hintsLeft = HINTS_PER_GAME;
        let current = 0;
        let playerPairs = [0, 0];
        let locked = false;
        let over = false;
        let bestScore = 0;
        let mismatchTimer = 0;
        let hintTimer = 0;
        let previewTimer = 0;
        let clock = 0;
        let startTime = 0;
        let elapsed = 0;

        /* ---------- Panel ---------- */
        Kit.injectStyles();
        injectMemoryStyles();
        function persist() { Kit.store.set("memory-settings", settings); }
        const panel = document.createElement("div");
        panel.className = "game-options";
        const modeControl = Kit.select("Modo", Object.entries(MODES).map(([key, mode]) => [key, mode.label]), settings.mode, (value) => { settings.mode = value; persist(); reset(); });
        const levelControl = Kit.select("Nivel", Object.entries(LEVELS).map(([key, entry]) => [key, entry.label]), settings.level, (value) => { settings.level = value; persist(); reset(); });
        const themeControl = Kit.select("Tema", Object.entries(THEMES).map(([key, entry]) => [key, entry.label]), settings.theme, (value) => { settings.theme = value; persist(); reset(); });
        const previewControl = Kit.toggle("Vista previa", settings.preview, (value) => { settings.preview = value; persist(); });
        const soundControl = Kit.toggle("Sonido", settings.sound, (value) => { settings.sound = value; Kit.sound.enabled = value; persist(); });
        const hintButton = document.createElement("button");
        hintButton.type = "button";
        hintButton.className = "game-chip";
        panel.append(modeControl.wrapper, levelControl.wrapper, themeControl.wrapper, previewControl.wrapper, soundControl.wrapper, hintButton);

        const stats = document.createElement("div");
        stats.className = "game-stats";
        const timeStat = document.createElement("span");
        const scoreStat = document.createElement("span");
        const comboStat = document.createElement("span");
        const extraStat = document.createElement("span");
        const bestStat = document.createElement("span");
        [timeStat, scoreStat, comboStat, extraStat, bestStat].forEach((element) => {
            element.className = "game-stat";
            stats.append(element);
        });
        board.parentNode.insertBefore(panel, board);
        board.parentNode.insertBefore(stats, board);

        /* ---------- Utilidades ---------- */
        const storageKey = () => `memory-best:${settings.mode}:${settings.level}`;
        const maxMistakes = () => Math.ceil(level.pairs * .75);

        function shuffle(items) {
            for (let index = items.length - 1; index > 0; index -= 1) {
                const other = Math.floor(Math.random() * (index + 1));
                [items[index], items[other]] = [items[other], items[index]];
            }
            return items;
        }

        function updateStats() {
            pairsLabel.textContent = `${matchedPairs} / ${level.pairs}`;
            movesLabel.textContent = String(moves);
            if (settings.mode === "duel") {
                scoreStat.innerHTML = "";
                [0, 1].forEach((player) => {
                    const part = document.createElement("span");
                    part.textContent = `${current === player && !over ? "▶ " : ""}Jugador ${player + 1}: ${playerPairs[player]}`;
                    if (current === player && !over) part.style.fontWeight = "700";
                    scoreStat.append(part, document.createTextNode(player === 0 ? "  ·  " : ""));
                });
                comboStat.textContent = "";
                bestStat.textContent = "";
            } else {
                scoreStat.innerHTML = `Puntos: <strong>${score}</strong>`;
                comboStat.textContent = combo > 1 ? `Racha: x${combo}` : "";
                bestStat.textContent = `Récord: ${bestScore || "—"}`;
            }
            extraStat.textContent = settings.mode === "challenge" ? `Fallos: ${mistakes} / ${maxMistakes()}` : "";
            hintButton.textContent = `Pista (${hintsLeft})`;
            hintButton.disabled = settings.mode === "duel" || over || hintsLeft <= 0;
        }

        function updateClock() {
            elapsed = Math.floor((Date.now() - startTime) / 1000);
            if (settings.mode === "timed") {
                const left = level.time - elapsed;
                timeStat.textContent = `Tiempo: ${formatTime(left)}`;
                if (left <= 0 && !over) lose("¡Se acabó el tiempo!");
            } else {
                timeStat.textContent = `Tiempo: ${formatTime(elapsed)}`;
            }
        }

        function startClock() {
            if (clock) return;
            startTime = Date.now();
            clock = window.setInterval(updateClock, 250);
        }

        function stopClock() {
            window.clearInterval(clock);
            clock = 0;
        }

        function setFace(index, open) {
            const card = cards[index];
            const button = board.children[index];
            card.open = open;
            button.textContent = open ? card.symbol : "?";
            button.classList.toggle("is-open", open);
            button.setAttribute("aria-pressed", String(open));
            button.setAttribute("aria-label", open ? `Carta ${index + 1}: ${card.symbol}` : `Carta ${index + 1}, oculta`);
        }

        function confetti() {
            if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            const layer = document.createElement("div");
            layer.className = "memory-confetti";
            for (let index = 0; index < 48; index += 1) {
                const piece = document.createElement("span");
                piece.style.left = `${Math.random() * 100}%`;
                piece.style.background = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
                piece.style.animationDelay = `${Math.random() * .6}s`;
                piece.style.setProperty("--drift", `${(Math.random() - .5) * 180}px`);
                layer.append(piece);
            }
            document.body.append(layer);
            window.setTimeout(() => layer.remove(), 3400);
        }

        /* ---------- Fin de partida ---------- */
        function lose(message) {
            over = true;
            locked = true;
            stopClock();
            window.clearTimeout(mismatchTimer);
            window.clearTimeout(hintTimer);
            cards.forEach((card, index) => {
                if (!card.matched) {
                    setFace(index, true);
                    board.children[index].classList.add("is-missed");
                }
            });
            Kit.sound.tone(260, 450, "sawtooth", .1, 70);
            status.textContent = `${message} Parejas: ${matchedPairs} de ${level.pairs}.`;
            updateStats();
        }

        function finish() {
            over = true;
            stopClock();
            updateClock();
            confetti();
            Kit.sound.arpeggio([523, 659, 784, 1047], 110);
            if (settings.mode === "duel") {
                const [first, second] = playerPairs;
                status.textContent = first === second ? `¡Empate a ${first} parejas!` : `¡Gana el jugador ${first > second ? 1 : 2} con ${Math.max(first, second)} parejas!`;
                updateStats();
                return;
            }
            const bonus = settings.mode === "timed"
                ? Math.max(0, level.time - elapsed) * 5
                : Math.max(0, level.pairs * 8 - elapsed) * 5;
            score += bonus;
            const ratio = moves / level.pairs;
            const stars = ratio <= 1.5 ? 3 : ratio <= 2.2 ? 2 : 1;
            const record = score > bestScore;
            if (record) {
                bestScore = score;
                Kit.store.set(storageKey(), bestScore);
            }
            status.textContent = `¡Completado en ${moves} intentos y ${formatTime(elapsed)}! ${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${score} puntos (bonus de tiempo ${bonus})${record ? " · ¡Nuevo récord!" : ""}`;
            updateStats();
        }

        /* ---------- Jugada ---------- */
        function flip(index) {
            const card = cards[index];
            if (over || locked || card.matched || selected.includes(index)) return;
            startClock();
            setFace(index, true);
            Kit.sound.tone(520 + (index % 5) * 30, 60, "triangle", .08);
            selected.push(index);
            if (selected.length !== 2) return;

            moves += 1;
            const [first, second] = selected;
            if (cards[first].symbol === cards[second].symbol) {
                [first, second].forEach((cardIndex) => {
                    cards[cardIndex].matched = true;
                    const button = board.children[cardIndex];
                    button.classList.add("is-matched");
                    button.setAttribute("aria-disabled", "true");
                    button.setAttribute("aria-label", `Carta ${cardIndex + 1}: ${cards[cardIndex].symbol}, emparejada`);
                });
                selected = [];
                matchedPairs += 1;
                if (settings.mode === "duel") {
                    playerPairs[current] += 1;
                    status.textContent = `¡Pareja para el jugador ${current + 1}! Repite turno.`;
                } else {
                    combo = Math.min(5, combo + 1);
                    score += 100 * combo;
                    status.textContent = combo > 1 ? `¡Pareja! Racha x${combo}.` : "¡Pareja encontrada!";
                }
                Kit.sound.arpeggio([523, 659, 784].slice(0, Math.min(3, 1 + Math.floor(combo / 2))), 70);
                updateStats();
                if (matchedPairs === level.pairs) finish();
            } else {
                locked = true;
                mistakes += 1;
                combo = 1;
                if (settings.mode !== "duel") score = Math.max(0, score - 10);
                [first, second].forEach((cardIndex) => board.children[cardIndex].classList.add("is-wrong"));
                Kit.sound.tone(200, 180, "sawtooth", .07, 130);
                status.textContent = settings.mode === "duel" ? `Fallo del jugador ${current + 1}.` : "Casi… memoriza dónde están.";
                updateStats();
                mismatchTimer = window.setTimeout(() => {
                    [first, second].forEach((cardIndex) => {
                        setFace(cardIndex, false);
                        board.children[cardIndex].classList.remove("is-wrong");
                    });
                    selected = [];
                    if (settings.mode === "challenge" && mistakes > maxMistakes()) {
                        lose("Has agotado los fallos.");
                        return;
                    }
                    if (settings.mode === "duel") {
                        current = 1 - current;
                        status.textContent = `Turno del jugador ${current + 1}.`;
                    }
                    locked = false;
                    updateStats();
                }, level.hide);
            }
        }

        function useHint() {
            if (settings.mode === "duel" || over || locked || hintsLeft <= 0) return;
            const hidden = cards.map((card, index) => (card.matched || card.open ? -1 : index)).filter((index) => index !== -1);
            if (hidden.length < 2) return;
            const first = hidden[Math.floor(Math.random() * hidden.length)];
            const second = cards.findIndex((card, index) => index !== first && !card.matched && card.symbol === cards[first].symbol);
            if (second === -1) return;
            hintsLeft -= 1;
            score = Math.max(0, score - 50);
            combo = 1;
            locked = true;
            [first, second].forEach((index) => {
                setFace(index, true);
                board.children[index].classList.add("is-hint");
            });
            Kit.sound.tone(700, 160, "sine", .1, 1000);
            status.textContent = "Pista: memoriza estas dos cartas.";
            updateStats();
            hintTimer = window.setTimeout(() => {
                [first, second].forEach((index) => {
                    setFace(index, false);
                    board.children[index].classList.remove("is-hint");
                });
                locked = false;
            }, 1100);
        }

        /* ---------- Reinicio ---------- */
        function reset() {
            window.clearTimeout(mismatchTimer);
            window.clearTimeout(hintTimer);
            window.clearTimeout(previewTimer);
            stopClock();
            level = LEVELS[settings.level];
            const symbols = shuffle([...THEMES[settings.theme].symbols]).slice(0, level.pairs);
            cards = shuffle([...symbols, ...symbols]).map((symbol) => ({ symbol, open: false, matched: false }));
            selected = [];
            moves = 0;
            matchedPairs = 0;
            mistakes = 0;
            score = 0;
            combo = 1;
            hintsLeft = HINTS_PER_GAME;
            current = 0;
            playerPairs = [0, 0];
            locked = false;
            over = false;
            elapsed = 0;
            bestScore = Number(Kit.store.get(storageKey(), 0)) || 0;
            timeStat.textContent = settings.mode === "timed" ? `Tiempo: ${formatTime(level.time)}` : "Tiempo: 00:00";
            status.textContent = `${MODES[settings.mode].hint} ${level.pairs} parejas.`;
            board.style.gridTemplateColumns = `repeat(${level.columns}, minmax(0, 1fr))`;
            board.replaceChildren();
            cards.forEach((card, index) => {
                const button = document.createElement("button");
                button.className = "memory-card";
                button.type = "button";
                button.textContent = "?";
                button.setAttribute("aria-label", `Carta ${index + 1}, oculta`);
                button.setAttribute("aria-pressed", "false");
                button.addEventListener("click", () => flip(index));
                board.append(button);
            });
            updateStats();

            if (settings.preview) {
                locked = true;
                cards.forEach((card, index) => setFace(index, true));
                status.textContent = "¡Memoriza las cartas!";
                previewTimer = window.setTimeout(() => {
                    cards.forEach((card, index) => setFace(index, false));
                    locked = false;
                    status.textContent = `${MODES[settings.mode].hint} ${level.pairs} parejas.`;
                }, 1200 + level.pairs * 140);
            }
        }

        /* ---------- Eventos ---------- */
        hintButton.addEventListener("click", useHint);
        const resetButton = document.getElementById("memoryReset");
        if (resetButton) resetButton.addEventListener("click", reset);
        board.addEventListener("keydown", (event) => {
            const buttons = [...board.children];
            const currentIndex = buttons.indexOf(document.activeElement);
            if (currentIndex === -1) return;
            const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: level.columns, ArrowUp: -level.columns }[event.key];
            if (!step) return;
            event.preventDefault();
            const next = currentIndex + step;
            if (next >= 0 && next < buttons.length) buttons[next].focus();
        });

        reset();
    }

    setupMemory();
})();