# Echo Weaver

A browser arcade game: enemies close in on the core in the middle of the screen, and you draw lines to send sound waves through them.

**Play it:** https://pixelcode01.github.io/Echo-Weaver/

![Echo Weaver gameplay](docs/screenshot.png)

The game itself is plain JavaScript on a canvas (`static/js`). It can be installed as an app from the browser and works offline after the first visit. A small Flask app serves the pages and keeps a shared top-10 leaderboard. The GitHub Pages build has no server, so scores there are saved in your browser's localStorage instead.

## How to Play
- Enemies spawn from the edges and move toward the core.
- Draw a line (with a mouse or touch) and release to unleash a sound wave.
- Use different wave modes for different situations.
- Collect power-ups for temporary boosts.
- Use Echo Burst to clear nearby enemies in emergencies.
- The game gets harder as your score goes up.

## Controls
- **Mouse:** Click and drag to draw a line; release to unleash a wave.
- **Touch:** Tap and drag to draw a line; release to unleash a wave.
- **1, 2, 3:** Switch between wave modes (Normal, Focused, Wide).
- **Triple-tap (mobile):** Cycle through wave modes.
- **SPACE:** Echo Burst (clears nearby enemies).
- **Esc or P:** Pause. Tap the pause box to resume on a touch screen.
- **M:** Sound on or off (also the button in the top right). The setting is remembered.
- **Double-tap core (mobile):** Echo Burst.

## Progress Bars
- **Fever Meter:** Fills as you build combos. When full, you enter Fever Mode for extra power.
- **Echo Burst Cooldown:** Shows when you can use Echo Burst again.
- **Touch Cooldown (mobile):** Shows when you can draw the next wave. The bar fills as you wait.

## Enemy Types (by Score Range)
- **0-10:** Basic Enemy - Simple movement
- **10-20:** Zigzag Enemy - Moves in a zigzag pattern
- **20-45:** Ghost Enemy - Requires multiple hits
- **45-90:** Charger Enemy - Charges at high speed
- **90-150:** Splitter Enemy - Splits into smaller enemies
- **150-220:** Shielded Enemy - Has a protective shield
- **220-300:** Teleporter Enemy - Teleports randomly
- **300-390:** Reflector Enemy - Reflects waves back
- **390-490:** Swarm Enemy - Spawns minions
- **490-600:** TimeBomber Enemy - Explodes after a timer
- **600-720:** Vortex Enemy - Creates a pulling vortex
- **720-850:** Speedster Enemy - Very fast movement
- **850-1000:** SlowTank Enemy - Slow but armored
- **1000+:** Boss Enemy - Large, powerful enemies

## Power-ups
- **Invincibility:** Temporary invincibility for the core.
- **Wave Boost:** Increases wave damage and speed.
- **Slow Time:** Slows down all enemies.
- **Screen Clear:** Destroys all enemies on screen.
- **Wide Waves:** Increases wave width.
- **Time Stop:** Freezes all enemies briefly.
- **Wave Magnet:** Waves attract enemies.
- **Chain Reaction:** Enemy explosions chain to others.
- **Multi Wave:** Creates multiple waves at once.

## Scoring, Combos & Achievements
- Defeating enemies earns points; bosses are worth more.
- Destroying enemies quickly builds combos for bonus points and fills the Fever Meter.
- Critical hits and power-ups can boost your score even more.
- Achievements unlock for high combos, beating bosses and surviving longer.

## Tips
- Use Focused mode for tough enemies and Wide mode for groups.
- Save Echo Burst for emergencies when you're surrounded.
- Grab power-ups early, before enemies get close.
- On mobile, watch the cooldown bar and plan your moves.
- Keep an eye on the Fever Meter for big damage boosts.

## Running locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python run.py
```

Then open http://localhost:5000. Add `?debug` to the URL to log game events to the browser console.

Settings, all optional:

| Variable | Default | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | random per start | Signs the session cookie that remembers the player name |
| `HIGHSCORE_FILE` | `highscores/highscores.json` | Where the leaderboard is stored |
| `FLASK_DEBUG` | off | Set to `1` for the Flask debugger when using `python run.py` |

For a real server, run it under gunicorn: `gunicorn wsgi:application`.

## Project layout

```
app.py                 Flask app: pages, leaderboard and player API
static/js/game.js      Game loop, enemies, waves, scoring
static/js/main.js      Input handling, menus, tutorial
static/js/scores.js    Leaderboard client (server API or localStorage)
static/sw.js           Service worker for offline play
templates/             Game page and guide
scripts/build_static.py  Builds the static site for GitHub Pages
tests/                 API and build tests
```

## Tests

```bash
pip install pytest
pytest
```

CI runs the tests and a syntax check of the JavaScript on every push. Pushes to `main` also rebuild the static site and publish it to the `gh-pages` branch.

## License

MIT, see [LICENSE](LICENSE).
