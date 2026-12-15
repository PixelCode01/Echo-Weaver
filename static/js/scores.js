// High score storage. Talks to the Flask API when it's there and falls back
// to localStorage when it isn't (the GitHub Pages build has no server).
const ScoreStore = (() => {
    const STORAGE_KEY = 'echoWeaverHighscores';
    const MAX_NAME_LENGTH = 20;
    const LEADERBOARD_SIZE = 10;

    let useServer = !window.ECHO_WEAVER_STATIC;

    function cleanName(name) {
        if (typeof name !== 'string') return '';
        return name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH);
    }

    function topScores(entries) {
        const best = new Map();
        (Array.isArray(entries) ? entries : []).forEach(entry => {
            if (!entry) return;
            const name = cleanName(entry.name);
            const score = Number(entry.score);
            if (!name || !Number.isFinite(score) || score < 0) return;
            if (!best.has(name) || score > best.get(name)) best.set(name, Math.floor(score));
        });
        return [...best.entries()]
            .map(([name, score]) => ({ name, score }))
            .sort((a, b) => b.score - a.score)
            .slice(0, LEADERBOARD_SIZE);
    }

    function readLocal() {
        try {
            return topScores(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
        } catch (error) {
            return [];
        }
    }

    function writeLocal(scores) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
        } catch (error) {
            // Private browsing or storage full; the score just won't persist.
        }
    }

    async function list() {
        if (useServer) {
            try {
                const response = await fetch('api/highscores');
                if (response.ok) return topScores(await response.json());
            } catch (error) {
                // fall through to local storage
            }
            useServer = false;
        }
        return readLocal();
    }

    async function submit(name, score) {
        const playerName = cleanName(name) || 'Anonymous';
        if (useServer) {
            try {
                const response = await fetch('api/highscores', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: playerName, score })
                });
                if (response.ok) return true;
                if (response.status === 400) return false;
            } catch (error) {
                // fall through to local storage
            }
            useServer = false;
        }
        writeLocal(topScores([...readLocal(), { name: playerName, score }]));
        return true;
    }

    function savePlayer(name) {
        if (!useServer) return;
        fetch('api/player', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: cleanName(name) })
        }).catch(() => {});
    }

    function render(scores, currentPlayer) {
        const container = document.getElementById('leaderboard');
        if (!container) return;

        let list = document.getElementById('leaderboard-entries');
        if (!list) {
            list = document.createElement('div');
            list.id = 'leaderboard-entries';
            container.appendChild(list);
        }
        list.replaceChildren();

        const ranked = topScores(scores);
        ranked.forEach((entry, index) => {
            const row = document.createElement('div');
            row.className = 'leaderboard-entry';
            if (entry.name === currentPlayer) row.classList.add('current-player');
            row.textContent = `${index + 1}. ${entry.name}`;
            const scoreSpan = document.createElement('span');
            scoreSpan.textContent = entry.score;
            row.appendChild(scoreSpan);
            list.appendChild(row);
        });

        if (ranked.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'leaderboard-entry';
            empty.textContent = 'No high scores yet!';
            list.appendChild(empty);
        }
    }

    return { list, submit, savePlayer, render, topScores };
})();
