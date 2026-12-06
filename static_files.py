"""The files the chat's browser needs, served by Render itself.

GitHub Pages cannot be reached from Cameroon (docs/REACHABILITY_CAMEROON.md, 6 December
2026), and the chat used to fetch say.js, the recordings and Gentium from nepem.org, so
there it had no voice and the wrong typeface. Streamlit serves a folder called `static/`
beside the app at /app/static/ (server.enableStaticServing in .streamlit/config.toml).

One source per file. say.js, audio/ and fonts/*.woff2 stay where they are, and the
nepem.org workflow publishes those same files. This copies them into static/ once per
process, at the first page load, so the Render copy and the nepem.org copy are always
the same file from the same commit. static/ is in .gitignore: never edit it, never
commit it. Streamlit refuses a link that points outside static/, which is why this is
a copy and not a link.

If the copy fails the chat still works: it is logged, and the page simply has no sound
and falls back to the phone's own serif. The tap-to-hear line under a reply is shown by
say.js only when the words it names are actually underlined, so a failed copy never
leaves the page telling someone to tap words that cannot be tapped.
"""

import logging
import os
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(HERE, "static")
URL = "/app/static/"

# source (relative to the repo) -> path inside static/
FILES = {
    "say.js": "say.js",
    "fonts/gentium-book-plus-400.woff2": "fonts/gentium-book-plus-400.woff2",
    "fonts/gentium-book-plus-700.woff2": "fonts/gentium-book-plus-700.woff2",
}
DIRS = {"audio": "audio"}

log = logging.getLogger("nepem.static")
_done = None


def mirror(force=False):
    """Copy the served files into static/, once per process. Returns True if every file
    is in place. Never raises: a failure is logged and the chat carries on without sound."""
    global _done
    if _done is not None and not force:
        return _done
    try:
        os.makedirs(STATIC, exist_ok=True)
        for src, dst in FILES.items():
            out = os.path.join(STATIC, dst)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            shutil.copyfile(os.path.join(HERE, src), out)
        for src, dst in DIRS.items():
            shutil.copytree(os.path.join(HERE, src), os.path.join(STATIC, dst),
                            dirs_exist_ok=True)
        _done = True
        log.warning("Nepem static: say.js, audio and fonts copied to %s", STATIC)
    except Exception as e:  # noqa: BLE001 - anything here must not stop the chat
        _done = False
        log.error("Nepem static: COPY FAILED, the chat will have no sound and no Gentium: "
                  "%s: %s", type(e).__name__, e)
    return _done
