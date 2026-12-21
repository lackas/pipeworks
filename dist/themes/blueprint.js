// Blueprint theme for Pipeworks: a technical drawing on blueprint paper with a grid, a double
// border and a title block. Pipes are drawn as two parallel lines, and a slight displacement
// filter makes the lines look drawn by hand; fills are hatched. Light mode is the whiteprint: blue
// lines on paper.
// Loaded automatically by the card for `theme: blueprint`.

(() => {
  const PW = window.Pipeworks;
  if (!PW) {
    console.error("blueprint theme: load pipeworks-card first");
    return;
  }
  const { P, esc } = PW.helpers;
  const G = PW.grid;

  // Pipe as two parallel lines: a wide stroke in the medium colour, hollowed out with the paper
  // colour; the flow runs inside. Wires stay single lines.
  function pipe({ d, medium, attrs }) {
    const custom = /^(#|rgb|hsl)/.test(medium);
    const cls = custom ? "" : ` m-${medium}`;
    const style = custom ? ` style="--m:${medium}"` : "";
    const power = medium === "power";
    return `<g class="pipe bp-pipe${power ? " power" : ""}${cls}"${style} ${attrs}><path class="pipe-bg" d="${d}"/>` +
      (power ? "" : `<path class="bp-core" d="${d}"/>`) + `<path class="pipe-flow" d="${d}"/></g>`;
  }

  // Paper with a fine grid, a double border and a title block in the bottom margin
  function chrome(OW, OH, _h, { title, margin }) {
    const W = P(OW), H = P(OH);
    let s = `<rect width="${W}" height="${H}" style="fill: var(--pw-bg)"/>`;
    s += `<rect width="${W}" height="${H}" fill="url(#bp-grid)"/>`;
    s += `<rect class="bp-border" x="6" y="6" width="${W - 12}" height="${H - 12}"/>`;
    s += `<rect class="bp-border bp-thick" x="12" y="12" width="${W - 24}" height="${H - 24}"/>`;
    if (!title) return s;
    // Title block: title on the left, small fields on the right
    const bh = P(margin.bottom) - 20, bw = Math.min(W - 40, P(24)), x = W - 12 - bw, y = H - 12 - bh;
    const fw = P(7);
    s += `<g class="bp-block"><rect class="bp-border bp-thick" x="${x}" y="${y}" width="${bw}" height="${bh}"/>`;
    s += `<line class="bp-border" x1="${x + bw - fw}" y1="${y}" x2="${x + bw - fw}" y2="${y + bh}"/>`;
    s += `<line class="bp-border" x1="${x + bw - fw}" y1="${y + bh / 2}" x2="${x + bw}" y2="${y + bh / 2}"/>`;
    s += `<text class="bp-title" x="${x + 12}" y="${y + bh / 2 + 9}">${esc(title)}</text>`;
    s += `<text class="bp-field" x="${x + bw - fw + 8}" y="${y + bh / 2 - 7}">PIPEWORKS</text>`;
    s += `<text class="bp-field" x="${x + bw - fw + 8}" y="${y + bh - 7}">SHEET 1/1</text></g>`;
    return s;
  }

  const defs = `
<pattern id="bp-grid" width="${G * 5}" height="${G * 5}" patternUnits="userSpaceOnUse">
  <path d="M${G} 0V${G * 5}M${G * 2} 0V${G * 5}M${G * 3} 0V${G * 5}M${G * 4} 0V${G * 5}M0 ${G}H${G * 5}M0 ${G * 2}H${G * 5}M0 ${G * 3}H${G * 5}M0 ${G * 4}H${G * 5}" class="bp-grid-minor"/>
  <path d="M0 0V${G * 5}M0 0H${G * 5}" class="bp-grid-major"/>
</pattern>
<pattern id="bp-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
  <rect width="2.2" height="7" fill="#fff"/>
</pattern>
<mask id="bp-hatch-mask" maskContentUnits="userSpaceOnUse">
  <rect x="-1000" y="-1000" width="4000" height="4000" fill="url(#bp-hatch)"/>
</mask>
<filter id="bp-rough" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7"/>
  <feDisplacementMap in="SourceGraphic" scale="2.2"/>
</filter>`;

  // Button as the circuit symbol of a push button: open contact, closed while running
  const button = (c, ctx) => {
    const [gw, gh] = c.size;
    const w = P(gw), h = P(gh), two = c.sub !== undefined, tx = (54 + w) / 2 / G;
    return `<rect class="frame btn" width="${w}" height="${h}" rx="4"/>` +
      `<g transform="translate(9 ${h / 2 - 18}) scale(1.3)" style="stroke-width: 1.5px"><path class="glyph-line" d="M0 22 H8 M24 22 H32"/>` +
      `<path class="glyph-line bp-open" d="M8 22 L24 13"/><path class="glyph-line bp-closed" d="M8 22 H24"/>` +
      `<path class="glyph-line" style="stroke-dasharray: 2 2" d="M16 17 V5"/><path class="glyph-line" d="M10 8 V5 H22 V8"/></g>` +
      `<text class="title" x="${P(tx)}" y="${P(two ? gh / 2 - 0.15 : gh / 2 + 0.3)}" text-anchor="middle">${esc(c.title)}</text>` +
      (two ? ctx.text(PW.helpers.asSpec(c.sub), tx, gh / 2 + 0.85, "small", "middle") : "");
  };

  // Gauge as a drawn dial: centre lines, a scale between two arcs, hatched bands and a needle
  // drawn as a dimension arrow
  const gauge = (c, ctx) => {
    const [w, h] = c.size;
    const g = PW.helpers.gaugeGeometry(c);
    const { cx, cy, r } = g;
    const pt = (a, rr) => `${(cx + rr * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(cy - rr * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
    const arc = (rr) => `<path class="bp-scale" d="M${pt(-120, rr)} A${rr} ${rr} 0 1 1 ${pt(120, rr)}"/>`;
    let s = `<path class="bp-center" d="M${cx - r - 3} ${cy} H${cx + r + 3} M${cx} ${cy - r - 3} V${cy + r + 3}"/>`;
    if (c.bands) s += PW.helpers.gaugeBands(c, cx, cy, r - 5.5, 7, 240, "pw-band bp-hatched");
    s += arc(r - 2) + arc(r - 9);
    const n = (c.ticks ?? 4) * 2;
    for (let i = 0; i <= n; i++) {
      const a = -120 + (240 * i) / n;
      s += `<path class="bp-scale" d="M${pt(a, r - 2)} L${pt(a, i % 2 ? r - 9 : r - 14)}"/>`;
    }
    s += `<g ${ctx.bind("needle", PW.helpers.gaugeSpec(c), g)}><path class="glyph-line bp-needle" d="M${cx} ${cy + 6} V${cy - r + 13} M${cx - 3.5} ${cy - r + 21} L${cx} ${cy - r + 13} L${cx + 3.5} ${cy - r + 21}"/></g>`;
    s += `<circle class="bp-hub" cx="${cx}" cy="${cy}" r="3"/>`;
    s += ctx.text(PW.helpers.asSpec(c.value), w / 2, (cy + r * 0.62) / G, "small", "middle");
    if (c.label) s += `<text class="label" x="${P(w / 2)}" y="${P(h - 0.2)}" text-anchor="middle">${esc(c.label)}</text>`;
    return s;
  };

  PW.registerTheme("blueprint", {
    extends: "industrial",
    label: "Blueprint",
    fonts: ["https://fonts.googleapis.com/css2?family=Architects+Daughter&display=swap"],
    // The title block sits in the bottom margin; without a title there is none
    margin: (cfg) => ({ left: 0.8, top: 0.8, right: 0.8, bottom: cfg.title ? 3.2 : 0.8 }),
    drawsTitle: true,
    vars: {
      font: '"Architects Daughter", "Comic Sans MS", cursive',
      "pipe-width": "9px", "flow-width": "3px", "flow-dash": "8 10", "flow-offset": "-18",
      "wire-width": "2px", "wire-dash": "3 8", "pipe-opacity": "1",
    },
    dark: {
      bg: "#1b4f8a", panel: "#1b4f8a", frame: "#e8f1ff", divider: "#9cc0e8", "card-border": "none",
      text: "#e8f1ff", title: "#ffffff", label: "#bcd6f2", value: "#ffffff", muted: "#bcd6f2", hover: "#ffe066",
      symbol: "#e8f1ff", active: "#ffe066", ok: "#b8f5a0", warn: "#ff9a8a", off: "#4f7fb5",
      "ok-glow": "none", "warn-glow": "none",
      hot: "#ffb3a6", warm: "#ffe08a", cold: "#a8d8ff", brine: "#a6f0dc", water: "#c8ecff",
      power: "#fff4a8", gas: "#e3c2ff", air: "#d8e6f5",
      "fill-opacity": ".35", "bp-grid": "#ffffff", "band-green": "#b8f5a0", "band-yellow": "#ffe08a", "band-red": "#ff9a8a",
    },
    light: {
      bg: "#f6f4ec", panel: "#f6f4ec", frame: "#1f4e8c", divider: "#7f9cc4", "card-border": "none",
      text: "#1f4e8c", title: "#163a6a", label: "#45699a", value: "#10305a", muted: "#45699a", hover: "#c0392b",
      symbol: "#1f4e8c", active: "#c0392b", ok: "#2e8b57", warn: "#c0392b", off: "#b9c8dc",
      "ok-glow": "none", "warn-glow": "none",
      hot: "#d9534f", warm: "#e08e0b", cold: "#2f74c0", brine: "#1d9a86", water: "#3a9ad9",
      power: "#c9a000", gas: "#8e5cc4", air: "#7d91a6",
      "fill-opacity": ".25", "bp-grid": "#1f4e8c", "band-green": "#2e8b57", "band-yellow": "#e08e0b", "band-red": "#c0392b",
    },
    defs,
    css: `
.value, .big, .mid { font-weight: 400; }
.title { letter-spacing: 1.5px; font-size: 14px; }
.bp-grid-minor { stroke: var(--pw-bp-grid); stroke-width: .5; opacity: .12; fill: none; }
.bp-grid-major { stroke: var(--pw-bp-grid); stroke-width: 1; opacity: .22; fill: none; }
.bp-border { fill: none; stroke: var(--pw-frame); stroke-width: 1; }
.bp-thick { stroke-width: 2.2; }
.bp-block .bp-border.bp-thick { fill: var(--pw-bg); }
.bp-title { fill: var(--pw-title); font-size: 24px; letter-spacing: 2px; }
.bp-field { fill: var(--pw-label); font-size: 13px; letter-spacing: 1px; }
.frame, .symbol { stroke-width: 1.6; }
.frame, .symbol { filter: url(#bp-rough); }
.bp-pipe .pipe-bg { stroke-linecap: butt; stroke-linejoin: miter; }
.bp-core { fill: none; stroke: var(--pw-bg); stroke-width: calc(var(--pw-pipe-width) - 3.4px); stroke-linejoin: miter; }
.comp.on > .frame { stroke-width: 2.4; }
.led { stroke: var(--pw-frame); stroke-width: 1; }
.fill, .level, .bp-hatched { mask: url(#bp-hatch-mask); opacity: 1; }
.bp-scale { fill: none; stroke: var(--pw-frame); stroke-width: 1.2; }
.bp-center { fill: none; stroke: var(--pw-label); stroke-width: .8; stroke-dasharray: 10 3 2 3; opacity: .7; }
.bp-needle { stroke-width: 1.6; }
.bp-hub { fill: var(--pw-bg); stroke: var(--pw-frame); stroke-width: 1.4; }
.pw-rise { fill-opacity: 1; stroke: var(--pw-frame); stroke-width: 2; }
.bp-closed { display: none; } .on .bp-closed { display: inline; } .on .bp-open { display: none; }
.t-button.click:hover > .btn { stroke: var(--pw-hover); }
.click:active .bp-closed { display: inline; } .click:active .bp-open { display: none; } .t-button.click:active { filter: none; }
.t-tank text, .t-well text { paint-order: stroke; stroke: var(--pw-bg); stroke-width: 6px; stroke-linejoin: round; }`,
    temperature: [[20, "#a8d8ff"], [40, "#ffe08a"], [60, "#ffb3a6"]],
    symbols: { button, gauge },
    chrome,
    pipe,
  });
})();
