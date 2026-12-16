import pytest

import app as app_module
from app import app


@pytest.fixture
def client(tmp_path):
    app.config["TESTING"] = True
    app.config["HIGHSCORE_FILE"] = str(tmp_path / "highscores.json")
    with app.test_client() as client:
        yield client


def post_score(client, name, score):
    return client.post("/api/highscores", json={"name": name, "score": score})


def test_pages_render(client):
    assert client.get("/").status_code == 200
    assert client.get("/guide").status_code == 200
    assert client.get("/health").get_json() == {"status": "healthy"}


def test_empty_leaderboard(client):
    assert client.get("/api/highscores").get_json() == []


def test_scores_are_sorted_and_keep_best_per_player(client):
    post_score(client, "ana", 10)
    post_score(client, "ben", 30)
    post_score(client, "ana", 25)
    post_score(client, "ana", 5)
    assert client.get("/api/highscores").get_json() == [
        {"name": "ben", "score": 30},
        {"name": "ana", "score": 25},
    ]


def test_leaderboard_is_capped(client):
    for i in range(15):
        post_score(client, f"p{i}", i)
    scores = client.get("/api/highscores").get_json()
    assert len(scores) == app_module.LEADERBOARD_SIZE
    assert scores[0] == {"name": "p14", "score": 14}


@pytest.mark.parametrize("score", ["lots", None, -5, True, 10**9])
def test_rejects_bad_scores(client, score):
    response = post_score(client, "ana", score)
    assert response.status_code == 400
    assert client.get("/api/highscores").get_json() == []


def test_names_are_trimmed_and_shortened(client):
    post_score(client, "   a   very    long name that goes on   ", 1)
    name = client.get("/api/highscores").get_json()[0]["name"]
    assert name == "a very long name tha"


def test_missing_name_falls_back_to_session_then_anonymous(client):
    post_score(client, "", 3)
    assert client.get("/api/highscores").get_json()[0]["name"] == "Anonymous"

    client.post("/api/player", json={"name": "zoe"})
    assert client.get("/api/player").get_json() == {"name": "zoe"}
    post_score(client, None, 7)
    assert client.get("/api/highscores").get_json()[0] == {"name": "zoe", "score": 7}


def test_corrupt_file_is_treated_as_empty(client):
    with open(app.config["HIGHSCORE_FILE"], "w") as f:
        f.write("{not json")
    assert client.get("/api/highscores").get_json() == []
    assert post_score(client, "ana", 1).status_code == 200


def test_unknown_api_route_is_404_json(client):
    response = client.get("/api/nope")
    assert response.status_code == 404
    assert response.get_json() == {"error": "not found"}


def test_static_build(tmp_path):
    from scripts.build_static import build

    out = tmp_path / "site"
    build(str(out))
    index = (out / "index.html").read_text()
    assert "window.ECHO_WEAVER_STATIC = true" in index
    assert 'src="/static/' not in index
    assert (out / "guide.html").exists()
    assert (out / "static" / "js" / "scores.js").exists()


def test_service_worker_and_manifest_are_served_from_root(client):
    sw = client.get("/sw.js")
    assert sw.status_code == 200
    assert "javascript" in sw.headers["Content-Type"]
    assert sw.headers["Cache-Control"] == "no-cache"
    manifest = client.get("/manifest.webmanifest")
    assert manifest.status_code == 200
    assert manifest.get_json()["name"] == "Echo Weaver"
    page = client.get("/").get_data(as_text=True)
    assert 'rel="manifest"' in page and "serviceWorker.register" in page


def test_static_build_includes_pwa_files(tmp_path):
    from scripts.build_static import build

    build(str(tmp_path))
    assert (tmp_path / "sw.js").exists()
    assert (tmp_path / "manifest.webmanifest").exists()
    index = (tmp_path / "index.html").read_text()
    assert 'href="manifest.webmanifest"' in index
    assert "register('sw.js')" in index


def test_bad_json_bodies_get_400_not_500(client):
    for body in ('{"name": "x", "score": NaN}', '{"name": "x", "score": Infinity}', '[1, 2]', '"text"'):
        res = client.post("/api/highscores", data=body, content_type="application/json")
        assert res.status_code == 400, body
    res = client.post("/api/player", data="[1]", content_type="application/json")
    assert res.status_code == 400
