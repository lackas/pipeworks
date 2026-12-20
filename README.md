# Pipeworks

Diagrams of your own heating, energy and water plant for Home Assistant, drawn to match exactly
what is installed in your house.

Pipeworks is a kit, not a finished card. It brings the parts (heat pumps, tanks, wells, pumps,
valves, PV, batteries, the grid, wallboxes, animated pipes and wires) and an AI agent assembles
them into a diagram of your plant, with your devices, your rooms and your entities. A second heat
source, a pool or a fireplace needs no new version of the card; the agent adds it.

Give the agent [docs/AI-GUIDE.md](docs/AI-GUIDE.md), a few sentences about your installation and
your entity list. An agent that can reach your Home Assistant (through the MCP server
integration, or the REST API with a long-lived access token) reads the entities itself. The card
checks the config and names the faulty component or pipe, so the agent fixes its own mistakes.

The pictures below show one house and one agent test, as examples of what the kit can draw.

Pipes flow, pumps and wheels turn and well water moves while the plant runs:

<img src="docs/gallery/animation.gif" width="400" alt="Well pump and heat pump running">

## Themes

One config, only the `theme` line differs. Each theme has a light and a dark mode that follows
Home Assistant or is set with `mode`. Shown with live data from a ground-water heat pump
([config](examples/heat-pump-well.yaml)).

### Industrial

<p><img src="docs/gallery/own-industrial-dark.png" width="49%" alt="Industrial, dark"> <img src="docs/gallery/own-industrial-light.png" width="49%" alt="Industrial, light"></p>

### Neon

<p><img src="docs/gallery/own-neon.png" width="49%" alt="Neon, dark"> <img src="docs/gallery/own-neon-light.png" width="49%" alt="Neon, light"></p>

### Steampunk

With a row of gauges ([config](examples/steampunk-heat-pump.yaml)).

<p><img src="docs/gallery/own-steampunk.png" width="49%" alt="Steampunk, dark"> <img src="docs/gallery/own-steampunk-light.png" width="49%" alt="Steampunk, light"></p>

### Starship

<p><img src="docs/gallery/own-starship.png" width="49%" alt="Starship, dark"> <img src="docs/gallery/own-starship-light.png" width="49%" alt="Starship, light"></p>

## Other plants

Water and laundry room ([config](examples/water-laundry.yaml)) and energy flow with PV, battery,
grid and wallbox ([config](examples/pv-battery-wallbox.yaml)).

<p><img src="docs/gallery/own-water-laundry.png" width="49%" alt="Water and laundry room, dark"> <img src="docs/gallery/own-water-laundry-light.png" width="49%" alt="Water and laundry room, light"></p>

<p><img src="docs/gallery/own-energy.png" width="48.5%" alt="Energy flow, industrial"> <img src="docs/gallery/own-energy-starship.png" width="49.5%" alt="Energy flow, starship"></p>

Per-valve timelines of the underfloor heating over 24 hours, open windows in blue
([config](examples/heating-circuits.yaml)).

<p><img src="docs/gallery/own-heating-circuits.png" width="49%" alt="Heating circuit timelines, industrial"> <img src="docs/gallery/own-heating-circuits-steampunk.png" width="49%" alt="Heating circuit timelines, steampunk"></p>

Air-to-water heat pump with gas boiler backup, solar thermal and two heating circuits, written by
an agent that got only the guide, a short description and an entity list
([scenario](tests/agent/air-heat-pump/)).

<p><img src="docs/gallery/air-heat-pump-industrial-dark.png" width="49%" alt="Agent-written heat pump, dark"> <img src="docs/gallery/air-heat-pump-industrial-light.png" width="49%" alt="Agent-written heat pump, light"></p>

## Install

Pipeworks is young. Until version 1.0 the config format can still change; such changes are named
in the release notes, together with what to adjust.

From the Marketplace: add `https://github.com/lackas/pipeworks` as a custom repository of type
Dashboard, then install Pipeworks.

By hand: copy the contents of `dist/` to `/config/www/pipeworks/` and add
`/local/pipeworks/pipeworks-card.js` as a dashboard resource (JavaScript module).

## Minimal example

Normally the agent writes this for you. A small config looks like this:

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

Clicking a value opens its entity. On touch devices two fingers zoom and a double tap resets.

## Own themes and symbols

Colours per card with `theme_vars`. Whole themes and new symbols are JavaScript resources that
call `window.Pipeworks.registerTheme` or `window.Pipeworks.registerComponent`. This JavaScript API
is experimental and may change in any release. YAML cannot carry SVG, so a config pasted from
elsewhere stays data.

## Development

`tools/render.py <config> <out.png>` renders a config with live data in headless Chrome
(`--states file.csv` for made-up data). `tools/render_gallery.sh` renders `docs/gallery`.
`tools/validate.py <config> --entities <export.csv>` runs the card's validation, its layout
check and an entity check, for agents that can run commands. `tools/check_geometry.py` compares component positions and pipe paths of all example configs
with `tests/geometry/`, so a change that would move existing diagrams shows up before release.

## License

MIT, see LICENSE.
