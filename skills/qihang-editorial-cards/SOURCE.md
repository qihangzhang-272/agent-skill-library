# Source

- Origin: https://github.com/qihangzhang-272/agent-skill-library
- Source path: skills/qihang-editorial-cards
- Relation: first-party skill created from creator-studio `/correct` practice into this Environment
- License: inherit from the repository license
- Notes: multi-style preset router (`presets/registry.json` + `presets/<style-id>/`) with `magazine-editorial-d` as the first settled benchmark preset and zero-dependency CDP/static layout gate (`scripts/audit-card-layout.mjs`) enforcing no-nested-cards, no-prose-card-walls, palette-whitelist, no-left-accent-stripe, and 1200x1600 overflow checks. No local machine paths or credentials are included.
- 2026-12-31 portable visual asset bundle: bundled `presets/magazine-editorial-d/assets/benchmark-d.jpg` (1200×1600 style anchor) and 3 reusable pure-white-background Qihang IP corner spot stickers (`ip-spot-01-pen.png`, `ip-spot-02-inspect.png`, `ip-spot-03-notes.png`, 560×560 each), declared `benchmarkImage` and `bundledIpSpots` in `preset.json`, and wired `template-reference.html` directly to `./assets/ip-spot-01-pen.png` with passing CDP layout audit.
