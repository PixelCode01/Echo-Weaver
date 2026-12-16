import json
import logging
import math
import os
import secrets
import threading

from flask import Flask, jsonify, render_template, request, send_from_directory, session

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MAX_NAME_LENGTH = 20
MAX_SCORE = 1_000_000
LEADERBOARD_SIZE = 10

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
app.config["HIGHSCORE_FILE"] = os.environ.get(
    "HIGHSCORE_FILE", os.path.join(BASE_DIR, "highscores", "highscores.json")
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

_scores_lock = threading.Lock()


def clean_name(value):
    """Return a trimmed player name, or None if it isn't usable."""
    if not isinstance(value, str):
        return None
    name = " ".join(value.split())[:MAX_NAME_LENGTH]
    return name or None


def clean_score(value):
    """Return the score as an int, or None if it isn't a sane number."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    if isinstance(value, float) and not math.isfinite(value):  # NaN and Infinity parse as JSON here
        return None
    score = int(value)
    if score < 0 or score > MAX_SCORE:
        return None
    return score


def top_scores(entries):
    """Keep each player's best score and return the top of the table."""
    best = {}
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        name = clean_name(entry.get("name"))
        score = clean_score(entry.get("score"))
        if name is None or score is None:
            continue
        if name not in best or score > best[name]:
            best[name] = score
    ranked = sorted(best.items(), key=lambda item: item[1], reverse=True)
    return [{"name": n, "score": s} for n, s in ranked[:LEADERBOARD_SIZE]]


def load_scores():
    path = app.config["HIGHSCORE_FILE"]
    try:
        with open(path) as f:
            data = json.load(f)
    except FileNotFoundError:
        return []
    except (OSError, json.JSONDecodeError) as exc:
        logger.warning("Could not read %s: %s", path, exc)
        return []
    return top_scores(data) if isinstance(data, list) else []


def write_scores(scores):
    path = app.config["HIGHSCORE_FILE"]
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp_path = path + ".tmp"
    with open(tmp_path, "w") as f:
        json.dump(scores, f, indent=2)
    os.replace(tmp_path, path)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/guide")
def guide():
    return render_template("guide.html")


# The service worker and manifest are served from the site root so the worker
# can control every page, not just /static/.
@app.route("/sw.js")
def service_worker():
    response = send_from_directory(app.static_folder, "sw.js", mimetype="text/javascript")
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.route("/manifest.webmanifest")
def manifest():
    return send_from_directory(app.static_folder, "manifest.webmanifest", mimetype="application/manifest+json")


@app.route("/api/highscores", methods=["GET"])
def get_highscores():
    return jsonify(load_scores())


@app.route("/api/highscores", methods=["POST"])
def save_highscore():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        data = {}
    name = clean_name(data.get("name")) or clean_name(session.get("player_name")) or "Anonymous"
    score = clean_score(data.get("score"))
    if score is None:
        return jsonify({"success": False, "error": "score must be a number"}), 400

    with _scores_lock:
        scores = load_scores()
        scores.append({"name": name, "score": score})
        scores = top_scores(scores)
        write_scores(scores)

    return jsonify({"success": True, "highscores": scores})


@app.route("/api/player", methods=["GET"])
def get_player():
    return jsonify({"name": session.get("player_name", "")})


@app.route("/api/player", methods=["POST"])
def save_player():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        data = {}
    name = clean_name(data.get("name"))
    if name is None:
        return jsonify({"success": False, "error": "name is required"}), 400
    session["player_name"] = name
    return jsonify({"success": True, "name": name})


@app.route("/health")
def health_check():
    return jsonify({"status": "healthy"})


@app.errorhandler(404)
def page_not_found(_error):
    if request.path.startswith("/api/"):
        return jsonify({"error": "not found"}), 404
    return render_template("index.html"), 404


if __name__ == "__main__":
    app.run(debug=os.environ.get("FLASK_DEBUG") == "1", host="0.0.0.0", port=5000)
