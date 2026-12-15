"""Build a static copy of the game for GitHub Pages.

The pages are rendered through the Flask app, links are made relative so the
site works under a project path (/Echo-Weaver/), and scores are kept in the
browser's localStorage since there is no server.

    python scripts/build_static.py [output_dir]
"""
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from app import app  # noqa: E402

PAGES = {"/": "index.html", "/guide": "guide.html"}
STATIC_FLAG = "<script>window.ECHO_WEAVER_STATIC = true;</script>"


def make_relative(html):
    html = html.replace('="/static/', '="static/')
    html = html.replace('href="/manifest.webmanifest"', 'href="manifest.webmanifest"')
    html = html.replace("register('/sw.js')", "register('sw.js')")
    html = html.replace('href="/guide"', 'href="guide.html"')
    html = html.replace('href="/"', 'href="./"')
    return html.replace("</head>", f"    {STATIC_FLAG}\n</head>", 1)


def build(out_dir):
    if os.path.exists(out_dir):
        shutil.rmtree(out_dir)
    shutil.copytree(os.path.join(ROOT, "static"), os.path.join(out_dir, "static"))

    client = app.test_client()
    for route, filename in PAGES.items():
        response = client.get(route)
        if response.status_code != 200:
            raise SystemExit(f"{route} returned {response.status_code}")
        with open(os.path.join(out_dir, filename), "w", encoding="utf-8") as f:
            f.write(make_relative(response.get_data(as_text=True)))

    # The worker has to sit at the site root to control the whole site.
    for name in ("sw.js", "manifest.webmanifest"):
        shutil.copy(os.path.join(ROOT, "static", name), os.path.join(out_dir, name))

    # GitHub Pages runs Jekyll by default, which skips some files.
    open(os.path.join(out_dir, ".nojekyll"), "w").close()
    print(f"Static site written to {out_dir}")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "dist"))
