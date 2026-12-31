# Source

- Origin: https://github.com/qihangzhang-272/agent-skill-library
- Source path: plugins/domain-writing/skills/qihang-wechat-layout
- Commit: a5389a4f9a9b7e01cdb878e3445069b71e7e908a
- Relation: migrated from GitHub latest upstream into this Environment
- License: inherit from the user-owned Agent Skill Library repository
- Local changes: completion standards are embedded in SKILL.md; the original writing-plugin root dependency on `baoyu-md` is declared inside this Skill; legacy sidecars and upstream schedulers are not imported.
- 2026-10-05 user-confirmed local customization: the approved article v5's editorial presentation is recorded in `references/editorial-presentation.md`; pale-blue highlighting, cobalt wavy underlining, and dashed dividers are compiled by the existing shared renderer from the personal component catalog. The upstream commit above remains provenance, not a byte-identical claim for these locally maintained files.
- 2026-12-31 `/correct` portable HTML layout gate upgrade: removed Markdown `<table>` from recommended components and style catalog defaults, added WeChat-compatible centered muted-gray bottom caption styling (`12.5px`, `#64748B`, `data-qihang-caption="true"` / `<figcaption>` / immediate italic caption), added zero-dependency `scripts/audit-wechat-html.mjs` (`forbid-html-table` + `image-caption-and-context`), and integrated both checks into `scripts/build-publish-preview.ts` QA pills and JSON output.
- 2026-12-31 restrained emphasis governance: encoded the owner-approved non-quantified restrained emphasis principles ("克制用墨原则") in `references/editorial-presentation.md` and `SKILL.md` (open white-paper dominance, at most 1–2 accents per 375px screen, 6–15 char bold phrases only without multi-line bold walls, 2–3 wave highlights per article, no stacking of bold/wave/bracket, and explicitly no rigid mechanical percentage quota).
