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

Pipes flow, pumps and wheels turn and well water moves while the plant runs. Some themes bring
their own vehicles to the wallbox:

<table><tr>
<td rowspan="2"><img src="docs/gallery/animation.gif" width="400" alt="Well pump and heat pump running"></td>
<td><img src="docs/gallery/charging-steampunk.gif" width="200" alt="Steam locomotive charging at the wallbox, steampunk"></td>
</tr><tr>
<td><img src="docs/gallery/charging-starship.gif" width="200" alt="Shuttle charging at the wallbox, starship"></td>
</tr></table>

## Themes

One config, only the `theme` line differs. Each theme has a light and a dark mode that follows
Home Assistant or is set with `mode`. Shown with live data from a ground-water heat pump
([config](examples/heat-pump-well.yaml)). To try them all on your own diagram, add
`buttons: [theme, mode, fullscreen]`: small buttons in the top left corner then cycle through the
themes, switch between light and dark, and show the diagram fullscreen with pinch zoom, without
changing the saved config. `buttons_position: bottom_right` moves them to another corner.
Every component in every theme: [docs/components.md](docs/components.md).

### Industrial

A control room. The light mode follows the grey style of modern plant displays, with colour only
where something happens.

<p><img src="docs/gallery/own-industrial-light.png" width="49%" alt="Industrial, light"> <img src="docs/gallery/own-industrial-dark.png" width="49%" alt="Industrial, dark"></p>

### More themes

Neon, the same drawings in glowing colours, and steampunk with brass plates, copper boilers and a
row of gauges ([config](examples/steampunk-heat-pump.yaml)):

<p><img src="docs/gallery/own-neon-light.png" width="25.2%" alt="Neon, light"> <img src="docs/gallery/own-neon.png" width="25.2%" alt="Neon, dark"> <img src="docs/gallery/own-steampunk-light.png" width="23.3%" alt="Steampunk, light"> <img src="docs/gallery/own-steampunk.png" width="23.3%" alt="Steampunk, dark"></p>

Starship, a science-fiction console with an elbowed frame, and blueprint, a technical drawing on
blueprint paper with hatched tanks and a title block:

<p><img src="docs/gallery/own-starship-light.png" width="24.9%" alt="Starship, light"> <img src="docs/gallery/own-starship.png" width="24.9%" alt="Starship, dark"> <img src="docs/gallery/own-blueprint-light.png" width="23.6%" alt="Blueprint, light"> <img src="docs/gallery/own-blueprint.png" width="23.6%" alt="Blueprint, dark"></p>

Kraftwerk, a 1970s power-plant control room with a mosaic wall, red lamps for running and green
for off, and terminal, a green phosphor screen in the dark and Solarized Light in the light:

<p><img src="docs/gallery/own-kraftwerk-light.png" width="24.3%" alt="Kraftwerk, light"> <img src="docs/gallery/own-kraftwerk.png" width="24.3%" alt="Kraftwerk, dark"> <img src="docs/gallery/own-terminal-light.png" width="24.7%" alt="Terminal, light"> <img src="docs/gallery/own-terminal.png" width="24.7%" alt="Terminal, dark"></p>

Candy, pastel sweets with candy-cane pipes, a gingerbread house and lemonade in the well:

<p><img src="docs/gallery/own-candy-light.png" width="24.7%" alt="Candy, light"> <img src="docs/gallery/own-candy.png" width="24.7%" alt="Candy, dark"></p>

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

## Show your plant

Built a diagram of your own plant? I would like to see what you make of it. Open an issue with
the [Show your plant](https://github.com/lackas/pipeworks/issues/new?template=show-your-plant.yml)
template: a screenshot in your favourite theme, a few words about the plant and, if you like, the
config. Issues are public, so remove anything private first. If you would rather not post it
publicly, send it to me by mail ([christian@lackas.net](mailto:christian@lackas.net)) instead.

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
(`--states file.csv` for made-up data). `tools/render_gallery.sh` renders `docs/gallery`, with
`tools/render_gif.py` for the animations.
`tools/validate.py <config> --entities <export.csv>` runs the card's validation, its layout
check and an entity check, for agents that can run commands. `tools/check_geometry.py` compares component positions and pipe paths of all example configs
with `tests/geometry/`, so a change that would move existing diagrams shows up before release.

## License

MIT, see LICENSE.
