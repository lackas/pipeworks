// Starship theme for Pipeworks: a starship-console look with elbowed frame bars, coloured
// header blocks, flat bar conduits with chasing segments and segmented gauges. Inspired by
// science-fiction ship interfaces in general; it copies no specific design, logo or name.
// Loaded automatically by the card for `theme: starship`.

(() => {
  const PW = window.Pipeworks;
  if (!PW) {
    console.error("starship theme: load pipeworks-card first");
    return;
  }
  const { P, esc, boxBody, gaugeGeometry, gaugeSpec, asSpec, bandAt } = PW.helpers;
  const G = PW.grid;

  // Deterministic "registry numbers" for the side blocks, from the title
  const code = (seed, i) => {
    let h = 2166136261;
    for (const ch of `${seed}${i}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const n = Math.abs(h);
    return `${String(n % 100).padStart(2, "0")}-${String((n >> 7) % 10000).padStart(4, "0")}`;
  };

  // Panel: header block with the title, accent bar on the left; colour shows the state
  function panel(c) {
    const w = P(c.size[0]), h = P(c.size[1]);
    let s = `<rect class="ss-bg" width="${w}" height="${h}" rx="6"/>`;
    // One shape (round, square bottom-left corner) so it blinks evenly
    s += `<path class="ss-acc" d="M10 0 H${w - 10} A10 10 0 0 1 ${w - 10} 20 H0 V10 A10 10 0 0 1 10 0 Z"/>`;
    if (c.title) s += `<text class="ss-head" x="${w - 10}" y="16" text-anchor="end">${esc(c.title)}</text>`;
    return s;
  }

  const box = (c, ctx) => panel(c) + boxBody({ ...c, title: undefined, led: false, running: undefined, warn: undefined }, ctx, { rowsTop: 2.3 });

  const heatPump = (c, ctx) => {
    const cx = P(2.7), cy = P(4.6);
    return panel(c) +
      `<circle cx="${cx}" cy="${cy}" r="32" class="ss-ring-bg"/>` +
      `<circle cx="${cx}" cy="${cy}" r="27" class="ss-ring spin"/>` +
      // Warp core: energy waves run outwards from a pulsing core while running
      `<circle cx="${cx}" cy="${cy}" r="21" class="ss-wave"/><circle cx="${cx}" cy="${cy}" r="21" class="ss-wave ss-wave2"/>` +
      `<circle cx="${cx}" cy="${cy}" r="12" class="ss-core ss-warp-core"/>` +
      boxBody({ ...c, title: undefined, running: undefined, warn: undefined }, ctx, { mainX: 5.2, mainTop: 3.1, rowsTop: 7.6 });
  };

  // Column of segments filled with the temperature colour
  const tank = (c, ctx) => {
    const [gw, gh] = c.size;
    const w = P(gw), h = P(gh);
    const gid = `ss-t-${ctx.uid}-${c.id}`;
    let s = "";
    if (c.temperature !== undefined) {
      s += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--pw-off)" ${ctx.bind("stop", asSpec(c.temperature_top ?? c.temperature))}/>
        <stop offset="1" style="stop-color: var(--pw-off)" ${ctx.bind("stop", asSpec(c.temperature_bottom ?? c.temperature))}/>
      </linearGradient></defs>`;
    }
    s += `<rect class="ss-acc" width="${w}" height="20" rx="10"/>`;
    if (c.title) s += `<text class="ss-head" x="${w / 2}" y="16" text-anchor="middle">${esc(c.title)}</text>`;
    const top = 26, bottom = h - 4, n = Math.max(4, Math.round((bottom - top) / 14));
    const sh = (bottom - top) / n;
    const seg = (fill, op) => Array.from({ length: n }, (_, i) =>
      `<rect x="4" y="${(top + i * sh + 1.5).toFixed(1)}" width="${w - 8}" height="${(sh - 3).toFixed(1)}" rx="3" style="fill: ${fill}; opacity: ${op}"/>`).join("");
    if (c.temperature !== undefined) {
      // Dark segments, lit in the temperature colour up to the level between min and max
      const cid = `ss-c-${ctx.uid}-${c.id}`;
      s += seg("var(--pw-off)", ".8");
      s += `<clipPath id="${cid}"><rect x="0" y="${top}" width="${w}" height="0" ${ctx.bind("level", { min: 20, max: 60, ...asSpec(c.temperature) }, { y: top, h: bottom - top })}/></clipPath>`;
      s += `<g clip-path="url(#${cid})">${seg(`url(#${gid})`, ".9")}</g>`;
    } else s += seg("var(--pw-off)", ".8");
    if (c.level !== undefined) {
      s += `<rect x="4" y="${top}" width="6" height="0" style="fill: var(--pw-water)" ${ctx.bind("level", asSpec(c.level), { y: top, h: bottom - top })}/>`;
    }
    const mid = Math.max(gh * 0.45, 3.4);
    if (c.main || c.sub) {
      s += `<rect x="${P(0.5)}" y="${P(mid - 1.5)}" width="${w - P(1)}" height="${P(c.sub ? 2.5 : 1.9)}" rx="8" class="ss-readout"/>`;
    }
    if (c.main) s += ctx.text(asSpec(c.main), gw / 2, mid, "mid", "middle");
    if (c.sub) s += ctx.text(asSpec(c.sub), gw / 2, mid + 0.8, "small", "middle");
    return s;
  };

  const pump = () => `<circle r="16" class="ss-ring-bg"/><circle r="11" class="ss-ring spin" style="stroke-width: 4"/><circle r="4" class="ss-core"/>`;
  const fan = () => `<circle r="17" class="ss-ring-bg"/><g class="spin"><circle r="14" style="fill: none; stroke: none"/>${[0, 120, 240].map((a) => `<rect x="-3" y="-14" width="6" height="11" rx="3" transform="rotate(${a})" class="ss-blade"/>`).join("")}</g><circle r="4" class="ss-core"/>`;
  const valve = () => `<rect x="-14" y="-8" width="12" height="16" rx="6" class="ss-valve"/><rect x="2" y="-8" width="12" height="16" rx="6" class="ss-valve"/>`;
  // Three-way: hub ring with bar stubs to the inlet (left) and both outlets (right, top)
  const valve3 = (c, ctx) => `<g class="${c.position ? "has-pos" : ""}">` +
    `<rect x="-16" y="-5" width="10" height="10" rx="2" class="ss-valve"/>` +
    PW.helpers.valvePort(c, ctx, "right", `<rect x="6" y="-5" width="10" height="10" rx="2" class="ss-valve"/>`) +
    PW.helpers.valvePort(c, ctx, "top", `<rect x="-5" y="-16" width="10" height="10" rx="2" class="ss-valve"/>`) +
    `<circle r="8" class="ss-hub"/><circle r="3.5" class="ss-hub-core"/></g>`;
  // The house becomes a ship: hull with a lit window row, bridge dome and one warp pod on a pylon.
  // Same footprint as the core house (44 px either side of the centre), so ports stay on the hull ends.
  const house = (c, ctx) => {
    const m = P(c.size[0]) / 2, l = m - 44, r = m + 44;
    const win = [0, 1, 2, 3, 4, 5].map((i) => `<rect class="house-win ss-win" x="${l + 14 + i * 11}" y="40" width="6" height="4" rx="1"/>`).join("");
    const ship =
      `<path class="ss-pod" d="M${l + 2} 14 H${m + 20} Q${m + 30} 18 ${m + 20} 22 H${l + 2} Z"/>` +
      `<rect class="ss-core" x="${l - 2}" y="15" width="6" height="6" rx="2"/>` +
      `<path class="ss-pod" d="M${m - 14} 22 L${m - 6} 22 L${m + 4} 35 L${m - 6} 35 Z"/>` +
      `<path class="ss-hull" d="M${l} 36 H${r - 18} Q${r} 38 ${r} 42 Q${r} 48 ${r - 18} 50 H${l} Z"/>` +
      `<path class="ss-pod" d="M${m + 4} 36 Q${m + 12} 27 ${m + 22} 36 Z"/>` +
      `<rect class="ss-core" x="${l - 4}" y="38" width="6" height="10" rx="2"/>` + win;
    return PW.helpers.symbolLayout(c, ctx, ship, 3);
  };
  // The car becomes a shuttle: the core wallbox is kept (layout, cable), only the vehicle is
  // replaced. Same 100 x 34 box as the car, the cable still meets the hull on the left.
  const shuttle =
    `<path class="ss-pod" d="M14 9 L20 0 H30 L26 9 Z"/>` +
    `<path class="ss-hull" d="M6 24 V14 Q6 9 14 9 L34 8 L42 3 H68 Q80 3 88 10 L97 16 Q99 18 97 21 L92 24 Z"/>` +
    `<path class="ss-win" d="M70 6 Q79 6 85 11 H70 Z"/>` +
    [0, 1, 2, 3].map((i) => `<rect class="ss-win" x="${20 + i * 11}" y="13" width="6" height="4" rx="1.5"/>`).join("") +
    `<path class="ss-pod" d="M34 24 H42 L40 28 H32 Z"/>` +
    `<rect class="ss-pod" x="4" y="28" width="64" height="7" rx="3.5"/>` +
    `<path class="ss-warp" d="M9 31.5 H58"/>` +
    `<rect class="ss-core ss-glow" x="60" y="28" width="10" height="7" rx="3.5"/>`;
  const wallbox = (c, ctx) => PW.helpers.base("wallbox", { ...c, _vehicle: shuttle }, ctx);
  // Button: two-part pill, coloured end cap and a long block with the label at its right end
  const button = (c, ctx) => {
    const [gw, gh] = c.size;
    const w = P(gw), h = P(gh), r = h / 2, cap = r + 16, two = c.sub !== undefined;
    return `<path class="ss-c4" d="M${r} 0 H${cap} V${h} H${r} A${r} ${r} 0 0 1 ${r} 0 Z"/>` +
      `<path class="ss-acc" d="M${cap + 4} 0 H${w - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${cap + 4} Z"/>` +
      `<text class="ss-head ss-btn" x="${w - r}" y="${two ? r - 3 : r + 5}" text-anchor="end">${esc(c.title)}</text>` +
      (two ? `<g class="ss-btn-sub">${ctx.text(asSpec(c.sub), (w - r) / G, (r + 13) / G, "small", "end")}</g>` : "");
  };
  const junction = (c) => (c.dot === false ? "" : `<rect x="-5" y="-5" width="10" height="10" rx="2" class="ss-valve"/>`);

  // Ring of segments with a bright pointer, value in the centre
  const gauge = (c, ctx) => {
    const [w, h] = c.size;
    const g = gaugeGeometry(c);
    const { cx, cy, r } = g;
    const pt = (a, rr) => [cx + rr * Math.sin((a * Math.PI) / 180), cy - rr * Math.cos((a * Math.PI) / 180)];
    let s = "";
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a0 = -120 + (240 * i) / n + 2, a1 = -120 + (240 * (i + 1)) / n - 2;
      const [x0, y0] = pt(a0, r - 4), [x1, y1] = pt(a1, r - 4);
      s += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r - 4} ${r - 4} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" class="ss-seg" style="stroke: ${(c.bands && bandAt(c, g.min + ((i + 0.5) / n) * (g.max - g.min))) || (i < n * 0.7 ? "var(--pw-ss-c4)" : i < n * 0.9 ? "var(--pw-warm)" : "var(--pw-hot)")}"/>`;
    }
    s += `<g ${ctx.bind("needle", gaugeSpec(c), g)}><rect x="${cx - 3}" y="${cy - r - 3}" width="6" height="16" rx="3" class="ss-pointer"/></g>`;
    s += ctx.text(asSpec(c.value), w / 2, (cy + 5) / G, "value", "middle");
    if (c.label) s += `<text class="label" x="${P(w / 2)}" y="${P(h - 0.2)}" text-anchor="middle">${esc(c.label)}</text>`;
    return s;
  };

  // Flat conduit; flow is a chain of moving blocks
  const pipe = ({ d, medium, attrs }) => PW.helpers.pipe(d, medium, attrs, ` ss-pipe${medium === "power" ? " ss-wire" : ""}`);

  // Elbowed frame: top and bottom elbows joined by a side column of numbered blocks
  function chrome(OW, OH, _h, { title, margin }) {
    const W = P(OW), H = P(OH);
    const L = P(margin.left) - 14, bar = 22, R = 46, r = 18;
    const y2 = Math.round(H * 0.34), y3 = Math.round(H * 0.66);
    const x2 = Math.round(W * 0.46), x4 = Math.round(W * 0.34);
    let s = `<rect width="${W}" height="${H}" style="fill: var(--pw-bg)"/>`;
    s += `<path class="ss-c1" d="M0 ${R} A${R} ${R} 0 0 1 ${R} 0 H${x2} V${bar} H${L + r} A${r} ${r} 0 0 0 ${L} ${bar + r} V${y2} H0 Z"/>`;
    s += `<path class="ss-c3" d="M0 ${y3} H${L} V${H - bar - r} A${r} ${r} 0 0 0 ${L + r} ${H - bar} H${x4} V${H} H${R} A${R} ${R} 0 0 1 0 ${H - R} Z"/>`;
    const blocks = ["ss-c2", "ss-c4", "ss-c5"];
    const bh = (y3 - y2 - 6 * blocks.length) / blocks.length;
    blocks.forEach((cls, i) => {
      const y = y2 + 6 + i * (bh + 6);
      s += `<rect class="${cls}" x="0" y="${y.toFixed(1)}" width="${L}" height="${bh.toFixed(1)}"/>`;
      s += `<text class="ss-code" x="${L - 6}" y="${(y + bh - 6).toFixed(1)}" text-anchor="end">${code(title, i)}</text>`;
    });
    s += `<text class="ss-code" x="${L - 6}" y="${y2 - 8}" text-anchor="end">${code(title, 9)}</text>`;
    // Top bar: segments, the title, and an end cap
    const t = String(title ?? "").toUpperCase();
    const tw = t.length * 15.5;
    const tx = W - 40 - tw;
    s += `<rect class="ss-c4" x="${x2 + 6}" y="0" width="70" height="${bar}"/>`;
    s += `<rect class="ss-c2" x="${x2 + 82}" y="0" width="${Math.max(0, tx - x2 - 96)}" height="${bar}"/>`;
    if (t) s += `<text class="ss-title" x="${W - 32}" y="${bar + 4}" text-anchor="end">${esc(t)}</text>`;
    s += `<rect class="ss-c1" x="${W - 18}" y="0" width="18" height="${bar}" rx="9"/><rect class="ss-c1" x="${W - 18}" y="0" width="9" height="${bar}"/>`;
    // Bottom bar segments
    s += `<rect class="ss-c5" x="${x4 + 6}" y="${H - bar}" width="120" height="${bar}"/>`;
    s += `<rect class="ss-c2" x="${x4 + 132}" y="${H - bar}" width="${Math.max(0, W - x4 - 170)}" height="${bar}"/>`;
    s += `<rect class="ss-c4" x="${W - 32}" y="${H - bar}" width="32" height="${bar}" rx="11"/><rect class="ss-c4" x="${W - 32}" y="${H - bar}" width="12" height="${bar}"/>`;
    return s;
  }

  PW.registerTheme("starship", {
    extends: "industrial",
    label: "Starship",
    fonts: ["https://fonts.googleapis.com/css2?family=Antonio:wght@400;700&display=swap"],
    margin: { left: 5, top: 2.4, right: 0.6, bottom: 2.2 },
    drawsTitle: true,
    vars: {
      font: 'Antonio, "Arial Narrow", sans-serif',
      "pipe-width": "9px", "flow-width": "9px", "flow-dash": "16 12", "flow-offset": "-56", "flow-speed": "1.4s",
      "wire-width": "5px", "pipe-opacity": ".3",
    },
    dark: {
      bg: "#000000", panel: "#0a0a12", frame: "#9999ff", divider: "#333355", "card-border": "none",
      text: "#ffcc99", title: "#ff9900", label: "#9999ff", value: "#ffcc99", muted: "#cc99cc", hover: "#ffffff",
      symbol: "#99ccff", active: "#ff9900", ok: "#ffcc66", warn: "#ff5555", off: "#2a2a3a",
      "ok-glow": "none", "warn-glow": "none",
      hot: "#ff6a3d", warm: "#ff9900", cold: "#6688ff", brine: "#55ccaa", water: "#99ccff",
      power: "#ffcc66", gas: "#cc99cc", air: "#aaaacc", "fill-opacity": ".6",
      "ss-c1": "#ff9900", "ss-c2": "#ffcc99", "ss-c3": "#cc99cc", "ss-c4": "#9999ff", "ss-c5": "#cc6666", "ss-idle": "#cc99cc",
    },
    light: {
      bg: "#f4f0e8", panel: "#ffffff", frame: "#6a6ad0", divider: "#c9c3d9", "card-border": "none",
      text: "#3a2410", title: "#d97700", label: "#5050b0", value: "#2a1a08", muted: "#8a5a8a", hover: "#000000",
      symbol: "#4f7fc0", active: "#e88a00", ok: "#e0a000", warn: "#d03030", off: "#d8d4e4",
      hot: "#e0502a", warm: "#e88a00", cold: "#4a6ae0", brine: "#2aa088", water: "#4a90d0",
      power: "#d8a000", gas: "#a070a0", air: "#8888a8", "fill-opacity": ".5",
      "ss-c1": "#f39a1f", "ss-c2": "#f0b27a", "ss-c3": "#c08cc0", "ss-c4": "#8a8ae8", "ss-c5": "#d06a6a", "ss-idle": "#c08cc0",
    },
    css: `
text { text-transform: uppercase; letter-spacing: .5px; }
.title { fill: var(--pw-title); font-size: 15px; font-weight: 700; letter-spacing: 2px; }
.label { font-size: 14px; }
.value { font-size: 17px; font-weight: 700; }
.small { font-size: 13px; }
.big { font-size: 36px; }
.mid { font-size: 26px; }
.ss-c1 { fill: var(--pw-ss-c1); } .ss-c2 { fill: var(--pw-ss-c2); } .ss-c3 { fill: var(--pw-ss-c3); }
.ss-c4 { fill: var(--pw-ss-c4); } .ss-c5 { fill: var(--pw-ss-c5); }
.ss-title { fill: var(--pw-ss-c1); font-size: 30px; font-weight: 700; letter-spacing: 3px; }
.ss-code { fill: #000; font-size: 11px; letter-spacing: 1px; }
.ss-bg { fill: var(--pw-panel); opacity: .6; }
.ss-acc { fill: var(--pw-ss-idle); }
.comp.on .ss-acc { fill: var(--pw-active); }
.comp.warn .ss-acc { fill: var(--pw-warn); animation: ss-blink 1s steps(2) infinite; }
@keyframes ss-blink { 50% { opacity: .35; } }
.ss-btn { font-size: 15px; }
.t-button.click:hover .ss-acc { fill: var(--pw-ss-c2); }
.ss-btn-sub .small { fill: #000; }
.ss-head { fill: #000; font-size: 13px; font-weight: 700; letter-spacing: 2px; }
.ss-readout { fill: var(--pw-bg); opacity: .85; }
.ss-ring-bg { fill: none; stroke: var(--pw-off); stroke-width: 6; }
.ss-ring { fill: none; stroke: var(--pw-ss-c4); stroke-width: 6; stroke-dasharray: 14 7; }
.on .ss-ring { stroke: var(--pw-active); }
.ss-core { fill: var(--pw-off); } .on .ss-core { fill: var(--pw-ss-c2); }
/* Timelines use the frame colours instead of the pipe colours */
.t-timeline { --pw-cold: var(--pw-ss-c3); --pw-hot: var(--pw-ss-c5); --pw-warm: var(--pw-ss-c1); }
.ss-wave { fill: none; stroke: var(--pw-ss-c2); stroke-width: 4; opacity: 0; transform-box: fill-box; transform-origin: center; }
.on .ss-wave { animation: ss-wave 1.6s ease-out infinite; } .on .ss-wave2 { animation-delay: .8s; }
@keyframes ss-wave { from { opacity: 1; transform: scale(.55); } to { opacity: 0; transform: scale(1.05); } }
.on .ss-warp-core { animation: ss-core .8s ease-in-out infinite alternate; }
@keyframes ss-core { from { fill: var(--pw-ss-c4); } to { fill: #fff4d6; } }
@media (prefers-reduced-motion: reduce) { .ss-wave, .ss-warp-core { animation: none !important; } }
.ss-blade { fill: var(--pw-ss-c4); } .on .ss-blade { fill: var(--pw-active); }
.ss-valve { fill: var(--pw-ss-c3); }
.ss-hull { fill: var(--pw-ss-c4); } .ss-pod { fill: var(--pw-ss-c3); }
.ss-win { fill: var(--pw-bg); } .on .ss-win, .ev-on .ss-win { fill: var(--pw-ss-c2); }
.ev-on .ss-glow { fill: var(--pw-ss-c4); }
.ss-warp { fill: none; stroke: var(--pw-ss-c4); stroke-width: 3; stroke-dasharray: 6 6; opacity: 0; }
.on .ss-warp { opacity: 1; animation: ss-warp .6s linear infinite; }
@keyframes ss-warp { to { stroke-dashoffset: -12; } }
.on .ss-glow { animation: ss-thrust .6s ease-in-out infinite alternate; }
@keyframes ss-thrust { from { fill: var(--pw-ss-c4); } to { fill: var(--pw-ss-c2); } }
@media (prefers-reduced-motion: reduce) { .ss-glow, .ss-warp { animation: none !important; } }
.vport.act .ss-valve { fill: var(--pw-ss-c1); stroke: none; }
.ss-hub { fill: var(--pw-bg); stroke: var(--pw-ss-c3); stroke-width: 3; }
.ss-hub-core { fill: var(--pw-ss-c1); }
.ss-seg { fill: none; stroke-width: 7; opacity: .9; }
.ss-pointer { fill: var(--pw-text); }
.ss-pipe .pipe-bg, .ss-pipe .pipe-flow { stroke-linecap: butt; stroke-linejoin: miter; }
.ss-wire .pipe-flow { stroke-dasharray: 10 8; stroke-width: var(--pw-wire-width); }
.led { display: none; }
.t-sun > .frame, .t-ranking > .frame, .t-chart .frame { display: none; }
.divider { stroke: var(--pw-ss-c4); stroke-width: 3; opacity: .6; }`,
    temperature: [[20, "#6688ff"], [40, "#ff9900"], [60, "#ff5533"]],
    symbols: {
      box, heat_pump: heatPump, tank, pump, fan, valve, valve3, junction, gauge, house, wallbox, button,
      // Data panels get the header block instead of a frame
      sun: (c, ctx) => panel(c) + PW.helpers.base("sun", { ...c, title: undefined }, ctx),
      ranking: (c, ctx) => panel(c) + PW.helpers.base("ranking", { ...c, title: undefined }, ctx),
      chart: (c, ctx) => panel(c) + PW.helpers.base("chart", { ...c, title: undefined, _header: true }, ctx),
    },
    chrome,
    pipe,
  });
})();
