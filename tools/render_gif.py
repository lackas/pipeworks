#!/usr/bin/env python3
"""Render a config as an animated GIF: render.py writes the page, every frame sets all
animations of the card to one point in time and takes a screenshot.

    tools/render_gif.py config.yaml out.gif --states s.csv --dark false --period 2.4 --frames 24
"""

import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("config")
    ap.add_argument("gif")
    ap.add_argument("--period", type=float, default=2.4, help="loop length in seconds, a multiple of the animation periods")
    ap.add_argument("--frames", type=int, default=24)
    ap.add_argument("--width", type=int, default=600, help="render width; the GIF is scaled to --out-width")
    ap.add_argument("--out-width", type=int, default=400)
    a, rest = ap.parse_known_args()
    tmp = Path(tempfile.mkdtemp())
    base = tmp / "base.html"
    subprocess.run([sys.executable, str(ROOT / "tools" / "render.py"), a.config, str(tmp / "base.png"), "--html", str(base),
                    "--width", str(a.width), *rest], check=True, capture_output=True)
    still = Image.open(tmp / "base.png")
    page = base.read_text()
    frames = []
    for i in range(a.frames):
        t = a.period * 1000 * i / a.frames
        f = tmp / f"f{i:03}.html"
        # Wait until the theme has loaded and the card is drawn, then freeze every animation at t
        f.write_text(page.replace("</body>", "<script>const go = () => { const r = document.getElementById('c').shadowRoot;"
                                  " if (!r || !r.querySelector('svg')) return setTimeout(go, 100);"
                                  f" setTimeout(() => r.getAnimations().forEach((x) => {{ x.pause(); x.currentTime = {t}; }}), 300); }};"
                                  " go();</script></body>"))
        png = tmp / f"f{i:03}.png"
        subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", f"--window-size={a.width},{still.height + 200}",
                        "--virtual-time-budget=30000", "--allow-file-access-from-files", f"--screenshot={png}", f.as_uri()],
                       check=True, capture_output=True)
        # Same crop as the still: the card starts at the top, cut to the still's height
        img = Image.open(png).convert("RGB")
        top = 0
        bg = img.getpixel((img.width - 1, img.height - 1))
        while top < img.height - 1 and all(img.getpixel((x, top)) == bg for x in range(0, img.width, 4)):
            top += 1
        img = img.crop((0, top, img.width, top + still.height))
        h = round(img.height * a.out_width / img.width)
        frames.append(img.resize((a.out_width, h), Image.LANCZOS))
    frames[0].save(a.gif, save_all=True, append_images=frames[1:], duration=round(a.period * 1000 / a.frames), loop=0,
                   optimize=True)
    print(a.gif)


if __name__ == "__main__":
    main()
