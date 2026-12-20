# Source

- Origin: https://github.com/ArcBlock/agent-skills
- Upstream path: plugins/content-creation/skills/interview-writer
- Upstream commit: 9f4b98d5ea072e33ef4b1d66051fd5e335b293fe
- Captured: 2026-10-03
- License: MIT, Copyright (c) 2025 ArcBlock (retained in `LICENSE`).

## Localized Atomic Refactor (2026-12-20)

Per user decision (G4-1), this skill was localized and trimmed from the upstream ArcBlock package into a pure atomic interview-questioning skill:

1. **Removed host-private profile coupling**: Deleted all `~/.claude/content-profile/`, `~/.claude/profile/`, and `~/.claude/products/` read/write rules and removed the 4 upstream default persona files (`references/writing-style.md`, `opinions.md`, `thinking-patterns.md`, `domain-knowledge.md`).
2. **Removed out-of-scope multi-platform generation**: Removed Phase 3 automatic blog + social + press-release bundle generation and Phase 4 automatic global profile updates.
3. **Focused atomic scope**: Retained only topic-grounded continuous follow-up interviewing and structured raw Q&A transcript output, handing off article drafting cleanly to `public-account-writing-style` and fact-checking to `topic-research-deposition`.
