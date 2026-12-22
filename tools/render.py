"""Render a config with live Home Assistant data in headless Chrome.

    render.py examples/heat-pump-well.yaml out.png [--width 1100] [--html out.html]

Reads states and 24 h history of the entities in the config from HA (token in
~/src/.secrets/ha_token, URL in HA_URL or the LAN default) and builds a page with a mock hass.
"""

import argparse
import asyncio
import datetime as dt
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

import aiohttp
import yaml

ROOT = Path(__file__).resolve().parent.parent
HA = os.environ.get("HA_URL", "http://homeassistant.local:8123")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


async def fetch(ids, globs=(), hours=24):
    token = Path("~/src/.secrets/ha_token").expanduser().read_text().strip()
    async with aiohttp.ClientSession() as s:
        async with s.get(f"{HA}/api/states", headers={"Authorization": f"Bearer {token}"}) as r:
            states = await r.json()
        known = {x["entity_id"] for x in states}
        # Expand globs from match: so their history is fetched too
        for g in globs:
            rx = re.compile("^" + re.escape(g).replace("\\*", ".*") + "$")
            ids += [k for k in known if rx.match(k)]
        ids = sorted({i for i in ids if i in known})
        async with s.ws_connect(HA.replace("http", "ws") + "/api/websocket", max_msg_size=0) as ws:
            await ws.receive_json()
            await ws.send_json({"type": "auth", "access_token": token})
            await ws.receive_json()
            end = dt.datetime.now(dt.timezone.utc)
            await ws.send_json({
                "id": 1, "type": "history/history_during_period",
                "start_time": (end - dt.timedelta(hours=hours)).isoformat(), "end_time": end.isoformat(),
                "entity_ids": ids, "minimal_response": True, "no_attributes": True,
            })
            hist = (await ws.receive_json())["result"]
    return states, hist


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("config")
    ap.add_argument("png")
    ap.add_argument("--width", type=int, default=1100)
    ap.add_argument("--html")
    ap.add_argument("--theme-file", action="append", default=[])
    ap.add_argument("--states", help="CSV entity_id,state,unit instead of live HA data (no history)")
    ap.add_argument("--lang", default="de", help="number format, e.g. en or de")
    ap.add_argument("--unalias", help="JSON list of [public, real] substrings swapped into the config before rendering, "
                    "so examples with neutral entity ids can render from a real instance")
    ap.add_argument("--dark", choices=["true", "false"], default="true", help="HA dark mode for mode: auto")
    a = ap.parse_args()
    cfg_text = Path(a.config).read_text()
    for public, real in json.loads(Path(a.unalias).read_text()) if a.unalias else []:
        cfg_text = cfg_text.replace(public, real)
    cfg = yaml.safe_load(cfg_text)
    cfg.pop("max_height", None)  # render at full width
    ids = sorted(set(re.findall(r"\b(?:sensor|binary_sensor|climate|switch|number|input_select|input_boolean|fan|light)\.[a-z0-9_]+\b", cfg_text)))
    if a.states:
        st, hist = {}, {}
        for line in Path(a.states).read_text().splitlines():
            if not line.strip() or line.startswith("entity_id,"):
                continue
            eid, state, unit = (line.split(",") + ["", ""])[:3]
            attrs = {"unit_of_measurement": unit} if unit else {}
            st[eid] = {"entity_id": eid, "state": state, "attributes": attrs, "last_updated": "2026-12-20T12:00:00+00:00"}
    else:
        globs = re.findall(r"match:\s*\"?([a-z_]+\.[a-z0-9_*]+)", cfg_text)
        # Longest window in the config (change: 7d), at least a day
        hours = max([24] + [float(n) * {"h": 1, "d": 24}[u] + 1 for n, u in re.findall(r"(?:change|trend): *(\d+(?:\.\d+)?)([hd])\b", cfg_text)])
        states, hist = asyncio.run(fetch(ids, globs, hours))
        st = {s["entity_id"]: s for s in states}
    extra = "".join(f'<script type="module" src="{Path(f).resolve().as_uri()}"></script>' for f in a.theme_file)
    w = a.width
    # The themes' web fonts must be loaded before the card draws, or the screenshot uses wider fallbacks
    fonts = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Antonio:wght@400;700'
             '&family=Cinzel:wght@700&family=Special+Elite&family=Architects+Daughter&family=Barlow+Condensed:wght@500;600&family=Share+Tech+Mono&family=VT323&family=Fredoka:wght@400;500;600&display=block">')
    html = f"""<!doctype html><html><head>{fonts}</head><body style="background:{"#111" if a.dark == "true" else "#fafafa"};margin:0;width:{w}px">
<script>class HaCard extends HTMLElement{{}};customElements.define('ha-card',HaCard);</script>
<script type="module" src="{(ROOT / 'dist' / 'pipeworks-card.js').as_uri()}"></script>{extra}
<pipeworks-card id=c></pipeworks-card>
<pre id=err style="color:red"></pre>
<script type="module">
try {{
await Promise.all(['400 20px Antonio', '700 20px Antonio', '700 20px Cinzel', '20px "Special Elite"', '20px "Architects Daughter"', '600 20px "Barlow Condensed"', '500 20px "Barlow Condensed"', '20px "Share Tech Mono"', '20px VT323', '500 20px Fredoka', '600 20px Fredoka'].map((f) => document.fonts.load(f)));
const c=document.getElementById('c');
c.setConfig({json.dumps(cfg)});
const H={json.dumps(hist)};
c.hass={{states:{json.dumps(st)},locale:{{language:'{a.lang}'}},themes:{{darkMode:{a.dark}}},callWS:async()=>H}};
}} catch(e) {{ document.getElementById('err').textContent=e.message; }}
</script></body></html>"""
    out_html = Path(a.html) if a.html else Path(tempfile.mkdtemp()) / "render.html"
    out_html.write_text(html)
    sz = cfg.get("size", [55, 33])
    # Themes with a frame reserve margins around the diagram (starship: 5.6 x 4.6 grid units)
    mw, mh = (5.6, 4.6) if cfg.get("theme") == "starship" else (0, 0)
    # Render taller than needed (card borders, theme frames) and cut the empty page below the card
    h = int(w * (sz[1] + mh) / (sz[0] + mw)) + 120
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", f"--window-size={w},{h}",
                    "--virtual-time-budget=6000", "--allow-file-access-from-files", f"--screenshot={Path(a.png).resolve()}", out_html.as_uri()],
                   check=True, capture_output=True)
    trim_bottom(Path(a.png))
    print(a.png)


def trim_bottom(png):
    """Cut rows of plain page background above and below the card."""
    from PIL import Image  # noqa: PLC0415

    img = Image.open(png).convert("RGB")
    bg = img.getpixel((img.width - 1, img.height - 1))
    y = img.height
    while y > 1 and all(img.getpixel((x, y - 1)) == bg for x in range(0, img.width, 4)):
        y -= 1
    top = 0
    while top < y - 1 and all(img.getpixel((x, top)) == bg for x in range(0, img.width, 4)):
        top += 1
    img.crop((0, top, img.width, y)).save(png)


if __name__ == "__main__":
    main()
