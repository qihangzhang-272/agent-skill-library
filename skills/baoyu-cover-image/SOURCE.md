# Source

- Origin: https://github.com/qihangzhang-272/agent-skill-library
- Source path: plugins/domain-writing/skills/baoyu-cover-image
- Commit: a5389a4f9a9b7e01cdb878e3445069b71e7e908a
- Relation: migrated from GitHub latest upstream into this Environment
- License: inherit from the user-owned Agent Skill Library repository
- Local changes: completion standards are embedded in SKILL.md; legacy sidecars and upstream schedulers are not imported. On 2026-12-29, per owner approval during `creator-studio` Mode slimming, disabled the mandatory 6-dimension `AskUserQuestion` confirmation gate by default so covers generate directly using the active ASL Mode / Qihang style and WeChat `2.35:1` / central `1:1` safe-zone rule, asking dimensions only when explicitly requested (`--confirm`) or genuinely ambiguous. On 2026-12-31, wired `creator-studio` default cover generation to reference the two bundled Qihang cover composition benchmarks (`../editorial-visual-storytelling/assets/cover-ref-scene-narrative.jpg` and `../editorial-visual-storytelling/assets/cover-ref-minimal-typography.jpg`) alongside `qihang-avatar-character.jpg` strictly as layout/aesthetic anchors.

