# Pipeworks: guide for AI agents

You are writing a YAML config for `custom:pipeworks-card`, a Home Assistant card that draws a
plant schematic (heat pump, tanks, well, pumps, valves, PV, battery, grid, wallbox, zones) from
components on a grid, connected by pipes and bound to entities. You never write SVG, HTML or
JavaScript; you only place and bind.

## Config skeleton

```yaml
type: custom:pipeworks-card
title: HEATING          # optional, drawn top left
size: [55, 33]          # canvas in grid units
max_height: calc(100vh - 120px)   # optional: shrink to fit the screen height
sticky_header: 2.4       # optional: keep the top band (title, legend) visible while scrolling a tall card
theme: industrial       # optional: industrial, neon, steampunk, starship, blueprint, kraftwerk, terminal, candy
components:             # everything that is drawn, each with id, type, at
  - { id: buffer, type: tank, at: [27, 9], title: BUFFER, main: sensor.buffer_temperature }
pipes:                  # connections between component ports
  - { from: hp.flow, to: buffer.left:4, medium: hot, flow: binary_sensor.compressor }
```

## Workflow

1. Ask the user for a short description of the installation (what produces heat or power, which
   storage, which circuits). If you can reach their Home Assistant (MCP server, or the REST API
   `GET /api/states` with a long-lived access token the user creates under Profile > Security),
   read the entities yourself and never print the token. Otherwise ask for the entity list; the
   quickest export is Developer tools > Template with
   `{% for s in states %}{{ s.entity_id }},{{ s.state }},{{ s.attributes.unit_of_measurement }},{{ s.name }},{{ area_name(s.entity_id) }}
   {% endfor %}`. Only use entity ids that appear in that list. Entity ids are often named after
   the device, not its job (a washing machine may sit behind `switch.fritz_dect_200_5`), so match
   by friendly name and area as well as by id.
2. Sketch the flow left to right: source, generator, storage, distribution, consumers. Supply
   lines on top, return lines below.
3. Place components on the grid, then add pipes, then values next to pipes.
4. Check the result against the checklist at the end. The card validates the config and shows
   an error naming the component or pipe; fix exactly that and try again. If you can run
   commands in a copy of the repository, `tools/validate.py config.yaml --entities export.csv`
   runs the same validation, the layout check and an entity check in one go (needs Chrome).

## Canvas and coordinates

- One grid unit is 20 SVG pixels. `size: [w, h]` sets the canvas, default `[55, 33]`
  (about 1100 x 660 px, good for a full-width panel view). Use `[40, 24]` for a half-width card.
- `at: [x, y]` is the **top-left corner** for boxes and symbols, but the **centre** for inline
  symbols (`pump`, `valve`, `valve3`, `junction`), so they sit exactly on a pipe.
- Values (`type: value`) are placed by their text baseline at the left.
- Decimals are allowed (`at: [9.5, 13.3]`).
- Keep a 1-unit margin to the canvas edge and at least 2 units between components that have
  pipes between them.

## Components

Every component has `id` (letters, digits, `_`, `-`), `type` and `at`. Optional on all: `size`,
`running` (condition, lights the LED and animates the symbol), `warn` (condition, amber LED and
frame), `tap_action` (a Home Assistant action run on a click anywhere on the component, same
format as in any dashboard card, `confirmation` included; `{action: more-info, entity: x}` opens
an entity) and `active_tap_action` (used instead while `running` is true, for start/stop pairs).
Without `tap_action`, clicking a value opens its entity. Boxes and symbols also take `title`; inline symbols
(`pump`, `valve`, `valve3`, `fan`, `junction`) have no title or values, so put a `value` or `text`
component next to them when they need a label.

| type | default size | named ports | notes |
|---|---|---|---|
| `box` | 9 x 7 | – | generic panel: zone, floor, room group, consumer. `values`, `main`, `sub` |
| `heat_pump` | 12 x 15 | `source_in` = left:4, `source_out` = left:-2, `flow` = right:4, `return` = right:-2 | compressor wheel spins while `running`. `main` (big value, for heat output), `sub`, `values` |
| `tank` | 6 x 13 | `in` = left:3, `out` = left:-2, `flow` = right:3, `return` = right:-2 | `temperature` colours the fill (or `temperature_top` / `temperature_bottom`), `level` fills by percent, `main`, `sub` centred. `min` and `max` inside `level` or `temperature` (numbers or value specs) set the range of the fill, for example `temperature: {entity: sensor.dhw, max: number.dhw_target}`; themes with a sight glass (steampunk) fill it like a thermometer, default 20 to 60. Convention: producer on the left (`in` hot from the generator, `out` back to it), consumers on the right; a coil or a second producer can use any side with an offset, e.g. `left:-4` |
| `well` | 7 x 22 | `supply` = right:8 (from the top), `return` = right:-5 (from the bottom) | the well already contains its pump, do not add another; `pump: submersible` (default, in the water, values right of the shaft) or `pump: surface` (suction pump on the riser above the shaft); `values` listed above the shaft, internal pipes and pump animate with `running`; `medium` for the riser, `return: false` for a supply-only well |
| `pump` | inline, about 1.6 units across | left, right, top, bottom | impeller spins with `running` |
| `valve` | inline | left, right, top, bottom | two-way, also as a mixing valve with a pipe on `bottom` |
| `valve3` | inline | left, right, top, bottom | three-way diverter: inlet left, outlets right and top (bottom also works); `position: {top: condition, right: condition}` lights the outlet in use and dims the other |
| `fan` | inline | left, right, top, bottom | ventilation fan, spins with `running`; use `medium: air` ducts |
| `junction` | inline | left, right, top, bottom | branch point, `dot: false` hides the dot |
| `pv` | 6 x 6 | sides | panels; sun lights with `running` |
| `grid` | 5 x 6 | sides | utility grid pylon |
| `house` | 6 x 6 | sides | household load |
| `battery` | 4 x 6 | sides | `level` (state of charge in %) fills the cell and is printed inside; `charging` (condition) shows a bolt |
| `heat_pump_unit` | 5 x 6 | sides | heat pump as a consumer symbol for energy diagrams (fan spins and heat waves glow with `running`); the big `heat_pump` box is for hydraulic diagrams |
| `wallbox` | 4 x 6 | sides | EV charger; `connected` (condition) draws the car next to it, give the wallbox `size: [9, 6]` then |
| `gauge` | 4 x 4.8 | – | round dial with needle: `value` (value spec), `min`, `max`, `label`, `ticks`, `bands` (coloured scale, `[[0, green], [3000, yellow], [6000, red]]`: each band runs up to the next one's start; `green`, `yellow`, `red` follow the theme, anything else is a CSS colour) |
| `sun` | 12 x 5 | – | day arc with the sun at its current position, sunrise, sunset and elevation from `sun.sun` (or `entity`) |
| `ranking` | 12 x 5.5 | – | the top `count` (default 3) of `entities` (or `match`) by current value, above `min`; `names: {entity: label}`, value keys such as `unit`, `decimals`, `scale` apply to all rows. For "biggest consumers right now" list the individual plugs, not totals |
| `chart` | 20 x 7 | – | `series` over `range: [hours before, hours after]` now: each `{entity, attribute?, x?, y?, scale?, style: bars or line, color?, dashed?, label?}`; with `attribute` the points come from a list attribute (prices, forecasts; `x`/`y` name the fields), without it from the entity's history. `unit`, `decimals` label the y axis. Hovering shows the values of all series at that time, a tap opens the first series' entity |
| `value` | – | – | `label` plus `value` (value spec) in one line; `style`: label, value, big, mid, small, title; `stacked: true` puts the value under the label |
| `text` | – | – | static `text`, `style`, `align`: start, middle, end |
| `button` | 8 x 2.6 | – | `title` plus an optional `sub` line (value spec); needs `title` and `tap_action`. With `running` it lights up while active and `active_tap_action` undoes it. Quote YAML strings that end in `?` or contain `: ` |
| `divider` | 10 x 0 | – | horizontal line of `size[0]` units |
| `timeline` | 40 x 0.9 | – | operating-mode bar over the last `hours` (default 24); `label` draws a row name left of the bar, `axis: false` hides the time axis (stack rows, axis only on the last); a line marks midnight, `midnight: false` hides it |

`pv`, `grid`, `house`, `battery` and `wallbox` share one layout (about 6 units high with title and main): `title` above the symbol, `main`
(a value spec) below it, `sub` (a second, small value spec) under that. Use these instead of a
`box` for sources and loads in energy diagrams.

Boxes, heat pumps and wells take `values:`, a list of value specs with a `label`; add
`small: true` for minor rows. `main` uses a large font (about 0.9 units per character), so keep it
to a short number such as "6,1 kW"; status words belong in `values` or `sub`. Rows are 1.25 units apart, so a box needs roughly
`3 + 1.25 * rows` units of height (plus 3.3 with a `main` value). Never leave a box empty: if
there is nothing to show, use a `text` label instead, or a small box with one status row.

## Ports and pipes

A port is written `component.port`:

- a named port from the table: `wp.flow`
- a side, centred: `buffer.left`
- a side with an offset in units from the top (left/right) or from the left (top/bottom):
  `buffer.left:4`; negative counts from the far end: `buffer.left:-2`
- a free point `[x, y]`, for manifolds, busbars and open ends (a pipe may start or end there).

`value`, `text`, `gauge` and `divider` have no ports.

For symbols (`pv`, `grid`, `house`, `battery`, `wallbox`), `left` and `right` sit at the middle of
the symbol, not of the whole box.

```yaml
pipes:
  - from: wp.flow
    to: buffer.left:4
    medium: hot          # hot, warm, cold, brine, water, power, gas, air, or a colour like "#4caf50"
    flow: binary_sensor.compressor   # condition: animate while true
    reverse: { entity: sensor.grid_power, below: 0 }   # optional: animate backwards
```

`reverse` only changes the direction; the pipe animates only while `flow` is true. Any value
spec or condition may be a bare entity id (`sub: sensor.x`) or a mapping.

Routing without `via`: a straight line when the ends share x or y, an L when one end leaves
horizontally and the other enters vertically, otherwise a Z with the bend in the middle. `bend: x`
(or y) moves the middle segment of a Z; `route: h` or `v` forces the first leg. For anything
else give `via: [[x, y], ...]`, the corner points in order; every segment must be horizontal or
vertical (the card draws straight lines between the points as given). Pipes do not avoid
components, so route around them with `via`.

`medium: power` draws a thin wire with a dotted flow, use it for electricity.

Power that can run both ways (grid import and export, battery charge and discharge) needs a flow
in both directions and a reverse:

```yaml
- from: grid.right
  to: bus.left
  medium: power
  flow: { any: [{ entity: sensor.grid_power, above: 50 }, { entity: sensor.grid_power, below: -50 }] }
  reverse: { entity: sensor.grid_power, below: 0 }    # export runs from the bus to the grid
```

Avoid crossing pipes: give supply lines the upper port rows and returns the lower ones, and route
a pipe that would cross another one around it with `via`.

Manifold pattern: a `junction` at the split point, one pipe into it, then one pipe per branch
from `junction.top` / `.bottom` to free points and from there to each consumer.

## Value specs

Wherever a value is shown (`main`, `sub`, `values[]`, `value`, `level`, `temperature`), give an
entity id or a mapping:

| key | meaning |
|---|---|
| `entity` | entity id; shows the state with its unit |
| `attribute` | read this attribute instead of the state (no unit is added, give `unit`) |
| `unit` | unit text, replaces the entity's own unit; `""` for none. Required when `scale` changes the unit |
| `decimals` | 0 to 6. Default: 0 for integers and values of 100 or more, else 1 |
| `scale` | multiply, for example `0.001` for W to kW |
| `abs` | show the absolute value (grid or battery power with a sign) |
| `map` | `{raw_state: text}` for enum states, for example `{heating: Heating, "off": "Off"}` (quote `on`, `off`, `yes`, `no`, `true`, `false` on both sides, keys and texts: unquoted `Off` is read as the boolean false and shown as "false") |
| `minus` | subtract another entity, for spreads: supply minus return |
| `prefix`, `suffix` | text around the number, for example `prefix: "Δ "` |
| `signed` | show a plus sign on positive numbers, for deltas |
| `duration` | a condition; shows how long it has been true ("35 min", "1,2 h"), from history; `else` while false. For "running for" on a power plug: `duration: { entity: sensor.washer_power, above: 10 }` |
| `when` + `else` | show the value only while the condition holds, else the `else` text (default "–") |
| `text` | fixed text (combine with `when`/`else` for a status word) |
| `format` | `time`, `date` or `datetime` for timestamp states and attributes, in the user's locale; times use the 24-hour clock unless the card sets `time_format: 12h` |
| `trend` | instead of the value, show the rate of change over a window such as `15m` or `1h`, as "▲ +1,2 K/h". `threshold` sets the arrow dead band (default 0.5) |
| `change` | value minus its value at `today` (midnight) or a window like `24h`; for counters such as compressor starts. A `total_increasing` sensor that drops (a weekly sum, a new meter) counts as reset, so `change: today` on a weekly sum gives today's share |
| `stat` | `min`, `max` or `avg` of the entity's history over `window` (default `today`, since midnight, or a window like `24h`); `avg` is weighted by time. For the outdoor low and high of the day: `parts: [{ entity: sensor.outdoor, stat: min }, { entity: sensor.outdoor, stat: max }]` |
| `match` | glob over entity ids, for example `sensor.valve_og_*`, aggregated with `agg` |
| `entities` | explicit list, aggregated with `agg` |
| `agg` | `avg` (default), `min`, `max`, `sum`, `count`. With `count`, `above`/`below` filter numbers and `state: "on"` counts states (open windows); `of_total: true` shows "3 / 7" |
| `parts` | several values in one row, each a value spec of its own, joined by `separator` (default `" / "`). For the average valve opening over all circuits and over the open ones: `parts: [{ match: "sensor.valve_og_*" }, { match: "sensor.valve_og_*", above: 0 }]` shows "3 % / 12 %" |
| `tooltip` | text shown when the pointer rests on a row of a box or heat pump, for example what the two numbers of a `parts` row mean |

`trend` works on an entity state or on an aggregate of states (`match`/`entities`, for example the
average room temperature of a floor), not with `attribute` or `minus`; `change` and `stat` only on a
single entity. Unavailable values show as "–", unless `map` names them.

Raw states are rarely what a person wants to read. Binary sensors show "on"/"off": map them, for
example `map: { "on": Burning, "off": "Off" }`. `map` is checked first, so it can also say why a
device is away: `map: { unavailable: Winter break }`.

## Conditions

Used by `running`, `warn`, `flow`, `reverse`, `when` and timeline states.

- an entity id: true when the state is on, open, heating, charging, running or a number above 0
- `{entity: id, above: 100}` / `below` / `state: [heating, dhw]` / `attribute: hvac_action`
- `{match: "sensor.valve_*", above: 0}`: true if any matches; `agg: all` for all
- `{component: og}`: the `running` condition of another component (for branch pipes); it must
  not lead back to the component itself
- `{all: [...]}`, `{any: [...]}`, `{not: ...}`, `true`, `false`

## Timeline

```yaml
- id: mode
  type: timeline
  at: [1.2, 3]
  size: [52.6, 0.9]
  hours: 24
  legend: [12, 1.6]     # where to draw the legend, or true for above the bar, or false
  off_label: Off
  states:               # first match wins; no match is drawn as "off"
    - { label: Hot water, color: hot, when: { all: [binary_sensor.compressor, binary_sensor.dhw_charging] } }
    - { label: Heating, color: warm, when: binary_sensor.compressor }
```

Timeline conditions see entity states only, no attributes. Short unavailable gaps keep the last
known state.

## Themes, light and dark mode

`theme: industrial` (default) is a control-room look with a dark and a light palette.
`theme: neon` uses the same drawings with glowing neon colours. `theme: steampunk` has its own
drawings (brass, copper, rivets, manometers), `theme: starship` a starship-console look with an
elbowed frame around the diagram, `theme: blueprint` a technical drawing on blueprint paper with a
title block, `theme: kraftwerk` a 1970s power-plant control room (mosaic wall, red lamp = running,
green = off, tanks fill up towards their target temperature), `theme: terminal` a text terminal
(green phosphor in dark mode, Solarized Light in light mode, the title as a prompt) and
`theme: candy` pastel sweets; these six are loaded by the card on first use. In starship the card title sits in
the top frame bar, so keep it short (one or two words). In blueprint it sits in the title block
in the bottom margin.
`mode: auto` (default) follows Home Assistant's dark mode, `mode: light` or `mode: dark` forces one.
`buttons: [theme, mode, fullscreen]` shows small buttons, any of them in the order listed: `theme`
cycles through the built-in themes, `mode` switches between light and dark, both without changing
the saved config; `fullscreen` lays the diagram over the whole screen, where pinch zoom uses all of
it (useful on phones). `buttons_position` puts them `top_left` (default), `top_right`, `bottom_left`
or `bottom_right`; pick a corner without values. `theme_switcher: true` is short for
`buttons: [theme, mode]`.

Colours and sizes are CSS variables and can be changed per card. Flat keys apply to both modes,
`light:` and `dark:` hold per-mode values:

```yaml
theme_vars:
  pipe-width: 5px
  dark: { bg: "#101418" }
  light: { bg: "#ffffff", hot: "#c62828" }
```

Names: bg, panel, frame, divider, text, title, label, value, muted, symbol, active, ok, warn, off,
hot, warm, cold, brine, water, power, gas, air, font, pipe-width, pipe-opacity, flow-width,
flow-speed, wire-width, fill-opacity. Full themes and extra symbols are JavaScript resources
using `window.Pipeworks.registerTheme` and `registerComponent`, not YAML; that JavaScript API is
experimental and may change in any release, the YAML format is what stays stable. A theme with
`extends: industrial` only lists what it changes.

## Layout recipe (heat pump with buffer and floors, 55 x 33)

- header row y 1.6: title at x 1.2, header values from x 25 on; `divider` at y 2.3
- optional timeline at y 3, legend in the header row
- source at x 1 to 8, heat pump at x 14, width 12; storage at x 27 to 39
- distribution pump and manifold at x 42 to 45, zone boxes from x 46.5, 8.5 wide, 6.5 high,
  7.5 apart
- supply pipes on the upper port row (offset 4), returns on the lower (offset -2)
- footer divider at y 29.6, footer values at y 31.2

## Complete example

```yaml
type: custom:pipeworks-card
title: HEATING
size: [40, 22]
components:
  - { id: outdoor, type: value, at: [24, 1.6], label: Outdoor, value: sensor.outdoor_temperature }
  - id: hp
    type: heat_pump
    at: [1, 4]
    title: HEAT PUMP
    running: binary_sensor.compressor
    main: { label: Heat, entity: sensor.hp_heat_power, scale: 0.001, unit: kW, decimals: 1 }
    values:
      - { label: Power, entity: sensor.hp_electric_power, decimals: 0 }
      - { label: COP, entity: sensor.hp_cop }
  - { id: flow_t, type: value, at: [13.5, 7.4], label: Flow, value: sensor.hp_flow_temperature }
  - { id: ret_t, type: value, at: [13.5, 16.4], label: Return, value: sensor.hp_return_temperature }
  - id: buffer
    type: tank
    at: [20, 5]
    size: [6, 14]
    title: BUFFER
    temperature: sensor.buffer_temperature
    main: sensor.buffer_temperature
    sub: { entity: sensor.buffer_temperature, trend: 15m }
  - { id: hc_pump, type: pump, at: [29.5, 8], running: switch.heating_pump }
  - id: house
    type: box
    at: [32, 5]
    size: [7.5, 6]
    title: FLOORS
    running: switch.heating_pump
    values:
      - { label: Living, entity: sensor.living_room_temperature }
      - { label: Valves, match: "sensor.valve_*", decimals: 0 }
pipes:
  - { from: hp.flow, to: buffer.in, medium: hot, flow: binary_sensor.compressor }
  - { from: buffer.out, to: hp.return, medium: cold, flow: binary_sensor.compressor }
  - { from: buffer.flow, to: hc_pump.left, medium: warm, flow: switch.heating_pump }
  - { from: hc_pump.right, to: house.left:3, medium: warm, flow: switch.heating_pump }
  - { from: house.left:5, to: buffer.return, medium: cold, flow: switch.heating_pump }
```

Here `hp.flow` (right:4) is at y 8 and `buffer.in` (left:3) is at y 8 too, so the pipe is
straight; `hp.return` (right:-2) and `buffer.out` (left:-2) are both at y 17. Line ports up like
this wherever you can.

## Design rules: compute positions, do not eyeball them

Decide a few numbers first (columns, gaps) and derive every coordinate from them.

- **Canvas.** Size it to the content: four items on 55 x 33 look lost, use `[40, 24]` or smaller.
- **Flow.** Left to right, supply on top, returns below, consumers stacked in a column at the right.
- **Columns.** Pick the x positions of the columns (source, generator, storage, distribution,
  consumers) and reuse them. Everything in a column shares its left edge and its width.
- **Rows and gaps.** Use one gap everywhere: 1 unit between stacked boxes, 2 units between
  columns connected by pipes, 1 unit margin to the canvas edge. Stacked siblings (floors,
  consumers, panels in a side column) get the same size and `y = top + i * (height + gap)`.
- **Centre between neighbours.** Something that sits between two components (a hot water tank
  between heat pump and buffer) goes to `x = (right edge of A + left edge of B) / 2 - width / 2`.
  An inline symbol under it (the diverter valve) takes the same centre x.
- **Pipes straight.** Give connected ports the same y (or x). Choose the offsets so they match:
  a buffer at y 9.6 connects to a heat pump `flow` at y 14 with `left:4.4`.
- **Values beside what they describe**: flow and return temperatures beside their pipes, a
  pump's speed beside the pump, battery power as the battery's `main`. Label baseline 0.7 units
  above a horizontal pipe, or `stacked: true` when the text is wider than the gap.
- **Header and footer rows.** Plant-wide values in one header row (y 1.6), totals in one footer
  row; spread their x positions evenly over the width.
- **Adding to a finished diagram.** Before placing a new component, list the edges already in
  use: tops and bottoms of the boxes in its row, left edges and widths in its column. Snap the
  newcomer to them (same top as its neighbours, same width as the column) and, if it does not
  fit, move or resize the neighbours so the row stays aligned. Free space alone is no reason to
  put it somewhere; it belongs where it fits in the layout and in the plant's logic.
- **Same kind, same look.** Sources and loads in an energy diagram are all symbols (`pv`, `grid`,
  `house`, `battery`, `wallbox`, `heat_pump_unit`), not a mix of symbols and boxes.
- **Check with `debug: true`.** The card then draws the grid with coordinates, marks overlapping
  components and text that runs out of its box, and lists each problem under the diagram, for
  example `text "Kreise offen" in og runs 0.4 units outside the box (widen to 9.7 or shorten it)`.
  Ask the user to paste that list back, fix exactly those lines, and remove `debug` at the end.

## Common mistakes

- A key written twice in one component. YAML keeps only the last one without a warning, so a
  second `ports:` line silently drops the first. Put all overrides into one `ports: {...}`.
- Ports drift when a size changes: ports counted from the far end (`right:-2`) move with the
  size. Recompute them after any size change.
- One long manifold pipe animates in one direction only. A supply line drawn from top to bottom
  shows the flow running down even into the upper floor. Start the manifold at the junction where
  the supply arrives and draw one pipe up and one pipe down from there.
- Returns that miss the collector. A branch whose return enters below the end of the collector
  line hangs in the air. Every consumer needs its own return branch, and the collector must
  reach from the highest to the lowest branch. Check the y of each branch against the collector.
- Text longer than the space. German "VL 25,2 °C" fits where English "Flow 25.2 °C" runs into
  the heat pump. Estimate about 0.4 units per character for values and labels and 0.9 for `main`;
  when it does not fit, use `stacked: true` or a shorter label. Recheck after translating.
- Components touching or overlapping. List every component's box (`at` to `at + size`) and check
  pairs that share rows or columns.
- Globs that catch too much or too little. `binary_sensor.*fenster_og_*` also matches the
  `_battery` sensors, and some windows on the same floor are named differently. When names are
  irregular, use an explicit `entities:` list taken from the friendly names and areas.
- A sensor attached to the wrong device. A pump speed called "primary circuit pump" belongs to the
  heat pump's internal pump, not to the well pump outside. If it is unclear which device a sensor
  measures, ask the user instead of guessing.
- Running thresholds below the idle draw. A washing machine idles at 4 W, so `above: 5` shows it
  as running all day. Look at the current state in the export and put the threshold well above
  the idle value.
- Raw states on screen ("off", "unavailable", "false") and seasonal devices that only show "–":
  map them, see `map` under Value specs.
- Brand names in titles. Name a component after its role (WALLBOX, BATTERY), not the product.
- Too tall for the screen. A full-width card higher than the viewport needs scrolling; set
  `max_height: calc(100vh - 120px)` so it scales down instead.

Before answering, walk through each operating mode once (for a heat pump: heating, hot water,
off) and check which pipes animate in each. Hot water flowing into the buffer while the diverter
points at the tank is the kind of error that only shows up this way.

## Checklist before answering

- every id unique, every entity id taken from the user's list
- inline symbols placed by centre, everything else by top-left corner
- each pipe end names an existing component and port; `via` points form only horizontal and
  vertical segments
- `unit` given whenever `scale` or `attribute` is used
- labels short: box rows have about `width - 6` characters for the label
- nothing overlaps: check boxes against each other and values against pipes; compute each
  port's absolute position (component `at` plus offset) and make connected ports line up
- no empty boxes, no raw "on"/"off", bidirectional power flows animate both ways
- every consumer has a supply and a return branch, manifolds split at the junction
- text fits after translation; ports rechecked after size changes

If you have the repository, `examples/` holds larger real configs: a ground-water heat pump with
three floors, PV with battery, water and laundry room, and the same heat pump in steampunk with
gauges.
