"use strict";

(() => {
    function setupWhack() {
        const board = document.getElementById("whackBoard");
        const scoreLabel = document.getElementById("whackScore");
        const timeLabel = document.getElementById("whackTime");
        const status = document.getElementById("whackStatus");
        const startButton = document.getElementById("whackStart");
        const holeCountSelect = document.getElementById("whackHoleCount");
        const allowedHoleCounts = [4, 9, 16, 25];
        let score = 0;
        let timeLeft = 30;
        let activeHole = -1;
        let holeCount = Number(holeCountSelect.value);
        let running = false;
        let moleTimer = 0;
        let clockTimer = 0;

        function setMole(index) {
            activeHole = index;
            [...board.children].forEach((hole, holeIndex) => {
                const active = holeIndex === index;
                hole.classList.toggle("has-mole", active);
                hole.setAttribute("aria-label", `Agujero ${holeIndex + 1}${active ? ", topo" : ""}`);
            });
        }

        function finish() {
            running = false;
            window.clearInterval(moleTimer);
            window.clearInterval(clockTimer);
            setMole(-1);
            startButton.textContent = "Volver a jugar";
            status.textContent = `¡Tiempo! Has atrapado ${score} ${score === 1 ? "topo" : "topos"}.`;
        }

        function start() {
            window.clearInterval(moleTimer);
            window.clearInterval(clockTimer);
            score = 0;
            timeLeft = 30;
            running = true;
            scoreLabel.textContent = "0";
            timeLabel.textContent = "30";
            startButton.textContent = "En partida";
            status.textContent = "¡Rápido! Los topos no esperan.";
            setMole(Math.floor(Math.random() * board.children.length));
            moleTimer = window.setInterval(() => {
                if (!running) return;
                let nextHole = Math.floor(Math.random() * board.children.length);
                if (board.children.length > 1 && nextHole === activeHole) nextHole = (nextHole + 1) % board.children.length;
                setMole(nextHole);
            }, 650);
            clockTimer = window.setInterval(() => {
                timeLeft -= 1;
                timeLabel.textContent = String(timeLeft);
                if (timeLeft <= 0) finish();
            }, 1000);
        }

        function createHoles(count) {
            board.replaceChildren();
            board.style.setProperty("--whack-columns", String(Math.sqrt(count)));
            board.setAttribute("aria-label", `Tablero de topos con ${count} agujeros`);
            for (let index = 0; index < count; index += 1) {
                const hole = document.createElement("button");
                hole.type = "button";
                hole.className = "whack-hole";
                hole.setAttribute("aria-label", `Agujero ${index + 1}`);
                hole.addEventListener("click", () => {
                    if (!running || activeHole !== index) return;
                    score += 1;
                    scoreLabel.textContent = String(score);
                    status.textContent = score % 5 === 0 ? `¡Racha de ${score}! Sigue así.` : "¡Bien atrapado!";
                    setMole(-1);
                });
                board.append(hole);
            }
        }

        document.addEventListener("change", (event) => {
            const select = event.target;
            if (!(select instanceof HTMLSelectElement) || select.id !== "whackHoleCount") return;
            const requestedCount = Number(select.value);
            if (!allowedHoleCounts.includes(requestedCount)) {
                select.value = String(holeCount);
                return;
            }
            window.clearInterval(moleTimer);
            window.clearInterval(clockTimer);
            running = false;
            score = 0;
            timeLeft = 30;
            holeCount = requestedCount;
            scoreLabel.textContent = "0";
            timeLabel.textContent = "30";
            startButton.textContent = "Empezar";
            status.textContent = `Tienes 30 segundos. ¡A por ellos! (${holeCount} agujeros)`;
            createHoles(holeCount);
            setMole(-1);
        });

        createHoles(holeCount);
        startButton.addEventListener("click", start);
        startButton.textContent = "Empezar";
        setMole(-1);
    }

    setupWhack();
})();
