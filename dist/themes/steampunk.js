// Steampunk theme for pipeworks-card: brass plates with rivets, copper pipes with flanges,
// gear-driven heat pump, riveted boilers with sight glass, brass manometers.
// Loaded automatically by the card for `theme: steampunk`.

(() => {
  const PD = window.Pipeworks;
  if (!PD) {
    console.error("steampunk theme: load pipeworks-card first");
    return;
  }
  const { P, esc, boxBody, gaugeGeometry, gaugeSpec, asSpec, gaugeBands } = PD.helpers;
  const G = PD.grid;
  const INK = "#2b1a08";

  const rivet = (x, y, r = 3.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sp-rivet)" stroke="#3a2410" stroke-width=".6"/>`;

  // Brass plate with inner line and corner rivets; the title sits on an engraved plaque
  function plate(c) {
    const w = P(c.size[0]), h = P(c.size[1]);
    let s = `<rect class="sp-plate" width="${w}" height="${h}" rx="6" style="fill: var(--pw-panel)" stroke="url(#sp-brass)" stroke-width="4"/>`;
    s += `<rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="3" fill="none" style="stroke: var(--pw-frame)" stroke-opacity=".45"/>`;
    s += rivet(11, 11) + rivet(w - 11, 11) + rivet(11, h - 11) + rivet(w - 11, h - 11);
    const lampOn = c.running !== undefined || c.warn !== undefined;
    // Plaque centred on the plate, leaving room for the status lamp on the right
    if (c.title) s += engraved(c.title, c.size[0] / 2, 0.4, c.size[0] - (lampOn ? 3.6 : 1.8), "middle");
    if (lampOn) s += lamp(w - 16, 15);
    return s;
  }

  // Status lamp: brass bezel, glass dome glowing amber while running, red on warning
  function lamp(x, y) {
    return `<circle cx="${x}" cy="${y}" r="9" fill="url(#sp-brass)" stroke="#4a3410"/>` +
      `<circle class="led sp-lamp" cx="${x}" cy="${y}" r="6"/>` +
      `<ellipse cx="${x - 2}" cy="${y - 2.5}" rx="2.5" ry="1.5" fill="#fff" fill-opacity=".55"/>`;
  }

  // Cinzel capitals are wide: long titles are squeezed to the plaque instead of overflowing
  // The text is always centred on its plaque; anchor says where the plaque sits
  function engraved(text, x, y, maxW, anchor = "start") {
    const natural = text.length * 0.6 + 1.2;
    const width = Math.min(maxW, natural);
    const x0 = anchor === "middle" ? x - width / 2 : x;
    const fit = natural > maxW ? ` textLength="${P(width - 1)}" lengthAdjust="spacingAndGlyphs"` : "";
    return `<rect x="${P(x0)}" y="${P(y)}" width="${P(width)}" height="${P(1.3)}" rx="3" fill="url(#sp-brass)" stroke="#5a3f14"/>` +
      `<text class="title sp-engraved" x="${P(x0 + width / 2)}" y="${P(y + 0.93)}" text-anchor="middle"${fit}>${esc(text)}</text>`;
  }

  function gear(cx, cy, rOut, rIn, teeth, hole) {
    let d = "";
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = (Math.PI * i) / teeth, a1 = (Math.PI * (i + 1)) / teeth;
      const r = i % 2 ? rIn : rOut;
      const p = (a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
      d += `${i ? "L" : "M"}${p(a0 + 0.08)} L${p(a1 - 0.08)} `;
    }
    d += `Z M${cx + hole} ${cy} A${hole} ${hole} 0 1 0 ${cx - hole} ${cy} A${hole} ${hole} 0 1 0 ${cx + hole} ${cy} Z`;
    return `<path class="spin" fill-rule="evenodd" d="${d}" fill="url(#sp-brass)" stroke="#4a3410" stroke-width="1"/>`;
  }

  const box = (c, ctx) => plate(c) + boxBody({ ...c, title: undefined, running: undefined, warn: undefined }, ctx);

  const heatPump = (c, ctx) => {
    const cx = P(2.6), cy = P(4.4);
    return plate(c) +
      `<circle cx="${cx}" cy="${cy}" r="34" style="fill: var(--pw-bg)" stroke="url(#sp-brass)" stroke-width="3"/>` +
      `<g>${gear(cx, cy, 30, 24, 10, 7)}</g>` +
      rivet(cx, cy, 4) +
      boxBody({ ...c, title: undefined, running: undefined, warn: undefined }, ctx, { mainX: 5.1, mainTop: 3, rowsTop: 7.4 });
  };

  // Riveted copper boiler, brass straps, sight glass on the right showing the temperature colour
  const tank = (c, ctx) => {
    const [gw, gh] = c.size;
    const w = P(gw), h = P(gh);
    const rx = Math.min(w / 2, P(1.4));
    const gid = `sp-t-${ctx.uid}-${c.id}`;
    let s = "";
    if (c.temperature !== undefined) {
      s += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--pw-off)" ${ctx.bind("stop", asSpec(c.temperature_top ?? c.temperature))}/>
        <stop offset="1" style="stop-color: var(--pw-off)" ${ctx.bind("stop", asSpec(c.temperature_bottom ?? c.temperature))}/>
      </linearGradient></defs>`;
    }
    s += `<rect width="${w}" height="${h}" rx="${rx}" fill="url(#sp-copper)" stroke="#3a1c0c" stroke-width="2"/>`;
    // Sight glass behind the bands. With a temperature it is a thermometer from temperature.min
    // (default 20) to temperature.max (number or value spec, e.g. the target temperature; default 60)
    const gx = w - 18, gy = P(2.2), gH = h - P(2.2) - 14;
    s += `<rect x="${gx - 2}" y="${gy - 2}" width="12" height="${gH + 4}" rx="5" fill="url(#sp-brass)"/>`;
    s += `<rect x="${gx}" y="${gy}" width="8" height="${gH}" rx="4" fill="#e9f3ee" fill-opacity=".25"/>`;
    const fill = c.level !== undefined ? asSpec(c.level)
      : c.temperature !== undefined ? { min: 20, max: 60, ...asSpec(c.temperature) } : null;
    if (fill) {
      const paint = c.level !== undefined ? "fill: var(--pw-water)" : `fill: url(#${gid})`;
      s += `<rect x="${gx + 1}" y="${gy + 1}" width="6" height="0" rx="3" style="${paint}" ${ctx.bind("level", fill, { y: gy + 1, h: gH - 2 })}/>`;
    }
    s += `<path d="M${gx + 2} ${gy + 4} V${gy + gH - 4}" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>`;
    for (const f of gh > 8 ? [0.22, 0.78] : [0.5]) {
      const y = h * f;
      s += `<rect x="-2" y="${y - 6}" width="${w + 4}" height="12" fill="url(#sp-brass)" stroke="#4a3410"/>`;
      for (let x = 12; x < w - 6; x += 18) s += rivet(x, y, 2.4);
    }
    if (c.title) s += engraved(c.title, gw / 2, 0.5, gw - 1.4, "middle");
    // Readout window
    const mid = Math.max(gh * 0.45, c.title ? 3.6 : 2);
    if (c.main || c.sub) {
      s += `<rect x="${P(0.4)}" y="${P(mid - 1.5)}" width="${w - P(0.4) - 22}" height="${P(c.sub ? 2.6 : 2)}" rx="4" style="fill: var(--pw-panel)" fill-opacity=".9" stroke="url(#sp-brass)" stroke-width="2"/>`;
    }
    const cx = (gw - 1.1) / 2 + 0.2;
    if (c.main) s += ctx.text(asSpec(c.main), cx, mid, "mid", "middle");
    if (c.sub) s += ctx.text(asSpec(c.sub), cx, mid + 0.85, "small", "middle");
    if ((c.running !== undefined || c.warn !== undefined) && mid >= 5) s += lamp(P(cx), P(2.6));
    return s;
  };

  // Paddle wheel in a brass housing
  const pump = () => {
    let paddles = "";
    for (let i = 0; i < 6; i++) paddles += `<path d="M0 0 L0 -11 Q5 -11 6 -6 Z" transform="rotate(${i * 60})" fill="url(#sp-brass)" stroke="#4a3410" stroke-width=".8"/>`;
    return `<circle r="17" style="fill: var(--pw-panel)" stroke="url(#sp-brass)" stroke-width="4"/>` +
      `<g class="spin"><circle r="12" style="fill: none; stroke: none"/>${paddles}</g>${rivet(0, 0, 3)}`;
  };

  const handwheel = (y) => {
    let spokes = "";
    for (let i = 0; i < 4; i++) spokes += `<path d="M0 ${y} l${8 * Math.cos((i * Math.PI) / 2)} ${8 * Math.sin((i * Math.PI) / 2)}" stroke="#4a3410" stroke-width="1.5"/>`;
    return `<path d="M0 -4 V${y}" stroke="url(#sp-brass)" stroke-width="3"/><circle cy="${y}" r="8" fill="none" stroke="#b3261e" stroke-width="3"/>${spokes}`;
  };

  const valve = () =>
    `<path d="M-12 -8 L12 8 L12 -8 L-12 8 Z" fill="url(#sp-brass)" stroke="#4a3410" stroke-width="1.2"/>${handwheel(-16)}`;
  const brass = (d) => `<path class="sp-port" d="${d}" fill="url(#sp-brass)" stroke="#4a3410" stroke-width="1.2"/>`;
  const valve3 = (c, ctx) => `<g class="${c.position ? "has-pos" : ""}">` + brass("M-12 -8 L0 0 L-12 8 Z") +
    PD.helpers.valvePort(c, ctx, "right", brass("M12 -8 L0 0 L12 8 Z")) +
    PD.helpers.valvePort(c, ctx, "top", brass("M-8 -12 L0 0 L8 -12 Z")) + `</g>${handwheel(16)}`;
  // The car becomes a steam locomotive: the core wallbox is kept (layout, cable), only the vehicle
  // is replaced. Same 100 x 34 box as the car; the cable meets the cab on the left. While
  // charging the wheels turn and steam rises from the chimney.
  const wheel = (cx, r) => {
    let spokes = "";
    for (let i = 0; i < 4; i++) spokes += `<path d="M${cx} 28 l${(r * Math.cos((i * Math.PI) / 4)).toFixed(1)} ${(r * Math.sin((i * Math.PI) / 4)).toFixed(1)} M${cx} 28 l${(-r * Math.cos((i * Math.PI) / 4)).toFixed(1)} ${(-r * Math.sin((i * Math.PI) / 4)).toFixed(1)}" stroke="#4a3410" stroke-width="1"/>`;
    return `<g class="spin"><circle cx="${cx}" cy="28" r="${r}" fill="url(#sp-brass)" stroke="#2b1a08" stroke-width="1.5"/>${spokes}</g>`;
  };
  const loco =
    `<rect x="2" y="1" width="28" height="4" rx="1.5" fill="#2b1a08"/>` +
    `<rect x="5" y="4" width="22" height="20" fill="url(#sp-copper)" stroke="#2b1a08" stroke-width="1.2"/>` +
    `<rect class="sp-cab" x="10" y="8" width="11" height="8" rx="1.5"/>` +
    `<rect x="26" y="9" width="62" height="15" rx="7" fill="url(#sp-copper)" stroke="#2b1a08" stroke-width="1.2"/>` +
    `<path d="M40 9 V24 M56 9 V24 M72 9 V24" stroke="url(#sp-brass)" stroke-width="2.5"/>` +
    `<path d="M50 9 A6 6 0 0 1 62 9 Z" fill="url(#sp-brass)" stroke="#2b1a08"/>` +
    `<path d="M78 9 V3 H76 V-1 H88 V3 H86 V9 Z" fill="#2b1a08"/>` +
    `<path d="M88 22 L98 32 H86 Z" fill="url(#sp-brass)" stroke="#2b1a08"/>` +
    `<rect x="2" y="23" width="90" height="3" fill="#2b1a08"/>` +
    wheel(14, 5) + wheel(38, 8) + wheel(60, 8) + wheel(80, 5) +
    `<path d="M38 31 H60" stroke="#8a6a35" stroke-width="2.5" stroke-linecap="round"/>` +
    `<circle class="sp-steam" cx="82" cy="-5" r="4"/><circle class="sp-steam sp-steam2" cx="82" cy="-5" r="4"/>`;
  const wallbox = (c, ctx) => PD.helpers.base("wallbox", { ...c, _vehicle: loco }, ctx);
  // Timeline bars get a polished-metal sheen across the whole bar
  const timeline = (c, ctx) => PD.helpers.base("timeline", c, ctx) +
    `<rect width="${P(c.size[0])}" height="${P(c.size[1])}" fill="url(#sp-sheen)" pointer-events="none"/>`;
  // Button: brass plate with a red mushroom push button that glows amber while running
  const button = (c, ctx) => {
    const [gw, gh] = c.size;
    const w = P(gw), h = P(gh), two = c.sub !== undefined;
    const r = Math.min(h / 2 - 7, 15), cx = 12 + r, cy = h / 2, tx = (cx + r + 8 + w - 8) / 2 / G;
    return `<rect class="sp-plate" width="${w}" height="${h}" rx="${h / 2}" style="fill: var(--pw-panel)" stroke="url(#sp-brass)" stroke-width="3"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="url(#sp-brass)" stroke="#4a3410"/>` +
      `<circle class="sp-knob" cx="${cx}" cy="${cy}" r="${r}"/>` +
      `<ellipse cx="${cx - r * 0.3}" cy="${cy - r * 0.4}" rx="${r * 0.4}" ry="${r * 0.22}" fill="#fff" fill-opacity=".45"/>` +
      `<text class="title" x="${P(tx)}" y="${P(two ? gh / 2 - 0.15 : gh / 2 + 0.3)}" text-anchor="middle">${esc(c.title)}</text>` +
      (two ? ctx.text(asSpec(c.sub), tx, gh / 2 + 0.85, "small", "middle") : "");
  };
  const junction = (c) => (c.dot === false ? "" : `<rect x="-7" y="-7" width="14" height="14" rx="3" fill="url(#sp-brass)" stroke="#4a3410"/>${rivet(0, 0, 2.4)}`);

  // Stone-lined shaft with brass rim, copper riser with paddle-wheel pump
  const well = (c, ctx) => {
    const [gw, gh] = c.size;
    const top = gh - 7, ret = gh - 5;
    // Same rules as the core well: submersible pump in the water (default) or surface pump above
    const sub = c.pump !== "surface";
    const pumpY = sub ? gh - 1.6 : 11.5;
    const n = (c.values || []).length;
    let s = c.title ? engraved(c.title, sub ? 0.7 : 0, sub ? gh + 0.3 : 0.4, sub ? 5.6 : gw) : "";
    const beside = !sub && pumpY + 1.5 < top;
    let y = sub ? gh - 2.5 * n + 0.3 : beside ? 11.2 : 3.2;
    const vx = sub ? 5.4 : beside ? 3.4 : 0;
    for (const row of c.values || []) {
      const r = asSpec(row);
      s += `<text class="label" x="${P(vx)}" y="${P(y)}">${esc(r.label || "")}</text>`;
      s += ctx.text(r, vx, y + 1.1, "value");
      y += 2.5;
    }
    const x0 = P(1), x1 = P(5), y0 = P(top), y1 = P(gh);
    s += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#0b0805" fill-opacity=".75"/>`;
    // Water with a wavy surface
    // Wider than the shaft and clipped, so the surface can slosh
    const wy = P(sub ? gh - 4 : gh - 3.5), cid = `spw-${ctx.uid}-${c.id}`;
    let wave = `M${x0 - 4} ${wy}`;
    for (let x = x0 - 4; x < x1 + 4; x += 12) wave += ` q3 -4 6 0 t6 0`;
    s += `<clipPath id="${cid}"><rect x="${x0 + 8}" y="${wy - 10}" width="${x1 - x0 - 16}" height="${y1 - wy + 6}"/></clipPath>`;
    s += `<g clip-path="url(#${cid})"><path class="pw-slosh" d="${wave} V${y1 - 4} H${x0 - 4} Z" style="fill: var(--pw-water); opacity: .55; animation-duration: 3.2s"/></g>`;
    // Brick walls left and right
    for (let yy = y0, k = 0; yy < y1 - 2; yy += 9, k++) {
      const o = k % 2 ? 4 : 0;
      for (const wx of [x0, x1 - 8]) s += `<rect x="${wx}" y="${yy + 0.5}" width="8" height="8" rx="1" fill="#7a5c3e" stroke="#2a1d12" stroke-width=".8"/>`;
      if (o) s += `<path d="M${x0} ${yy} H${x0 + 8} M${x1 - 8} ${yy} H${x1}" stroke="#2a1d12"/>`;
    }
    s += `<rect x="${x0 - 4}" y="${y0 - 5}" width="${x1 - x0 + 8}" height="7" rx="2" fill="url(#sp-brass)" stroke="#4a3410"/>`;
    s += rivet(x0, y0 - 1.5, 2) + rivet(x1, y0 - 1.5, 2);
    const attrs = ctx.cls(c.running);
    s += pipe({ points: [[P(2), P(gh - 1.5)], [P(2), P(8)], [P(gw), P(8)]], d: `M${P(2)} ${P(gh - 1.5)} V${P(8)} H${P(gw)}`, medium: c.medium || "brine", attrs });
    if (c.return !== false) {
      s += pipe({ points: [[P(gw), P(ret)], [P(4), P(ret)], [P(4), P(gh - 1.5)]], d: `M${P(gw)} ${P(ret)} H${P(4)} V${P(gh - 1.5)}`, medium: c.return_medium || "cold", attrs });
    }
    s += `<g transform="translate(${P(2)} ${P(pumpY)})">${pump()}</g>`;
    return s;
  };

  // Brass manometer: cream face, black scale, red needle, glass glint
  const gauge = (c, ctx) => {
    const [w, h] = c.size;
    const g = gaugeGeometry(c);
    const { cx, cy, r } = g;
    const pt = (a, rr) => `${(cx + rr * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(cy - rr * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
    let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#sp-brass)" stroke="#4a3410"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${r - 6}" fill="url(#sp-face)" stroke="#6b4f1d"/>`;
    // Coloured zones painted on the face inside the scale, like a real manometer's red zone
    if (c.bands) s += gaugeBands(c, cx, cy, r - 12, 5);
    const n = c.ticks ?? 4;
    for (let i = 0; i <= n * 2; i++) {
      const a = -120 + (240 * i) / (n * 2);
      s += `<path d="M${pt(a, r - 9)} L${pt(a, i % 2 ? r - 13 : r - 17)}" stroke="${INK}" stroke-width="${i % 2 ? 1 : 2}"/>`;
    }
    // Scale numbers only where the dial is big enough to keep them clear of the hub
    if (r >= 50) {
      const [x0, y0] = pt(-120, r - 26).split(" "), [x1, y1] = pt(120, r - 26).split(" ");
      s += `<text class="sp-dial" x="${x0}" y="${y0}" text-anchor="middle">${esc(g.min)}</text>`;
      s += `<text class="sp-dial" x="${x1}" y="${y1}" text-anchor="middle">${esc(g.max)}</text>`;
    }
    s += ctx.text(asSpec(c.value), w / 2, (cy + r * 0.55) / G, "small sp-dial-value", "middle");
    s += `<g ${ctx.bind("needle", gaugeSpec(c), g)}><path d="M${cx} ${cy - r + 12} L${cx + 2.5} ${cy} L${cx} ${cy + 9} L${cx - 2.5} ${cy} Z" fill="#b3261e"/></g>`;
    s += rivet(cx, cy, 4);
    s += `<path d="M${pt(-70, r - 10)} A${r - 10} ${r - 10} 0 0 1 ${pt(-10, r - 10)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`;
    if (c.label) s += `<text class="label" x="${P(w / 2)}" y="${P(h - 0.2)}" text-anchor="middle">${esc(c.label)}</text>`;
    return s;
  };

  // Copper tube: dark outline, coloured body, highlight; brass flanges at ends and bends
  function pipe({ points, d, medium, attrs }) {
    const custom = /^(#|rgb|hsl)/.test(medium);
    const cls = custom ? "" : ` m-${medium}`;
    const style = custom ? ` style="--m:${medium}"` : "";
    if (medium === "power") {
      return `<g class="pipe sp-wire${cls}"${style} ${attrs}><path d="${d}" fill="none" stroke="#1b0f07" stroke-width="6" stroke-linejoin="round"/>` +
        `<path d="${d}" fill="none" style="stroke: var(--m)" stroke-width="3.5" stroke-dasharray="5 2" stroke-linejoin="round"/>` +
        `<path class="pipe-flow" d="${d}"/></g>`;
    }
    let flanges = "";
    points.forEach(([x, y], i) => {
      const prev = points[i - 1] || points[i + 1];
      const vertical = prev && prev[0] === x && prev[1] !== y;
      const [fw, fh] = i === 0 || i === points.length - 1 ? (vertical ? [16, 5] : [5, 16]) : [14, 14];
      flanges += `<rect x="${x - fw / 2}" y="${y - fh / 2}" width="${fw}" height="${fh}" rx="2" fill="url(#sp-brass)" stroke="#3a2410" stroke-width=".8"/>`;
    });
    return `<g class="pipe sp-pipe${cls}"${style} ${attrs}>` +
      `<path d="${d}" fill="none" stroke="#1b0f07" stroke-width="11" stroke-linejoin="round" stroke-opacity=".85"/>` +
      `<path d="${d}" fill="none" style="stroke: var(--m)" stroke-width="8" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="#fff3d0" stroke-opacity=".35" stroke-width="2" stroke-linejoin="round" transform="translate(-1.5 -1.5)"/>` +
      `<path class="pipe-flow" d="${d}"/>${flanges}</g>`;
  }

  // Background: wood or parchment grain, double brass border with corner bolts
  function chrome(W, H) {
    const w = P(W), h = P(H);
    return `<rect width="${w}" height="${h}" style="fill: var(--pw-bg)"/>` +
      `<rect width="${w}" height="${h}" filter="url(#sp-grain)" style="opacity: var(--pw-grain)"/>` +
      `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="10" fill="none" stroke="url(#sp-brass)" stroke-width="5"/>` +
      `<rect x="13" y="13" width="${w - 26}" height="${h - 26}" rx="6" fill="none" style="stroke: var(--pw-frame)" stroke-opacity=".5"/>` +
      rivet(16, 16, 5) + rivet(w - 16, 16, 5) + rivet(16, h - 16, 5) + rivet(w - 16, h - 16, 5);
  }

  const defs = `
    <linearGradient id="sp-brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f6e2a6"/><stop offset=".35" stop-color="#c9a24f"/>
      <stop offset=".7" stop-color="#8a6a2c"/><stop offset="1" stop-color="#d9b76a"/>
    </linearGradient>
    <radialGradient id="sp-rivet" cx=".35" cy=".35" r=".7">
      <stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#c9a24f"/><stop offset="1" stop-color="#5a3f14"/>
    </radialGradient>
    <linearGradient id="sp-sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".28" stop-color="#fff" stop-opacity=".7"/>
      <stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".45"/>
    </linearGradient>
    <linearGradient id="sp-copper" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#5a2a12"/><stop offset=".25" stop-color="#b4582a"/>
      <stop offset=".42" stop-color="#e89464"/><stop offset=".6" stop-color="#b4582a"/><stop offset="1" stop-color="#4a220e"/>
    </linearGradient>
    <radialGradient id="sp-face" cx=".5" cy=".45" r=".6">
      <stop offset="0" stop-color="#fbf3dc"/><stop offset=".8" stop-color="#efe0b8"/><stop offset="1" stop-color="#c9b282"/>
    </radialGradient>
    <filter id="sp-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.12" numOctaves="3" seed="11"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.17  0 0 0 0 0.07  0 0 0 0.9 0"/>
    </filter>`;

  PD.registerTheme("steampunk", {
    extends: "industrial",
    label: "Steampunk",
    fonts: ["https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Special+Elite&display=swap"],
    vars: {
      font: '"Special Elite", "Courier New", monospace',
      "flow-dash": "3 45", "flow-offset": "-48", "flow-speed": "1.6s", "flow-width": "2.5px",
    },
    dark: {
      bg: "#1c130b", panel: "#2b1d11", frame: "#b08d57", divider: "#6b4f2a", "card-border": "1px solid #4a3418",
      text: "#f3e3c3", title: "#e8c27a", label: "#c9a77a", value: "#fff1d0", muted: "#bfa07a", hover: "#ffd27a",
      symbol: "#d1ab62", active: "#e8a23a", ok: "#ffbf4a", warn: "#ff5a2a", off: "#4a3826",
      "ok-glow": "drop-shadow(0 0 6px #ffbf4a)", "warn-glow": "drop-shadow(0 0 6px #ff5a2a)",
      hot: "#c8642c", warm: "#d0903c", cold: "#5f8f8a", brine: "#4f9a7a", water: "#6fa3b0",
      power: "#d4af37", gas: "#8a6fb0", air: "#a8a8a0", "fill-opacity": ".35", grain: ".55",
    },
    light: {
      bg: "#eadbb8", panel: "#f5ead0", frame: "#8a6a35", divider: "#b89a66", "card-border": "1px solid #b89a66",
      text: "#3b2a17", title: "#5a3d16", label: "#6e5230", value: "#24160a", muted: "#6e5636", hover: "#9a3412",
      symbol: "#7a5a28", active: "#b8640f", ok: "#e09a1a", warn: "#c2410c", off: "#d3c099",
      "ok-glow": "drop-shadow(0 0 4px #e09a1a)", "warn-glow": "drop-shadow(0 0 4px #c2410c)",
      hot: "#b4532a", warm: "#c0802c", cold: "#4f7f7a", brine: "#3f8a6a", water: "#4f8fa0",
      power: "#b8901c", gas: "#7a5fa0", air: "#8a8a80", "fill-opacity": ".3", grain: ".25",
    },
    css: `
.title { font-family: Cinzel, Georgia, serif; font-weight: 700; letter-spacing: 1.5px; }
.sp-engraved { fill: ${INK}; font-size: 12px; }
.big, .mid { font-family: "Special Elite", "Courier New", monospace; font-weight: 400; }
.value { font-weight: 400; }
.sp-dial { fill: ${INK}; font-size: 9px; }
.sp-dial-value { fill: ${INK}; font-size: 10px; }
.vport.act .sp-port { fill: #ffbf4a; filter: drop-shadow(0 0 4px #ffbf4a); }
.sp-lamp { fill: #3a2a1a; stroke: #2a1a08; stroke-width: 1; }
.on .sp-lamp { fill: #ffbf4a; filter: drop-shadow(0 0 5px #ffbf4a); }
.warn .sp-lamp { fill: #ff5a2a; filter: drop-shadow(0 0 5px #ff5a2a); }
.comp.on > .sp-plate { stroke: var(--pw-active); }
.comp.warn > .sp-plate { stroke: var(--pw-warn); }
.sp-pipe .pipe-flow { stroke: #fff6dc; stroke-linecap: round; }
.sp-wire .pipe-flow { stroke: #fff6dc; stroke-width: 2px; stroke-dasharray: 2 18; }
.frame { stroke-width: 3; }
.sp-knob { fill: #a3241a; stroke: #3a0d08; stroke-width: 1.5; }
.on .sp-knob { fill: #ffbf4a; filter: drop-shadow(0 0 6px #ffbf4a); }
.click:hover .sp-knob { fill: #c8382a; } .on.click:hover .sp-knob { fill: #ffd27a; }
.click:active .sp-knob { fill: #6e140e; } .t-button.click:active { filter: none; }
.sp-cab { fill: #3a2a1a; } .ev-on .sp-cab { fill: #ffbf4a; }
.sp-steam { fill: var(--pw-air); opacity: 0; transform-box: fill-box; transform-origin: center; }
.on .ev .spin { animation-duration: 2.4s; }
.on .sp-steam { animation: sp-steam 2.4s ease-out infinite; } .on .sp-steam2 { animation-delay: 1.2s; }
@keyframes sp-steam { from { opacity: .9; transform: translate(0, 0) scale(.7); } to { opacity: 0; transform: translate(10px, -16px) scale(2); } }
@media (prefers-reduced-motion: reduce) { .sp-steam { animation: none !important; } }`,
    temperature: [[20, "#4f7f8a"], [40, "#d0903c"], [60, "#c0442a"]],
    symbols: { box, heat_pump: heatPump, tank, well, pump, valve, valve3, junction, gauge, wallbox, timeline, button },
    chrome,
    pipe,
    defs,
  });
})();
