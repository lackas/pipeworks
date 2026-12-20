# Agent tests

Checks whether an AI agent can write a working card from `docs/AI-GUIDE.md` alone. Each scenario
is a plant description plus an entity export with fictional states.

1. Copy `docs/AI-GUIDE.md`, `description.txt` and `entities.csv` of a scenario into an empty folder.
2. Give a fresh agent only that folder: "Read AI-GUIDE.md (the only documentation), the
   description and the entity list, write the card YAML to config.yaml, make your own choices,
   then list anything in the guide that was unclear."
3. Render: `tools/render.py config.yaml out.png --states entities.csv` (drop the header line
   first) and look at it. The card's own validation errors appear in red below the image.

Run each scenario with a small and a large model. Feed what was unclear back into the guide.
`agent-config.yaml` is what an agent wrote in round 2 (December 2026), used for the gallery.
