// Kraftwerk theme for Pipeworks: a 1970s power-plant control room. The diagram sits on a tiled
// mosaic wall, pipes are flat mimic lines, titles are black engraved label plates, and the status
// lamps follow the German control-room convention: red means running, green means off, a fault
// blinks yellow. Buttons become illuminated push buttons.
// Loaded automatically by the card for `theme: kraftwerk`.

(() => {
  const PW = window.Pipeworks;
  if (!PW) {
    console.error("kraftwerk theme: load pipeworks-card first");
    return;
  }
  const { P, esc, asSpec, gaugeSpec, gaugeBands } = PW.helpers;
  const G = PW.grid;

  // Mosaic wall with a title plate in the top margin
  function chrome(OW, OH, _h, { title }) {
    const W = P(OW), H = P(OH);
    let s = `<rect width="${W}" height="${H}" style="fill: var(--pw-bg)"/><rect width="${W}" height="${H}" fill="url(#kw-tiles)"/>`;
    if (title) {
      const t = String(title).toUpperCase();
      const tw = t.length * 13 + 28;
      s += `<rect class="kw-plate" x="${G}" y="9" width="${tw}" height="30" rx="2"/>`;
      s += `<text class="kw-plate-text" x="${G + 14}" y="30">${esc(t)}</text>`;
    }
    return s;
  }

  // Illuminated push button: square lamp tile on the left, label plate text on the right
  const button = (c, ctx) => {
    const [gw, gh] = c.size;
    const w = P(gw), h = P(gh), two = c.sub !== undefined, k = Math.min(h - 12, 34), tx = (k + 16 + w) / 2 / G;
    return `<rect class="frame btn" width="${w}" height="${h}" rx="2"/>` +
      `<rect class="kw-bezel" x="7" y="${(h - k) / 2 - 1}" width="${k + 2}" height="${k + 2}" rx="3"/>` +
      `<rect class="kw-key" x="8" y="${(h - k) / 2}" width="${k}" height="${k}" rx="2"/>` +
      `<text class="title kw-btn" x="${P(tx)}" y="${P(two ? gh / 2 - 0.15 : gh / 2 + 0.3)}" text-anchor="middle">${esc(c.title)}</text>` +
      (two ? ctx.text(asSpec(c.sub), tx, gh / 2 + 0.85, "small", "middle") : "");
  };

  // Heat pump: the fan wheel becomes a radiation trefoil, black on yellow, turning while running
  const heatPump = (c, ctx) => {
    const cx = P(2.6), cy = P(4.3), r = P(1.6);
    const p = (deg, rr) => `${(cx + rr * Math.cos(((deg - 90) * Math.PI) / 180)).toFixed(1)} ${(cy + rr * Math.sin(((deg - 90) * Math.PI) / 180)).toFixed(1)}`;
    const r0 = r * 0.24, r1 = r * 0.86;
    const blade = (a) => `M${p(a - 30, r0)} L${p(a - 30, r1)} A${r1} ${r1} 0 0 1 ${p(a + 30, r1)} L${p(a + 30, r0)} A${r0} ${r0} 0 0 0 ${p(a - 30, r0)} Z`;
    return `<rect class="frame" width="${P(c.size[0])}" height="${P(c.size[1])}" rx="2"/>` +
      `<circle class="kw-trefoil-bg" cx="${cx}" cy="${cy}" r="${r}"/>` +
      // The invisible circle keeps the group's box centred, so it turns around the middle
      `<g class="kw-trefoil spin"><circle cx="${cx}" cy="${cy}" r="${r1}" style="fill: none; stroke: none"/>` +
      `<path d="${[0, 120, 240].map(blade).join(" ")}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.16}"/></g>` +
      PW.helpers.boxBody(c, ctx, { mainX: 5.1, mainTop: 3, rowsTop: 7.4 });
  };

  // Gauge as a square switchboard instrument: white face, black scale over the top, the pivot
  // hidden under a black bar that carries the value
  const gauge = (c, ctx) => {
    const [w, h] = c.size;
    const W = P(w), D = P(Math.min(w, h - (c.label ? 0.8 : 0))), x0 = (W - D) / 2;
    const cx = W / 2, cy = D * 0.95, r = D * 0.68, sweep = 80;
    const pt = (a, rr) => `${(cx + rr * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(cy - rr * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
    let s = `<rect class="kw-bezel" x="${x0}" y="0" width="${D}" height="${D}" rx="2"/>`;
    s += `<rect class="kw-face" x="${x0 + 4}" y="4" width="${D - 8}" height="${D - 8}" rx="1"/>`;
    if (c.bands) s += gaugeBands(c, cx, cy, r - 3, 5, sweep);
    s += `<path class="kw-scale" d="M${pt(-sweep / 2, r)} A${r} ${r} 0 0 1 ${pt(sweep / 2, r)}"/>`;
    const n = (c.ticks ?? 4) * 2;
    for (let i = 0; i <= n; i++) {
      const a = -sweep / 2 + (sweep * i) / n;
      s += `<path class="kw-scale" d="M${pt(a, r)} L${pt(a, i % 2 ? r - 5 : r - 9)}"/>`;
    }
    s += `<g ${ctx.bind("needle", gaugeSpec(c), { cx, cy, sweep })}><path class="kw-needle" d="M${cx} ${cy} L${cx} ${(cy - r - 2).toFixed(1)}"/></g>`;
    s += `<rect class="kw-bezel" x="${x0 + 4}" y="${(D * 0.78).toFixed(1)}" width="${D - 8}" height="${(D * 0.22 - 4).toFixed(1)}"/>`;
    s += ctx.text(asSpec(c.value), w / 2, (D * 0.78 + (D * 0.22 - 4) / 2 + 4.5) / PW.grid, "small kw-gv", "middle");
    if (c.label) s += `<text class="label" x="${P(w / 2)}" y="${P(h - 0.2)}" text-anchor="middle">${esc(c.label)}</text>`;
    return s;
  };

  const defs = `
<pattern id="kw-tiles" width="${G}" height="${G}" patternUnits="userSpaceOnUse">
  <rect width="${G}" height="${G}" class="kw-grout"/>
  <rect x="1" y="1" width="${G - 2}" height="${G - 2}" class="kw-tile"/>
  <path d="M1.5 ${G - 1.5} V1.5 H${G - 1.5}" class="kw-hi"/>
</pattern>
<filter id="kw-label" x="-0.08" y="-0.2" width="1.16" height="1.45">
  <feFlood class="kw-label-bg" flood-color="#141714"/>
  <feComposite in="SourceGraphic" operator="over"/>
</filter>`;

  PW.registerTheme("kraftwerk", {
    extends: "industrial",
    label: "Kraftwerk",
    fonts: ["https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Share+Tech+Mono&display=swap"],
    margin: (cfg) => ({ left: 0, top: cfg.title ? 2.4 : 0, right: 0, bottom: 0 }),
    drawsTitle: true,
    vars: {
      font: '"Barlow Condensed", "Arial Narrow", sans-serif',
      "pipe-width": "7px", "flow-width": "2px", "flow-dash": "3 13", "flow-offset": "-16", "flow-speed": "1s",
      "wire-width": "3px", "wire-dash": "2 8",
    },
    dark: {
      bg: "#2c3630", panel: "#38443c", frame: "#121613", divider: "#1d241f", "card-border": "none",
      text: "#e4eae2", title: "#f4f4ef", label: "#b4c0b6", value: "#ffffff", muted: "#a7b3a9", hover: "#ffd54f",
      symbol: "#dde5dc", active: "#ff3b30", ok: "#ff3b30", warn: "#ffd600", off: "#4a554d",
      "ok-glow": "drop-shadow(0 0 4px #ff3b30)", "warn-glow": "drop-shadow(0 0 5px #ffd600)",
      hot: "#e53935", warm: "#fb8c00", cold: "#1e88e5", brine: "#00897b", water: "#43a047",
      power: "#fdd835", gas: "#ab47bc", air: "#90a4ae", "fill-opacity": ".45", "pipe-opacity": "1",
      "kw-tile": "#303b34", "kw-grout": "#232b26", "kw-hi": "#3b4740", "kw-lamp-off": "#1c4a26", "kw-key": "#4a554d",
    },
    light: {
      bg: "#c7ccc4", panel: "#d6dad2", frame: "#2a302b", divider: "#9aa198", "card-border": "none",
      text: "#1c211d", title: "#f4f4ef", label: "#4a544c", value: "#101410", muted: "#4f5a51", hover: "#b71c1c",
      symbol: "#2a302b", active: "#c62828", ok: "#e53935", warn: "#f9a825", off: "#a9b0a6",
      "ok-glow": "drop-shadow(0 0 3px #e53935)", "warn-glow": "drop-shadow(0 0 4px #f9a825)",
      hot: "#d32f2f", warm: "#ef6c00", cold: "#1565c0", brine: "#00796b", water: "#2e7d32",
      power: "#c9a400", gas: "#8e24aa", air: "#78909c", "fill-opacity": ".4", "pipe-opacity": ".9",
      "kw-tile": "#cdd2ca", "kw-grout": "#aab0a7", "kw-hi": "#e0e4dd", "kw-lamp-off": "#2e7d32", "kw-key": "#e8ebe4",
    },
    defs,
    css: `
text { letter-spacing: .3px; }
.value, .big, .mid { font-family: "Share Tech Mono", "Roboto Mono", monospace; font-weight: 400; }
.label, .small { font-size: 13px; }
.kw-tile { fill: var(--pw-kw-tile); } .kw-grout { fill: var(--pw-kw-grout); }
.kw-hi { fill: none; stroke: var(--pw-kw-hi); stroke-width: 1; }
.kw-plate { fill: #141714; stroke: #000; }
.kw-plate-text { fill: #f4f4ef; font-size: 20px; font-weight: 600; letter-spacing: 3px; }
.comp .title { fill: var(--pw-title); filter: url(#kw-label); font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase; }
.frame { stroke-width: 2.5; }
.t-box > .frame, .t-heat_pump > .frame, .t-button > .frame { rx: 2px; }
.comp.on > .frame { stroke: var(--pw-frame); }
.led { r: 6px; fill: var(--pw-kw-lamp-off); stroke: #0c0f0d; stroke-width: 2.5; }
.on .led { fill: var(--pw-ok); }
.warn .led { fill: var(--pw-warn); animation: kw-blink .8s steps(2) infinite; }
@keyframes kw-blink { 50% { fill: var(--pw-kw-lamp-off); filter: none; } }
.pipe-bg { stroke-linecap: butt; stroke-linejoin: miter; }
.pipe-flow { stroke: #fff; opacity: 0; stroke-linecap: butt; }
.on > .pipe-flow, .on .pipe .pipe-flow, .pipe.on .pipe-flow { opacity: .75; }
.pipe.power .pipe-flow { stroke: #000; }
.kw-bezel { fill: #141714; }
.kw-key { fill: var(--pw-kw-key); }
.on .kw-key { fill: #fff3c4; filter: drop-shadow(0 0 6px #ffd54f); }
.click:active .kw-key { fill: #ffffff; }
.t-button.click:hover > .btn { stroke: var(--pw-hover); }
.kw-btn { filter: none; fill: var(--pw-value); }
.t-tank text { paint-order: stroke; stroke: var(--pw-panel); stroke-width: 5px; stroke-linejoin: round; }
.t-tank .title { stroke: none; }
.pw-rise { fill-opacity: .75; stroke: var(--pw-value); stroke-width: 3; }
.t-tank.on .pw-rise { fill-opacity: .95; filter: brightness(1.2); }
/* The glow sits on the frame: the fill itself is clipped to the tank and would lose it */
.t-tank.on > .frame { filter: drop-shadow(0 0 8px var(--pw-warm)); }
.kw-trefoil-bg { fill: #ffd600; stroke: #141714; stroke-width: 2.5; }
.kw-trefoil { fill: #141714; }
.kw-face { fill: #f4f2ea; }
.kw-scale { fill: none; stroke: #141714; stroke-width: 1.6; }
.kw-needle { stroke: #141714; stroke-width: 2.2; stroke-linecap: round; }
.kw-gv { fill: #f4f4ef; font-family: "Share Tech Mono", monospace; }
/* ok is red here (running), so a steady trend takes a plain green */
.pw-trend-flat { fill: #43a047; }
/* The well glows radioactive green and pulses, it is a power plant after all */
.t-well .fill { fill: #39ff14 !important; animation: pd-slosh 3.2s ease-in-out infinite alternate, kw-rad 3.5s ease-in-out infinite alternate; }
@keyframes kw-rad {
  from { opacity: .3; filter: brightness(.8) drop-shadow(0 0 1px #39ff14); }
  to { opacity: 1; filter: brightness(1.5) drop-shadow(0 0 10px #39ff14) drop-shadow(0 0 22px #39ff14) drop-shadow(0 0 34px #7dff4a); }
}
@media (prefers-reduced-motion: reduce) { .warn .led, .t-well .fill { animation: none; } }`,
    temperature: [[20, "#1e88e5"], [40, "#fb8c00"], [60, "#e53935"]],
    symbols: { button, heat_pump: heatPump, gauge },
    chrome,
  });
})();
