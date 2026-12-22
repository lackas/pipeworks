// Terminal theme for Pipeworks: a text terminal. Dark mode is a green phosphor screen with
// scanlines and ANSI colours for the media, light mode uses the Solarized Light palette. Boxes
// carry their title in the top border like a text UI, buttons are bracketed and invert on hover,
// and the card title is a prompt with a blinking cursor.
// Loaded automatically by the card for `theme: terminal`.

(() => {
  const PW = window.Pipeworks;
  if (!PW) {
    console.error("terminal theme: load pipeworks-card first");
    return;
  }
  const { P, esc, asSpec } = PW.helpers;

  function chrome(OW, OH, _h, { title }) {
    const bg = `<rect width="${P(OW)}" height="${P(OH)}" style="fill: var(--pw-bg)"/>`;
    if (!title) return bg;
    return bg + `<text class="title tm-prompt" x="${P(1.2)}" y="${P(1.6)}"><tspan class="tm-ps">&gt; </tspan>${esc(title)}<tspan class="tm-cursor">█</tspan></text>`;
  }

  // Button as a bracketed menu entry; running or hovered it shows in inverse video
  const button = (c, ctx) => {
    const [gw, gh] = c.size;
    const w = P(gw), h = P(gh), two = c.sub !== undefined;
    return `<rect class="frame btn tm-btn" width="${w}" height="${h}"/>` +
      `<text class="title tm-btn-text" x="${w / 2}" y="${P(two ? gh / 2 - 0.15 : gh / 2 + 0.3)}" text-anchor="middle">[ ${esc(c.title)} ]</text>` +
      (two ? ctx.text(asSpec(c.sub), gw / 2, gh / 2 + 0.85, "small tm-btn-text", "middle") : "");
  };

  const polar = (cx, cy) => (deg, rr) =>
    `${(cx + rr * Math.cos(((deg - 90) * Math.PI) / 180)).toFixed(1)} ${(cy + rr * Math.sin(((deg - 90) * Math.PI) / 180)).toFixed(1)}`;

  // Computer case fan: square frame with screw holes, seven curved blades turning in the opening
  function pcFan(cx, cy, s) {
    const p = polar(cx, cy), r0 = s * 0.28, r1 = s * 0.84;
    const blade = (a) => `M${p(a, r0)} Q${p(a + 8, (r0 + r1) / 2)} ${p(a + 30, r1)} A${r1} ${r1} 0 0 1 ${p(a + 46, r1)} Q${p(a + 26, (r0 + r1) / 2)} ${p(a + 24, r0)} Z`;
    const hole = (dx, dy) => `<circle class="tm-hole" cx="${cx + dx * s * 0.78}" cy="${cy + dy * s * 0.78}" r="${(s * 0.09).toFixed(1)}"/>`;
    return `<rect class="symbol" x="${cx - s}" y="${cy - s}" width="${2 * s}" height="${2 * s}" rx="${(s * 0.18).toFixed(1)}"/>` +
      hole(-1, -1) + hole(1, -1) + hole(-1, 1) + hole(1, 1) +
      `<circle class="tm-hole" cx="${cx}" cy="${cy}" r="${(s * 0.92).toFixed(1)}"/>` +
      // The invisible circle centres the group's box, so the blades turn around the hub
      `<g class="glyph spin"><circle cx="${cx}" cy="${cy}" r="${r1}" style="fill: none; stroke: none"/>` +
      `<path d="${[0, 1, 2, 3, 4, 5, 6].map((i) => blade((i * 360) / 7)).join(" ")}"/><circle cx="${cx}" cy="${cy}" r="${r0}"/></g>`;
  }

  const fan = () => pcFan(0, 0, 17);
  const heatPump = (c, ctx) =>
    `<rect class="frame" width="${P(c.size[0])}" height="${P(c.size[1])}"/>` + pcFan(P(2.6), P(4.3), 30) +
    PW.helpers.boxBody(c, ctx, { mainX: 5.1, mainTop: 3, rowsTop: 7.4 });

  // The house becomes an old all-in-one computer: round CRT body, a window on the screen that
  // lights while running, and a foot. Same 44 px either side of the centre as the core house.
  const house = (c, ctx) => {
    const m = P(c.size[0]) / 2, l = m - 40, r = m + 40;
    const mac = `<path class="symbol" d="M${l + 10} 3 H${r - 10} Q${r} 3 ${r} 14 V38 Q${r} 49 ${r - 14} 49 H${l + 14} Q${l} 49 ${l} 38 V14 Q${l} 3 ${l + 10} 3 Z"/>` +
      `<rect class="tm-screen" x="${l + 9}" y="9" width="${r - l - 18}" height="28" rx="4"/>` +
      `<rect class="symbol house-win" x="${l + 16}" y="14" width="${r - l - 38}" height="18"/>` +
      `<path class="glyph-line" style="stroke-width: 1" d="M${l + 16} 18 H${r - 22}"/>` +
      `<rect class="glyph" x="${l + 18}" y="15" width="2" height="2"/>` +
      `<circle class="glyph" cx="${m}" cy="43" r="2"/>` +
      `<path class="symbol" d="M${m - 10} 49 L${m - 16} 57 H${m + 16} L${m + 10} 49 Z"/>` +
      // Cables to the side ports
      `<path class="glyph-line" style="stroke-width: 1.5" d="M${l - 4} 42 H${l} M${r} 42 H${r + 4}"/>`;
    return PW.helpers.symbolLayout(c, ctx, mac, 3);
  };

  // The car becomes a floppy disk; while charging its shutter slides and a copy bar fills
  const floppy =
    `<path class="symbol" d="M4 1 H33 L38 6 V33 H4 Z"/>` +
    `<g class="tm-shutter"><rect class="glyph" x="12" y="1" width="18" height="11"/><rect class="tm-hole" x="23" y="3" width="4" height="7"/></g>` +
    `<rect class="tm-label" x="9" y="17" width="24" height="16"/>` +
    `<path class="glyph-line" style="stroke-width: 1" d="M12 22 H30 M12 26 H30"/>` +
    `<text class="small tm-copy" x="46" y="12">COPY</text>` +
    `<rect class="symbol" x="46" y="17" width="50" height="9"/>` +
    `<rect class="glyph tm-bar" x="48" y="19" width="46" height="5"/>`;
  const wallbox = (c, ctx) => PW.helpers.base("wallbox", { ...c, _vehicle: floppy }, ctx);

  // Battery as a text progress bar [████░░░░]: blocks between brackets, lit up to the charge,
  // the percentage under it. Its background covers the pipe ends, which meet the brackets.
  const battery = (c, ctx) => {
    const w = P(c.size[0]), m = w / 2, y = 30, n = 8, cw = 5, gap = 2, x0 = m - (n * (cw + gap) - gap) / 2, b = 33;
    let sym = `<rect x="${m - b + 1}" y="${y - 12}" width="${2 * b - 2}" height="24" style="fill: var(--pw-bg)"/>` +
      `<path class="glyph-line" style="stroke-width: 2" d="M${m - b + 5} ${y - 11} H${m - b + 1} V${y + 11} H${m - b + 5} M${m + b - 5} ${y - 11} H${m + b - 1} V${y + 11} H${m + b - 5}"/>`;
    let cells = "";
    for (let i = 0; i < n; i++) cells += `<rect x="${(x0 + i * (cw + gap)).toFixed(1)}" y="${y - 8}" width="${cw}" height="16"/>`;
    sym += `<g class="tm-cells-off">${cells}</g>`;
    if (c.level !== undefined) {
      // The level binding grows a rect upwards; turned by 90 degrees it grows to the right
      const cid = `tm-bat-${ctx.uid}-${c.id}`;
      const bw = n * (cw + gap);
      sym += `<clipPath id="${cid}"><rect transform="translate(${x0 + bw} ${y - 8}) rotate(90)" x="0" width="16" y="0" height="0" ${ctx.bind("level", asSpec(c.level), { y: 0, h: bw })}/></clipPath>`;
      sym += `<g class="tm-cells" clip-path="url(#${cid})">${cells}</g>`;
      sym += ctx.text(asSpec(c.level), c.size[0] / 2, (y + 24) / PW.grid, "small tm-pct", "middle");
    }
    if (c.charging !== undefined) sym += `<g ${ctx.cls(c.charging, "chg")}><text class="bolt tm-chg" x="${m + b - 2}" y="${y - 14}">+</text></g>`;
    return PW.helpers.symbolLayout(c, ctx, sym, 3);
  };

  // Pump as a spinning CD: the disc is round, so the light reflections show the turning
  const pump = () => `<circle class="symbol" r="16"/>` +
    `<g class="spin"><circle r="15" style="fill: none; stroke: none"/>` +
    `<path class="tm-sheen" d="M0 0 L-14.2 -4.6 A15 15 0 0 1 -4.6 -14.2 Z M0 0 L14.2 4.6 A15 15 0 0 1 4.6 14.2 Z"/></g>` +
    `<circle class="tm-track" r="12"/><circle class="tm-track" r="9"/>` +
    `<circle class="tm-hole" r="5.5"/><circle r="2" style="fill: var(--pw-bg)"/>`;

  PW.registerTheme("terminal", {
    extends: "industrial",
    label: "Terminal",
    fonts: ["https://fonts.googleapis.com/css2?family=VT323&display=swap"],
    drawsTitle: true,
    vars: {
      font: '"VT323", "Courier New", monospace',
      "pipe-width": "6px", "flow-width": "4px", "flow-dash": "6 6", "flow-offset": "-12", "flow-speed": ".8s",
      "wire-width": "3px", "wire-dash": "3 6",
    },
    dark: {
      bg: "#040a05", panel: "#06110a", frame: "#1f8f45", divider: "#145c2b", "card-border": "1px solid #145c2b",
      text: "#33ff66", title: "#8dffaa", label: "#25c552", value: "#c4ffd3", muted: "#1fa848", hover: "#ffffff",
      symbol: "#33ff66", active: "#ffd75f", ok: "#33ff66", warn: "#ffb000", off: "#0f3a1c",
      "ok-glow": "drop-shadow(0 0 4px #33ff66)", "warn-glow": "drop-shadow(0 0 4px #ffb000)",
      hot: "#ff5f5f", warm: "#ffd75f", cold: "#5fafff", brine: "#5fffd7", water: "#5fd7ff",
      power: "#ffff5f", gas: "#d75fff", air: "#87afaf", "pipe-opacity": ".25", "fill-opacity": ".3",
      "band-green": "#33ff66", "band-yellow": "#ffd75f", "band-red": "#ff5f5f", "tm-glow": "#33ff66",
    },
    // Solarized Light
    light: {
      bg: "#fdf6e3", panel: "#fdf6e3", frame: "#93a1a1", divider: "#d9d2bf", "card-border": "1px solid #eee8d5",
      text: "#586e75", title: "#268bd2", label: "#839496", value: "#073642", muted: "#93a1a1", hover: "#d33682",
      symbol: "#586e75", active: "#b58900", ok: "#859900", warn: "#cb4b16", off: "#eee8d5",
      "ok-glow": "none", "warn-glow": "none",
      hot: "#dc322f", warm: "#b58900", cold: "#268bd2", brine: "#2aa198", water: "#2aa198",
      power: "#b58900", gas: "#6c71c4", air: "#93a1a1", "pipe-opacity": ".3", "fill-opacity": ".3",
      "band-green": "#859900", "band-yellow": "#b58900", "band-red": "#dc322f", "tm-glow": "transparent",
    },
    css: `
text { font-size: 17px; }
.title { font-size: 18px; letter-spacing: 1px; }
.label, .small { font-size: 16px; }
.value { font-size: 18px; font-weight: 400; }
.big { font-weight: 400; } .mid { font-weight: 400; }
.frame { stroke-width: 1.5; }
.t-box > .frame, .t-heat_pump > .frame, .t-well > .frame { rx: 0px; }
/* Box titles sit in the top border, like a text UI */
.t-box > .title, .t-heat_pump > .title { transform: translateY(-21px); filter: url(#tm-gap); }
.pipe-bg { stroke-linecap: butt; stroke-linejoin: miter; }
.pipe-flow { stroke-linecap: butt; }
.tm-cursor { animation: tm-blink 1.1s steps(2, jump-none) infinite; }
@keyframes tm-blink { 50% { opacity: 0; } }
.tm-ps { fill: var(--pw-label); }
.tm-btn { fill: var(--pw-bg); }
.tm-btn-text { fill: var(--pw-text); }
.t-button.on .tm-btn, .t-button.click:hover .tm-btn { fill: var(--pw-text); stroke: var(--pw-text); }
.t-button.on .tm-btn-text, .t-button.click:hover .tm-btn-text { fill: var(--pw-bg); }
.t-button.click:active { filter: none; } .t-button.click:active .tm-btn { fill: var(--pw-value); }
:host([mode="dark"]) text { filter: drop-shadow(0 0 2.5px var(--pw-tm-glow)); }
/* The plate behind tank values blurs together with the glow; the glow reads well enough on its own */
.pw-plate { filter: none; }
:host([mode="dark"]) .t-box > .title, :host([mode="dark"]) .t-heat_pump > .title { filter: url(#tm-gap) drop-shadow(0 0 2.5px var(--pw-tm-glow)); }
/* Scanlines and a dark rim on the phosphor screen */
:host([mode="dark"]) ha-card::after { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 1;
  background: repeating-linear-gradient(to bottom, rgba(0, 0, 0, .28) 0 1px, transparent 1px 3px),
    radial-gradient(ellipse at center, transparent 60%, rgba(0, 0, 0, .45) 100%); }
.tm-hole { fill: var(--pw-bg); stroke: var(--pw-symbol); stroke-width: 1; }
.tm-screen { fill: var(--pw-bg); stroke: var(--pw-symbol); stroke-width: 1.2; }
.tm-label { fill: var(--pw-panel); stroke: var(--pw-symbol); stroke-width: 1; }
.tm-copy { fill: var(--pw-label); font-size: 13px; opacity: 0; }
.tm-bar { transform-box: fill-box; transform-origin: left; transform: scaleX(0); }
.on .tm-copy { opacity: 1; }
.on .tm-bar { animation: tm-copy 3s steps(12) infinite; }
@keyframes tm-copy { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.on .tm-shutter { animation: tm-shutter 3s ease-in-out infinite; }
@keyframes tm-shutter { 0%, 100% { transform: translateX(0); } 40%, 60% { transform: translateX(-7px); } }
.tm-cells-off rect { fill: var(--pw-symbol); opacity: .18; }
.tm-cells rect { fill: var(--pw-symbol); }
.tm-pct { fill: var(--pw-text); }
.tm-chg { fill: var(--pw-power); font-size: 22px; animation: tm-blink 1.1s steps(2, jump-none) infinite; }
.tm-sheen { fill: var(--pw-symbol); opacity: .35; }
.tm-track { fill: none; stroke: var(--pw-symbol); stroke-width: .6; opacity: .5; }
/* Status lamps flicker like a disk access light while running, each in its own rhythm */
.on .led { animation: tm-hdd 1.9s steps(1) infinite; }
.comp:nth-child(2n).on .led { animation-duration: 2.6s; animation-delay: -.9s; }
.comp:nth-child(3n).on .led { animation-duration: 1.4s; animation-delay: -.4s; }
@keyframes tm-hdd { 0% { opacity: 1; } 6% { opacity: .2; } 9% { opacity: 1; } 31% { opacity: .2; } 33% { opacity: 1; }
  35% { opacity: .2; } 38% { opacity: 1; } 61% { opacity: .2; } 64% { opacity: 1; } 83% { opacity: .2; } 85% { opacity: 1; } }
/* The well water is a rain of bits */
.t-well .fill { fill: url(#tm-bits) !important; opacity: 1; }
.tm-bit { fill: var(--pw-brine); font-size: 13px; }
@media (prefers-reduced-motion: reduce) { .tm-cursor, .tm-bar, .tm-shutter, .tm-chg, .on .led { animation: none; } }`,
    defs: `
<pattern id="tm-bits" width="16" height="60" patternUnits="userSpaceOnUse">
  <rect width="16" height="60" style="fill: var(--pw-brine); fill-opacity: .18"/>
  <text class="tm-bit" x="1" y="10">1</text><text class="tm-bit" x="9" y="16">0</text>
  <text class="tm-bit" x="1" y="25">0</text><text class="tm-bit" x="9" y="34">1</text>
  <text class="tm-bit" x="1" y="40">1</text><text class="tm-bit" x="9" y="49">1</text>
  <text class="tm-bit" x="1" y="55">0</text><text class="tm-bit" x="9" y="60">0</text>
  <animateTransform attributeName="patternTransform" type="translate" from="0 0" to="0 60" dur="3s" repeatCount="indefinite"/>
</pattern>
<filter id="tm-gap" x="-0.06" y="-0.1" width="1.12" height="1.2">
  <feFlood style="flood-color: var(--pw-bg)"/>
  <feComposite in="SourceGraphic" operator="over"/>
</filter>`,
    temperature: [[20, "#5fafff"], [40, "#ffd75f"], [60, "#ff5f5f"]],
    symbols: { button, fan, heat_pump: heatPump, house, wallbox, battery, pump },
    chrome,
  });
})();
