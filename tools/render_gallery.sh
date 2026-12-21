#!/usr/bin/env bash
# Renders docs/gallery from the examples (live data), the agent-test configs and docs/gallery/src (fictional data).
set -euo pipefail
cd "$(dirname "$0")/.."
PY=${PY:-~/src/venv/ha/bin/python3}
G=docs/gallery
T=$(mktemp -d)
# PW_UNALIAS: optional JSON of [public, real] id parts, for rendering the neutral examples from a real instance
r() { "$PY" tools/render.py "$@" --lang en ${PW_UNALIAS:+--unalias "$PW_UNALIAS"} >/dev/null; }
themed() { (echo "theme: $1"; grep -v '^theme:' "$2") > "$T/$1-$(basename "$2")"; echo "$T/$1-$(basename "$2")"; }

r examples/heat-pump-well.yaml $G/own-industrial-dark.png
r examples/heat-pump-well.yaml $G/own-industrial-light.png --dark false
r "$(themed neon examples/heat-pump-well.yaml)" $G/own-neon.png
r "$(themed neon examples/heat-pump-well.yaml)" $G/own-neon-light.png --dark false
r examples/steampunk-heat-pump.yaml $G/own-steampunk.png
r examples/steampunk-heat-pump.yaml $G/own-steampunk-light.png --dark false
r examples/starship-heat-pump.yaml $G/own-starship.png
r examples/starship-heat-pump.yaml $G/own-starship-light.png --dark false
r "$(themed blueprint examples/heat-pump-well.yaml)" $G/own-blueprint.png
r "$(themed blueprint examples/heat-pump-well.yaml)" $G/own-blueprint-light.png --dark false
r "$(themed kraftwerk examples/heat-pump-well.yaml)" $G/own-kraftwerk.png
r "$(themed kraftwerk examples/heat-pump-well.yaml)" $G/own-kraftwerk-light.png --dark false
r "$(themed terminal examples/heat-pump-well.yaml)" $G/own-terminal.png
r "$(themed terminal examples/heat-pump-well.yaml)" $G/own-terminal-light.png --dark false
r "$(themed candy examples/heat-pump-well.yaml)" $G/own-candy.png
r "$(themed candy examples/heat-pump-well.yaml)" $G/own-candy-light.png --dark false
r examples/water-laundry.yaml $G/own-water-laundry.png --width 1000
r examples/water-laundry.yaml $G/own-water-laundry-light.png --width 1000 --dark false
r examples/pv-battery-wallbox.yaml $G/own-energy.png --width 1140
r "$(themed starship examples/pv-battery-wallbox.yaml)" $G/own-energy-starship.png --width 1140
r "$(grep -v '^sticky_header' examples/heating-circuits.yaml > "$T/hc.yaml"; echo "$T/hc.yaml")" $G/own-heating-circuits.png
r "$(themed steampunk "$T/hc.yaml")" $G/own-heating-circuits-steampunk.png

A=tests/agent/air-heat-pump
r $A/agent-config.yaml $G/air-heat-pump-industrial-dark.png --states $A/entities.csv
r $A/agent-config.yaml $G/air-heat-pump-industrial-light.png --states $A/entities.csv --dark false
# Charging animations, made-up states
for t in steampunk:false starship:true; do
  "$PY" tools/render_gif.py $G/src/charging-${t%%:*}.yaml $G/charging-${t%%:*}.gif --states $G/src/charging.csv --dark ${t##*:} --lang en --out-width 272 >/dev/null
done
# Component sheets for docs/components.md, made-up states
C=$G/src/components
for t in industrial neon steampunk starship blueprint kraftwerk terminal candy; do
  r "$(themed $t $C.yaml)" $G/components-$t.png --states $C.csv --width 1100
  r "$(themed $t $C.yaml)" $G/components-$t-light.png --states $C.csv --width 1100 --dark false
done
rm -r "$T"
echo "gallery rendered"
