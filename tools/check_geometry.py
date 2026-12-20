#!/usr/bin/env python3
"""Backwards-compatibility check: component boxes and pipe paths of every example config.

Loads each config in headless Chrome (no Home Assistant needed), records where every component
sits (with default sizes resolved) and the path of every pipe, and compares that with
tests/geometry/<name>.json. A difference means an existing diagram would look different after
the change: fix the change, or, if it is intended (before 1.0), run with --update.
"""

import argparse
import html
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
SNAP = ROOT / "tests" / "geometry"
CONFIGS = sorted(ROOT.glob("examples/*.yaml")) + sorted(ROOT.glob("tests/agent/*/agent-config.yaml"))


def geometry(path):
    cfg = yaml.safe_load(path.read_text())
    cfg["theme"] = "industrial"  # geometry is the same in every theme; avoids loading theme files
    page = f"""<!doctype html><html><body>
<script>class HaCard extends HTMLElement{{}};customElements.define('ha-card',HaCard);</script>
<script type="module" src="{(ROOT / 'dist' / 'pipeworks-card.js').as_uri()}"></script>
<pipeworks-card id=c></pipeworks-card><pre id=out></pre>
<script type="module">
const out = document.getElementById('out');
try {{
  await customElements.whenDefined('pipeworks-card');
  const c = document.getElementById('c');
  c.setConfig({json.dumps(cfg)});
  c.hass = {{ states: {{}}, locale: {{ language: 'en' }}, themes: {{ darkMode: true }}, callWS: async () => ({{}}) }};
  await new Promise((r) => setTimeout(r, 500));
  const svg = c.shadowRoot.querySelector('svg.pw-main');
  const comps = Object.fromEntries(Object.values(c._comps).map((k) => [k.id, [k.type, k.at, k.size]]));
  const pipes = [...svg.querySelectorAll('.pipe > .pipe-bg')].map((p) => p.getAttribute('d'));
  out.textContent = JSON.stringify({{ viewBox: svg.getAttribute('viewBox'), components: comps, pipes }});
}} catch (e) {{ out.textContent = JSON.stringify({{ error: String(e) }}); }}
</script></body></html>"""
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "g.html"
        f.write_text(page)
        dom = subprocess.run([CHROME, "--headless", "--disable-gpu", "--virtual-time-budget=3000",
                              "--allow-file-access-from-files", "--dump-dom", f.as_uri()],
                             check=True, capture_output=True, text=True).stdout
    m = re.search(r'<pre id="out">(.*?)</pre>', dom, re.S)
    return json.loads(html.unescape(m.group(1))) if m and m.group(1) else {"error": "no output"}


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--update", action="store_true", help="write the current geometry as the new reference")
    a = ap.parse_args()
    SNAP.mkdir(parents=True, exist_ok=True)
    failed = 0
    for path in CONFIGS:
        name = path.stem if path.parent.name == "examples" else path.parent.name
        got = geometry(path)
        ref = SNAP / f"{name}.json"
        if "error" in got:
            print(f"ERROR {name}: {got['error']}")
            failed += 1
        elif a.update or not ref.exists():
            ref.write_text(json.dumps(got, indent=1, ensure_ascii=False) + "\n")
            print(f"wrote {ref.relative_to(ROOT)}")
        elif json.loads(ref.read_text()) != got:
            want = json.loads(ref.read_text())
            diff = [k for k in want["components"] if want["components"][k] != got["components"].get(k)]
            more = "" if want["pipes"] == got["pipes"] else ", pipe paths"
            print(f"CHANGED {name}: {', '.join(diff) or 'viewBox'}{more}")
            failed += 1
        else:
            print(f"ok {name}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
