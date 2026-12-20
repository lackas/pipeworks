#!/usr/bin/env python3
"""Check a Pipeworks config before handing it to the user.

Runs the card's own validation and its layout check (the `debug: true` list: overlaps, text that
runs out of its box) in headless Chrome, and with --entities compares every entity id with the
user's entity export (first column). Exit code 1 when anything is reported.

    tools/validate.py config.yaml --entities entities.csv
"""

import argparse
import html
import json
import re
import subprocess
import sys
import tempfile
from fnmatch import fnmatch
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ENTITY_RE = re.compile(r"\b(?:[a-z_]+)\.[a-z0-9_*]+\b")
DOMAINS = ("sensor", "binary_sensor", "climate", "switch", "number", "button", "water_heater", "sun", "weather",
           "light", "fan", "cover", "input_boolean", "input_number", "input_select", "select", "lock", "valve")


def card_check(cfg):
    cfg = {**cfg, "debug": True}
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
  await new Promise((r) => setTimeout(r, 1500));
  const list = c.shadowRoot.querySelector('.pw-debug-list');
  const err = c.shadowRoot.querySelector('.error');
  const lines = list ? list.textContent.split('\\n') : [];
  out.textContent = JSON.stringify({{ problems: lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2)),
                                      error: err ? err.textContent : null }});
}} catch (e) {{ out.textContent = JSON.stringify({{ error: String(e.message || e) }}); }}
</script></body></html>"""
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "v.html"
        f.write_text(page)
        dom = subprocess.run([CHROME, "--headless", "--disable-gpu", "--virtual-time-budget=5000",
                              "--allow-file-access-from-files", "--dump-dom", f.as_uri()],
                             check=True, capture_output=True, text=True).stdout
    m = re.search(r'<pre id="out">(.*?)</pre>', dom, re.S)
    return json.loads(html.unescape(m.group(1))) if m and m.group(1) else {"error": "the card did not load"}


def entity_check(text, export):
    known = {line.split(",")[0].strip() for line in export.read_text().splitlines() if "." in line.split(",")[0]}
    problems = []
    for ref in sorted(set(ENTITY_RE.findall(text))):
        if ref.split(".")[0] not in DOMAINS:
            continue
        if "*" in ref:
            if not any(fnmatch(k, ref) for k in known):
                problems.append(f"glob {ref} matches no entity")
        elif ref not in known:
            problems.append(f"entity {ref} is not in the export")
    return problems


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("config")
    ap.add_argument("--entities", type=Path, help="entity export, entity id in the first column")
    a = ap.parse_args()
    text = Path(a.config).read_text()
    cfg = yaml.safe_load(text)
    if isinstance(cfg, list):  # a dashboard snippet with one card
        cfg = cfg[0]
    res = card_check(cfg)
    problems = ([f"error: {res['error']}"] if res.get("error") else []) + res.get("problems", [])
    if a.entities:
        problems += entity_check(text, a.entities)
    for p in problems:
        print(p)
    print("ok" if not problems else f"{len(problems)} problem(s)")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
