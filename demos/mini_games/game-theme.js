"use strict";

(() => {
  const query = new URLSearchParams(window.location.search);
  const gameFolders = {
    "2048": "2048",
    "block-blast": "blockblast",
    buscaminas: "mines",
    memoria: "memory",
    "palabra-oculta": "wordle",
    "palabras-cruzadas": "crosswords",
    "sopa-de-letras": "wordsearch",
    crucigramas: "crossword",
    "pintar-por-numero": "colorbynumber",
    pong: "pong",
    simon: "simon",
    "snake-neon": "snake",
    tetris: "tetris",
    "tres-en-raya": "tictactoe",
    doom: "doom",
    "space-invaders": "invaders",
    "maze-chase": "maze",
    "bubble-pop": "bubble",
    "golpea-al-topo": "whack"
  };
  const folder = window.location.pathname.split("/").filter(Boolean).slice(-2, -1)[0];
  let game = gameFolders[folder];

  if (folder === "windows-classics") {
    const classicGame = query.get("game");
    if (["mahjong", "sudoku", "chess"].includes(classicGame)) game = classicGame;
  } else if (folder === "animated_backgrounds") {
    const backgroundGame = query.get("game");
    if (["merge", "breaker"].includes(backgroundGame)) game = backgroundGame;
  }

  if (!game) return;

  const storageKey = `arkas-arcade-theme-${game}`;
  let preferences = {};
  let saved = null;
  try {
    saved = localStorage.getItem(storageKey);
  } catch (error) {
    console.error("No se pudo leer el tema guardado del minijuego.", error);
  }
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) preferences = parsed;
    } catch (error) {
      console.error("No se pudo leer la preferencia de tema guardada.", error);
    }
  }
  if (typeof preferences.color !== "string" || !/^#[\da-f]{6}$/i.test(preferences.color)) {
    delete preferences.color;
  }

  document.body.classList.add("arcade-game-theme");
  document.body.dataset.arcadeGame = game;

  const trigger = document.createElement("button");
  trigger.className = "arcade-theme-trigger";
  trigger.type = "button";
  trigger.setAttribute("aria-label", "Cambiar tema");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", "arcadeThemeMenu");
  trigger.innerHTML = '<span aria-hidden="true">▦</span>';

  const menu = document.createElement("section");
  menu.className = "arcade-theme-menu";
  menu.id = "arcadeThemeMenu";
  menu.hidden = true;
  menu.setAttribute("aria-label", "Tema del juego");
  menu.innerHTML = `
    <h2>Tema del juego</h2>
    <div class="arcade-theme-options">
      <button type="button" data-theme-option="gradient">Degradado</button>
      <button type="button" data-theme-option="white">Pure white</button>
      <button type="button" data-theme-option="black">Pure black</button>
      <button type="button" data-theme-option="neon">Neon</button>
    </div>
    <label class="arcade-custom-color">
      <span>Elegir color principal</span>
      <input type="color" value="#7c5cff" aria-label="Elegir color principal">
    </label>`;
  document.body.append(trigger, menu);

  function applyTheme(mode, color) {
    document.body.dataset.arcadeTheme = mode;
    if (color) document.body.style.setProperty("--arcade-custom-color", color);
    preferences = { mode, color };
    menu.querySelectorAll("[data-theme-option]").forEach((option) => {
      option.setAttribute("aria-pressed", String(option.dataset.themeOption === mode));
    });
    const colorPicker = menu.querySelector('input[type="color"]');
    colorPicker.value = color || "#7c5cff";
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch (error) {
      console.error("No se pudo guardar el tema del minijuego.", error);
    }
  }

  function toggleMenu(open) {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  }

  trigger.addEventListener("click", () => toggleMenu(menu.hidden));
  menu.querySelectorAll("[data-theme-option]").forEach((option) => {
    option.addEventListener("click", () => applyTheme(option.dataset.themeOption, preferences.color));
  });
  menu.querySelector('input[type="color"]').addEventListener("input", (event) => {
    preferences.color = event.currentTarget.value;
    applyTheme("custom", preferences.color);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!menu.hidden && !menu.contains(event.target) && !trigger.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      toggleMenu(false);
      trigger.focus();
    }
  });

  const mode = ["gradient", "white", "black", "neon", "custom"].includes(preferences.mode) ? preferences.mode : "gradient";
  applyTheme(mode, preferences.color);

  if (game === "merge" || game === "breaker") return;

  if (document.querySelector(".game-shell")) {
    const shell = document.querySelector(".game-shell");
    const panel = shell.querySelector(".game-panel");
    if (!panel) return;

    const sidebar = document.createElement("aside");
    sidebar.className = "arcade-game-sidebar";
    if (game === "pong") {
      sidebar.id = "arcadeGameMenu";
      sidebar.setAttribute("aria-label", "Menú de partida");
    }
    const backLink = shell.querySelector(".game-heading > a");
    if (backLink) {
      backLink.classList.add("arcade-game-back");
      document.body.append(backLink);
    }
    const title = shell.querySelector(".game-heading h1");
    const instructions = shell.querySelector(".game-instructions");
    if (title) sidebar.append(title);
    if (instructions) sidebar.append(instructions);

    const boardArea = document.createElement("div");
    boardArea.className = "arcade-board-area";
    if (game === "wordle") boardArea.classList.add("arcade-board-area--wordle");
    if (game === "pong") document.body.classList.add("arcade-game-menu-collapsed");
    const boardSelectors = {
      "2048": [".tile-board"],
      blockblast: [".block-board"],
      mines: [".mines-board"],
      memory: [".memory-board"],
      wordle: [".wordle-board", ".wordle-keyboard"],
      crosswords: [".word-cross-board"],
      wordsearch: [".word-search-board"],
      crossword: [".clue-crossword-board"],
      colorbynumber: [".color-number-board"],
      pong: ["#pongCanvas"],
      snake: ["#snakeCanvas"],
      tetris: [".tetris-board"],
      tictactoe: [".tic-tac-toe-board"],
      whack: [".whack-board"],
      simon: [".simon-wrap"],
      doom: ["#doomCanvas"],
      invaders: ["#invadersCanvas"],
      maze: ["#mazeCanvas"],
      bubble: ["#bubbleCanvas"]
    };
    (boardSelectors[game] || []).forEach((selector) => {
      const element = panel.querySelector(selector);
      if (element) boardArea.append(element);
    });

    const sidebarSelectors = {
      blockblast: [".block-hud", ".block-status", ".block-tray", ".block-hint"],
      pong: [".pong-touch-controls"],
      simon: [".game-options", ".game-stats", ".simon-dots", ".simon-timebar", ".simon-footer", ".simon-status"],
      snake: [".direction-pad"],
      tetris: [".tetris-sidebar", ".tetris-touch", ".tetris-status", ".tetris-hint"],
      wordle: [".wordle-answer"],
      crosswords: [".word-cross-clues", ".word-cross-status", ".word-cross-actions"],
      wordsearch: [".word-search-list", ".word-search-status", ".word-search-actions"],
      crossword: [".crossword-clues", ".crossword-status", ".crossword-actions"],
      colorbynumber: [".color-number-palette", ".color-number-status", ".color-number-actions"],
      doom: [".doom-hud", ".doom-status", ".doom-actions", ".control-hint"],
      invaders: [".invaders-hud", ".invaders-status", ".invaders-actions", ".invaders-controls", ".control-hint"],
      maze: [".maze-hud", ".maze-status", ".maze-actions", ".maze-controls", ".control-hint"],
      bubble: [".bubble-hud", ".bubble-status", ".bubble-actions", ".bubble-controls", ".control-hint"]
    };
    (sidebarSelectors[game] || []).forEach((selector) => {
      const element = panel.querySelector(selector);
      if (element) sidebar.append(element);
    });

    [...panel.children].forEach((element) => {
      if (element.parentElement !== panel) return;
      if (!element.children.length && !element.textContent.trim()) {
        element.remove();
      } else {
        sidebar.append(element);
      }
    });
    shell.remove();
    document.body.append(boardArea, sidebar);
    if (game === "pong") {
      const menuTrigger = document.createElement("button");
      menuTrigger.className = "arcade-menu-trigger";
      menuTrigger.type = "button";
      menuTrigger.textContent = "☰";
      menuTrigger.setAttribute("aria-label", "Abrir menú de Pong");
      menuTrigger.setAttribute("aria-controls", sidebar.id);
      menuTrigger.setAttribute("aria-expanded", "false");
      document.body.append(menuTrigger);
      const setMenuOpen = (open) => {
        document.body.classList.toggle("arcade-game-menu-open", open);
        document.body.classList.toggle("arcade-game-menu-collapsed", !open);
        menuTrigger.setAttribute("aria-expanded", String(open));
        menuTrigger.setAttribute("aria-label", `${open ? "Cerrar" : "Abrir"} menú de Pong`);
        menuTrigger.textContent = open ? "×" : "☰";
      };
      menuTrigger.addEventListener("click", () => {
        setMenuOpen(document.body.classList.contains("arcade-game-menu-collapsed"));
      });
      document.addEventListener("pointerdown", (event) => {
        if (!document.body.classList.contains("arcade-game-menu-open")) return;
        if (!sidebar.contains(event.target) && !menuTrigger.contains(event.target)) setMenuOpen(false);
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && document.body.classList.contains("arcade-game-menu-open")) {
          setMenuOpen(false);
          menuTrigger.focus();
        }
      });
    }
  } else if (game === "mahjong" || game === "sudoku" || game === "chess") {
    const shell = document.querySelector(".classic-shell");
    if (!shell) return;
    const sidebar = document.createElement("aside");
    sidebar.className = "arcade-game-sidebar";
    const title = shell.querySelector(".classic-title");
    const backLink = shell.querySelector(".classic-back");
    const restart = shell.querySelector(".classic-new-game");
    const status = shell.querySelector(".classic-status");
    const controls = shell.querySelector(".classic-controls");
    const boardArea = document.createElement("div");
    boardArea.className = "arcade-board-area";
    const board = shell.querySelector(".classic-board");
    if (backLink) {
      backLink.classList.add("arcade-game-back");
      document.body.append(backLink);
    }
    if (title) sidebar.append(title);
    if (restart) sidebar.append(restart);
    if (status) sidebar.append(status);
    if (controls) sidebar.append(controls);
    if (board) boardArea.append(board);
    shell.remove();
    document.body.append(boardArea, sidebar);
  }
})();
