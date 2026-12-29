// pipeworks-card: build a plant schematic (heat pump, tanks, pipes, PV, battery...) from YAML.
// The card ships the symbols; the config only places them on a grid and binds entities, so a
// diagram written by hand or by an AI always gets the same look. Looks are themes (CSS variables
// plus optional symbol overrides), the bundled one is "industrial".

const VERSION = "0.19.1";
const G = 20; // one grid unit in SVG pixels
const HISTORY_REFRESH_MS = 5 * 60e3;
// Themes shipped as separate files next to this one, loaded on first use with the card's own
// cache key (the resource's ?v=), so a redeploy also reaches the themes
const THEME_FILES = { steampunk: "themes/steampunk.js", starship: "themes/starship.js", blueprint: "themes/blueprint.js", kraftwerk: "themes/kraftwerk.js", terminal: "themes/terminal.js", candy: "themes/candy.js" };
const BASE_URL = import.meta.url;
// theme_switcher: the themes a click cycles through
const SWITCH_THEMES = ["industrial", "neon", "steampunk", "starship", "blueprint", "kraftwerk", "terminal", "candy"];
const ON_STATES = new Set(["on", "true", "open", "home", "heat", "heating", "charging", "running", "active"]);
const NO_VALUE = new Set(["unavailable", "unknown", "none", ""]);

const P = (v) => Math.round(v * G * 10) / 10;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ---------------------------------------------------------------------------------------------
// Themes

const BASE_CSS = `
:host { display: block; }
ha-card { background: var(--pw-bg); color: var(--pw-text); padding: 0; overflow: hidden; border: var(--pw-card-border); }
svg { display: block; width: 100%; height: auto; font-family: var(--pw-font); user-select: none; -webkit-user-select: none; }
.title { fill: var(--pw-title); font-size: 13px; letter-spacing: 2px; }
.label { fill: var(--pw-label); font-size: 12px; }
.value { fill: var(--pw-value); font-size: 15px; font-weight: 600; }
.big { fill: var(--pw-value); font-size: 30px; font-weight: 700; }
.mid { fill: var(--pw-value); font-size: 22px; font-weight: 700; }
.small { fill: var(--pw-muted); font-size: 11px; }
.pw-trend-up { fill: var(--pw-hot); } .pw-trend-down { fill: var(--pw-cold); } .pw-trend-flat { fill: var(--pw-ok); }
.frame { fill: var(--pw-panel); stroke: var(--pw-frame); stroke-width: 1.5; }
.symbol { fill: var(--pw-panel); stroke: var(--pw-symbol); stroke-width: 2; }
.glyph { fill: var(--pw-symbol); }
.glyph-line { fill: none; stroke: var(--pw-symbol); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.divider { stroke: var(--pw-divider); stroke-width: 1; }
.pipe-bg { fill: none; stroke: var(--m); stroke-width: var(--pw-pipe-width); stroke-linecap: round; stroke-linejoin: round; opacity: var(--pw-pipe-opacity); }
.pipe-flow { fill: none; stroke: var(--m); stroke-width: var(--pw-flow-width); stroke-linecap: round; stroke-dasharray: var(--pw-flow-dash); opacity: 0; }
.pipe.power .pipe-bg { stroke-width: var(--pw-wire-width); }
.pipe.power .pipe-flow { stroke-dasharray: var(--pw-wire-dash); }
.on > .pipe-flow, .on .pipe .pipe-flow, .pipe.on .pipe-flow { opacity: 1; animation: pd-flow var(--pw-flow-speed) linear infinite; }
.pipe.rev .pipe-flow { animation-direction: reverse; }
@keyframes pd-flow { to { stroke-dashoffset: var(--pw-flow-offset); } }
.spin { transform-box: fill-box; transform-origin: center; }
.pw-slosh { animation: pd-slosh 3.2s ease-in-out infinite alternate; }
@keyframes pd-slosh { from { transform: translateX(-7px); } to { transform: translateX(7px); } }
.on .spin { animation: pd-spin 1.2s linear infinite; }
@keyframes pd-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .pipe-flow, .spin, .pw-slosh { animation: none !important; } }
.led { fill: var(--pw-off); }
.on .led { fill: var(--pw-ok); filter: var(--pw-ok-glow); }
.warn .led { fill: var(--pw-warn); filter: var(--pw-warn-glow); }
.comp.on > .frame { stroke: var(--pw-active); }
.comp.warn > .frame { stroke: var(--pw-warn); }
.fill { opacity: var(--pw-fill-opacity); }
.sun { opacity: .2; } .on .sun { opacity: 1; filter: var(--pw-warn-glow); }
.on .house-win { fill: var(--pw-power); }
.on .wb-ring { stroke: var(--pw-ok); filter: var(--pw-ok-glow); }
.hp-wave { fill: none; stroke: var(--pw-symbol); stroke-width: 2; stroke-linecap: round; opacity: .35; }
.on .hp-wave { stroke: var(--pw-warm); opacity: 1; }
.vport.act .symbol, .vport.act .ss-valve { fill: var(--pw-active); stroke: var(--pw-active); }
.has-pos .vport:not(.act) { opacity: .3; }
.pw-debug-list { margin: 0; padding: 8px 12px; font: 12px/1.5 monospace; color: var(--pw-text); background: var(--pw-panel); white-space: pre-wrap; }
.pw-midnight { stroke: var(--pw-text); stroke-width: 2; opacity: .8; }
.ev { opacity: .2; } .ev.ev-on { opacity: 1; }
.bolt { opacity: 0; } .chg .bolt { opacity: 1; }
.level { fill: var(--pw-ok); opacity: .55; }
/* The transparency belongs to the fill only, the level line stays solid */
.pw-rise { opacity: 1; fill-opacity: var(--pw-fill-opacity); stroke: var(--pw-value); stroke-width: 2; }
.click { cursor: pointer; }
.click:hover { fill: var(--pw-hover); }
.t-button.click:hover > .btn { stroke: var(--pw-hover); }
.t-button.click:active { filter: brightness(1.25); }
.m-hot { --m: var(--pw-hot); } .m-warm { --m: var(--pw-warm); } .m-cold { --m: var(--pw-cold); }
.m-brine { --m: var(--pw-brine); } .m-water { --m: var(--pw-water); } .m-power { --m: var(--pw-power); }
.m-gas { --m: var(--pw-gas); } .m-air { --m: var(--pw-air); }
.error { fill: #ff5a3c; font-size: 14px; }
ha-card.pw-has-sticky { overflow: clip; }
ha-card { position: relative; }
.pw-switches { position: absolute; top: 6px; left: 6px; z-index: 3; display: flex; gap: 4px; }
.pw-switch, .pw-mode, .pw-fs { font: 11px/1 var(--pw-font); padding: 4px 8px; border-radius: 10px; color: var(--pw-text);
  background: var(--pw-panel); border: 1px solid var(--pw-frame); opacity: .55; cursor: pointer; white-space: nowrap; }
.pw-switch:hover, .pw-mode:hover, .pw-fs:hover { opacity: 1; }
/* fullscreen: the card lies over the whole view, the diagram fills it and pinch zoom uses all of it */
ha-card.pw-full { position: fixed; inset: 0; z-index: 9; border-radius: 0; border: none; box-sizing: border-box;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
.pw-switches.at-top_right, .pw-switches.at-bottom_right { left: auto; right: 6px; }
.pw-switches.at-bottom_left, .pw-switches.at-bottom_right { top: auto; bottom: 6px; }
.pw-full .pw-switches { top: calc(6px + env(safe-area-inset-top)); left: calc(6px + env(safe-area-inset-left)); }
.pw-full .pw-switches.at-top_right, .pw-full .pw-switches.at-bottom_right { left: auto; right: calc(6px + env(safe-area-inset-right)); }
.pw-full .pw-switches.at-bottom_left, .pw-full .pw-switches.at-bottom_right { top: auto; bottom: calc(6px + env(safe-area-inset-bottom)); }
.pw-full svg.pw-main { width: 100%; height: 100%; max-height: none !important; touch-action: none; }
.pw-full .pw-sticky { display: none; }
.pw-sticky { position: sticky; top: var(--header-height, 56px); z-index: 2; background: var(--pw-bg); border-bottom: 1px solid var(--pw-divider); }
`;

// A theme has a dark and a light palette of CSS variables (names without the --pw- prefix) and
// shared ones; the card picks the palette from HA's dark mode unless the config forces one.
const THEMES = {
  industrial: {
    label: "Industrial control room",
    vars: {
      font: '"Roboto Mono", "SF Mono", Menlo, Consolas, monospace',
      "pipe-width": "7px", "flow-width": "3px", "flow-dash": "10 14", "flow-offset": "-24",
      "flow-speed": "1s", "wire-width": "3px", "wire-dash": "2 10",
      "band-green": "#43a047", "band-yellow": "#ffa000", "band-red": "#e53935",
    },
    dark: {
      bg: "#0b1622", panel: "#0f1f30", frame: "#2a4a6b", divider: "#1d3550", "card-border": "1px solid #1d3550",
      text: "#cfe3ff", title: "#7fa7cf", label: "#7f9bb8", value: "#ffffff", muted: "#8fb0d0", hover: "#ffd23c",
      symbol: "#9fc3e6", active: "#ffa53c", ok: "#3cff8f", warn: "#ffa53c", off: "#33475b",
      "ok-glow": "drop-shadow(0 0 4px #3cff8f)", "warn-glow": "drop-shadow(0 0 4px #ffa53c)",
      hot: "#ff5a3c", warm: "#ffa53c", cold: "#3c9bff", brine: "#1fd1b5", water: "#3cc8ff",
      power: "#ffd23c", gas: "#c77dff", air: "#b0c4d8",
      "pipe-opacity": ".35", "fill-opacity": ".35",
    },
    // Light: grey high-performance HMI style, colour only where something happens
    light: {
      bg: "#e9eef2", panel: "#f8fafb", frame: "#9aacbd", divider: "#c3ced8", "card-border": "1px solid #c3ced8",
      text: "#1d2b38", title: "#46617a", label: "#5a6f83", value: "#0f1c28", muted: "#5d7489", hover: "#c76a00",
      symbol: "#4d6a86", active: "#e08600", ok: "#14a85a", warn: "#e08600", off: "#c2ccd6",
      "ok-glow": "none", "warn-glow": "none",
      hot: "#e0442a", warm: "#e88a00", cold: "#1f78d6", brine: "#0f9c86", water: "#1798c9",
      power: "#d9a400", gas: "#9150c8", air: "#7d91a6",
      "pipe-opacity": ".4", "fill-opacity": ".28",
    },
    // Temperature to colour for tank fills, linear between the stops
    temperature: [[20, "#3c9bff"], [40, "#ffa53c"], [60, "#ff5a3c"]],
    symbols: {},
  },
  // Colour-only theme on top of industrial: same drawings, glowing lines
  neon: {
    extends: "industrial",
    label: "Neon",
    dark: {
      bg: "#07020f", panel: "#0e0520", frame: "#ff2bd6", divider: "#3a1460", "card-border": "1px solid #ff2bd6",
      text: "#f2e9ff", title: "#00f0ff", label: "#b48cff", value: "#ffffff", muted: "#c9a8ff", hover: "#f9ff00",
      symbol: "#00f0ff", active: "#f9ff00", ok: "#39ff14", warn: "#ff8a00", off: "#2a1645",
      "ok-glow": "drop-shadow(0 0 6px #39ff14)", "warn-glow": "drop-shadow(0 0 6px #ff8a00)",
      hot: "#ff2b6d", warm: "#ffb000", cold: "#00c8ff", brine: "#00ffc6", water: "#3df2ff",
      power: "#f9ff00", gas: "#d45bff", air: "#a0b4ff",
      "pipe-opacity": ".22", "fill-opacity": ".3", glow: "1",
    },
    light: {
      bg: "#fbf5ff", panel: "#ffffff", frame: "#d10fb4", divider: "#e7c8f2", "card-border": "1px solid #d10fb4",
      text: "#2a0f3d", title: "#0096b8", label: "#7a4fb0", value: "#1a0629", muted: "#7a5c99", hover: "#d10fb4",
      symbol: "#0096b8", active: "#d10fb4", ok: "#11b83c", warn: "#ff6a00", off: "#e4d6ee",
      "ok-glow": "drop-shadow(0 0 3px #11b83c)", "warn-glow": "drop-shadow(0 0 3px #ff6a00)",
      hot: "#ff1f5a", warm: "#ff9500", cold: "#00a6e0", brine: "#00c9a0", water: "#00b8d9",
      power: "#e6c000", gas: "#b23cf0", air: "#7d8fd6",
      "pipe-opacity": ".3", "fill-opacity": ".25", glow: "0.5",
    },
    css: `
.pipe-flow { filter: drop-shadow(0 0 calc(3px * var(--pw-glow)) var(--m)) drop-shadow(0 0 calc(8px * var(--pw-glow)) var(--m)); }
.frame { filter: drop-shadow(0 0 calc(5px * var(--pw-glow)) var(--pw-frame)); }
.symbol, .glyph-line { filter: drop-shadow(0 0 calc(4px * var(--pw-glow)) var(--pw-symbol)); }
:host(:not([mode="light"])) .title { filter: drop-shadow(0 0 4px var(--pw-title)); }
:host(:not([mode="light"])) .big, :host(:not([mode="light"])) .mid { filter: drop-shadow(0 0 6px var(--pw-frame)); }
.t-heat_pump.on > .frame { animation: neon-pulse 2.4s ease-in-out infinite alternate; }
.t-well .fill { opacity: .8; fill-opacity: .45; stroke: var(--pw-brine); stroke-width: 3.5; filter: drop-shadow(0 0 calc(8px * var(--pw-glow)) var(--pw-brine)) drop-shadow(0 0 calc(18px * var(--pw-glow)) var(--pw-brine)); }
.pw-rise { stroke: var(--pw-title); stroke-width: 3; filter: drop-shadow(0 0 calc(5px * var(--pw-glow)) var(--pw-title)); }
.t-tank.on > .frame, .t-box.on > .frame { animation: neon-pulse-half 2.9s ease-in-out infinite alternate; }
/* Own rhythm per component, so the pulses drift apart instead of beating together */
.comp:nth-child(2n).on > .frame { animation-duration: 3.4s; animation-delay: -.7s; }
.comp:nth-child(3n).on > .frame { animation-duration: 2.6s; animation-delay: -1.3s; }
.comp:nth-child(5n).on > .frame { animation-duration: 3.9s; animation-delay: -2.1s; }
@keyframes neon-pulse {
  from { filter: drop-shadow(0 0 calc(2px * var(--pw-glow)) var(--pw-active)); }
  to { filter: drop-shadow(0 0 calc(9px * var(--pw-glow)) var(--pw-active)) drop-shadow(0 0 calc(20px * var(--pw-glow)) var(--pw-active)); }
}
@keyframes neon-pulse-half {
  from { filter: drop-shadow(0 0 calc(1px * var(--pw-glow)) var(--pulse, var(--pw-active))); }
  to { filter: drop-shadow(0 0 calc(4.5px * var(--pw-glow)) var(--pulse, var(--pw-active))) drop-shadow(0 0 calc(10px * var(--pw-glow)) var(--pulse, var(--pw-active))); }
}
/* Tanks keep their own frame colour while charging and pulse in it */
.t-tank.on > .frame { stroke: var(--pw-frame); --pulse: var(--pw-frame); }
@media (prefers-reduced-motion: reduce) { .comp.on > .frame { animation: none; } }`,
    temperature: [[20, "#00c8ff"], [40, "#d45bff"], [60, "#ff2b6d"]],
  },
};

// Merge a theme with its parents: palettes and symbols are overlaid, css is appended
function flattenTheme(name, seen = []) {
  const t = THEMES[name];
  if (!t) throw new Error(`Unknown theme "${name}". Available: ${Object.keys(THEMES).join(", ")}`);
  if (!t.extends) return t;
  if (seen.includes(name)) throw new Error(`Theme "${name}" extends itself`);
  const p = flattenTheme(t.extends, [...seen, name]);
  return {
    ...p,
    ...t,
    vars: { ...p.vars, ...t.vars },
    dark: { ...p.dark, ...t.dark },
    light: { ...p.light, ...t.light },
    symbols: { ...p.symbols, ...t.symbols },
    css: `${p.css || ""}\n${t.css || ""}`,
    temperature: t.temperature || p.temperature,
    fonts: [...(p.fonts || []), ...(t.fonts || [])],
    defs: `${p.defs || ""}${t.defs || ""}`,
  };
}

const varName = (k) => (k.startsWith("--") ? k : `--pw-${k}`);
const varBlock = (sel, vars) => {
  const body = Object.entries(vars || {}).map(([k, v]) => `${varName(k)}: ${v};`).join(" ");
  return body ? `${sel} { ${body} }` : "";
};

// theme_vars: flat keys apply to both modes, `light:` and `dark:` hold per-mode overrides
function resolveTheme(config) {
  const theme = flattenTheme(config.theme || "industrial");
  const { light: tvLight, dark: tvDark, ...tvBoth } = config.theme_vars || {};
  const css = [
    BASE_CSS,
    varBlock(":host", { ...theme.vars, ...theme.dark }),
    varBlock(':host([mode="light"])', theme.light),
    theme.css || "",
    varBlock(':host, :host([mode="light"])', tvBoth),
    varBlock(':host(:not([mode="light"]))', tvDark),
    varBlock(':host([mode="light"])', tvLight),
  ].join("\n");
  return { ...theme, css };
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function temperatureColor(scale, t) {
  if (!Number.isFinite(t)) return "var(--pw-off)";
  if (t <= scale[0][0]) return scale[0][1];
  for (let i = 1; i < scale.length; i++) {
    const [t1, c1] = scale[i];
    if (t <= t1) {
      const [t0, c0] = scale[i - 1];
      const f = (t - t0) / (t1 - t0);
      const a = hexToRgb(c0), b = hexToRgb(c1);
      return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
    }
  }
  return scale[scale.length - 1][1];
}

// ---------------------------------------------------------------------------------------------
// Small helpers

// Start of a window: local midnight for "today", else now minus the duration
function windowStart(w) {
  if (w !== "today") return Date.now() - parseDuration(w);
  const m = new Date();
  m.setHours(0, 0, 0, 0);
  return m.getTime();
}

function parseDuration(d) {
  if (typeof d === "number") return d * 1000;
  const m = /^(\d+(?:\.\d+)?)\s*(s|m|min|h|d)$/.exec(String(d).trim());
  if (!m) throw new Error(`Invalid duration "${d}", use for example 15m, 1h or 24h`);
  return parseFloat(m[1]) * { s: 1e3, m: 60e3, min: 60e3, h: 3600e3, d: 86400e3 }[m[2]];
}

const globRegex = (g) => new RegExp(`^${g.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);

// Value specs and conditions may be written as a bare entity id
const asSpec = (s) => (typeof s === "string" ? { entity: s } : s || {});

// ---------------------------------------------------------------------------------------------
// Component catalogue. Each entry: default size [w, h] in grid units, named ports as
// "side:offset", and draw(c, ctx) returning SVG in component-local coordinates.
// Inline symbols (pump, valve, junction) are placed by their centre, all others by the top-left corner.

const COMPONENTS = {};

function define(type, def) {
  COMPONENTS[type] = def;
}

// Generic box body: title, status LED, main value with sub line, then label/value rows
function boxBody(c, ctx, { mainX = 0.8, mainTop = 2.5, rowsTop } = {}) {
  const [w] = c.size;
  let s = "";
  if (c.title) s += `<text class="title" x="${P(0.8)}" y="${P(1.3)}">${esc(c.title)}</text>`;
  if (c.running !== undefined || c.warn !== undefined || c.led) s += `<circle class="led" cx="${P(w - 0.9)}" cy="${P(1.05)}" r="6"/>`;
  let y = c.main ? mainTop : 2.9;
  if (c.main) {
    const m = asSpec(c.main);
    if (m.label) s += `<text class="label" x="${P(mainX)}" y="${P(y)}">${esc(m.label)}</text>`;
    s += ctx.text(m, mainX, y + 1.8, "big");
    y += 2.4;
    if (c.sub) {
      s += ctx.text(asSpec(c.sub), mainX, y + 0.1, "small");
      y += 0.9;
    }
    y += 0.9;
  }
  y = Math.max(y, rowsTop ?? 0);
  for (const row of c.values || []) {
    const r = asSpec(row);
    // tooltip: shown when the pointer rests anywhere on the row (the transparent band catches it)
    const tip = r.tooltip ? `<title>${esc(r.tooltip)}</title><rect x="0" y="${P(y) - 15}" width="${P(w)}" height="20" fill="transparent"/>` : "";
    s += `<g>${tip}<text class="label" x="${P(0.8)}" y="${P(y)}">${esc(r.label || "")}</text>`;
    s += `${ctx.text(r, w - 0.8, y, r.small ? "small" : "value", "end")}</g>`;
    y += 1.25;
  }
  return s;
}

define("box", {
  size: [9, 7],
  ports: {},
  draw: (c, ctx) => `<rect class="frame" width="${P(c.size[0])}" height="${P(c.size[1])}" rx="8"/>${boxBody(c, ctx)}`,
});

define("heat_pump", {
  size: [12, 15],
  ports: { source_in: "left:4", source_out: "left:-2", flow: "right:4", return: "right:-2" },
  draw: (c, ctx) => {
    const cx = P(2.6), cy = P(4.3), r = P(1.6);
    // Four-blade compressor wheel
    const blade = (a) => {
      const rot = `rotate(${a} ${cx} ${cy})`;
      return `<path transform="${rot}" d="M${cx} ${cy - r + 4} q${P(0.5)} ${P(0.9)} 0 ${r - 4} q${-P(0.5)} ${-P(0.5)} 0 ${-(r - 4)} Z"/>`;
    };
    return `<rect class="frame" width="${P(c.size[0])}" height="${P(c.size[1])}" rx="8"/>
      <circle class="symbol" cx="${cx}" cy="${cy}" r="${r}"/>
      <g class="glyph spin">${[0, 90, 180, 270].map(blade).join("")}</g>
      ${boxBody(c, ctx, { mainX: 5.1, mainTop: 3, rowsTop: 7.4 })}`;
  },
});

define("tank", {
  size: [6, 13],
  ports: { in: "left:3", out: "left:-2", flow: "right:3", return: "right:-2" },
  draw: (c, ctx) => {
    const [w, h] = c.size;
    const gid = `g-${ctx.uid}-${c.id}`;
    const temp = c.temperature !== undefined;
    let s = "";
    if (temp) {
      s += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--pw-off)" ${ctx.bind("stop", asSpec(c.temperature_top ?? c.temperature))}/>
        <stop offset="1" style="stop-color: var(--pw-off)" ${ctx.bind("stop", asSpec(c.temperature_bottom ?? c.temperature))}/>
      </linearGradient></defs>`;
    }
    const rx = Math.min(P(w) / 2, P(0.9));
    s += `<rect class="frame" width="${P(w)}" height="${P(h)}" rx="${rx}"/>`;
    // The fill rises with the temperature between min and max (default 20 to 60, or temperature.min/max)
    if (temp) {
      // The dash pattern strokes only the top edge, so a theme can draw the level line with a stroke colour;
      // the clip keeps the fill inside the rounded tank
      const cid = `tc-${ctx.uid}-${c.id}`;
      s += `<clipPath id="${cid}"><rect x="6" y="6" width="${P(w) - 12}" height="${P(h) - 12}" rx="${rx - 4}"/></clipPath>` +
        `<g class="pw-rise-clip" clip-path="url(#${cid})"><rect class="fill pw-rise" x="6" y="6" width="${P(w) - 12}" height="${P(h) - 12}" ` +
        `fill="url(#${gid})" stroke-dasharray="${P(w) - 12} 99999" ${ctx.bind("level", { min: 20, max: 60, ...asSpec(c.temperature) }, { y: 6, h: P(h) - 12 })}/></g>`;
    }
    if (c.level !== undefined) {
      s += `<rect class="level" x="6" y="6" width="${P(w) - 12}" height="0" ${ctx.bind("level", asSpec(c.level), { y: 6, h: P(h) - 12 })}/>`;
    }
    if (c.title) s += `<text class="title" x="${P(w / 2)}" y="${P(1.3)}" text-anchor="middle">${esc(c.title)}</text>`;
    // Status LED under the title, only where the value leaves room; the frame colour shows the state anyway
    if ((c.running !== undefined || c.warn !== undefined) && h * 0.45 >= 4) s += `<circle class="led" cx="${P(w / 2)}" cy="${P(2.2)}" r="5"/>`;
    // Tall tanks keep the value in the upper part, clear of a level line around the middle
    let y = Math.min(h * 0.45, 4.6);
    // Over a fill, main and sub sit on a plate in the panel colour so the level line never runs through them
    let plate = "";
    if (temp && (c.main || c.sub)) {
      const fid = `tp-${ctx.uid}-${c.id}`;
      s += `<filter id="${fid}" x="-0.08" y="-0.1" width="1.16" height="1.2"><feFlood style="flood-color: var(--pw-panel)"/>` +
        `<feComposite in="SourceGraphic"/></filter>`;
      plate = ` filter="url(#${fid})"`;
    }
    if (c.main) {
      const m = asSpec(c.main);
      if (m.label) s += `<text class="label" x="${P(w / 2)}" y="${P(y - 1.4)}" text-anchor="middle">${esc(m.label)}</text>`;
      s += `<g class="pw-plate"${plate}>${ctx.text(m, w / 2, y, "mid", "middle")}</g>`;
    }
    if (c.sub) s += `<g class="pw-plate"${plate}>${ctx.text(asSpec(c.sub), w / 2, y + 1.3, "small", "middle")}</g>`;
    y += 3;
    for (const row of c.values || []) {
      const r = asSpec(row);
      if (r.label) s += `<text class="small" x="${P(w / 2)}" y="${P(y)}" text-anchor="middle">${esc(r.label)}</text>`;
      s += ctx.text(r, w / 2, y + 1, "value", "middle");
      y += 2.2;
    }
    return s;
  },
});

define("well", {
  size: [7, 22],
  ports: { supply: "right:8", return: "right:-5" },
  draw: (c, ctx) => {
    const [w, h] = c.size;
    const top = h - 7; // shaft top
    const ret = h - 5; // return port offset
    // A submersible pump (default) sits in the water at the bottom and pushes the water up;
    // a surface pump hangs on the riser above the shaft and sucks.
    const sub = c.pump !== "surface";
    const pumpY = sub ? h - 1.6 : 11.5;
    const n = (c.values || []).length;
    // The title belongs to the shaft: under it when the pump is down there, else on top
    const [tx, ty] = sub ? [1, h + 1.2] : [0, 1.3];
    let s = `<text class="title" x="${P(tx)}" y="${P(ty)}">${esc(c.title ?? "")}</text>`;
    // Values sit right of the shaft next to a submersible pump, beside a surface pump when it
    // hangs above the shaft, otherwise under the title
    const beside = !sub && pumpY + 1.5 < top;
    let y = sub ? h - 2.5 * n + 0.3 : beside ? 11.2 : 3;
    const x = sub ? 5.3 : beside ? 3.3 : 0;
    for (const row of c.values || []) {
      const r = asSpec(row);
      s += `<text class="label" x="${P(x)}" y="${P(y)}">${esc(r.label || "")}</text>`;
      s += ctx.text(r, x, y + 1.1, "value");
      y += 2.5;
    }
    // Water inside the shaft walls; the surface is wider than the shaft and sloshes, clipped at the walls
    const water = (x0, x1, yy) => {
      const cid = `wc-${ctx.uid}-${c.id}`;
      let d = `M${P(x0 - 0.7)} ${P(yy)}`;
      const n = Math.ceil((x1 - x0) / 0.7) + 2;
      for (let i = 0; i < n; i++) d += ` q${P(0.175)} ${-P(0.25)} ${P(0.35)} 0 t${P(0.35)} 0`;
      return `<clipPath id="${cid}"><rect x="${P(x0)}" y="${P(yy - 1)}" width="${P(x1 - x0)}" height="${P(h - yy + 1)}"/></clipPath>` +
        `<g clip-path="url(#${cid})"><path class="fill pw-slosh" d="${d} V${P(h - 0.15)} H${P(x0 - 0.7)} Z" style="fill: var(--pw-brine)"/></g>`;
    };
    s += `<rect class="frame" x="${P(1)}" y="${P(top)}" width="${P(4)}" height="${P(h - top)}" rx="4"/>`;
    s += water(1.15, 4.85, sub ? h - 3.4 : h - 2.6);
    s += pipe(`M${P(2)} ${P(h - 1.5)} V${P(8)} H${P(w)}`, c.medium || "brine", ctx.cls(c.running));
    if (c.return !== false) s += pipe(`M${P(w)} ${P(ret)} H${P(4)} V${P(h - 1.5)}`, c.return_medium || "cold", ctx.cls(c.running));
    s += pumpSymbol(2, pumpY, ctx.cls(c.running));
    return s;
  },
});

function pumpSymbol(x, y, attrs = "") {
  const cx = P(x), cy = P(y), r = 16;
  return `<g ${attrs}><circle class="symbol" cx="${cx}" cy="${cy}" r="${r}"/>
    <path class="glyph spin" d="M${cx} ${cy - 12} L${cx + 5} ${cy} L${cx} ${cy + 12} L${cx - 5} ${cy} Z M${cx - 12} ${cy} L${cx} ${cy - 5} L${cx + 12} ${cy} L${cx} ${cy + 5} Z"/></g>`;
}

define("pump", {
  size: [0, 0],
  inline: 0.8,
  ports: {},
  draw: () => pumpSymbol(0, 0),
});

define("valve", {
  size: [0, 0],
  inline: 0.6,
  ports: {},
  draw: () => `<path class="symbol" d="M-12 -8 L12 8 L12 -8 L-12 8 Z"/>`,
});

// position: {top: condition, right: condition}: the outlet whose condition holds lights up
const valvePort = (c, ctx, side, svg) => {
  const cond = c.position?.[side];
  return cond === undefined ? svg : `<g class="vport" ${ctx.cls(cond, "act")}>${svg}</g>`;
};

define("valve3", {
  size: [0, 0],
  inline: 0.6,
  ports: {},
  draw: (c, ctx) => `<g class="${c.position ? "has-pos" : ""}">` +
    `<path class="symbol" d="M-12 -8 L0 0 L-12 8 Z"/>` +
    valvePort(c, ctx, "right", `<path class="symbol" d="M12 -8 L0 0 L12 8 Z"/>`) +
    valvePort(c, ctx, "top", `<path class="symbol" d="M-8 -12 L0 0 L8 -12 Z"/>`) +
    (c.position?.bottom !== undefined ? valvePort(c, ctx, "bottom", `<path class="symbol" d="M-8 12 L0 0 L8 12 Z"/>`) : "") + `</g>`,
});

define("fan", {
  size: [0, 0],
  inline: 0.9,
  ports: {},
  draw: () => {
    const blade = (a) => `<path transform="rotate(${a})" d="M0 0 C4 -4 4 -12 0 -13 C-3 -9 -3 -4 0 0 Z"/>`;
    // The invisible circle centres the bounding box, so the blades spin around the hub
    return `<circle class="symbol" r="17"/><g class="glyph spin"><circle r="14" style="fill: none; stroke: none"/>${[0, 120, 240].map(blade).join("")}</g><circle r="3" style="fill: var(--pw-panel)"/>`;
  },
});

define("junction", {
  size: [0, 0],
  inline: 0,
  ports: {},
  draw: (c) => (c.dot === false ? "" : `<circle cx="0" cy="0" r="4" style="fill: var(--pw-symbol)"/>`),
});

// Symbol components share one layout: optional title, symbol, main value and sub line below
function symbolLayout(c, ctx, symbol, symbolH) {
  const [w] = c.size;
  let s = "";
  let y = 0;
  if (c.title) {
    s += `<text class="title" x="${P(w / 2)}" y="${P(1)}" text-anchor="middle">${esc(c.title)}</text>`;
    y = 1.6;
  }
  s += `<g transform="translate(0 ${P(y)})">${symbol}</g>`;
  y += symbolH;
  if (c.main) {
    s += ctx.text(asSpec(c.main), w / 2, y + 1.3, "value", "middle");
    y += 1.3;
  }
  if (c.sub) s += ctx.text(asSpec(c.sub), w / 2, y + 1, "small", "middle");
  return s;
}

define("pv", {
  sideInset: () => 0.5,
  sideY: (c) => (c.title ? 1.6 : 0) + 2.6 / 2,
  size: [6, 6],
  ports: {},
  draw: (c, ctx) => {
    const w = P(c.size[0]);
    // Tilted panel: four corners, cell grid interpolated between the edges
    const tl = [16, 10], tr = [w - 18, 10], br = [w - 8, 40], bl = [6, 40];
    const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    let grid = "";
    for (let i = 1; i < 6; i++) {
      const [x0, y0] = lerp(tl, tr, i / 6), [x1, y1] = lerp(bl, br, i / 6);
      grid += `M${x0.toFixed(1)} ${y0} L${x1.toFixed(1)} ${y1} `;
    }
    for (let j = 1; j < 3; j++) {
      const [x0, y0] = lerp(tl, bl, j / 3), [x1, y1] = lerp(tr, br, j / 3);
      grid += `M${x0.toFixed(1)} ${y0} L${x1.toFixed(1)} ${y1} `;
    }
    const panel = `<path class="glyph-line" d="M${w * 0.3} 40 V50 M${w * 0.72} 40 V50 M${w * 0.22} 50 H${w * 0.8}"/>` +
      `<path class="symbol" style="stroke-width: 2.5" d="M${tl} L${tr} L${br} L${bl} Z"/>` +
      `<path class="glyph-line" style="stroke-width: 1; opacity: .8" d="${grid}"/>`;
    const sx = w - 9, sy = 2;
    let rays = "";
    for (let a = 0; a < 360; a += 45) {
      const r = (a * Math.PI) / 180;
      rays += `M${(sx + 8 * Math.cos(r)).toFixed(1)} ${(sy + 8 * Math.sin(r)).toFixed(1)} L${(sx + 12 * Math.cos(r)).toFixed(1)} ${(sy + 12 * Math.sin(r)).toFixed(1)} `;
    }
    const sun = `<g class="sun"><circle cx="${sx}" cy="${sy}" r="5" style="fill: var(--pw-power)"/>` +
      `<path d="${rays}" style="stroke: var(--pw-power); stroke-width: 2; stroke-linecap: round"/></g>`;
    return symbolLayout(c, ctx, panel + sun, 2.6);
  },
});

define("grid", {
  sideInset: (c) => Math.max(0, (c.size[0] * G) / 2 - 24) / G,
  sideY: (c) => (c.title ? 1.6 : 0) + 3 / 2,
  size: [5, 6],
  ports: {},
  draw: (c, ctx) => {
    const m = P(c.size[0] / 2);
    // Lattice tower: tapering legs, cross bracing between levels, two crossarms with insulators
    const half = (y) => 3 + ((y - 4) / 54) * 13;
    const lv = [58, 44, 32, 22];
    let d = `M${m - half(58)} 58 L${m - 3} 4 L${m} 0 L${m + 3} 4 L${m + half(58)} 58`;
    for (let i = 0; i < lv.length - 1; i++) {
      const [a, b] = [lv[i], lv[i + 1]];
      d += ` M${m - half(a)} ${a} L${m + half(b)} ${b} M${m + half(a)} ${a} L${m - half(b)} ${b} M${m - half(b)} ${b} H${m + half(b)}`;
    }
    d += ` M${m - 22} 12 H${m + 22} M${m - 16} 20 H${m + 16}`;
    let ins = "";
    for (const [x, y] of [[m - 20, 12], [m + 20, 12], [m - 14, 20], [m + 14, 20]]) {
      ins += `<path class="glyph-line" style="stroke-width: 1.5" d="M${x} ${y} V${y + 5}"/><circle cx="${x}" cy="${y + 6}" r="1.8" class="glyph"/>`;
    }
    const pylon = `<path class="glyph-line" style="stroke-width: 1.6" d="${d}"/>${ins}`;
    return symbolLayout(c, ctx, pylon, 3);
  },
});

const HOUSE_HALF = 44; // half the wall width in px; ports sit on the walls

define("house", {
  sideInset: (c) => Math.max(0, (c.size[0] * G) / 2 - HOUSE_HALF) / G,
  sideY: (c) => (c.title ? 1.6 : 0) + 42 / G,
  size: [6, 6],
  ports: {},
  draw: (c, ctx) => {
    const w = P(c.size[0]);
    // Walls, chimney, roof with overhang, two mullioned windows (lit while running) and a door
    const m = w / 2, l = m - HOUSE_HALF, r = m + HOUSE_HALF;
    const win = (x) => `<rect class="symbol house-win" x="${x}" y="33" width="14" height="12"/>` +
      `<path class="glyph-line" style="stroke-width: 1" d="M${x + 7} 33 V45 M${x} 39 H${x + 14}"/>`;
    const house = `<rect class="symbol" x="${l}" y="25" width="${r - l}" height="33"/>` +
      `<rect class="symbol" x="${r - 18}" y="6" width="9" height="16"/>` +
      `<path class="symbol" stroke-linejoin="round" d="M${l - 7} 28 L${m} 3 L${r + 7} 28 Z"/>` +
      win(l + 9) + win(r - 23) +
      `<rect class="glyph" x="${m - 6}" y="41" width="12" height="17" rx="1"/>`;
    return symbolLayout(c, ctx, house, 3);
  },
});

define("battery", {
  sideInset: (c) => Math.max(0, (c.size[0] * G) / 2 - 18) / G,
  sideY: (c) => (c.title ? 1.6 : 0) + 3 / 2,
  size: [4, 6],
  ports: {},
  draw: (c, ctx) => {
    const w = P(c.size[0]);
    const bx = w / 2 - 17, by = 7, bw = 34, bh = 50;
    let sym = `<rect class="symbol" x="${w / 2 - 7}" y="1" width="14" height="7" rx="2"/><rect class="symbol" style="stroke-width: 2.5" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="7"/>`;
    if (c.level !== undefined) {
      sym += `<rect class="level" x="${bx + 5}" y="${by + 5}" width="${bw - 10}" height="0" rx="2" ${ctx.bind("level", asSpec(c.level), { y: by + 5, h: bh - 10 })}/>`;
      // Five cells: gaps drawn over the fill
      let gaps = "";
      for (let i = 1; i < 5; i++) gaps += `M${bx + 4} ${by + 5 + (i * (bh - 10)) / 5} H${bx + bw - 4} `;
      sym += `<path d="${gaps}" style="stroke: var(--pw-panel); stroke-width: 3"/>`;
      sym += ctx.text(asSpec(c.level), c.size[0] / 2, (by + bh / 2 + 5) / G, "small", "middle");
    }
    if (c.charging !== undefined) {
      sym += `<g ${ctx.cls(c.charging, "chg")}><path class="bolt" d="M${bx + bw + 9} ${by + 12} l-6 12 h5 l-3 11 l9 -14 h-5 l4 -9 Z" style="fill: var(--pw-power)"/></g>`;
    }
    return symbolLayout(c, ctx, sym, 3);
  },
});

// Heat pump as a consumer symbol for energy diagrams: cabinet with fan grille, display and heat waves
define("heat_pump_unit", {
  sideInset: (c) => Math.max(0, (c.size[0] * G) / 2 - 24) / G,
  sideY: (c) => (c.title ? 1.6 : 0) + 2.8 / 2,
  size: [5, 6],
  ports: {},
  draw: (c, ctx) => {
    const m = P(c.size[0] / 2);
    const blade = (a) => `<path transform="translate(${m - 6} 30) rotate(${a})" d="M0 0 C3 -3 3 -9 0 -10 C-2 -7 -2 -3 0 0 Z"/>`;
    const wave = (x) => `<path class="hp-wave" d="M${x} 46 q-4 -5 0 -10 t0 -10 t0 -10"/>`;
    const sym = `<rect class="symbol" x="${m - 24}" y="4" width="48" height="50" rx="5"/>` +
      `<rect class="glyph" x="${m - 18}" y="10" width="14" height="6" rx="1.5" style="opacity: .55"/>` +
      `<circle class="symbol" cx="${m - 6}" cy="30" r="13"/>` +
      `<g class="glyph spin"><circle cx="${m - 6}" cy="30" r="11" style="fill: none; stroke: none"/>${[0, 120, 240].map(blade).join("")}</g>` +
      wave(m + 14) + wave(m + 20);
    return symbolLayout(c, ctx, sym, 2.8);
  },
});

define("wallbox", {
  sideInset: (c) => (c.connected !== undefined ? 0.3 : Math.max(0, (c.size[0] * G) / 2 - 20) / G),
  sideY: (c) => (c.title ? 1.6 : 0) + 2.6 / 2,
  size: [4, 6],
  ports: {},
  draw: (c, ctx, art = {}) => {
    const w = P(c.size[0]);
    const car = c.connected !== undefined;
    const m = car ? 20 : w / 2 - 6;
    let carSvg = "";
    if (car) {
      // Side view of a car; dimmed until connected, then a cable runs to its charging port
      const cw = Math.max(60, w - 52), k = cw / 100;
      carSvg = `<g class="ev" ${ctx.cls(c.connected, "ev-on")}>` +
        `<g class="ev-car" transform="translate(${w - cw - 2} 14) scale(${k.toFixed(3)})">` +
        // Themes draw their own vehicle in the same 100 x 34 box (art.vehicle, experimental)
        (art.vehicle ? art.vehicle + "</g>" :
        `<path class="symbol" style="stroke-width: ${(2 / k).toFixed(2)}" d="M4 24 Q4 16 14 15 L30 14 Q38 4 52 4 L66 4 Q76 4 84 14 L94 16 Q98 17 98 24 L98 27 L4 27 Z"/>` +
        `<path class="glyph" style="opacity: .5" d="M34 14 Q40 7 52 7 L57 7 L57 14 Z M60 7 L66 7 Q73 7 79 14 L60 14 Z"/>` +
        [24, 78].map((x) => `<g class="spin"><circle class="symbol" style="stroke-width: ${(2 / k).toFixed(2)}" cx="${x}" cy="28" r="6.5"/>` +
          `<path class="glyph-line" style="stroke-width: ${(1.5 / k).toFixed(2)}" d="M${x} 23.5 V32.5 M${x - 4.5} 28 H${x + 4.5}"/></g>`).join("") + "</g>") +
        `<path class="glyph-line ev-cable" d="M${m + 8} 44 C${m + 22} 54 ${w - cw + 2} 52 ${w - cw + 6} ${14 + 18 * k}"/></g>`;
    }
    const sym = carSvg + `<rect class="symbol" x="${m - 14}" y="2" width="28" height="46" rx="7"/>
      <rect class="glyph" x="${m - 8}" y="9" width="16" height="7" rx="1.5" style="opacity: .55"/>
      <circle class="symbol wb-ring" cx="${m}" cy="30" r="7"/>
      <path class="glyph-line" style="stroke-width: 1.5" d="M${m - 2} 27 L${m - 3} 31 H${m + 3} L${m + 2} 34"/>
      ${car ? "" : `<path class="glyph-line" d="M${m + 8} 44 C${m + 26} 56 ${m + 30} 34 ${m + 22} 26"/>
      <rect class="glyph" x="${m + 18}" y="16" width="8" height="10" rx="2"/>`}`;
    return symbolLayout(c, ctx, sym, 2.6);
  },
});

// Round dial with needle; value text inside, label below. Needle angle from -120 to +120 degrees.
define("gauge", {
  size: [4, 4.8],
  ports: {},
  draw: (c, ctx) => {
    const [w, h] = c.size;
    const g = gaugeGeometry(c);
    const { cx, cy, r } = g;
    const pt = (a, rr) => `${(cx + rr * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(cy - rr * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
    let s = `<circle class="symbol" cx="${cx}" cy="${cy}" r="${r}"/>`;
    s += c.bands ? gaugeBands(c, cx, cy, r - 6, 6)
      : `<path d="M${pt(-120, r - 6)} A${r - 6} ${r - 6} 0 1 1 ${pt(120, r - 6)}" fill="none" style="stroke: var(--pw-frame)" stroke-width="4"/>`;
    const n = c.ticks ?? 4;
    for (let i = 0; i <= n; i++) {
      const a = -120 + (240 * i) / n;
      s += `<path d="M${pt(a, r - 4)} L${pt(a, r - 12)}" class="glyph-line"/>`;
    }
    s += `<g ${ctx.bind("needle", gaugeSpec(c), g)}><path class="glyph" d="M${cx} ${cy - r + 12} L${cx + 3} ${cy} L${cx - 3} ${cy} Z"/></g>`;
    s += `<circle cx="${cx}" cy="${cy}" r="4" style="fill: var(--pw-symbol)"/>`;
    s += ctx.text(asSpec(c.value), w / 2, (cy + r * 0.62) / G, "small", "middle");
    if (c.label) s += `<text class="label" x="${P(w / 2)}" y="${P(h - 0.2)}" text-anchor="middle">${esc(c.label)}</text>`;
    return s;
  },
});

function gaugeGeometry(c) {
  const d = Math.min(c.size[0], c.size[1] - (c.label ? 0.8 : 0));
  return { cx: P(c.size[0] / 2), cy: P(d / 2), r: P(d / 2) - 2, min: c.min ?? 0, max: c.max ?? 100 };
}

const gaugeSpec = (c) => ({ ...asSpec(c.value), _min: c.min ?? 0, _max: c.max ?? 100 });

// bands: [[from, colour], ...] colour the scale like Home Assistant's gauge, each band up to the
// next one's start. green, yellow and red are theme colours, anything else is a CSS colour.
const bandColor = (col) => (["green", "yellow", "red"].includes(col) ? `var(--pw-band-${col})` : col);
const bandAt = (c, v) => {
  let col = null;
  for (const [from, b] of c.bands || []) if (v >= from) col = bandColor(b);
  return col;
};

// Arcs of the bands at radius rr; the scale runs over sweep degrees centred on the top
function gaugeBands(c, cx, cy, rr, width, sweep = 240, cls = "pw-band") {
  const lo = c.min ?? 0, hi = c.max ?? 100;
  const ang = (v) => -sweep / 2 + (sweep * (Math.min(hi, Math.max(lo, v)) - lo)) / (hi - lo);
  const pt = (a) => `${(cx + rr * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(cy - rr * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
  return c.bands.map(([from, col], i) => {
    const a0 = ang(from), a1 = ang(c.bands[i + 1]?.[0] ?? hi);
    if (a1 <= a0) return "";
    return `<path class="${cls}" d="M${pt(a0)} A${rr} ${rr} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1)}" style="fill: none; stroke: ${esc(bandColor(col))}; stroke-width: ${width}px"/>`;
  }).join("");
}

// Panel with a title for the data components below
const panelFrame = (c) => `<rect class="frame" width="${P(c.size[0])}" height="${P(c.size[1])}" rx="8"/>` +
  (c.title ? `<text class="title" x="${P(0.8)}" y="${P(1.3)}">${esc(c.title)}</text>` : "");

// Day arc: sunrise left, sunset right, the sun on the arc by time of day, elevation in the middle
define("sun", {
  size: [12, 5],
  ports: {},
  draw: (c, ctx) => {
    const [w, h] = c.size;
    const spec = { entity: c.entity || "sun.sun", _box: [w, h] };
    const base = h - 1.5;
    return panelFrame(c) +
      `<path d="M${P(1)} ${P(base)} H${P(w - 1)}" class="divider"/>` +
      `<path d="M${P(1.5)} ${P(base)} Q${P(w / 2)} ${P(base - (h - 2.4) * 2)} ${P(w - 1.5)} ${P(base)}" fill="none" class="glyph-line" style="stroke-dasharray: 3 5; opacity: .6"/>` +
      `<g ${ctx.bind("sun", spec)}><circle class="sun-dot" r="7" cx="0" cy="0" style="fill: var(--pw-power)"/></g>` +
      `<text class="small" x="${P(1)}" y="${P(h - 0.4)}" ${ctx.bind("sunrise", spec)}>–</text>` +
      `<text class="small" x="${P(w - 1)}" y="${P(h - 0.4)}" text-anchor="end" ${ctx.bind("sunset", spec)}>–</text>` +
      `<text class="value" x="${P(w / 2)}" y="${P(h - 0.4)}" text-anchor="middle" ${ctx.bind("elevation", spec)}>–</text>`;
  },
});

// Top N of a set of entities by current value, for example the biggest consumers right now
define("ranking", {
  size: [12, 5.5],
  ports: {},
  draw: (c, ctx) => {
    const [w] = c.size;
    let s = panelFrame(c);
    const n = c.count ?? 3;
    for (let i = 0; i < n; i++) {
      const y = 2.9 + i * 1.25;
      const spec = { ...c, _i: i, type: undefined, at: undefined };
      s += `<text class="label" x="${P(0.8)}" y="${P(y)}" ${ctx.bind("rank-name", spec)}></text>`;
      s += `<text class="value" x="${P(w - 0.8)}" y="${P(y)}" text-anchor="end" ${ctx.bind("rank-value", spec)}></text>`;
    }
    return s;
  },
});

// Chart over a time window around now: bars or a line per series, from an attribute list
// (forecasts, prices) or from the entity's history
define("chart", {
  size: [20, 7],
  ports: {},
  // A tap opens the first series' entity (more-info with Home Assistant's own history)
  draw: (c, ctx) => `<g class="click" data-entity="${esc(c.series?.[0]?.entity ?? "")}" data-chart="${esc(c.id)}">` + panelFrame(c) +
    `<rect width="${P(c.size[0])}" height="${P(c.size[1])}" style="fill: transparent"/>` +
    `<g ${ctx.bind("chart", { ...c, at: undefined, type: undefined })}></g><g class="pw-tip"></g></g>`,
});

define("value", {
  size: [0, 0],
  ports: {},
  // Label and value in one text element so the value always follows the label
  draw: (c, ctx) => {
    const v = asSpec(c.value ?? c);
    const cls = c.style || "value";
    if (c.stacked) {
      return `${c.label ? `<text class="label" x="0" y="0">${esc(c.label)}</text>` : ""}${ctx.text(v, 0, 1.1, cls)}`;
    }
    const label = c.label ? `<tspan class="label">${esc(c.label)}</tspan><tspan class="label"> </tspan>` : "";
    const ent = v.entity ? ` data-entity="${esc(v.entity)}"` : "";
    return `<text x="0" y="0">${label}<tspan class="${cls}${ent ? " click" : ""}"${ent} ${ctx.bind("text", v)}>–</tspan></text>`;
  },
});

define("text", {
  size: [0, 0],
  ports: {},
  draw: (c) => `<text class="${c.style || "title"}" x="0" y="0" text-anchor="${c.align || "start"}">${esc(c.text)}</text>`,
});

// A labelled button; tap_action (and active_tap_action while running) say what it does
define("button", {
  size: [8, 2.6],
  ports: {},
  draw: (c, ctx) => {
    const [w, h] = c.size;
    const two = c.sub !== undefined;
    return `<rect class="frame btn" width="${P(w)}" height="${P(h)}" rx="8"/>` +
      `<text class="title" x="${P(w / 2)}" y="${P(two ? h / 2 - 0.15 : h / 2 + 0.3)}" text-anchor="middle">${esc(c.title)}</text>` +
      (two ? ctx.text(asSpec(c.sub), w / 2, h / 2 + 0.85, "small", "middle") : "");
  },
});

define("divider", {
  size: [10, 0],
  ports: {},
  draw: (c) => `<line class="divider" x1="0" y1="0" x2="${P(c.size[0])}" y2="${P(c.size[1])}"/>`,
});

define("timeline", {
  size: [40, 0.9],
  ports: {},
  draw: (c, ctx) => {
    const [w, h] = c.size;
    ctx.timeline(c);
    let s = `<g data-timeline="${esc(c.id)}"></g><rect x="0" y="0" width="${P(w)}" height="${P(h)}" fill="none" style="stroke: var(--pw-frame)"/>`;
    if (c.axis !== false) s += `<g data-axis="${esc(c.id)}"></g>`;
    // Row label left of the bar, for stacked timelines (one per circuit)
    if (c.label) s += `<text class="label" x="-6" y="${P(h) - 3}" text-anchor="end">${esc(c.label)}</text>`;
    if (c.legend) {
      const [lx, ly] = Array.isArray(c.legend) ? [c.legend[0] - c.at[0], c.legend[1] - c.at[1]] : [0, -0.6];
      let x = lx;
      for (const st of [...c.states, { label: c.off_label ?? "Off", color: "off" }]) {
        if (!st.label) continue;
        s += `<rect x="${P(x)}" y="${P(ly) - 9}" width="10" height="10" fill="${colorOf(st.color)}"/>`;
        s += `<text class="small" x="${P(x) + 15}" y="${P(ly)}">${esc(st.label)}</text>`;
        x += 1.25 + st.label.length * 0.34;
      }
    }
    return s;
  },
});

const colorOf = (c) => {
  if (!c || c === "off") return "var(--pw-off)";
  return /^(#|rgb|hsl|var\()/.test(c) ? c : `var(--pw-${c})`;
};

function pipe(d, medium, attrs = "", extraCls = "") {
  const custom = /^(#|rgb|hsl)/.test(medium);
  const cls = custom ? "" : ` m-${medium}${medium === "power" ? " power" : ""}`;
  const style = custom ? ` style="--m:${medium}"` : "";
  return `<g class="pipe${cls}${extraCls}"${style} ${attrs}><path class="pipe-bg" d="${d}"/><path class="pipe-flow" d="${d}"/></g>`;
}

// Helpers handed to themes and registered components. Experimental: may change in any release
const HELPERS = {
  P, esc, asSpec, boxBody, symbolLayout, pipe,
  // Draw a built-in component, for themes that decorate rather than replace a symbol
  // (art: its own markup, for the wallbox { vehicle }; never part of the config)
  base: (type, c, ctx, art) => COMPONENTS[type].draw(c, ctx, art),
  valvePort, gaugeGeometry, gaugeSpec, gaugeBands, bandAt,
};

// Shadow DOM cannot load web fonts itself; a stylesheet link in the document makes them usable
function loadFonts(urls) {
  for (const url of urls || []) {
    if (!/^https:\/\/fonts\.googleapis\.com\//.test(url)) continue;
    if (document.head.querySelector(`link[data-pw-font="${CSS.escape(url)}"]`)) continue;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    link.dataset.pwFont = url;
    document.head.appendChild(link);
  }
}

// ---------------------------------------------------------------------------------------------
// Validation: config comes from YAML that may be AI-written, so check it before building and
// fail with a message that names the offending key.

const STYLES = ["title", "label", "value", "big", "mid", "small"];
const MEDIA = ["hot", "warm", "cold", "brine", "water", "power", "gas", "air"];
const COLOR_RE = /^(#[0-9a-fA-F]{3,8}|(rgb|hsl)a?\([\d\s.,%]+\))$/;
const ID_RE = /^[A-Za-z0-9_-]+$/;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(isNum);

function validate(cfg) {
  const fail = (where, msg) => {
    throw new Error(`${where}: ${msg}`);
  };
  if (!cfg || !Array.isArray(cfg.components)) fail("config", "components: list of components is required");
  if (cfg.size !== undefined && !(isPoint(cfg.size) && cfg.size.every((v) => v > 0))) fail("size", "use [width, height] in grid units");
  if (cfg.mode !== undefined && !["auto", "light", "dark"].includes(cfg.mode)) fail("mode", "use auto, light or dark");
  if (cfg.sticky_header !== undefined && !(isNum(cfg.sticky_header) && cfg.sticky_header > 0)) fail("sticky_header", "height of the top band in grid units, e.g. 2.5");
  if (cfg.theme_switcher !== undefined && typeof cfg.theme_switcher !== "boolean") fail("theme_switcher", "use true or false");
  if (cfg.buttons !== undefined && (!Array.isArray(cfg.buttons) || cfg.buttons.some((b) => !["theme", "mode", "fullscreen"].includes(b)))) {
    fail("buttons", "use a list of theme, mode and fullscreen");
  }
  if (cfg.buttons_position !== undefined && !["top_left", "top_right", "bottom_left", "bottom_right"].includes(cfg.buttons_position)) {
    fail("buttons_position", "use top_left, top_right, bottom_left or bottom_right");
  }
  if (cfg.time_format !== undefined && !["24h", "12h"].includes(cfg.time_format)) fail("time_format", "use 24h or 12h");
  if (cfg.max_height !== undefined && !/^(\d+(\.\d+)?(px|vh|em|rem|%)|calc\([\d\s.a-z%+*\/-]+\))$/.test(String(cfg.max_height))) {
    fail("max_height", "use a CSS length such as 80vh, 600px or calc(100vh - 120px)");
  }
  const checkVars = (where, vars) => {
    for (const [k, v] of Object.entries(vars || {})) {
      if ((k === "light" || k === "dark") && where === "theme_vars" && typeof v === "object") checkVars(`theme_vars.${k}`, v);
      else if (!/^(--)?[a-z0-9-]+$/.test(k) || /[;{}<>]/.test(String(v))) fail(`${where}.${k}`, "invalid name or value");
    }
  };
  checkVars("theme_vars", cfg.theme_vars);
  const ids = new Set();
  const color = (where, c) => {
    if (c !== undefined && c !== "off" && !MEDIA.includes(c) && !COLOR_RE.test(c) && !/^[a-z-]+$/.test(c)) fail(where, `invalid colour "${c}"`);
  };
  const medium = (where, k, v) => {
    if (v !== undefined && !MEDIA.includes(v) && !COLOR_RE.test(v)) fail(where, `${k} must be one of ${MEDIA.join(", ")} or a colour`);
  };
  const spec = (where, s) => {
    if (s === undefined || typeof s === "string") return;
    if (s === null) fail(where, "is empty; give an entity id or a mapping, or remove the key");
    if (typeof s !== "object" || Array.isArray(s)) fail(where, "expected an entity id or a mapping");
    if (s.decimals !== undefined && !(Number.isInteger(s.decimals) && s.decimals >= 0 && s.decimals <= 6)) fail(where, "decimals must be 0 to 6");
    for (const k of ["scale", "above", "below", "threshold"]) if (s[k] !== undefined && !isNum(s[k])) fail(where, `${k} must be a number`);
    for (const k of ["trend", "change", "window"]) {
      if (s[k] === undefined || (k !== "trend" && s[k] === "today")) continue;
      try {
        parseDuration(s[k]);
      } catch (e) {
        fail(where, e.message);
      }
    }
    if ((s.trend || s.change) && (s.attribute || s.minus)) {
      fail(where, "trend and change work on entity states only (no attribute or minus)");
    }
    if (s.change && (s.match || s.entities)) fail(where, "change works on a single entity only");
    if (s.stat !== undefined) {
      if (!["min", "max", "avg"].includes(s.stat)) fail(where, `unknown stat "${s.stat}", use min, max or avg`);
      if (!s.entity || s.attribute || s.minus || s.trend || s.change) fail(where, "stat works on a single entity state, without trend or change");
    }
    if (s.agg && !["avg", "min", "max", "sum", "count"].includes(s.agg)) fail(where, `unknown agg "${s.agg}"`);
    if (s.match && typeof s.match !== "string") fail(where, "match must be a glob string");
    for (const k of ["min", "max"]) if (s[k] !== undefined && !isNum(s[k])) spec(`${where}.${k}`, s[k]);
    if (isNum(s.min) && isNum(s.max) && s.min >= s.max) fail(where, "min must be below max");
    if (s.entities && !Array.isArray(s.entities)) fail(where, "entities must be a list");
    if (s.parts !== undefined) {
      if (!Array.isArray(s.parts) || s.parts.length < 2) fail(where, "parts must be a list of at least two values");
      s.parts.forEach((x, i) => spec(`${where}.parts[${i}]`, x));
    }
    if (s.separator !== undefined && typeof s.separator !== "string") fail(where, "separator must be text");
    if (s.tooltip !== undefined && typeof s.tooltip !== "string") fail(where, "tooltip must be text");
  };
  const cond = (where, c) => {
    if (c === undefined || typeof c === "boolean" || typeof c === "string") return;
    if (c === null) fail(where, "is empty; give an entity id, true/false or a mapping");
    if (Array.isArray(c) || typeof c !== "object") fail(where, "condition must be an entity id, true/false or a mapping");
    for (const k of ["all", "any"]) {
      if (c[k] !== undefined && !Array.isArray(c[k])) fail(`${where}.${k}`, "must be a list of conditions");
    }
    if (c.all) return c.all.forEach((x, i) => cond(`${where}.all[${i}]`, x));
    if (c.any) return c.any.forEach((x, i) => cond(`${where}.any[${i}]`, x));
    if (c.not !== undefined) return cond(`${where}.not`, c.not);
    if (c.component) {
      if (!ids.has(c.component)) fail(where, `no component "${c.component}"`);
      return;
    }
    if (!c.entity && !c.match && !c.entities) fail(where, "condition needs entity, match, component, all, any or not");
    // In a condition agg says whether any (default) or all matched entities must pass
    if (c.agg !== undefined && !["any", "all"].includes(c.agg)) fail(where, "agg in a condition is any or all");
    spec(where, { ...c, agg: undefined });
  };
  for (const c of cfg.components) {
    const where = `component ${c?.id ?? "?"}`;
    if (c?.type === "gauge") {
      spec(`${where}.value`, c.value);
      if (c.value === undefined) fail(where, "value is required");
      if (!isNum(c.min ?? 0) || !isNum(c.max ?? 100) || (c.min ?? 0) >= (c.max ?? 100)) fail(where, "min and max must be numbers, min below max");
      const okBand = (b, i, all) => Array.isArray(b) && b.length === 2 && isNum(b[0]) && typeof b[1] === "string" && /^[#\w(),.% -]+$/.test(b[1]) && (!i || b[0] > all[i - 1][0]);
      if (c.bands !== undefined && !(Array.isArray(c.bands) && c.bands.every(okBand))) {
        fail(where, "bands is a list of [from, colour] in rising order, e.g. [[0, green], [3000, yellow], [6000, red]]");
      }
    }
    if (!c || !ID_RE.test(String(c.id ?? ""))) fail(where, "id is required (letters, digits, _ and -)");
    if (ids.has(c.id)) fail(where, "duplicate id");
    ids.add(c.id);
    // A list such as [timeline] would find the component but skip the checks for its type below
    if (typeof c.type !== "string" || !Object.hasOwn(COMPONENTS, c.type)) fail(where, `unknown type "${c.type}". Known: ${Object.keys(COMPONENTS).join(", ")}`);
    if (!isPoint(c.at)) fail(where, "at: [x, y] in grid units is required");
    if (c.size !== undefined && !(isPoint(c.size) && c.size.every((v) => v >= 0))) fail(where, "size must be [width, height]");
    const flat = ["value", "text", "divider"].includes(c.type) || COMPONENTS[c.type].inline !== undefined;
    if (c.size !== undefined && !flat && !c.size.every((v) => v > 0)) fail(where, "size must be greater than 0 in both directions");
    if (c.tap !== undefined) fail(where, "tap was replaced by tap_action, e.g. tap_action: {action: more-info, entity: sensor.x}");
    if (c.fill_to !== undefined || c.fill_min !== undefined) fail(where, "fill_to and fill_min were replaced by min and max inside temperature, e.g. temperature: {entity: sensor.x, max: 50}");
    if (c.type === "button" && (c.title === undefined || c.tap_action === undefined)) fail(where, "a button needs title and tap_action");
    for (const k of ["ticks", "count"]) if (c[k] !== undefined && !(Number.isInteger(c[k]) && c[k] > 0)) fail(where, `${k} must be a whole number above 0`);
    for (const k of ["medium", "return_medium"]) medium(where, k, c[k]);
    if (c.hours !== undefined && !(isNum(c.hours) && c.hours > 0)) fail(where, "hours must be a number above 0");
    if (c.style !== undefined && !STYLES.includes(c.style)) fail(where, `style must be one of ${STYLES.join(", ")}`);
    if (c.align !== undefined && !["start", "middle", "end"].includes(c.align)) fail(where, "align must be start, middle or end");
    for (const k of ["main", "sub", "level", "temperature", "temperature_top", "temperature_bottom"]) spec(`${where}.${k}`, c[k]);
    if (c.type === "value") spec(`${where}.value`, c.value ?? c);
    (c.values || []).forEach((v, i) => spec(`${where}.values[${i}]`, v));
    for (const [k, v] of Object.entries(c.ports || {})) {
      if (!/^(left|right|top|bottom)(:-?\d+(\.\d+)?)?$/.test(v)) fail(`${where}.ports.${k}`, 'use "side" or "side:offset"');
    }
    if (c.type === "chart") {
      if (!Array.isArray(c.series) || !c.series.length) fail(where, "series: list of {entity, attribute?, x?, y?, style?, color?} is required");
      c.series.forEach((se, i) => {
        if (!se?.entity) fail(`${where}.series[${i}]`, "entity is required");
        if (se.style !== undefined && !["bars", "line"].includes(se.style)) fail(`${where}.series[${i}]`, "style must be bars or line");
        color(`${where}.series[${i}].color`, se.color);
      });
      if (c.range !== undefined && !(isPoint(c.range) && c.range[0] < c.range[1])) fail(where, "range must be [hours before, hours after] now, e.g. [-6, 24]");
    }
    for (const k of ["tap_action", "active_tap_action"]) {
      const a = c[k];
      if (a !== undefined && !(a && typeof a === "object" && typeof a.action === "string")) {
        fail(`${where}.${k}`, "must be a Home Assistant action, e.g. {action: perform-action, perform_action: button.press, target: {entity_id: ...}}");
      }
    }
    if (c.active_tap_action !== undefined && (c.running === undefined || c.tap_action === undefined)) {
      fail(where, "active_tap_action needs tap_action and running (the condition that picks between them)");
    }
    if (c.type === "ranking" && !c.entities && !c.match) fail(where, "entities or match is required");
    if (c.format !== undefined && !["time", "date", "datetime"].includes(c.format)) fail(where, "format must be time, date or datetime");
    if (c.type === "timeline") {
      if (!Array.isArray(c.states) || !c.states.length) fail(where, "states: list of {label, color, when} is required");
      c.states.forEach((st, i) => color(`${where}.states[${i}].color`, st.color));
    }
  }
  // Conditions may refer to components defined later, so check them after all ids are known
  for (const c of cfg.components) {
    cond(`component ${c.id}.running`, c.running);
    cond(`component ${c.id}.warn`, c.warn);
    for (const k of ["main", "sub"]) if (c[k]?.when !== undefined) cond(`component ${c.id}.${k}.when`, c[k].when);
    for (const k of ["main", "sub"]) if (c[k]?.duration !== undefined) cond(`component ${c.id}.${k}.duration`, c[k].duration);
    (c.values || []).forEach((v, i) => v?.duration !== undefined && cond(`component ${c.id}.values[${i}].duration`, v.duration));
    if (c.type === "value" && c.value?.duration !== undefined) cond(`component ${c.id}.value.duration`, c.value.duration);
    for (const k of ["connected", "charging"]) cond(`component ${c.id}.${k}`, c[k]);
    for (const [side, v] of Object.entries(c.position || {})) {
      if (!["top", "right", "bottom", "left"].includes(side)) fail(`component ${c.id}.position`, `unknown side "${side}"`);
      cond(`component ${c.id}.position.${side}`, v);
    }
    (c.values || []).forEach((v, i) => v?.when !== undefined && cond(`component ${c.id}.values[${i}].when`, v.when));
    (c.states || []).forEach((st, i) => cond(`component ${c.id}.states[${i}].when`, st.when));
  }
  // {component: x} follows x's running condition; a loop would never end
  const refs = (c, out = []) => {
    if (c && typeof c === "object" && !Array.isArray(c)) {
      if (c.component) out.push(c.component);
      for (const k of ["all", "any"]) (Array.isArray(c[k]) ? c[k] : []).forEach((x) => refs(x, out));
      if (c.not !== undefined) refs(c.not, out);
    }
    return out;
  };
  const running = Object.fromEntries(cfg.components.map((c) => [c.id, refs(c.running)]));
  const visit = (id, path) => {
    if (path.includes(id)) fail(`component ${id}.running`, `refers to itself through ${[...path, id].join(" > ")}`);
    for (const next of running[id] || []) visit(next, [...path, id]);
  };
  Object.keys(running).forEach((id) => visit(id, []));
  (cfg.pipes || []).forEach((p, i) => {
    const where = `pipe ${i + 1} (${typeof p.from === "string" ? p.from : "point"} to ${typeof p.to === "string" ? p.to : "point"})`;
    for (const k of ["from", "to"]) {
      if (!(typeof p[k] === "string" || isPoint(p[k]))) fail(where, `${k} must be "component.port" or [x, y]`);
    }
    if (p.via !== undefined && !(Array.isArray(p.via) && p.via.every(isPoint))) fail(where, "via must be a list of [x, y]");
    if (p.via !== undefined && (p.route !== undefined || p.bend !== undefined)) fail(where, "via already fixes the route; drop route and bend");
    if (p.bend !== undefined && !isNum(p.bend)) fail(where, "bend must be a number");
    if (p.route !== undefined && !["h", "v"].includes(p.route)) fail(where, "route must be h or v");
    medium(where, "medium", p.medium);
    cond(`${where}.flow`, p.flow);
    cond(`${where}.reverse`, p.reverse);
  });
}

// ---------------------------------------------------------------------------------------------
// Card

class PipeworksCard extends HTMLElement {
  static getStubConfig() {
    return {
      title: "MY PLANT",
      size: [24, 12],
      components: [
        { id: "tank", type: "tank", at: [2, 2], title: "BUFFER", main: { entity: "sensor.buffer_temperature", unit: "°C" }, temperature: "sensor.buffer_temperature" },
        { id: "pump", type: "pump", at: [13, 5], running: "switch.circulation_pump" },
        { id: "room", type: "box", at: [16, 2], size: [7, 6], title: "HEATING", values: [{ label: "Room", entity: "sensor.room_temperature" }] },
      ],
      pipes: [
        { from: "tank.flow", to: "pump.left", medium: "warm", flow: "switch.circulation_pump" },
        { from: "pump.right", to: "room.left:3", medium: "warm", flow: "switch.circulation_pump" },
      ],
    };
  }

  setConfig(config) {
    validate(config);
    if (config !== this._userConfig) this._switched = this._modeSwitched = null;
    this._userConfig = config;
    // theme_switcher only changes what is shown, the saved config keeps its theme
    if (this._switched) config = { ...config, theme: this._switched };
    this._config = config;
    const name = config.theme || "industrial";
    if (!THEMES[name]) return this._waitForTheme(name);
    this._theme = resolveTheme(config);
    this._build();
  }

  // Theme not registered yet: load a bundled one, or wait for the resource that registers it
  _waitForTheme(name) {
    const root = this.shadowRoot || this.attachShadow({ mode: "open" });
    const bundled = THEME_FILES[name];
    root.innerHTML = `<ha-card style="padding:16px">${bundled ? "Loading theme" : "Waiting for theme"} "${esc(name)}"…</ha-card>`;
    if (this._themeListener) window.removeEventListener("pipeworks-theme", this._themeListener);
    this._themeListener = (ev) => {
      if (ev.detail !== name) return;
      window.removeEventListener("pipeworks-theme", this._themeListener);
      this._themeListener = null;
      this.setConfig(this._userConfig);
    };
    window.addEventListener("pipeworks-theme", this._themeListener);
    if (bundled) {
      import(new URL(`${bundled}${new URL(BASE_URL).search || `?v=${VERSION}`}`, BASE_URL).href).catch((e) => {
        root.innerHTML = `<ha-card style="padding:16px">Theme "${esc(name)}" failed to load: ${esc(e.message)}</ha-card>`;
      });
    }
  }

  _build() {
    const cfg = this._config;
    const [W, H] = cfg.size || [55, 33];
    const ctx = this._ctx();
    const comps = {};
    for (const raw of cfg.components) {
      const def = COMPONENTS[raw.type];
      comps[raw.id] = { ...raw, size: raw.size || def.size, def };
      // temperature_top/_bottom alone are enough to colour a tank
      if (raw.temperature === undefined && (raw.temperature_top ?? raw.temperature_bottom) !== undefined) {
        comps[raw.id].temperature = raw.temperature_top ?? raw.temperature_bottom;
      }
    }
    this._comps = comps;

    const theme = this._theme;
    loadFonts(theme.fonts);
    // A theme may reserve a margin (grid units) around the diagram for its frame
    const mg = { left: 0, top: 0, right: 0, bottom: 0, ...(typeof theme.margin === "function" ? theme.margin(cfg) : theme.margin) };
    const OW = W + mg.left + mg.right, OH = H + mg.top + mg.bottom;
    let body = `<defs>${theme.defs || ""}</defs>`;
    if (theme.chrome) body += theme.chrome(OW, OH, HELPERS, { title: cfg.title, margin: mg, size: [W, H] });
    body += `<g data-content transform="translate(${P(mg.left)} ${P(mg.top)})">`;
    if (cfg.title && !theme.drawsTitle) body += `<text class="title" x="${P(1.2)}" y="${P(1.6)}">${esc(cfg.title)}</text>`;
    for (const p of cfg.pipes || []) body += this._pipe(p, ctx);
    for (const c of Object.values(comps)) {
      const draw = this._theme.symbols?.[c.type] || c.def.draw;
      const cls = `comp t-${c.type}`;
      const state = [ctx.bindRaw("cls", { cond: c.running, cls: "on" }, c.running), ctx.bindRaw("cls", { cond: c.warn, cls: "warn" }, c.warn)]
        .filter(Boolean)
        .join(" ");
      const tap = c.tap_action ? ` data-act="${esc(c.id)}"` : "";
      body += `<g class="${cls}${c.tap_action ? " click" : ""}" data-id="${esc(c.id)}" transform="translate(${P(c.at[0])} ${P(c.at[1])})"${state ? ` data-b="${state}"` : ""}${tap}>${draw(c, ctx)}</g>`;
    }
    body += "</g>";

    const root = this.shadowRoot || this.attachShadow({ mode: "open" });
    // sticky_header: the top band is drawn a second time in its own SVG that stays visible while
    // scrolling; the main SVG then starts below it
    const sh = cfg.sticky_header ? P(cfg.sticky_header + mg.top) : 0;
    const head = sh ? `<svg class="pw-sticky" viewBox="0 0 ${P(OW)} ${sh}" xmlns="http://www.w3.org/2000/svg">${body}</svg>` : "";
    // theme_switcher: true is the short form of buttons: [theme, mode]
    const buttons = cfg.buttons || (cfg.theme_switcher ? ["theme", "mode"] : []);
    const fs = buttons.includes("fullscreen") && this._full;
    const btn = {
      theme: `<button class="pw-switch" title="Next theme">${esc(cfg.theme || "industrial")}</button>`,
      mode: '<button class="pw-mode" title="Light or dark"></button>',
      fullscreen: `<button class="pw-fs" title="${fs ? "Close" : "Fullscreen"}">${fs ? "✕" : "⛶"}</button>`,
    };
    const sw = buttons.length ? `<div class="pw-switches at-${cfg.buttons_position || "top_left"}">${buttons.map((b) => btn[b]).join("")}</div>` : "";
    const cls = [sh && "pw-has-sticky", fs && "pw-full"].filter(Boolean).join(" ");
    root.innerHTML = `<style>${this._theme.css}</style><ha-card${cls ? ` class="${cls}"` : ""}>${sw}${head}<svg class="pw-main" viewBox="${fs ? `0 0 ${P(OW)} ${P(OH)}` : `0 ${sh} ${P(OW)} ${P(OH) - sh}`}"${cfg.max_height ? ` style="max-height: ${cfg.max_height}"` : ""} xmlns="http://www.w3.org/2000/svg">${body}</svg></ha-card>`;
    this._svg = root.querySelector("svg.pw-main");
    this._els = {};
    root.querySelectorAll("[data-b]").forEach((el) => {
      for (const i of el.getAttribute("data-b").split(" ")) (this._els[i] ||= []).push(el);
    });
    if (!this._clickBound) {
      this._clickBound = true;
      root.addEventListener("click", (ev) => {
        if (ev.target.closest(".pw-mode")) {
          this._modeSwitched = this.getAttribute("mode") === "dark" ? "light" : "dark";
          return this._applyMode();
        }
        if (ev.target.closest(".pw-fs")) {
          this._full = !this._full;
          return this._build();
        }
        if (ev.target.closest(".pw-switch")) {
          const cur = SWITCH_THEMES.indexOf(this._config.theme || "industrial");
          this._switched = SWITCH_THEMES[(cur + 1) % SWITCH_THEMES.length];
          return this.setConfig(this._userConfig);
        }
        // A component's own tap_action wins over the values and charts inside it
        const act = ev.target.closest("[data-act]")?.getAttribute("data-act");
        if (act) return this._action(this._comps[act]);
        const entityId = ev.target.closest("[data-entity]")?.getAttribute("data-entity");
        if (entityId) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
      });
    }
    this._zoom(this._svg, fs);
    // Chart tooltip: values of every series at the time under the pointer
    this._svg.addEventListener("pointermove", (ev) => this._tip(ev));
    this._svg.addEventListener("pointerleave", () => this._svg.querySelectorAll(".pw-tip").forEach((t) => (t.innerHTML = "")));
    if (cfg.debug) requestAnimationFrame(() => setTimeout(() => this._debug(W, H), 300));
    this._sig = null;
    this._watch = null;
    this._histTime = 0;
    this._hist = null;
    this._gen = (this._gen || 0) + 1;
    this._applyMode();
    if (this._hass) this.hass = this._hass;
  }

  // mode: auto follows HA (hass.themes.darkMode, which also resolves HA's own "auto"), or forced
  _applyMode() {
    // The light/dark button overrides the config for this view only
    const forced = this._modeSwitched || this._config?.mode;
    const dark = forced === "light" ? false : forced === "dark" ? true : this._hass?.themes?.darkMode ?? true;
    const mode = dark ? "dark" : "light";
    if (this.getAttribute("mode") !== mode) this.setAttribute("mode", mode);
    const btn = this.shadowRoot?.querySelector(".pw-mode");
    if (btn) btn.textContent = dark ? "☾" : "☀";
  }

  // debug: true draws the grid, outlines overlapping components and text running out of its box,
  // and lists the problems as text under the diagram, ready to hand back to whoever wrote the config
  _debug(W, H) {
    const root = this.shadowRoot;
    const content = this._svg.querySelector("[data-content]");
    if (!content) return;
    const NS = "http://www.w3.org/2000/svg";
    const issues = [];
    let grid = "";
    for (let x = 0; x <= W; x++) grid += `<path d="M${P(x)} 0 V${P(H)}" style="stroke: #888; stroke-width: ${x % 5 ? 0.3 : 0.8}; opacity: .5"/>`;
    for (let y = 0; y <= H; y++) grid += `<path d="M0 ${P(y)} H${P(W)}" style="stroke: #888; stroke-width: ${y % 5 ? 0.3 : 0.8}; opacity: .5"/>`;
    for (let x = 0; x <= W; x += 5) grid += `<text x="${P(x) + 2}" y="9" style="fill: #f0f; font-size: 9px">${x}</text>`;
    for (let y = 5; y <= H; y += 5) grid += `<text x="2" y="${P(y) - 2}" style="fill: #f0f; font-size: 9px">${y}</text>`;
    const r2 = (v) => Math.round(v * 10) / 10;
    // Boxes of everything that has an area; inline symbols as a square around their centre
    const boxes = [];
    for (const c of Object.values(this._comps)) {
      if (["value", "text", "divider"].includes(c.type)) continue;
      if (c.def.inline !== undefined) {
        const r = Math.max(c.def.inline, 0.5);
        boxes.push({ id: c.id, x0: c.at[0] - r, y0: c.at[1] - r, x1: c.at[0] + r, y1: c.at[1] + r });
      } else boxes.push({ id: c.id, x0: c.at[0], y0: c.at[1], x1: c.at[0] + c.size[0], y1: c.at[1] + c.size[1] });
    }
    let marks = "";
    const mark = (b, col) => (marks += `<rect x="${P(b.x0)}" y="${P(b.y0)}" width="${P(b.x1 - b.x0)}" height="${P(b.y1 - b.y0)}" style="fill: ${col}; fill-opacity: .25; stroke: ${col}; stroke-width: 2"/>`);
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        const ov = { x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) };
        if (ov.x1 - ov.x0 > 0.05 && ov.y1 - ov.y0 > 0.05) {
          issues.push(`overlap: ${a.id} and ${b.id} by ${r2(ov.x1 - ov.x0)} x ${r2(ov.y1 - ov.y0)} units at [${r2(ov.x0)}, ${r2(ov.y0)}]`);
          mark(ov, "#ff0040");
        }
      }
    }
    // Text: inside a sized component it must stay within it; free values must not cover boxes
    for (const g of this._svg.querySelectorAll("[data-content] > g.comp")) {
      const c = this._comps[g.getAttribute("data-id")];
      if (!c) continue;
      // A well draws its values and title beside and under the shaft, outside its own box
      const sized = c.size[0] > 0 && c.def.inline === undefined && !["timeline", "divider", "well"].includes(c.type);
      for (const t of g.querySelectorAll("text")) {
        if (!t.textContent.trim()) continue;
        let bb;
        try {
          bb = t.getBBox();
        } catch (e) {
          continue;
        }
        const x0 = c.at[0] + bb.x / G, y0 = c.at[1] + bb.y / G, x1 = x0 + bb.width / G, y1 = y0 + bb.height / G;
        if (sized) {
          const over = Math.max(x1 - (c.at[0] + c.size[0]), c.at[0] - x0);
          if (over > 0.1) {
            issues.push(`text "${t.textContent.trim()}" in ${c.id} runs ${r2(over)} units outside the box (widen to ${r2(c.size[0] + over + 0.3)} or shorten it)`);
            mark({ x0, y0, x1, y1 }, "#ff9900");
          }
        } else if (c.type === "value" || c.type === "text") {
          for (const b of boxes) {
            if (x1 > b.x0 + 0.05 && x0 < b.x1 - 0.05 && y1 > b.y0 + 0.05 && y0 < b.y1 - 0.05) {
              issues.push(`text "${t.textContent.trim()}" of ${c.id} covers ${b.id}`);
              mark({ x0, y0, x1, y1 }, "#ff9900");
            }
          }
        }
      }
    }
    const layer = document.createElementNS(NS, "g");
    layer.setAttribute("class", "pw-debug");
    layer.innerHTML = grid + marks;
    content.appendChild(layer);
    let list = root.querySelector(".pw-debug-list");
    if (!list) {
      list = document.createElement("pre");
      list.className = "pw-debug-list";
      root.querySelector("ha-card").appendChild(list);
    }
    list.textContent = issues.length ? `Pipeworks layout check, ${issues.length} issue(s):\n- ${issues.join("\n- ")}` : "Pipeworks layout check: no overlaps, all text inside its box.";
    console.info(list.textContent);
  }

  // Build-time helpers handed to the component draw functions
  _ctx() {
    const bindings = [];
    const timelines = [];
    this._bindings = bindings;
    this._timelines = timelines;
    this._uid ||= Math.random().toString(36).slice(2, 7);
    const bindRaw = (kind, spec, present = true) => {
      if (present === undefined || present === null) return "";
      bindings.push({ kind, spec });
      return String(bindings.length - 1);
    };
    const ctx = {
      uid: this._uid,
      bindRaw,
      bind: (kind, spec, extra) => {
        const i = bindRaw(kind, { ...spec, ...(extra ? { _extra: extra } : {}) });
        return `data-b="${i}"`;
      },
      // Text element bound to a value spec; clicking opens the entity
      text: (spec, x, y, cls = "value", anchor = "start") => {
        const ent = spec.entity || spec.entities?.[0];
        const click = ent ? ` click" data-entity="${esc(ent)}` : "";
        return `<text class="${cls}${click}" x="${P(x)}" y="${P(y)}" text-anchor="${esc(anchor)}" ${ctx.bind("text", spec)}>–</text>`;
      },
      // data-b attribute toggling a class from a condition
      cls: (cond, cls = "on") => (cond === undefined ? "" : `data-b="${bindRaw("cls", { cond, cls })}"`),
      timeline: (c) => timelines.push(c),
    };
    return ctx;
  }

  // Resolve a pipe end: "comp.port", "comp.side", "comp.side:offset" or [x, y]
  _end(ref, which) {
    if (Array.isArray(ref)) return { x: ref[0], y: ref[1], dir: null };
    const m = /^([^.]+)\.(.+)$/.exec(String(ref));
    if (!m) throw new Error(`Pipe ${which} "${ref}": use component.port or [x, y]`);
    const c = this._comps[m[1]];
    if (!c) throw new Error(`Pipe ${which} "${ref}": no component "${m[1]}"`);
    let port = m[2];
    const named = c.ports?.[port] ?? c.def.ports[port];
    if (named) port = named;
    const pm = /^(left|right|top|bottom)(?::(-?\d+(?:\.\d+)?))?$/.exec(port);
    if (!pm) {
      const names = Object.keys({ ...c.def.ports, ...c.ports });
      throw new Error(`Pipe ${which} "${ref}": unknown port. Use left, right, top, bottom (optionally :offset)${names.length ? ` or ${names.join(", ")}` : ""}`);
    }
    const side = pm[1];
    const [w, h] = c.size;
    const [x, y] = c.at;
    if (c.def.inline !== undefined) {
      const r = c.def.inline;
      const d = { left: [-r, 0], right: [r, 0], top: [0, -r], bottom: [0, r] }[side];
      return { x: x + d[0], y: y + d[1], dir: side };
    }
    const len = side === "left" || side === "right" ? h : w;
    const mid = (side === "left" || side === "right") && c.def.sideY ? c.def.sideY(c) : len / 2;
    let off = pm[2] === undefined ? mid : parseFloat(pm[2]);
    if (off < 0) off = len + off;
    const inset = c.def.sideInset ? c.def.sideInset(c) : 0;
    if (side === "left") return { x: x + inset, y: y + off, dir: side };
    if (side === "right") return { x: x + w - inset, y: y + off, dir: side };
    if (side === "top") return { x: x + off, y, dir: side };
    return { x: x + off, y: y + h, dir: side };
  }

  _pipe(p, ctx) {
    const a = this._end(p.from, "from");
    const b = this._end(p.to, "to");
    const pts = [[a.x, a.y]];
    if (p.via) {
      for (const v of p.via) pts.push(v);
      // Ports are known only now, so the first and last segment are checked here
      const all = [...pts, [b.x, b.y]];
      for (let i = 1; i < all.length; i++) {
        if (all[i][0] !== all[i - 1][0] && all[i][1] !== all[i - 1][1]) {
          throw new Error(`Pipe ${JSON.stringify(p.from)} to ${JSON.stringify(p.to)}: segment [${all[i - 1]}] to [${all[i]}] is diagonal; via points must make horizontal and vertical segments`);
        }
      }
    } else if (a.x !== b.x && a.y !== b.y) {
      const horiz = (d) => d === "left" || d === "right";
      const startH = p.route ? p.route === "h" : a.dir ? horiz(a.dir) : b.dir ? !horiz(b.dir) : Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
      const endH = b.dir ? horiz(b.dir) : !startH;
      if (startH && endH) {
        const mx = p.bend ?? (a.x + b.x) / 2;
        pts.push([mx, a.y], [mx, b.y]);
      } else if (!startH && !endH) {
        const my = p.bend ?? (a.y + b.y) / 2;
        pts.push([a.x, my], [b.x, my]);
      } else if (startH) {
        pts.push([b.x, a.y]);
      } else {
        pts.push([a.x, b.y]);
      }
    }
    pts.push([b.x, b.y]);
    const px = pts.map(([x, y]) => [P(x), P(y)]);
    const d = px.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
    const binds = [ctx.bindRaw("cls", { cond: p.flow, cls: "on" }, p.flow), ctx.bindRaw("cls", { cond: p.reverse, cls: "rev" }, p.reverse)]
      .filter(Boolean)
      .join(" ");
    const attrs = binds ? `data-b="${binds}"` : "";
    const medium = p.medium || "warm";
    return this._theme.pipe ? this._theme.pipe({ points: px, d, medium, attrs }, HELPERS) : pipe(d, medium, attrs);
  }

  // -------------------------------------------------------------------------------------------
  // State

  set hass(hass) {
    this._hass = hass;
    this._applyMode();
    if (!this._bindings) return;
    if (!this._watch || Date.now() - this._collectTime > HISTORY_REFRESH_MS) this._collect();
    const sig = this._watch.map((id) => hass.states[id]?.last_updated).join("|");
    if (sig !== this._sig) {
      this._sig = sig;
      this._render();
    }
    if (this._histIds.size && !this._histBusy && Date.now() - this._histTime > HISTORY_REFRESH_MS) {
      this._histTime = Date.now();
      this._histBusy = true;
      const gen = this._gen;
      this._loadHistory(gen)
        .catch((e) => {
          // Retry after a minute rather than on every state change
          if (gen === this._gen) this._histTime = Date.now() - HISTORY_REFRESH_MS + 60e3;
          console.warn("pipeworks-card: history failed", e);
        })
        .finally(() => (this._histBusy = false));
    }
  }

  // Entities to watch and those needing history, globs resolved once against the current states
  _collect() {
    const watch = new Set();
    const hist = new Set();
    this._globs = {};
    const ids = (s) => {
      if (s.match) {
        if (!this._globs[s.match]) {
          const re = globRegex(s.match);
          this._globs[s.match] = Object.keys(this._hass.states).filter((id) => re.test(id)).sort();
        }
        return this._globs[s.match];
      }
      if (s.entities) return s.entities;
      return [s.entity, s.minus].filter(Boolean);
    };
    const walkCond = (c, out) => {
      if (c === undefined || c === null || typeof c === "boolean") return;
      if (typeof c === "string") return out(c);
      if (c.all) return c.all.forEach((x) => walkCond(x, out));
      if (c.any) return c.any.forEach((x) => walkCond(x, out));
      if (c.not !== undefined) return walkCond(c.not, out);
      if (c.component) return walkCond(this._comps[c.component].running, out);
      ids(c).forEach(out);
    };
    this._walkCond = walkCond;
    this._ids = ids;
    for (const b of this._bindings) {
      if (b.kind === "cls") walkCond(b.spec.cond, (id) => watch.add(id));
      else {
        ids(b.spec).forEach((id) => watch.add(id));
        if (b.spec.when !== undefined) walkCond(b.spec.when, (id) => watch.add(id));
        if (b.spec.trend || b.spec.change || b.spec.stat) ids(b.spec).forEach((id) => hist.add(id));
        if (b.spec.duration !== undefined) walkCond(b.spec.duration, (id) => (hist.add(id), watch.add(id)));
        for (const se of b.kind === "chart" ? b.spec.series || [] : []) {
          watch.add(se.entity);
          if (!se.attribute) hist.add(se.entity);
        }
        for (const m of [b.spec.min, b.spec.max]) if (m !== undefined && typeof m !== "number") watch.add(asSpec(m).entity);
        for (const x of b.spec.parts || []) {
          const ps = asSpec(x);
          ids(ps).forEach((id) => watch.add(id));
          if (ps.trend || ps.change || ps.stat) ids(ps).forEach((id) => hist.add(id));
          if (ps.when !== undefined) walkCond(ps.when, (id) => watch.add(id));
          if (ps.duration !== undefined) walkCond(ps.duration, (id) => (hist.add(id), watch.add(id)));
        }
      }
    }
    for (const t of this._timelines) {
      for (const st of t.states) walkCond(st.when, (id) => (hist.add(id), watch.add(id)));
    }
    this._watch = [...watch];
    this._histIds = hist;
    this._collectTime = Date.now();
  }

  async _loadHistory(gen) {
    const end = Date.now();
    let span = 24 * 3600e3;
    for (const t of this._timelines) span = Math.max(span, (t.hours || 24) * 3600e3);
    // Windows longer than the base span (change: 7d) load their entities in a second call, so a
    // week of history is fetched only where it is needed
    const long = {};
    for (const b of this._bindings) {
      if (b.kind === "cls" || b.kind === "chart") continue;
      for (const ps of [b.spec, ...(b.spec.parts || []).map(asSpec)]) {
        const w = ps.trend || (ps.change && ps.change !== "today" ? ps.change : null) ||
          (ps.stat && ps.window && ps.window !== "today" ? ps.window : null);
        if (!w) continue;
        const d = parseDuration(w) + 60e3;
        if (d > span) this._ids(ps).forEach((id) => (long[id] = Math.max(long[id] || 0, d)));
      }
    }
    const fetch = (ids, d) => this._hass.callWS({
      type: "history/history_during_period",
      start_time: new Date(end - d).toISOString(),
      end_time: new Date(end).toISOString(),
      entity_ids: ids,
      minimal_response: true,
      no_attributes: true,
    });
    const longIds = Object.keys(long);
    const [base, ext] = await Promise.all([
      fetch([...this._histIds].filter((id) => !(id in long)), span),
      longIds.length ? fetch(longIds, Math.max(...Object.values(long))) : {},
    ]);
    const res = { ...base, ...ext };
    if (gen !== this._gen) return;
    this._hist = {};
    for (const [id, pts] of Object.entries(res)) {
      this._hist[id] = pts.map((p) => ({ t: (p.lu ?? p.lc) * 1000, s: p.s }));
    }
    for (const t of this._timelines) this._drawTimeline(t, end);
    this._render();
  }

  // Historic numeric value: the state current at t; undefined if not covered or not numeric
  // Increase of a total_increasing counter since `from`; a drop is a reset (weekly sums, meter swaps)
  // and counts from zero, as in the HA statistics
  _increase(id, from, before, now) {
    let prev = before, sum = 0;
    const step = (v) => {
      sum += v >= prev ? v - prev : v;
      prev = v;
    };
    for (const p of this._hist?.[id] || []) {
      const v = parseFloat(p.s);
      if (p.t > from && Number.isFinite(v)) step(v);
    }
    step(now);
    return sum;
  }

  // Minimum, maximum or time-weighted mean of an entity from `from` until now
  _stat(id, from, now, kind) {
    if (!this._hist) return undefined;
    let prevT = from, prevV = this._valueAt(id, from), area = 0, dur = 0, mn = now, mx = now;
    const step = (t, v) => {
      if (Number.isFinite(prevV)) {
        area += prevV * (t - prevT);
        dur += t - prevT;
        mn = Math.min(mn, prevV);
        mx = Math.max(mx, prevV);
      }
      prevT = t;
      prevV = v;
    };
    for (const p of this._hist[id] || []) if (p.t > from) step(p.t, parseFloat(p.s));
    step(Date.now(), now);
    return { min: mn, max: mx, avg: dur ? area / dur : now }[kind];
  }

  _valueAt(id, t) {
    let s;
    for (const p of this._hist?.[id] || []) {
      if (p.t > t) break;
      s = p.s;
    }
    const v = parseFloat(s);
    return Number.isFinite(v) ? v : undefined;
  }

  // Start of the current stretch in which the condition holds, replayed from history.
  // undefined while history is loading, null if it held for the whole window.
  _trueSince(cond) {
    if (!this._hist) return undefined;
    const ids = [];
    this._walkCond(cond, (id) => ids.push(id));
    const events = [];
    for (const id of ids) for (const p of this._hist[id] || []) if (!NO_VALUE.has(p.s)) events.push({ t: p.t, id, s: p.s });
    events.sort((a, b) => a.t - b.t);
    const now = {};
    const get = (id) => (now[id] === undefined ? undefined : { state: now[id], attributes: {} });
    let since = null, was = false, first = true;
    for (const ev of events) {
      now[ev.id] = ev.s;
      const is = this._cond(cond, get);
      if (is && !was && !first) since = ev.t;
      if (!is) since = undefined;
      if (is && first) since = null;
      was = is;
      first = false;
    }
    return since === undefined ? Date.now() : since;
  }

  _drawTimeline(t, end) {
    const span = (t.hours || 24) * 3600e3;
    const start = end - span;
    const [w, h] = t.size;
    const events = [];
    for (const [id, pts] of Object.entries(this._hist)) {
      for (const p of pts) if (!NO_VALUE.has(p.s)) events.push({ t: Math.max(start, p.t), id, s: p.s });
    }
    events.sort((a, b) => a.t - b.t);
    const now = {};
    const get = (id) => (now[id] === undefined ? undefined : { state: now[id], attributes: {} });
    const pieces = [];
    for (const ev of events) {
      now[ev.id] = ev.s;
      const i = t.states.findIndex((st) => this._cond(st.when, get));
      const last = pieces[pieces.length - 1];
      if (last && last.t === ev.t) last.i = i;
      else if (!last || last.i !== i) pieces.push({ t: ev.t, i });
    }
    const x = (tt) => ((tt - start) / span) * P(w);
    const root = this.shadowRoot;
    const bars = pieces
      .map((p, k) => {
        const to = pieces[k + 1]?.t ?? end;
        const color = p.i < 0 ? colorOf("off") : colorOf(t.states[p.i].color);
        return `<rect x="${x(p.t)}" y="0" width="${Math.max(0.5, x(to) - x(p.t))}" height="${P(h)}" style="fill: ${color}"/>`;
      })
      .join("");
    const step = (t.tick_hours || 3) * 3600e3;
    const ticks = [];
    const first = new Date(start);
    first.setMinutes(0, 0, 0);
    for (let tt = first.getTime() + 3600e3; tt < end; tt += 3600e3) {
      const d = new Date(tt);
      if ((d.getHours() * 3600e3) % step) continue;
      ticks.push(`<line x1="${x(tt)}" y1="${P(h)}" x2="${x(tt)}" y2="${P(h) + 4}" style="stroke: var(--pw-label)"/>` +
        `<text class="small" x="${x(tt)}" y="${P(h) + 17}" text-anchor="middle">${d.getHours()}:00</text>`);
    }
    // Day boundary: a line at every local midnight helps reading stacked timelines
    let days = "";
    if (t.midnight !== false) {
      const d = new Date(start);
      d.setHours(24, 0, 0, 0);
      for (; d.getTime() < end; d.setDate(d.getDate() + 1)) {
        days += `<line class="pw-midnight" x1="${x(d.getTime())}" y1="-2" x2="${x(d.getTime())}" y2="${P(h) + 2}"/>`;
      }
    }
    root.querySelectorAll(`[data-timeline="${CSS.escape(t.id)}"]`).forEach((el) => (el.innerHTML = bars + days));
    root.querySelectorAll(`[data-axis="${CSS.escape(t.id)}"]`).forEach((el) => (el.innerHTML = ticks.join("")));
  }

  _state(id) {
    return this._hass.states[id];
  }

  // Home Assistant runs the action itself, including its confirmation dialog
  _action(c) {
    const tap_action = c.active_tap_action && this._cond(c.running) ? c.active_tap_action : c.tap_action;
    const entity = tap_action.entity ?? tap_action.target?.entity_id;
    this.dispatchEvent(new CustomEvent("hass-action", {
      detail: { action: "tap", config: { entity, tap_action } },
      bubbles: true, composed: true,
    }));
  }

  // Condition: entity id (truthy state), {entity|match, attribute, state, above, below}, {all}, {any}, {not}, true/false
  _cond(c, get = (id) => this._state(id)) {
    if (c === undefined || c === null) return false;
    if (typeof c === "boolean") return c;
    if (typeof c === "string") return truthy(get(c)?.state);
    if (c.all) return c.all.every((x) => this._cond(x, get));
    if (c.any) return c.any.some((x) => this._cond(x, get));
    if (c.not !== undefined) return !this._cond(c.not, get);
    if (c.component) return this._cond(this._comps[c.component].running, get);
    const test = (id) => {
      const s = get(id);
      if (!s) return false;
      const raw = c.attribute ? s.attributes?.[c.attribute] : s.state;
      if (c.state !== undefined) return [].concat(c.state).map(String).includes(String(raw));
      if (c.above === undefined && c.below === undefined) return truthy(String(raw));
      const v = parseFloat(raw);
      if (!Number.isFinite(v)) return false;
      return (c.above === undefined || v > c.above) && (c.below === undefined || v < c.below);
    };
    const ids = this._ids(c);
    return c.agg === "all" ? ids.length > 0 && ids.every(test) : ids.some(test);
  }

  _num(id, attr) {
    const s = this._state(id);
    if (!s) return NaN;
    return parseFloat(attr ? s.attributes?.[attr] : s.state);
  }

  _fmt(v, decimals) {
    if (!Number.isFinite(v)) return "–";
    const d = decimals ?? (Number.isInteger(v) || Math.abs(v) >= 100 ? 0 : 1);
    const lang = this._hass?.locale?.language || this._hass?.language || "en";
    return v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  // Value spec to text; see docs for all keys
  _value(s) {
    if (s.when !== undefined && !this._cond(s.when)) return s.else ?? "–";
    // Several values in one row, each formatted on its own
    if (s.parts) return s.parts.map((x) => this._value(asSpec(x))).join(s.separator ?? " / ");
    if (s.duration !== undefined) {
      if (!this._cond(s.duration)) return s.else ?? "–";
      const since = this._trueSince(s.duration);
      if (since === undefined) return "…";
      const min = (Date.now() - since) / 60e3;
      const t = since === null ? "> 24 h" : min < 60 ? `${Math.max(1, Math.round(min))} min` : `${this._fmt(min / 60, 1)} h`;
      return `${s.prefix ?? ""}${t}${s.suffix ?? ""}`;
    }
    if (s.text !== undefined) return String(s.text);
    let v, unit = s.unit;
    if (s.match || s.entities) {
      const ids = s.entities || this._ids(s);
      const agg = s.agg || "avg";
      if (agg === "count" && s.state !== undefined) {
        // Count by state, for example open windows
        const want = [].concat(s.state).map(String);
        const known = ids.map((id) => this._state(id)?.state).filter((x) => x !== undefined && !NO_VALUE.has(String(x)));
        const n = known.filter((x) => want.includes(String(x))).length;
        return s.of_total ? `${n} / ${known.length}` : String(n);
      }
      // Aggregate now, or at an earlier time from history (for trend)
      const aggAt = (t) => {
        let vals = ids.map((id) => (t === undefined ? this._num(id, s.attribute) : this._valueAt(id, t))).filter(Number.isFinite);
        const total = vals.length;
        if (s.above !== undefined) vals = vals.filter((x) => x > s.above);
        if (s.below !== undefined) vals = vals.filter((x) => x < s.below);
        if (agg === "count") return { n: vals.length, total };
        if (!vals.length) return { v: NaN };
        return { v: { avg: vals.reduce((a, b) => a + b, 0) / vals.length, min: Math.min(...vals), max: Math.max(...vals), sum: vals.reduce((a, b) => a + b, 0) }[agg] };
      };
      const now = aggAt();
      if (agg === "count") return s.of_total ? `${now.n} / ${now.total}` : String(now.n);
      v = now.v;
      if (!Number.isFinite(v)) return "–";
      if (unit === undefined && !s.attribute) unit = this._state(ids[0])?.attributes?.unit_of_measurement;
      if (s.trend) {
        const win = parseDuration(s.trend);
        return this._trendText(v, aggAt(Date.now() - win).v, win, s, unit);
      }
    } else {
      const st = this._state(s.entity);
      if (!st) return "–";
      const raw = s.attribute ? st.attributes?.[s.attribute] : st.state;
      if (s.map && Object.prototype.hasOwnProperty.call(s.map, String(raw))) return String(s.map[String(raw)]);
      if (s.format) return this._fmtTime(raw, s.format);
      if (raw === undefined || raw === null || NO_VALUE.has(String(raw))) return "–";
      v = parseFloat(raw);
      if (!Number.isFinite(v) || !/^-?[\d.]+(e[-+]?\d+)?$/i.test(String(raw).trim())) return String(raw);
      if (unit === undefined && !s.attribute) unit = st.attributes?.unit_of_measurement;
      if (s.minus) v -= this._num(s.minus);
    }
    if (s.stat) {
      const r = this._stat(s.entity, windowStart(s.window ?? "today"), v, s.stat);
      if (r === undefined) return this._hist ? "–" : "…";
      v = r;
    }
    if (s.trend) {
      const win = parseDuration(s.trend);
      return this._trendText(v, this._valueAt(s.entity, Date.now() - win), win, s, unit);
    }
    if (s.change) {
      const from = windowStart(s.change);
      const before = this._valueAt(s.entity, from);
      if (before === undefined) return "–";
      v = this._hass.states[s.entity]?.attributes?.state_class === "total_increasing"
        ? this._increase(s.entity, from, before, v) : v - before;
    }
    if (s.scale !== undefined) v *= s.scale;
    if (s.abs) v = Math.abs(v);
    const sign = s.signed && v > 0 ? "+" : "";
    const text = `${s.prefix ?? ""}${sign}${this._fmt(v, s.decimals)}${unit ? ` ${unit}` : ""}`;
    return s.suffix ? `${text}${s.suffix}` : text;
  }

  _fmtTime(raw, format) {
    const d = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw ?? "–");
    const lang = this._hass?.locale?.language || "en";
    // 24-hour clock unless the card asks for time_format: 12h
    const hour12 = this._config?.time_format === "12h";
    if (format === "date") return d.toLocaleDateString(lang, { day: "numeric", month: "short" });
    if (format === "datetime") return d.toLocaleString(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12 });
    return d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", hour12 });
  }

  // Today's sunrise and sunset from sun.sun's next events, and the position of now between them
  _sunInfo(id) {
    const a = this._state(id)?.attributes;
    if (!a?.next_rising || !a?.next_setting) return null;
    const now = Date.now(), day = 86400e3;
    const nr = new Date(a.next_rising).getTime(), ns = new Date(a.next_setting).getTime();
    const isDay = ns < nr;
    const rise = isDay ? nr - day : nr;
    const set = ns;
    const lastSet = ns - day;
    const f = isDay ? (now - rise) / (set - rise) : (now - lastSet) / (nr - lastSet);
    return { day: isDay, f, rise: new Date(isDay ? rise : nr), set: new Date(set), elevation: a.elevation };
  }

  _ranking(s) {
    const ids = (s.entities || this._ids(s)).filter((id) => !(s.exclude || []).includes(id));
    return ids
      .map((id) => ({ id, v: this._num(id) }))
      .filter((r) => Number.isFinite(r.v) && r.v > (s.min ?? 0))
      .sort((a, b) => b.v - a.v)
      .slice(0, s.count ?? 3)
      .map((r) => ({ ...r, name: s.names?.[r.id] ?? String(this._state(r.id)?.attributes?.friendly_name ?? r.id).replace(/ Power$/, "") }));
  }

  // SVG for a chart: shared y scale over all series, x from range[0] to range[1] hours around now
  _chart(c) {
    const [w, h] = c.size;
    const [r0, r1] = c.range || [-12, 24];
    const now = Date.now(), t0 = now + r0 * 3600e3, t1 = now + r1 * 3600e3;
    const left = 3.2, right = w - 0.8, top = c.title || c._header ? 2.3 : 0.8, bottom = h - 1.4;
    const series = (c.series || []).map((se) => {
      let pts = [];
      if (se.attribute) {
        const list = this._state(se.entity)?.attributes?.[se.attribute];
        for (const it of Array.isArray(list) ? list : []) {
          const t = new Date(it[se.x || "start_time"]).getTime();
          const v = parseFloat(it[se.y || "value"]) * (se.scale ?? 1);
          if (Number.isFinite(t) && Number.isFinite(v)) pts.push({ t, v, t2: it[se.x_end || "end_time"] ? new Date(it[se.x_end || "end_time"]).getTime() : undefined });
        }
      } else {
        pts = (this._hist?.[se.entity] || []).map((p) => ({ t: p.t, v: parseFloat(p.s) * (se.scale ?? 1) })).filter((p) => Number.isFinite(p.v));
        const cur = this._num(se.entity) * (se.scale ?? 1);
        if (Number.isFinite(cur)) pts.push({ t: now, v: cur });
      }
      return { se, pts: pts.filter((p) => (p.t2 ?? p.t) >= t0 && p.t <= t1) };
    });
    const all = series.flatMap((x) => x.pts.map((p) => p.v));
    if (!all.length) return `<text class="small" x="${P(left)}" y="${P((top + bottom) / 2)}">${this._hist ? "no data" : "…"}</text>`;
    const vmin = Math.min(0, ...all), vmax = Math.max(...all) * 1.08 || 1;
    const X = (t) => P(left) + ((t - t0) / (t1 - t0)) * (P(right) - P(left));
    (this._charts ||= {})[c.id] = { t0, t1, x0: P(left), x1: P(right), y0: P(top), y1: P(bottom), w: P(w), series, c };
    const Y = (v) => P(bottom) - ((v - vmin) / (vmax - vmin)) * (P(bottom) - P(top));
    let out = "";
    const unit = c.unit ?? "";
    out += `<text class="small" x="${P(left) - 4}" y="${Y(vmax) + 9}" text-anchor="end">${esc(this._fmt(vmax, c.decimals))}</text>`;
    out += `<text class="small" x="${P(left) - 4}" y="${Y(vmin)}" text-anchor="end">${esc(this._fmt(vmin, c.decimals))}</text>`;
    if (unit) out += `<text class="small" x="${P(left) - 4}" y="${(Y(vmax) + Y(vmin)) / 2 + 4}" text-anchor="end">${esc(unit)}</text>`;
    out += `<path d="M${P(left)} ${Y(Math.max(vmin, 0))} H${P(right)}" class="divider"/>`;
    // Hour ticks every 6 h
    const first = new Date(t0);
    first.setMinutes(0, 0, 0);
    for (let t = first.getTime() + 3600e3; t < t1; t += 3600e3) {
      const d = new Date(t);
      if (d.getHours() % 6) continue;
      out += `<text class="small" x="${X(t)}" y="${P(h - 0.35)}" text-anchor="middle">${d.getHours()}:00</text>`;
      out += `<path d="M${X(t)} ${P(bottom)} V${P(bottom) + 4}" class="divider"/>`;
    }
    for (const { se, pts } of series) {
      const col = colorOf(se.color || "power");
      if (se.style === "bars") {
        for (const p of pts) {
          const x0 = Math.max(X(p.t), P(left)), x1 = Math.min(X(p.t2 ?? p.t + 3600e3), P(right));
          if (x1 <= x0) continue;
          const y = Y(p.v), y0 = Y(Math.max(vmin, 0));
          const past = (p.t2 ?? p.t) < now;
          out += `<rect x="${x0 + 0.5}" y="${Math.min(y, y0)}" width="${Math.max(0.5, x1 - x0 - 1)}" height="${Math.abs(y0 - y)}" style="fill: ${col}; opacity: ${past ? 0.35 : 0.85}"/>`;
        }
      } else {
        const d = pts.sort((a, b) => a.t - b.t).map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(" ");
        const dash = se.dashed ? "stroke-dasharray: 5 4;" : "";
        out += `<path d="${d}" style="fill: none; stroke: ${col}; stroke-width: 2.5; ${dash}"/>`;
      }
    }
    // Now marker and a small legend
    out += `<path d="M${X(now)} ${P(top)} V${P(bottom)}" style="stroke: var(--pw-text); stroke-width: 1; stroke-dasharray: 2 3; opacity: .7"/>`;
    let lx = right;
    for (const { se } of [...series].reverse()) {
      if (!se.label) continue;
      const tw = se.label.length * 0.38 + 1.2;
      lx -= tw;
      out += `<rect x="${P(lx)}" y="${P(top) - 9}" width="8" height="8" style="fill: ${colorOf(se.color || "power")}"/>`;
      out += `<text class="small" x="${P(lx) + 12}" y="${P(top) - 1}">${esc(se.label)}</text>`;
    }
    return out;
  }

  _tip(ev) {
    const g = ev.target.closest?.("[data-chart]");
    this._svg.querySelectorAll(".pw-tip").forEach((t) => t.parentNode !== g && (t.innerHTML = ""));
    if (!g) return;
    const ch = this._charts?.[g.getAttribute("data-chart")];
    const tip = g.querySelector(".pw-tip");
    if (!ch || !tip) return;
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(g.getScreenCTM().inverse());
    if (pt.x < ch.x0 || pt.x > ch.x1 || pt.y < ch.y0 - 10 || pt.y > ch.y1 + 10) return (tip.innerHTML = "");
    const t = ch.t0 + ((pt.x - ch.x0) / (ch.x1 - ch.x0)) * (ch.t1 - ch.t0);
    const lines = [this._fmtTime(new Date(t), "time")];
    for (const { se, pts } of ch.series) {
      let hit;
      if (se.style === "bars") hit = pts.find((p) => p.t <= t && t < (p.t2 ?? p.t + 3600e3));
      else hit = pts.reduce((best, p) => (!best || Math.abs(p.t - t) < Math.abs(best.t - t) ? p : best), null);
      if (!hit || (se.style !== "bars" && Math.abs(hit.t - t) > 3 * 3600e3)) continue;
      const unit = ch.c.unit ? ` ${ch.c.unit}` : "";
      lines.push(`${se.label ? `${se.label} ` : ""}${this._fmt(hit.v, ch.c.decimals ?? 1)}${unit}`);
    }
    const width = Math.max(...lines.map((l) => l.length)) * 7 + 14, height = lines.length * 14 + 8;
    const left = pt.x + width + 10 > ch.w ? pt.x - width - 8 : pt.x + 8;
    tip.innerHTML = `<path d="M${pt.x} ${ch.y0} V${ch.y1}" style="stroke: var(--pw-text); stroke-width: 1; opacity: .8"/>` +
      `<rect x="${left}" y="${ch.y0}" width="${width}" height="${height}" rx="4" style="fill: var(--pw-bg); stroke: var(--pw-frame); opacity: .95"/>` +
      lines.map((l, i) => `<text class="small" x="${left + 7}" y="${ch.y0 + 16 + i * 14}"${i ? "" : ' style="font-weight: 700"'}>${esc(l)}</text>`).join("");
  }

  // Rate of change per hour with an arrow; temperatures change in K
  _trendText(v, before, win, s, unit) {
    const rate = ((v - before) * 3600e3) / win * (s.scale ?? 1);
    if (!Number.isFinite(rate)) return this._hist ? "–" : "…";
    const th = s.threshold ?? 0.5;
    const arrow = rate >= th ? "▲" : rate <= -th ? "▼" : "▶";
    const u = s.unit ?? `${unit === "°C" || unit === "°F" ? "K" : unit || ""}/h`;
    return `${s.prefix ?? ""}${arrow} ${rate > 0 ? "+" : ""}${this._fmt(rate, s.decimals ?? 1)} ${u}`;
  }

  _render() {
    const theme = this._theme;
    this._bindings.forEach((b, i) => {
      const els = this._els[i];
      if (!els) return;
      const s = b.spec;
      if (b.kind === "cls") {
        const on = this._cond(s.cond);
        els.forEach((el) => el.classList.toggle(s.cls, on));
      } else if (b.kind === "text") {
        const t = this._value(s);
        // A trend arrow gets its own colour: rising, falling or steady
        const i = s.trend ? t.search(/[▲▼▶]/) : -1;
        if (i >= 0) {
          const dir = { "▲": "up", "▼": "down", "▶": "flat" }[t[i]];
          const html = `${esc(t.slice(0, i))}<tspan class="pw-trend-${dir}">${t[i]}</tspan>${esc(t.slice(i + 1))}`;
          els.forEach((el) => el.innerHTML !== html && (el.innerHTML = html));
        } else els.forEach((el) => el.textContent !== t && (el.textContent = t));
      } else if (b.kind === "stop") {
        const v = s.entity ? this._num(s.entity, s.attribute) : NaN;
        els.forEach((el) => (el.style.stopColor = temperatureColor(theme.temperature, v)));
      } else if (b.kind === "sun" || b.kind === "sunrise" || b.kind === "sunset" || b.kind === "elevation") {
        const d = this._sunInfo(s.entity);
        if (!d) return;
        if (b.kind === "sunrise") els.forEach((el) => (el.textContent = `↑ ${this._fmtTime(d.rise, "time")}`));
        if (b.kind === "sunset") els.forEach((el) => (el.textContent = `↓ ${this._fmtTime(d.set, "time")}`));
        if (b.kind === "elevation") els.forEach((el) => (el.textContent = `${this._fmt(d.elevation, 0)}°`));
        if (b.kind === "sun") {
          const [w, h] = s._box;
          const base = h - 1.5, x0 = 1.5, x1 = w - 1.5;
          // Quadratic arc from (x0, base) over the apex to (x1, base); below the horizon at night
          const f = Math.min(1, Math.max(0, d.f));
          const x = x0 + (x1 - x0) * f;
          const apex = base - (h - 2.4);
          const y = d.day ? base - 4 * f * (1 - f) * (base - apex) : base + 0.6;
          els.forEach((el) => {
            el.setAttribute("transform", `translate(${P(x)} ${P(y)})`);
            el.style.opacity = d.day ? 1 : 0.25;
          });
        }
      } else if (b.kind === "rank-name" || b.kind === "rank-value") {
        const row = this._ranking(s)[s._i];
        const t = !row ? "" : b.kind === "rank-name" ? row.name : this._value({ ...s, entity: row.id, entities: undefined, match: undefined, title: undefined });
        els.forEach((el) => el.textContent !== t && (el.textContent = t));
      } else if (b.kind === "chart") {
        els.forEach((el) => (el.innerHTML = this._chart(s)));
      } else if (b.kind === "needle") {
        const v = this._num(s.entity, s.attribute) * (s.scale ?? 1);
        const { cx, cy, sweep = 240 } = s._extra;
        const f = Number.isFinite(v) ? Math.min(1, Math.max(0, (v - s._min) / (s._max - s._min))) : 0;
        els.forEach((el) => el.setAttribute("transform", `rotate(${(-sweep / 2 + sweep * f).toFixed(1)} ${cx} ${cy})`));
      } else if (b.kind === "level") {
        // min/max (number or value spec) turn any value into a percentage, e.g. a temperature up to its target
        const bound = (m, d) => (m === undefined ? d : typeof m === "number" ? m : this._num(asSpec(m).entity, asSpec(m).attribute));
        const lo = bound(s.min, 0), hi = bound(s.max, 100);
        const raw = this._num(s.entity, s.attribute) * (s.scale ?? 1);
        const v = Math.min(100, Math.max(0, ((raw - lo) / (hi - lo)) * 100));
        const { y, h } = s._extra;
        const hh = Number.isFinite(v) ? (h * v) / 100 : 0;
        els.forEach((el) => (el.setAttribute("y", y + h - hh), el.setAttribute("height", hh)));
      }
    });
  }

  // The HA app blocks browser zoom, so pinch and pan act on the viewBox.
  // Unzoomed, one finger keeps scrolling the page; double tap resets.
  // In fullscreen the view takes the shape of the screen, so zooming in uses all of it.
  _zoom(svg, full) {
    const [bx, by, bw, bh] = svg.getAttribute("viewBox").split(" ").map(Number);
    let vb = { x: bx, y: by, w: bw, h: bh };
    let start = null;
    let lastTap = 0;
    // Height per width of the visible area, and the width that shows the whole diagram
    const ar = () => {
      const r = svg.getBoundingClientRect();
      return full && r.width && r.height ? r.height / r.width : bh / bw;
    };
    const fit = () => Math.max(bw, bh / ar());
    const set = (v) => {
      const w = Math.min(fit(), Math.max(bw / 5, v.w));
      const h = w * ar();
      const clamp = (p, lo, size, view) => (view >= size ? lo + (size - view) / 2 : Math.min(lo + size - view, Math.max(lo, p)));
      vb = { w, h, x: clamp(v.x, bx, bw, w), y: clamp(v.y, by, bh, h) };
      svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    };
    const reset = () => set({ x: bx, y: by, w: Infinity });
    if (full) {
      reset();
      window.removeEventListener("resize", this._onResize);
      this._onResize = () => this._svg === svg && reset();
      window.addEventListener("resize", this._onResize);
    }
    const mid = (t) => ({
      x: t.length > 1 ? (t[0].clientX + t[1].clientX) / 2 : t[0].clientX,
      y: t.length > 1 ? (t[0].clientY + t[1].clientY) / 2 : t[0].clientY,
    });
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    svg.addEventListener("touchstart", (ev) => {
      const r = svg.getBoundingClientRect();
      const m = mid(ev.touches);
      start = {
        vb: { ...vb }, r, d: ev.touches.length > 1 ? dist(ev.touches) : 0,
        px: vb.x + ((m.x - r.left) / r.width) * vb.w,
        py: vb.y + ((m.y - r.top) / r.height) * vb.h,
      };
    }, { passive: true });
    svg.addEventListener("touchmove", (ev) => {
      if (!start) return;
      const two = ev.touches.length > 1 && start.d;
      if (!two && !full && start.vb.w >= fit()) return;
      ev.preventDefault();
      const { r } = start;
      const m = mid(ev.touches);
      const w = two ? (start.vb.w * start.d) / dist(ev.touches) : start.vb.w;
      set({ w, x: start.px - ((m.x - r.left) / r.width) * w, y: start.py - ((m.y - r.top) / r.height) * w * ar() });
    }, { passive: false });
    svg.addEventListener("touchend", (ev) => {
      if (ev.touches.length) {
        start = null;
        return;
      }
      const now = Date.now();
      if (now - lastTap < 300 && ev.changedTouches.length === 1) reset();
      lastTap = now;
      start = null;
    });
  }

  getCardSize() {
    const [, h] = this._config?.size || [55, 33];
    return Math.ceil(h / 4);
  }
}

function truthy(s) {
  if (s === undefined || s === null) return false;
  if (ON_STATES.has(String(s).toLowerCase())) return true;
  const v = parseFloat(s);
  return Number.isFinite(v) && v > 0;
}

if (!customElements.get("pipeworks-card")) {
  customElements.define("pipeworks-card", PipeworksCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "pipeworks-card",
    name: "Pipeworks",
    description: "Plant schematic built from components and pipes, themeable",
    documentationURL: "https://github.com/lackas/pipeworks",
  });
  // Extension point: other resources can add themes and component types
  window.Pipeworks = {
    version: VERSION,
    grid: G,
    registerTheme: (name, theme) => {
      if (THEMES[name]) console.warn(`pipeworks-card: theme "${name}" replaced`);
      // Without extends a theme starts from industrial, so it only needs what it changes
      THEMES[name] = { extends: name === "industrial" ? undefined : "industrial", ...theme };
      window.dispatchEvent(new CustomEvent("pipeworks-theme", { detail: name }));
    },
    registerComponent: (type, def) => {
      if (COMPONENTS[type]) throw new Error(`pipeworks-card: component type "${type}" already exists`);
      define(type, { ports: {}, ...def });
    },
    // Layout helpers for symbol authors. Experimental: may change in any release
    helpers: HELPERS,
  };
  console.info(`%c pipeworks-card ${VERSION} `, "background:#0b1622;color:#7fa7cf");
}
