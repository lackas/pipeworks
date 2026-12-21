// Candy theme for Pipeworks: pastel sweets. Running pipes turn into candy canes, boxes wear a
// frosting drip, the house is a gingerbread house, the pump a peppermint, fans are pinwheels,
// the battery a chocolate bar, the well holds lemonade, the power mast is made of candy canes, the gauge a donut with a bite and the car an ice cream van.
// Light mode is strawberry milk with sprinkles, dark mode a berry night.
// Loaded automatically by the card for `theme: candy`.

(() => {
  const PW = window.Pipeworks;
  if (!PW) {
    console.error("candy theme: load pipeworks-card first");
    return;
  }
  const { P, esc, asSpec } = PW.helpers;

  // Background with scattered sprinkles
  const chrome = (OW, OH) =>
    `<rect width="${P(OW)}" height="${P(OH)}" style="fill: var(--pw-bg)"/><rect width="${P(OW)}" height="${P(OH)}" fill="url(#cd-sprinkles)"/>`;

  const polar = (cx, cy) => (deg, rr) =>
    `${(cx + rr * Math.cos(((deg - 90) * Math.PI) / 180)).toFixed(1)} ${(cy + rr * Math.sin(((deg - 90) * Math.PI) / 180)).toFixed(1)}`;

  // Frosting along the top edge of a panel, clipped to its rounded frame
  function frosting(c, ctx, w, h, rx) {
    const cid = `cd-fr-${ctx.uid}-${c.id}`;
    let d = `M0 0 H${w} V7`;
    let i = 0;
    for (let x = w - 8; x > 8; x -= 17, i++) {
      const dep = [9, 4, 13, 6, 11, 3][i % 6];
      d += ` L${x} 7 C${x} ${7 + dep + 5} ${x - 10} ${7 + dep + 5} ${x - 10} 7`;
    }
    d += ` L0 7 Z`;
    return `<clipPath id="${cid}"><rect width="${w}" height="${h}" rx="${rx}"/></clipPath>` +
      `<path class="cd-frosting" clip-path="url(#${cid})" d="${d}"/>`;
  }
  const panel = (c, ctx) => {
    const w = P(c.size[0]), h = P(c.size[1]);
    return `<rect class="frame" width="${w}" height="${h}" rx="14"/>` + frosting(c, ctx, w, h, 14) +
      `<rect class="frame cd-rim" width="${w}" height="${h}" rx="14"/>`;
  };
  const box = (c, ctx) => panel(c, ctx) + PW.helpers.boxBody(c, ctx);

  // Pinwheel: four folded sails in four candy colours
  function pinwheel(cx, cy, r) {
    const p = polar(cx, cy);
    const sail = (a, k) => `<path class="cd-sail cd-s${k}" d="M${cx} ${cy} L${p(a, r)} L${p(a + 80, r * 0.62)} Z"/>`;
    return `<g class="spin"><circle cx="${cx}" cy="${cy}" r="${r}" style="fill: none; stroke: none"/>` +
      [0, 90, 180, 270].map((a, k) => sail(a, k)).join("") + `</g>` +
      `<circle class="cd-pin" cx="${cx}" cy="${cy}" r="${(r * 0.14).toFixed(1)}"/>`;
  }
  const fan = () => `<circle class="symbol" r="17"/>` + pinwheel(0, 0, 15);
  const heatPump = (c, ctx) => panel(c, ctx) +
    `<circle class="symbol" cx="${P(2.6)}" cy="${P(4.3)}" r="${P(1.6)}"/>` + pinwheel(P(2.6), P(4.3), P(1.6) - 3) +
    PW.helpers.boxBody(c, ctx, { mainX: 5.1, mainTop: 3, rowsTop: 7.4 });

  // Pump as a peppermint: red and white swirl that turns while running
  const pump = () => {
    const p = polar(0, 0);
    let d = "";
    for (let a = 0; a < 360; a += 60) d += `M0 0 Q${p(a + 25, 9)} ${p(a + 20, 15)} A15 15 0 0 1 ${p(a + 50, 15)} Q${p(a + 50, 8)} 0 0 Z `;
    return `<circle class="symbol cd-mint" r="16"/><g class="spin"><circle r="15" style="fill: none; stroke: none"/><path class="cd-swirl" d="${d}"/></g>` +
      `<circle class="cd-mint-hub" r="3"/>`;
  };

  // Gingerbread house with icing on the roof, gumdrops and lit candy windows.
  // Walls 44 px either side of the centre, like the core house, so the ports match.
  const house = (c, ctx) => {
    const m = P(c.size[0]) / 2, l = m - 44, r = m + 44;
    const win = (x) => `<rect class="symbol house-win" x="${x}" y="33" width="14" height="12" rx="3"/>` +
      `<path class="cd-icing-line" d="M${x + 7} 33 V45 M${x} 39 H${x + 14}"/>`;
    let scallop = `M${l - 7} 28`;
    for (let i = 0; i < 7; i++) {
      const x = l - 7 + ((r - l + 14) * i) / 7, nx = l - 7 + ((r - l + 14) * (i + 1)) / 7;
      scallop += ` Q${((x + nx) / 2).toFixed(1)} 34 ${nx.toFixed(1)} 28`;
    }
    const gum = (x, y, k) => `<path class="cd-gum cd-s${k}" d="M${x - 4} ${y} A4 4 0 0 1 ${x + 4} ${y} Z"/>`;
    const sym = `<rect class="cd-ginger" x="${l}" y="25" width="${r - l}" height="33" rx="2"/>` +
      `<rect class="cd-ginger" x="${r - 18}" y="8" width="9" height="14"/><rect class="cd-snow" x="${r - 20}" y="5" width="13" height="5" rx="2.5"/>` +
      `<path class="cd-roof" stroke-linejoin="round" d="M${l - 7} 28 L${m} 3 L${r + 7} 28 Z"/>` +
      `<path class="cd-icing-line" style="stroke-width: 3" d="${scallop}"/>` +
      gum(m, 10, 0) + gum(m - 14, 19, 1) + gum(m + 14, 19, 2) +
      win(l + 9) + win(r - 23) +
      `<path class="cd-door" d="M${m - 6} 58 V47 A6 6 0 0 1 ${m + 6} 47 V58 Z"/>` +
      `<circle class="cd-gum cd-s0" cx="${m}" cy="38" r="2.5"/>`;
    return PW.helpers.symbolLayout(c, ctx, sym, 3);
  };

  // Battery as a chocolate bar: the pieces fill from the bottom with the charge
  const battery = (c, ctx) => {
    const w = P(c.size[0]), bx = w / 2 - 17, by = 4, bw = 34, bh = 52;
    let pieces = "";
    for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++)
      pieces += `<rect x="${bx + 4 + col * 14}" y="${by + 4 + row * 11.5}" width="12" height="9.5" rx="2"/>`;
    let sym = `<rect class="cd-bar" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="5"/>` +
      `<g class="cd-pieces-off">${pieces}</g>` +
      // Gold foil peeled back at the top corner
      `<path class="cd-foil" d="M${bx + bw - 14} ${by} H${bx + bw - 5} Q${bx + bw} ${by} ${bx + bw} ${by + 5} V${by + 14} Z"/>`;
    if (c.level !== undefined) {
      const cid = `cd-bat-${ctx.uid}-${c.id}`;
      sym += `<clipPath id="${cid}"><rect x="${bx}" width="${bw}" y="${by + bh}" height="0" ${ctx.bind("level", asSpec(c.level), { y: by + 2, h: bh - 4 })}/></clipPath>` +
        `<g class="cd-pieces" clip-path="url(#${cid})">${pieces}</g>`;
      sym += ctx.text(asSpec(c.level), c.size[0] / 2, (by + bh / 2 + 5) / PW.grid, "small cd-pct", "middle");
    }
    if (c.charging !== undefined) {
      sym += `<g ${ctx.cls(c.charging, "chg")}><path class="bolt" d="M${bx + bw + 9} ${by + 12} l-6 12 h5 l-3 11 l9 -14 h-5 l4 -9 Z" style="fill: var(--pw-power)"/></g>`;
    }
    return PW.helpers.symbolLayout(c, ctx, sym, 3);
  };

  // The car becomes an ice cream van with a cone on the roof
  const van =
    `<path class="cd-van" d="M4 27 V9 Q4 4 9 4 H66 V27 Z M66 12 H82 Q90 12 94 20 L97 27 H66 Z"/>` +
    `<path class="cd-glass" d="M70 15 H81 Q86 15 89 21 H70 Z"/>` +
    `<rect class="cd-hatch" x="14" y="11" width="40" height="11" rx="2"/>` +
    `<path class="cd-awning" d="M12 11 Q17 16 22 11 Q27 16 32 11 Q37 16 42 11 Q47 16 52 11 Q54 13 56 11 V8 H12 Z"/>` +
    `<path class="cd-cone" d="M28 -3 L40 -3 L34 7 Z"/><circle class="cd-scoop" cx="34" cy="-7" r="6.5"/><circle class="cd-pop" cx="36" cy="-13" r="2"/>` +
    [22, 80].map((x) => `<g class="spin"><circle class="cd-wheel" cx="${x}" cy="28" r="6.5"/><path class="cd-icing-line" style="stroke-width: 1.5" d="M${x} 23.5 V32.5 M${x - 4.5} 28 H${x + 4.5}"/></g>`).join("");
  const wallbox = (c, ctx) => PW.helpers.base("wallbox", { ...c, _vehicle: van }, ctx);

  // Gauge as a donut with a bite at the bottom, where the value sits. The frosting carries the
  // colour bands, sprinkles on top, and a lollipop is the needle.
  const gauge = (c, ctx) => {
    const [w, h] = c.size;
    const g = PW.helpers.gaugeGeometry(c);
    const { cx, cy, r } = g;
    const rd = r * 0.68, wd = r * 0.46;
    const pt = (a, rr) => `${(cx + rr * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(cy - rr * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
    const arc = (rr, a0 = -120, a1 = 120) => `M${pt(a0, rr)} A${rr} ${rr} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1, rr)}`;
    let s = `<path class="cd-dough" d="${arc(rd)}" style="stroke-width: ${wd}px"/>`;
    s += c.bands ? PW.helpers.gaugeBands(c, cx, cy, rd, wd * 0.62, 240, "pw-band cd-glaze")
      : `<path class="cd-glaze cd-icing" d="${arc(rd)}" style="stroke-width: ${wd * 0.62}px"/>`;
    // Sprinkles, scattered over the frosting
    for (let i = 0; i < 14; i++) {
      const a = -112 + i * 17, rr = rd + (i % 3 - 1) * wd * 0.16, rot = (i * 67) % 180;
      const [x, y] = pt(a, rr).split(" ");
      s += `<rect class="cd-sprinkle cd-s${i % 4}" x="${x - 3}" y="${y - 1}" width="6" height="2" rx="1" transform="rotate(${rot} ${x} ${y})"/>`;
    }
    s += `<g ${ctx.bind("needle", PW.helpers.gaugeSpec(c), g)}>` +
      `<path class="cd-stick" d="M${cx} ${cy} V${cy - rd + 2}"/><circle class="cd-pop" cx="${cx}" cy="${cy - rd + 2}" r="5.5"/>` +
      `<path class="cd-icing-line" style="stroke-width: 1.2" d="M${cx - 3} ${cy - rd + 1} Q${cx} ${cy - rd - 2} ${cx + 3} ${cy - rd + 3}"/></g>`;
    s += `<circle class="cd-pin" cx="${cx}" cy="${cy}" r="4"/>`;
    s += ctx.text(asSpec(c.value), w / 2, (cy + r * 0.8) / PW.grid, "small cd-gv", "middle");
    if (c.label) s += `<text class="label" x="${P(w / 2)}" y="${P(h - 0.2)}" text-anchor="middle">${esc(c.label)}</text>`;
    return s;
  };

  // Well full of lemonade; bubbles rise to the surface while the pump runs
  const well = (c, ctx) => {
    const h = c.size[1], top = c.pump !== "surface" ? h - 3.4 : h - 2.6;
    const rise = P(h - 0.4 - top) - 4;
    let b = "";
    [[1.5, 3, 0], [2.6, 2.2, 0.7], [3.4, 3.5, 1.3], [4.3, 2.5, 0.4], [1.9, 2, 1.8], [3.9, 2, 2.2], [3, 2.8, 1]].forEach(([x, r, d]) => {
      b += `<circle class="cd-bubble" cx="${P(x)}" cy="${P(h - 0.4)}" r="${r}" style="--rise: ${-rise}px; animation-delay: -${d}s"/>`;
    });
    return PW.helpers.base("well", c, ctx) + `<g ${ctx.cls(c.running)}>${b}</g>`;
  };

  // Power mast made of candy canes: striped legs and crossarms, gumdrops as insulators
  const grid = (c, ctx) => {
    const m = P(c.size[0] / 2);
    const half = (y) => 3 + ((y - 4) / 54) * 13;
    const lv = [58, 44, 32, 22];
    let brace = "";
    for (let i = 0; i < lv.length - 1; i++) {
      const [a, b] = [lv[i], lv[i + 1]];
      brace += ` M${m - half(a)} ${a} L${m + half(b)} ${b} M${m + half(a)} ${a} L${m - half(b)} ${b}`;
    }
    const cane = `M${m - half(58)} 58 L${m - 3} 4 Q${m} -1 ${m + 3} 4 L${m + half(58)} 58 M${m - 22} 12 H${m + 22} M${m - 16} 20 H${m + 16}`;
    let ins = "";
    [[m - 20, 12, 0], [m + 20, 12, 1], [m - 14, 20, 2], [m + 14, 20, 3]].forEach(([x, y, k]) => {
      ins += `<path class="cd-gum cd-s${k}" d="M${x - 3.5} ${y + 8} A3.5 3.5 0 0 1 ${x + 3.5} ${y + 8} Z"/><path class="cd-icing-line" d="M${x} ${y} V${y + 4.5}"/>`;
    });
    const sym = `<path class="cd-brace" d="${brace}"/>` +
      `<path class="cd-cane-w" d="${cane}"/><path class="cd-cane-r" d="${cane}"/>` + ins;
    return PW.helpers.symbolLayout(c, ctx, sym, 3);
  };

  PW.registerTheme("candy", {
    extends: "industrial",
    label: "Candy",
    fonts: ["https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600&display=swap"],
    vars: {
      font: '"Fredoka", "Varela Round", "Arial Rounded MT Bold", sans-serif',
      "pipe-width": "9px", "flow-width": "9px", "flow-dash": "7 9", "flow-offset": "-16", "flow-speed": "1.2s",
      "wire-width": "4px", "wire-dash": "3 7",
    },
    // Strawberry milk
    light: {
      bg: "#fff0f6", panel: "#fffafc", frame: "#f6a6c9", divider: "#fbd3e4", "card-border": "2px solid #fbd3e4",
      text: "#6b3a5b", title: "#e0569b", label: "#a06b8c", value: "#4a2140", muted: "#b48aa5", hover: "#ff4d94",
      symbol: "#c25a8e", active: "#ff9f43", ok: "#2ecc9a", warn: "#ff8c42", off: "#f3dbe7",
      "ok-glow": "none", "warn-glow": "none",
      hot: "#ff5c8a", warm: "#ffb84d", cold: "#6ab8ff", brine: "#3fd4c0", water: "#74cfff",
      power: "#ffc83d", gas: "#b48cff", air: "#c9b5d6", "pipe-opacity": ".4", "fill-opacity": ".35",
      "band-green": "#7ee0b5", "band-yellow": "#ffe07a", "band-red": "#ff8fab",
      "cd-frosting": "#ffd6e8", "cd-icing": "#ffffff", "cd-ginger": "#d99a5b", "cd-roof": "#8a4b2a",
      "cd-choc": "#6b3a22", "cd-choc-off": "#ead9cf", "cd-dough": "#e8b47a", "cd-glaze": "#ff9cc6",
      "cd-c0": "#ff5c8a", "cd-c1": "#2ecc9a", "cd-c2": "#ffc83d", "cd-c3": "#6ab8ff", "cd-dots": ".5", "cd-lemon": "#ffe57a", "cd-fizz": "#d9a400",
    },
    // Berry night
    dark: {
      bg: "#2a1431", panel: "#3a1c44", frame: "#c0609a", divider: "#55285f", "card-border": "2px solid #55285f",
      text: "#ffe1f0", title: "#ff9ccc", label: "#d9a3c6", value: "#ffffff", muted: "#b583a6", hover: "#ffd36b",
      symbol: "#ffa8d2", active: "#ffb35c", ok: "#5ff0b8", warn: "#ffa05c", off: "#5a3363",
      "ok-glow": "drop-shadow(0 0 4px #5ff0b8)", "warn-glow": "drop-shadow(0 0 4px #ffa05c)",
      hot: "#ff6f9a", warm: "#ffc061", cold: "#7cc4ff", brine: "#56e3cf", water: "#86d8ff",
      power: "#ffd45c", gas: "#c39dff", air: "#cdb6dc", "pipe-opacity": ".35", "fill-opacity": ".35",
      "band-green": "#5ff0b8", "band-yellow": "#ffd45c", "band-red": "#ff6f9a",
      "cd-frosting": "#7d3672", "cd-icing": "#fff4fa", "cd-ginger": "#b97a45", "cd-roof": "#5e2f1a",
      "cd-choc": "#7a4329", "cd-choc-off": "#4c2a45", "cd-dough": "#c98d55", "cd-glaze": "#ff8cc0",
      "cd-c0": "#ff6f9a", "cd-c1": "#5ff0b8", "cd-c2": "#ffd45c", "cd-c3": "#7cc4ff", "cd-dots": ".35", "cd-lemon": "#f5d55c", "cd-fizz": "#fff4c2",
    },
    css: `
text { font-weight: 500; }
.title { font-weight: 600; letter-spacing: .3px; }
.value, .big, .mid { font-weight: 600; }
.frame { stroke-width: 2.5; }
.t-tank > .frame { rx: 18px; }
.cd-frosting { fill: var(--pw-cd-frosting); }
.cd-rim { fill: none; }
/* A running pipe is a candy cane: full colour with white stripes running along */
.pipe-bg { stroke-linecap: round; }
.on > .pipe-bg, .on .pipe .pipe-bg, .pipe.on .pipe-bg { opacity: 1; }
.pipe-flow { stroke: var(--pw-cd-icing); stroke-linecap: butt; }
.pipe.power .pipe-flow { stroke: var(--pw-cd-icing); }
.cd-icing-line { fill: none; stroke: var(--pw-cd-icing); stroke-width: 1.5; stroke-linecap: round; }
.cd-ginger { fill: var(--pw-cd-ginger); stroke: var(--pw-cd-roof); stroke-width: 2; }
.cd-roof { fill: var(--pw-cd-roof); stroke: var(--pw-cd-roof); stroke-width: 2; }
.cd-door { fill: var(--pw-cd-roof); }
.cd-snow { fill: var(--pw-cd-icing); }
.cd-gv { fill: var(--pw-value); font-weight: 600; }
.cd-gum, .cd-sail, .cd-sprinkle { stroke: none; }
.cd-s0 { fill: var(--pw-cd-c0); } .cd-s1 { fill: var(--pw-cd-c1); } .cd-s2 { fill: var(--pw-cd-c2); } .cd-s3 { fill: var(--pw-cd-c3); }
.cd-pin { fill: var(--pw-cd-icing); stroke: var(--pw-symbol); stroke-width: 1.5; }
.cd-mint { fill: var(--pw-cd-icing); }
.cd-swirl { fill: var(--pw-cd-c0); }
.cd-mint-hub { fill: var(--pw-cd-icing); }
.cd-bar { fill: var(--pw-cd-choc-off); stroke: var(--pw-cd-choc); stroke-width: 2; }
.cd-pieces-off rect { fill: none; stroke: var(--pw-cd-choc); stroke-width: 1; opacity: .35; }
.cd-pieces rect { fill: var(--pw-cd-choc); stroke: #00000033; stroke-width: 1; }
.cd-foil { fill: #f3c94b; stroke: #c99a1e; stroke-width: 1; }
.cd-pct { fill: #fff; paint-order: stroke; stroke: var(--pw-cd-choc); stroke-width: 3px; font-weight: 600; }
.cd-van { fill: var(--pw-cd-icing); stroke: var(--pw-symbol); stroke-width: 2; }
.cd-glass { fill: var(--pw-cold); opacity: .6; }
.cd-hatch { fill: var(--pw-cd-frosting); stroke: var(--pw-symbol); stroke-width: 1; }
.cd-awning { fill: var(--pw-cd-c0); }
.cd-cone { fill: var(--pw-cd-dough); }
.cd-scoop { fill: var(--pw-cd-glaze); }
.cd-wheel { fill: var(--pw-cd-roof); stroke: var(--pw-symbol); stroke-width: 1.5; }
.cd-dough { fill: none; stroke: var(--pw-cd-dough); stroke-linecap: round; }
.cd-glaze { fill: none; stroke-linecap: round; }
.cd-icing { stroke: var(--pw-cd-glaze); }
.cd-stick { stroke: var(--pw-cd-icing); stroke-width: 3; stroke-linecap: round; filter: drop-shadow(0 0 1px #0004); }
.cd-pop { fill: var(--pw-cd-c0); stroke: var(--pw-cd-icing); stroke-width: 1.5; }
.cd-dot { opacity: var(--pw-cd-dots); }
.led { stroke: var(--pw-cd-icing); stroke-width: 1.5; }
/* Lemonade in the well */
.t-well .fill { fill: var(--pw-cd-lemon) !important; opacity: .85; }
.cd-bubble { fill: var(--pw-cd-icing); fill-opacity: .6; stroke: var(--pw-cd-fizz); stroke-width: 1; opacity: .9; }
.on .cd-bubble { animation: cd-fizz 2.4s ease-in infinite; }
@keyframes cd-fizz { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .9; } 85% { opacity: .9; } 100% { transform: translateY(var(--rise)); opacity: 0; } }
.cd-brace { fill: none; stroke: var(--pw-symbol); stroke-width: 1.2; opacity: .6; }
.cd-cane-w { fill: none; stroke: var(--pw-cd-icing); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
.cd-cane-r { fill: none; stroke: var(--pw-cd-c0); stroke-width: 4; stroke-dasharray: 3.5 3.5; stroke-linejoin: round; }
:host([mode="light"]) .cd-cane-w { filter: drop-shadow(0 0 .6px #b0607f); }
@media (prefers-reduced-motion: reduce) { .pipe-flow, .cd-bubble { animation: none !important; } }`,
    defs: `
<pattern id="cd-sprinkles" width="90" height="90" patternUnits="userSpaceOnUse">
  <rect class="cd-dot cd-s0" x="10" y="12" width="8" height="3" rx="1.5" transform="rotate(30 14 13)"/>
  <rect class="cd-dot cd-s1" x="52" y="20" width="8" height="3" rx="1.5" transform="rotate(-40 56 21)"/>
  <rect class="cd-dot cd-s2" x="30" y="50" width="8" height="3" rx="1.5" transform="rotate(75 34 51)"/>
  <rect class="cd-dot cd-s3" x="70" y="64" width="8" height="3" rx="1.5" transform="rotate(10 74 65)"/>
  <rect class="cd-dot cd-s1" x="8" y="76" width="8" height="3" rx="1.5" transform="rotate(-70 12 77)"/>
</pattern>`,
    temperature: [[20, "#6ab8ff"], [40, "#ffb84d"], [60, "#ff5c8a"]],
    symbols: { box, fan, heat_pump: heatPump, pump, house, battery, wallbox, gauge, well, grid },
    chrome,
  });
})();
