"use strict";

(() => {
    const gameLabels = {
        merge: "Fusión de bolas",
        catch: "Laberinto circular",
        breaker: "Rompebloques",
        drift: "Drift GP",
        snake: "Snake Neon",
        pong: "Pong",
        doom: "Doom",
        invaders: "Invasores espaciales",
        maze: "Laberinto voraz",
        bubble: "Burbuja Pop",
        memory: "Memoria",
        tictactoe: "Tres en raya",
        "2048": "2048",
        tetris: "Tetris",
        blockblast: "Block Blast",
        mines: "Buscaminas",
        simon: "Simon",
        whack: "Golpea al topo",
        mutiny: "Pirate King",
        golf: "Mini Golf",
        mine: "Derrumbe",
        swing: "Swing",
        dragonSky: "Dragon Sky",
        wordle: "Palabra oculta",
        klondike: "Solitario",
        mahjong: "Mahjong",
        sudoku: "Sudoku",
        chess: "Ajedrez",
        crosswords: "Palabras cruzadas",
        wordsearch: "Sopa de letras",
        crossword: "Crucigrama",
        colorbynumber: "Pintar por número",
        ice: "Ice"
    };
    const gameDescriptions = {
        merge: "Combina bolas del mismo valor y descubre hasta dónde puede crecer tu cadena.",
        catch: "Inclina el laberinto, esquiva los muros y encuentra la salida.",
        breaker: "Mueve la pala, devuelve la bola y limpia el tablero.",
        drift: "Personaliza tu coche y reta hasta a 10 rivales CPU en ocho circuitos.",
        snake: "Recoge energía, crece y evita chocar contigo mismo.",
        pong: "Devuelve la pelota y reta a la máquina o a otra persona.",
        doom: "Explora una arena retro en primera persona y elimina a todos los objetivos.",
        invaders: "Despeja oleadas de enemigos geométricos y protege tu nave.",
        maze: "Recoge todos los núcleos y evita que los centinelas te alcancen.",
        bubble: "Apunta, dispara y agrupa burbujas del mismo color.",
        memory: "Encuentra las parejas y pon a prueba tu memoria.",
        tictactoe: "Piensa tus jugadas y reta a la máquina.",
        "2048": "Une fichas iguales y alcanza la casilla 2048.",
        tetris: "Gira y encaja las piezas antes de que se llene el tablero.",
        blockblast: "Coloca piezas para despejar filas y columnas.",
        mines: "Despeja el campo, cuenta las pistas y marca las minas.",
        simon: "Memoriza la secuencia de luces y repítela sin equivocarte.",
        whack: "Elige el tamaño del tablero y atrapa tantos topos como puedas.",
        mutiny: "Lidera a tu tripulación, saquea islas y enfréntate a otras bandas.",
        golf: "Recorre paisajes, supera hoyos y colecciona pelotas únicas.",
        mine: "Explora las galerías, supera sus niveles y domina los controles.",
        swing: "Elige una sala y guía a Baba Botín hasta el tesoro.",
        dragonSky: "Vuela por cinco reinos, esquiva enemigos y despierta al guardián.",
        wordle: "Adivina la palabra oculta en seis intentos.",
        klondike: "Ordena las cartas por palo y descubre las siete columnas.",
        mahjong: "Retira las fichas libres por parejas y despeja el tablero.",
        sudoku: "Completa la cuadrícula sin repetir cifras en filas ni columnas.",
        chess: "Juega por turnos, captura piezas y protege al rey.",
        crosswords: "Descifra palabras y colócalas para que se crucen en el tablero.",
        wordsearch: "Encuentra todas las palabras escondidas en la cuadrícula.",
        crossword: "Resuelve las pistas y completa las palabras que se cruzan.",
        colorbynumber: "Elige un color y pinta cada casilla según su número.",
        ice: "Una nueva aventura helada. Próximamente."
    };
    const welcomeMarks = {
        merge: "✳", catch: "◌", breaker: "▦", drift: "↗", snake: "⌁",
        pong: "◒", doom: "D", invaders: "✦", maze: "⌖", bubble: "◉", memory: "▤", tictactoe: "×", "2048": "2⁴",
        tetris: "▥", blockblast: "▦", mines: "✹", simon: "◉",
        whack: "✦", mutiny: "☠", golf: "⚑", mine: "⛏", swing: "↻", dragonSky: "◇",
        wordle: "⌨", klondike: "♠", mahjong: "萬", sudoku: "▦", chess: "♞",
        crosswords: "✚", wordsearch: "⌕", crossword: "▦", colorbynumber: "▧", ice: "❄"
    };
    const welcomeAccents = {
        merge: "#bf83ff", catch: "#48e4d3", breaker: "#ff9d72", drift: "#ff786e",
        snake: "#65edbc", pong: "#53ddec", doom: "#ff785e", invaders: "#77e9d2", maze: "#ba9aff", bubble: "#e59aff", memory: "#f6ca70", tictactoe: "#f095c5",
        "2048": "#ffbd67", tetris: "#76c9ff", blockblast: "#9b8cff", mines: "#8ed89c",
        simon: "#eaa5ff", whack: "#f6a66f", mutiny: "#f2bd61", golf: "#8edc98",
        mine: "#ffc75e", swing: "#a9e76e", dragonSky: "#80d9ff", wordle: "#8ed89c", klondike: "#dcae6c",
        mahjong: "#e7c779", sudoku: "#79c8df", chess: "#c5cf9b",
        crosswords: "#f39b76", wordsearch: "#80d9b2", crossword: "#9bb7ff", colorbynumber: "#e7b4ff",
        ice: "#80d9ff"
    };
    const nativeWelcomeGames = new Set(["drift", "golf", "mine", "mutiny", "doom", "invaders", "maze", "bubble", "dragonSky"]);
    const startSelectors = {
        snake: "#snakeStart",
        pong: "#pongStart",
        simon: "#simonStart",
        whack: "#whackStart"
    };
    const gameButtons = [...document.querySelectorAll("[data-start-game]")];
    const player = document.getElementById("gamePlayer");
    const playerTitle = document.getElementById("playerTitle");
    const frame = document.getElementById("gameFrame");
    const status = document.getElementById("gameStatus");
    const restartButton = document.getElementById("restartGame");
    const fullscreenButton = document.getElementById("fullscreenGame");
    let activeGame = "";
    let fullscreenFallback = false;
    const visibleGameCards = new Set();

    if (!gameButtons.length || !player || !playerTitle || !frame || !status || !restartButton || !fullscreenButton) return;

    function addWelcomeStyles(doc) {
        if (doc.getElementById("arcadeWelcomeStyles")) return;
        const style = doc.createElement("style");
        style.id = "arcadeWelcomeStyles";
        style.textContent = `
            .arcade-welcome{position:fixed;z-index:2147483647;inset:0;display:grid;place-items:center;overflow:auto;padding:clamp(16px,4vw,48px);color:#f8f8ff;background:radial-gradient(ellipse at 18% 18%,color-mix(in srgb,var(--welcome-accent) 24%,transparent),transparent 42%),radial-gradient(ellipse at 84% 78%,rgba(51,131,185,.2),transparent 45%),linear-gradient(135deg,#111322,#17192c 52%,#101722);font:500 15px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;isolation:isolate}
            .arcade-welcome:before{position:fixed;z-index:-1;inset:-30%;background:radial-gradient(circle at 30% 45%,color-mix(in srgb,var(--welcome-accent) 12%,transparent),transparent 28%),radial-gradient(circle at 70% 55%,rgba(83,221,236,.09),transparent 34%);content:"";animation:arcade-welcome-glow 14s ease-in-out infinite alternate}
            .arcade-welcome *{box-sizing:border-box}
            .arcade-welcome-card{display:grid;width:min(940px,100%);height:min(620px,calc(100vh - 40px));height:min(620px,calc(100dvh - 40px));grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);grid-template-rows:minmax(0,1fr);overflow:hidden;border:1px solid rgba(255,255,255,.13);border-radius:24px;background:rgba(13,16,30,.88);box-shadow:0 28px 90px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.09);backdrop-filter:blur(20px)}
            .arcade-welcome-hero{position:relative;display:flex;min-height:0;flex-direction:column;justify-content:space-between;overflow:hidden;padding:clamp(26px,4vw,48px);background:linear-gradient(145deg,color-mix(in srgb,var(--welcome-accent) 24%,#18192c),rgba(17,21,36,.58) 70%)}
            .arcade-welcome-hero:after{position:absolute;right:-110px;bottom:-150px;width:340px;aspect-ratio:1;border:1px solid color-mix(in srgb,var(--welcome-accent) 44%,transparent);border-radius:50%;box-shadow:0 0 0 32px color-mix(in srgb,var(--welcome-accent) 6%,transparent),0 0 0 70px color-mix(in srgb,var(--welcome-accent) 4%,transparent);content:""}
            .arcade-welcome-kicker{position:relative;z-index:1;margin:0;color:rgba(239,241,255,.68);font-size:10px;font-weight:800;letter-spacing:.2em;text-transform:uppercase}
            .arcade-welcome-mark{position:relative;z-index:1;display:grid;width:92px;aspect-ratio:1;place-items:center;border:1px solid color-mix(in srgb,var(--welcome-accent) 64%,white 12%);border-radius:26px;background:color-mix(in srgb,var(--welcome-accent) 19%,#1b2034);box-shadow:0 18px 50px color-mix(in srgb,var(--welcome-accent) 20%,transparent),inset 0 1px rgba(255,255,255,.3);color:var(--welcome-accent);font-size:46px;font-weight:800;transform:rotate(-7deg)}
            .arcade-welcome-heading{position:relative;z-index:1;margin-top:32px}
            .arcade-welcome-heading h1{margin:0;color:#fff;font-size:clamp(34px,5vw,58px);font-weight:850;letter-spacing:-.07em;line-height:.98}
            .arcade-welcome-heading p{max-width:380px;margin:17px 0 0;color:rgba(239,241,255,.72);font-size:14px;line-height:1.75}
            .arcade-welcome-caption{position:relative;z-index:1;margin:30px 0 0;color:rgba(239,241,255,.48);font-size:9px;font-weight:800;letter-spacing:.18em;text-transform:uppercase}
            .arcade-welcome-settings{display:flex;min-height:0;flex-direction:column;overflow:auto;padding:clamp(26px,4vw,46px)}
            .arcade-welcome-settings-head{margin-bottom:24px}
            .arcade-welcome-settings-head span{color:var(--welcome-accent);font-size:9px;font-weight:850;letter-spacing:.19em;text-transform:uppercase}
            .arcade-welcome-settings-head h2{margin:8px 0 0;color:#f8f8ff;font-size:25px;letter-spacing:-.05em;line-height:1.1}
            .arcade-welcome-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
            .arcade-welcome-field{display:flex;min-width:0;flex-direction:column;gap:7px;color:rgba(239,241,255,.78);font-size:11px;font-weight:700}
            .arcade-welcome-field--toggle{min-height:44px;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border:1px solid rgba(255,255,255,.11);border-radius:10px;background:rgba(255,255,255,.035)}
            .arcade-welcome select,.arcade-welcome input{width:100%;min-width:0;min-height:42px;padding:9px 11px;border:1px solid rgba(255,255,255,.15)!important;border-radius:10px!important;background:#202438!important;color:#fff!important;font:600 12px/1.3 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif!important}
            .arcade-welcome select:focus-visible,.arcade-welcome input:focus-visible,.arcade-welcome button:focus-visible{outline:2px solid var(--welcome-accent);outline-offset:3px}
            .arcade-welcome input[type=checkbox]{width:20px;min-width:20px;height:20px;min-height:20px;accent-color:var(--welcome-accent)}
            .arcade-welcome input[type=range]{padding:0;accent-color:var(--welcome-accent)}
            .arcade-welcome-actions{display:flex;align-items:center;gap:14px;margin-top:auto;padding-top:24px}
            .arcade-welcome-start{display:flex;min-height:48px;align-items:center;justify-content:center;gap:14px;padding:0 20px;border:0;border-radius:12px;background:var(--welcome-accent);box-shadow:0 9px 28px color-mix(in srgb,var(--welcome-accent) 30%,transparent);color:#10121c;font:850 12px/1 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;transition:filter .2s ease,transform .2s ease}
            .arcade-welcome-start:hover{filter:brightness(1.12);transform:translateY(-2px)}
            @keyframes arcade-welcome-glow{to{transform:translate3d(3%, -2%, 0) scale(1.08)}}
            @media(max-width:680px){.arcade-welcome-card{height:min(760px,calc(100vh - 24px));height:min(760px,calc(100dvh - 24px));grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}.arcade-welcome-hero{min-height:0;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:18px;padding:24px}.arcade-welcome-mark{grid-row:span 2;width:64px;border-radius:20px;font-size:34px}.arcade-welcome-heading{margin:0}.arcade-welcome-heading h1{font-size:clamp(30px,8vw,42px)}.arcade-welcome-heading p{margin-top:8px;font-size:12px}.arcade-welcome-caption{grid-column:2;margin:0;font-size:8px}.arcade-welcome-settings{min-height:0;padding:24px}.arcade-welcome-settings-head{margin-bottom:17px}.arcade-welcome-settings-head h2{font-size:21px}}
            @media(max-width:420px){.arcade-welcome{padding:10px}.arcade-welcome-card{max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);border-radius:18px}.arcade-welcome-options{grid-template-columns:1fr}.arcade-welcome-settings{padding:18px}.arcade-welcome-hero{padding:19px}.arcade-welcome-actions{align-items:flex-start;flex-direction:column}.arcade-welcome-start{width:100%}}
            @media(prefers-reduced-motion:reduce){.arcade-welcome:before{animation:none}.arcade-welcome-start{transition:none}}
        `;
        doc.head.append(style);
    }

    function getControlLabel(control) {
        const ariaLabel = control.getAttribute("aria-label");
        if (ariaLabel) return ariaLabel.trim();
        for (const label of control.labels || []) {
            const copy = label.cloneNode(true);
            copy.querySelectorAll("select,input").forEach((element) => element.remove());
            const text = copy.textContent.trim();
            if (text) return text;
        }
        return "";
    }

    function isGameOption(control) {
        return !control.disabled && !control.closest("[hidden], [aria-hidden='true'], .arcade-theme-menu");
    }

    function addWelcomeOptions(doc, win, container) {
        const controls = [...doc.querySelectorAll("select, input[type='checkbox'], input[type='range'], input[type='number']")]
            .filter(isGameOption)
            .slice(0, 16);
        controls.forEach((original, index) => {
            const labelText = getControlLabel(original) || `Opción ${index + 1}`;
            const field = doc.createElement("label");
            field.className = `arcade-welcome-field${original.type === "checkbox" ? " arcade-welcome-field--toggle" : ""}`;
            const label = doc.createElement("span");
            label.textContent = labelText;
            const control = original.cloneNode(true);
            control.removeAttribute("id");
            control.removeAttribute("name");
            if (original instanceof win.HTMLSelectElement) {
                control.value = original.value;
            } else if (original instanceof win.HTMLInputElement) {
                control.value = original.value;
                control.checked = original.checked;
            }
            const sync = (eventName) => {
                if (original instanceof win.HTMLInputElement && original.type === "checkbox") {
                    original.checked = control.checked;
                } else {
                    original.value = control.value;
                }
                original.dispatchEvent(new win.Event(eventName, { bubbles: true }));
            };
            if (control instanceof win.HTMLInputElement && control.type === "range") {
                control.addEventListener("input", () => sync("input"));
                control.addEventListener("change", () => sync("change"));
            } else {
                control.addEventListener("change", () => sync("change"));
            }
            field.append(label, control);
            container.append(field);
        });
        return controls.length;
    }

    function addWelcomeScreen(game) {
        if (nativeWelcomeGames.has(game)) {
            frame.style.visibility = "visible";
            status.textContent = `Menú de bienvenida: ${gameLabels[game]}.`;
            return;
        }
        try {
            const doc = frame.contentDocument;
            const win = frame.contentWindow;
            if (!doc || !doc.body || !doc.head || !win) throw new Error("No se pudo acceder al documento del minijuego.");
            addWelcomeStyles(doc);
            const overlay = doc.createElement("div");
            overlay.className = "arcade-welcome";
            overlay.style.setProperty("--welcome-accent", welcomeAccents[game] || "#8f82ff");
            overlay.setAttribute("role", "dialog");
            overlay.setAttribute("aria-modal", "true");
            overlay.setAttribute("aria-labelledby", "arcadeWelcomeTitle");

            const card = doc.createElement("section");
            card.className = "arcade-welcome-card";
            const hero = doc.createElement("div");
            hero.className = "arcade-welcome-hero";
            const kicker = doc.createElement("p");
            kicker.className = "arcade-welcome-kicker";
            kicker.textContent = "Arkas Play · Minijuego";
            const mark = doc.createElement("div");
            mark.className = "arcade-welcome-mark";
            mark.setAttribute("aria-hidden", "true");
            mark.textContent = welcomeMarks[game] || "✦";
            const heading = doc.createElement("div");
            heading.className = "arcade-welcome-heading";
            const title = doc.createElement("h1");
            title.id = "arcadeWelcomeTitle";
            title.textContent = gameLabels[game];
            const description = doc.createElement("p");
            description.textContent = gameDescriptions[game] || "Prepara tu partida y disfruta del reto.";
            heading.append(title, description);
            const caption = doc.createElement("p");
            caption.className = "arcade-welcome-caption";
            caption.textContent = "Elige tus opciones y empieza cuando quieras";
            hero.append(kicker, mark, heading, caption);

            const settings = doc.createElement("div");
            settings.className = "arcade-welcome-settings";
            const settingsHead = doc.createElement("div");
            settingsHead.className = "arcade-welcome-settings-head";
            const eyebrow = doc.createElement("span");
            eyebrow.textContent = "ANTES DE JUGAR";
            const subheading = doc.createElement("h2");
            subheading.textContent = "Tu partida, a tu manera";
            settingsHead.append(eyebrow, subheading);
            const options = doc.createElement("div");
            options.className = "arcade-welcome-options";
            const optionCount = addWelcomeOptions(doc, win, options);
            if (!optionCount) {
                status.textContent = "";
                return;
            }
            const actions = doc.createElement("div");
            actions.className = "arcade-welcome-actions";
            const start = doc.createElement("button");
            start.className = "arcade-welcome-start";
            start.type = "button";
            start.textContent = "Jugar ahora";
            actions.append(start);
            settings.append(settingsHead, options, actions);
            card.append(hero, settings);
            overlay.append(card);
            doc.body.append(overlay);
            status.textContent = `Menú de bienvenida: ${gameLabels[game]}.`;

            const focusable = [...overlay.querySelectorAll("button, select, input")]
                .filter((element) => !element.disabled);
            const blockGameInput = (event) => {
                if (!overlay.isConnected) return;
                if (event.key === "Tab" && focusable.length) {
                    const first = focusable[0];
                    const last = focusable[focusable.length - 1];
                    if (!overlay.contains(doc.activeElement)) {
                        event.preventDefault();
                        (event.shiftKey ? last : first).focus();
                    } else if (event.shiftKey && doc.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                    } else if (!event.shiftKey && doc.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                    return;
                }
                if (overlay.contains(event.target)) return;
                event.preventDefault();
                event.stopImmediatePropagation();
            };
            doc.addEventListener("keydown", blockGameInput, true);
            overlay.addEventListener("keydown", (event) => event.stopPropagation());
            start.addEventListener("click", () => {
                overlay.remove();
                doc.removeEventListener("keydown", blockGameInput, true);
                const nativeStart = startSelectors[game] && doc.querySelector(startSelectors[game]);
                if (nativeStart) nativeStart.click();
                status.textContent = `Partida lista: ${gameLabels[game]}.`;
            });
            (overlay.querySelector("select, input") || start).focus({ preventScroll: true });
        } catch (error) {
            console.error(`No se pudo mostrar la bienvenida de ${gameLabels[game]}.`, error);
            status.textContent = `No se pudo preparar la bienvenida de ${gameLabels[game]}.`;
        } finally {
            frame.style.visibility = "visible";
        }
    }

    frame.addEventListener("load", () => {
        const doc = frame.contentDocument;
        if (!activeGame || !doc || doc.URL === "about:blank" || doc.URL !== frame.src) return;
        addWelcomeScreen(frame.dataset.game);
    });

    function updateFullscreenButton() {
        const isFullscreen = document.fullscreenElement === player || fullscreenFallback;
        const label = isFullscreen ? "Salir de pantalla completa" : "Pantalla completa";
        fullscreenButton.childNodes[0].textContent = label;
        fullscreenButton.setAttribute("aria-label", label);
        fullscreenButton.setAttribute("aria-pressed", String(isFullscreen));
    }

    function exitFullscreenFallback() {
        fullscreenFallback = false;
        player.classList.remove("game-player--fullscreen");
        updateFullscreenButton();
    }

    function syncCoverFrame(frame, playing) {
        try {
            const doc = frame.contentDocument;
            if (doc && doc.documentElement && doc.head) {
                let style = doc.getElementById("arcadeCoverVisibilityStyles");
                if (!style) {
                    style = doc.createElement("style");
                    style.id = "arcadeCoverVisibilityStyles";
                    style.textContent = "html.arcade-cover-paused *,html.arcade-cover-paused *::before,html.arcade-cover-paused *::after{animation-play-state:paused!important}";
                    doc.head.append(style);
                }
                doc.documentElement.classList.toggle("arcade-cover-paused", !playing);
            }
        } catch (error) {
            // Una portada externa sigue recibiendo el aviso por postMessage.
        }
        if (frame.contentWindow) {
            frame.contentWindow.postMessage({ type: "arkas-cover-visibility", visible: playing }, "*");
        }
    }

    function setCardCoverState(card, visible) {
        if (visible) {
            visibleGameCards.add(card);
            card.classList.add("game-card--visible");
        } else {
            visibleGameCards.delete(card);
        }
        const playing = visible && !activeGame && !document.hidden;
        card.classList.toggle("game-card--cover-active", playing);
        card.querySelectorAll(".game-cover-frame").forEach((cover) => {
            if (cover.dataset.coverVisibilityBound !== "true") {
                cover.dataset.coverVisibilityBound = "true";
                cover.addEventListener("load", () => {
                    syncCoverFrame(cover, card.classList.contains("game-card--cover-active") && !activeGame && !document.hidden);
                });
            }
            syncCoverFrame(cover, playing);
        });
    }

    function updateCoverPlayback() {
        document.querySelectorAll(".game-card").forEach((card) => {
            setCardCoverState(card, visibleGameCards.has(card));
        });
    }

    function observeGameCards() {
        const cards = [...document.querySelectorAll(".game-card")];
        if (!("IntersectionObserver" in window)) {
            let refreshPending = false;
            const refresh = () => {
                if (refreshPending) return;
                refreshPending = true;
                requestAnimationFrame(() => {
                    refreshPending = false;
                    cards.forEach((card) => {
                        const rect = card.getBoundingClientRect();
                        const visible = rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
                        setCardCoverState(card, visible);
                    });
                });
            };
            window.addEventListener("scroll", refresh, { passive: true });
            window.addEventListener("resize", refresh, { passive: true });
            document.addEventListener("visibilitychange", updateCoverPlayback);
            refresh();
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                setCardCoverState(entry.target, entry.isIntersecting && entry.intersectionRatio >= .01);
            });
        }, { threshold: .01 });
        cards.forEach((card) => observer.observe(card));
        document.addEventListener("visibilitychange", updateCoverPlayback);
    }

    function organizeGameCategories() {
        const sourceGrid = document.querySelector(".game-grid");
        if (!sourceGrid) return;

        const classicGames = new Set(["snake", "tetris", "doom", "invaders", "maze", "breaker", "pong", "mines", "tictactoe"]);
        const intelligenceGames = new Set(["merge", "memory", "tictactoe", "2048", "tetris", "blockblast", "mines", "simon", "wordle", "klondike", "mahjong", "sudoku", "chess", "crosswords", "wordsearch", "crossword", "colorbynumber"]);
        const categories = [
            { id: "action", title: "Juegos de acción", description: "Reflejos, movimiento y competición." },
            { id: "intelligence", title: "Juegos de inteligencia", description: "Lógica, memoria y vocabulario." },
            { id: "classics", title: "Juegos clásicos", description: "Los juegos arcade de siempre, reunidos en una sección." }
        ];
        const wrapper = document.createElement("div");
        wrapper.className = "game-categories";
        const categoryGrids = {};

        categories.forEach((category) => {
            const section = document.createElement("section");
            section.className = "game-category";
            section.id = `games-${category.id}`;
            section.setAttribute("aria-labelledby", `category-${category.id}`);

            const heading = document.createElement("div");
            heading.className = "game-category-heading";
            const title = document.createElement("h3");
            title.id = `category-${category.id}`;
            title.textContent = category.title;
            const description = document.createElement("p");
            description.textContent = category.description;
            heading.append(title, description);

            const grid = document.createElement("div");
            grid.className = "game-grid";
            categoryGrids[category.id] = grid;
            section.append(heading, grid);
            wrapper.append(section);
        });

        [...sourceGrid.children].forEach((card) => {
            const button = card.querySelector("[data-start-game]");
            const game = button ? button.dataset.startGame : "";
            const category = classicGames.has(game) ? "classics" : intelligenceGames.has(game) ? "intelligence" : "action";
            const categoryIndex = categoryGrids[category].children.length + 1;
            const label = card.querySelector(".game-card-top span");
            if (label) {
                const description = label.textContent.split("/").slice(1).join("/").trim();
                const prefix = category === "intelligence" ? "I" : "A";
                label.textContent = `${prefix} ${String(categoryIndex).padStart(2, "0")} / ${description}`;
            }
            categoryGrids[category].append(card);
        });
        sourceGrid.replaceWith(wrapper);
    }

    function setupCategoryNavigation() {
        const navigation = document.getElementById("gameCategoryNav");
        const gallery = document.getElementById("juegos");
        if (!navigation || !gallery) return;

        const buttons = [...navigation.querySelectorAll("[data-category-target]")];
        buttons.forEach((button) => {
            button.addEventListener("click", () => {
                const target = document.getElementById(`games-${button.dataset.categoryTarget}`);
                if (!target) return;
                setActiveCategory(button.dataset.categoryTarget);
                const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
            });
        });

        function setActiveCategory(category) {
            buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.categoryTarget === category)));
        }

        const sections = buttons
            .map((button) => document.getElementById(`games-${button.dataset.categoryTarget}`))
            .filter(Boolean);
        setActiveCategory(buttons.find((button) => button.getAttribute("aria-pressed") === "true")?.dataset.categoryTarget || "action");

        if ("IntersectionObserver" in window) {
            const inFocusBand = new Set();
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) inFocusBand.add(entry.target);
                    else inFocusBand.delete(entry.target);
                });
                const focusY = Math.max(120, Math.min(window.innerHeight * .3, 250));
                const active = [...inFocusBand].sort((a, b) =>
                    Math.abs(a.getBoundingClientRect().top - focusY) - Math.abs(b.getBoundingClientRect().top - focusY)
                )[0];
                if (active) setActiveCategory(active.id.replace("games-", ""));
            }, { rootMargin: "-104px 0px -62% 0px", threshold: 0 });
            sections.forEach((section) => observer.observe(section));
        } else {
            let refreshPending = false;
            const refresh = () => {
                if (refreshPending) return;
                refreshPending = true;
                requestAnimationFrame(() => {
                    refreshPending = false;
                    const focusY = Math.max(120, Math.min(window.innerHeight * .3, 250));
                    const active = sections.find((section) => {
                        const rect = section.getBoundingClientRect();
                        return rect.top <= focusY && rect.bottom > focusY;
                    }) || sections.find((section) => section.getBoundingClientRect().top > focusY) || sections[sections.length - 1];
                    if (active) setActiveCategory(active.id.replace("games-", ""));
                });
            };
            window.addEventListener("scroll", refresh, { passive: true });
            window.addEventListener("resize", refresh, { passive: true });
            refresh();
        }
    }

    function gameUrl(game) {
        const gameFolders = {
            snake: "snake-neon",
            pong: "pong",
            doom: "doom",
            invaders: "space-invaders",
            maze: "maze-chase",
            bubble: "bubble-pop",
            memory: "memoria",
            tictactoe: "tres-en-raya",
            "2048": "2048",
            tetris: "tetris",
            blockblast: "block-blast",
            mines: "buscaminas",
            simon: "simon",
            whack: "golpea-al-topo",
            mutiny: "mutiny",
            golf: "mini-golf",
            mine: "mine",
            swing: "swing",
            dragonSky: "dragon sky",
            wordle: "palabra-oculta",
            crosswords: "palabras-cruzadas",
            wordsearch: "sopa-de-letras",
            crossword: "crucigramas",
            colorbynumber: "pintar-por-numero",
            ice: "ice",
            klondike: "windows-classics",
            mahjong: "windows-classics",
            sudoku: "windows-classics",
            chess: "windows-classics"
        };
        const folder = gameFolders[game];
        const page = folder ? `${folder}/index.html` : "../animated_backgrounds/index.html";
        const url = new URL(page, window.location.href);
        if (!folder || folder === "windows-classics") url.searchParams.set("game", game);
        if (game === "swing") url.searchParams.set("autostart", "1");
        return url.href;
    }

    function launchGame(game, scroll = true) {
        if (!Object.prototype.hasOwnProperty.call(gameLabels, game)) return;
        activeGame = game;
        updateCoverPlayback();
        exitFullscreenFallback();
        gameButtons.forEach((button) => {
            const isActive = button.dataset.startGame === game;
            button.setAttribute("aria-pressed", String(isActive));
        });

        fullscreenButton.hidden = false;
        player.hidden = false;
        playerTitle.textContent = gameLabels[game];
        frame.title = `${gameLabels[game]} — Arkas Arcade`;
        frame.dataset.game = game;
        frame.loading = "eager";
        frame.style.visibility = "hidden";
        frame.src = gameUrl(game);
        status.textContent = `Preparando partida: ${gameLabels[game]}.`;
        player.classList.remove("game-player--launching");
        void player.offsetWidth;
        player.classList.add("game-player--launching");

        if (scroll) {
            const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            player.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
        }
    }

    gameButtons.forEach((button) => {
        button.addEventListener("click", () => launchGame(button.dataset.startGame));
    });

    restartButton.addEventListener("click", () => {
        if (!activeGame) return;
        frame.loading = "eager";
        frame.style.visibility = "hidden";
        frame.src = gameUrl(activeGame);
        status.textContent = `Partida reiniciada: ${gameLabels[activeGame]}.`;
    });

    fullscreenButton.addEventListener("click", async () => {
        status.textContent = "";
        if (document.fullscreenElement === player) {
            try {
                await document.exitFullscreen();
            } catch (error) {
                console.error("No se pudo salir de la pantalla completa del juego.", error);
                status.textContent = "No se pudo salir de la pantalla completa.";
            }
            return;
        }
        if (fullscreenFallback) {
            exitFullscreenFallback();
            return;
        }

        try {
            await player.requestFullscreen();
            updateFullscreenButton();
        } catch (error) {
            console.error("No se pudo activar la pantalla completa del juego.", error);
            fullscreenFallback = true;
            player.classList.add("game-player--fullscreen");
            status.textContent = "La pantalla completa del navegador no está disponible; se amplía el juego en esta ventana.";
            updateFullscreenButton();
        }
    });

    document.addEventListener("fullscreenchange", updateFullscreenButton);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && fullscreenFallback) exitFullscreenFallback();
    });

    organizeGameCategories();
    setupCategoryNavigation();
    observeGameCards();

    const requestedGame = new URLSearchParams(window.location.search).get("game");
    if (requestedGame && Object.prototype.hasOwnProperty.call(gameLabels, requestedGame)) {
        launchGame(requestedGame, false);
    }
})();
