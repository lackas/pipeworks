# Pipeworks

A plant schematic kit for Home Assistant, built to be driven by an AI agent.

Pipeworks draws heat pumps, tanks, wells, pumps, valves, fans, PV, batteries, the grid and zones
on a grid, connects them with animated pipes, ducts and wires, and binds every value and every
flow to your entities. It ships the drawings and themes (industrial, neon, steampunk, starship; each
with a light and a dark palette), so a diagram never needs hand-drawn SVG.

**You are not expected to write the YAML yourself.** Give an AI agent (Claude, ChatGPT, Codex,
Gemini) three things and let it write the card:

1. [docs/AI-GUIDE.md](docs/AI-GUIDE.md), the complete reference written for agents,
2. a few sentences about your installation ("air-to-water heat pump, 300 l hot water tank, two
   heating circuits, gas boiler as backup"),
3. your entity list (the guide says how to export it).

The card checks the config when it loads and reports errors with the exact component or pipe,
so the agent can fix its own mistakes when you paste the message back. Any plant that can be
drawn from the components can be built this way; there is no fixed layout to fit into, and no
feature request needed for "one more pump".

The guide is tested by giving it to fresh agents with nothing else and rendering what they write.

## One plant, many looks

A real ground-water heat pump with well, hot water tank, buffer and three floors of underfloor
heating, live data ([config](examples/heat-pump-well.yaml)). Only the
`theme` line differs; steampunk adds a row of `gauge` components
([config](examples/steampunk-heat-pump.yaml)).

![Industrial dark](docs/gallery/own-industrial-dark.png)
![Industrial light](docs/gallery/own-industrial-light.png)
![Neon](docs/gallery/own-neon.png)
![Steampunk dark](docs/gallery/own-steampunk.png)
![Steampunk light](docs/gallery/own-steampunk-light.png)
![Starship](docs/gallery/own-starship.png)
![Starship light](docs/gallery/own-starship-light.png)

Not only heating: water and laundry room with a well pump, softener, room climate against
outdoor air and an exhaust fan ([config](examples/water-laundry.yaml)), and an energy flow with PV,
battery, grid and a wallbox that draws the car once it is plugged in
([config](examples/pv-battery-wallbox.yaml)):

![Water and laundry room](docs/gallery/own-water-laundry.png)
![Energy flow](docs/gallery/own-energy.png)

## Gallery: written by agents

Each diagram below was written by an AI agent that got only [the guide](docs/AI-GUIDE.md), a
few sentences about a fictional plant and an entity list ([scenarios](tests/agent/)). The
configs are kept as the agents wrote them, with two edits: one quoting fix in a `map` that the
guide now warns about, and a neutral wallbox name instead of a brand. The theme is a single line, so the same config is shown in several.

**Air-to-water heat pump with gas boiler backup, solar thermal and two heating circuits**
(Claude Sonnet), industrial dark and light, and steampunk:

![Air-to-water heat pump, industrial dark](docs/gallery/air-heat-pump-industrial-dark.png)
![Air-to-water heat pump, industrial light](docs/gallery/air-heat-pump-industrial-light.png)
![Air-to-water heat pump, steampunk](docs/gallery/air-heat-pump-steampunk.png)

**PV, home battery, grid, wallbox, heat pump and pool pump** (Claude Haiku), neon:

![PV energy flow, neon](docs/gallery/pv-energy-neon.png)

## Install

Copy `pipeworks-card.js` and the `themes/` folder to `/config/www/pipeworks/` and add
`/local/pipeworks/pipeworks-card.js` as a dashboard resource (JavaScript module). Themes with
their own drawings load on first use. HACS support will follow.

## Minimal example

```yaml
type: custom:pipeworks-card
title: HEATING
size: [24, 12]
components:
  - { id: buffer, type: tank, at: [2, 2], size: [5, 9], title: BUFFER,
      temperature: sensor.buffer_temperature, main: sensor.buffer_temperature }
  - { id: pump, type: pump, at: [11, 5], running: switch.circulation_pump }
  - { id: zone, type: box, at: [15, 2], size: [8, 5], title: GROUND FLOOR,
      values: [{ label: Room, entity: sensor.living_room_temperature }] }
pipes:
  - { from: buffer.right:3, to: pump.left, medium: warm, flow: switch.circulation_pump }
  - { from: pump.right, to: zone.left:3, medium: warm, flow: switch.circulation_pump }
```

Full reference: [docs/AI-GUIDE.md](docs/AI-GUIDE.md). Real configs: [examples/](examples/).

On touch devices the diagram zooms with two fingers, pans with one while zoomed and resets on
double tap. Clicking a value opens its entity.

## Themes and own symbols

Change colours per card with `theme_vars`, or load an extra JavaScript resource that calls
`window.Pipeworks.registerTheme(name, { vars, dark, light, css, temperature, symbols })` or
`window.Pipeworks.registerComponent(type, { size, ports, draw })`. Free SVG in YAML is not
supported on purpose: configs pasted from elsewhere stay data, not code.

## Development

`tools/render.py <config> <out.png>` renders a config with live data from your Home Assistant in
headless Chrome (`--states file.csv` for fictional data, `--lang en` for the number format);
`tools/render_gallery.sh` renders all images in `docs/gallery`.

## License

MIT, see LICENSE.
