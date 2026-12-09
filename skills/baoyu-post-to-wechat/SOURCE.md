# Source

- Origin: https://github.com/qihangzhang-272/agent-skill-library
- Source path: plugins/domain-writing/skills/baoyu-post-to-wechat
- Commit: a5389a4f9a9b7e01cdb878e3445069b71e7e908a
- Relation: migrated from GitHub latest upstream into this Environment
- License: inherit from the user-owned Agent Skill Library repository
- Local changes: completion standards are embedded in SKILL.md; legacy sidecars and upstream schedulers are not imported.
- 2026-09-06 user-authorized maintenance: added mandatory actual ContentAny report plus editorial review before WeChat external writes. Origin also includes https://www.aifoxs.com/help/help.html and the publicly inspected https://cn.aifoxs.com/CheckRepeat UI. Uses the Host native browser; no private API, credentials or third-party implementation copied. Runtime boundaries and evidence requirements live in references/contentany-gate.md.
- 2026-12-09 user-authorized maintenance: repealed the mandatory ContentAny pre-draft/pre-publish gate (marked references/contentany-gate.md as superseded historical archive) and updated scripts/wechat-api.ts so body .gif assets up to 10MB bypass Jimp static re-encoding and upload verbatim via material/add_material?type=image to preserve multi-frame animation.

