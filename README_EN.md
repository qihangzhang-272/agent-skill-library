<p align="right">
  <a href="README.md">简体中文</a> · <strong>English</strong>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/qihangzhang-272/agent-skill-library/main/docs/assets/agent-skill-library-cover.png" alt="Agent Skill Library" width="100%">
</p>

<h1 align="center">Agent Skill Library</h1>

<p align="center">
  <strong>A personal AI work environment you can fork, run, and keep cultivating.</strong>
</p>

<p align="center">
  Organize local Skills by task and use them in Codex, Claude Code, and DeepSeek Harness.
</p>

<p align="center">
  <a href="https://github.com/qihangzhang-272/agent-skill-library/stargazers"><img src="https://img.shields.io/github/stars/qihangzhang-272/agent-skill-library?style=for-the-badge&logo=github&color=F5C542" alt="GitHub Stars"></a>
  <a href="https://github.com/qihangzhang-272/asl-harness"><img src="https://img.shields.io/badge/powered_by-ASL_Harness-3159D4?style=for-the-badge" alt="Powered by ASL Harness"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> ·
  <a href="#whats-inside">What's Inside</a> ·
  <a href="#modes">Modes</a> ·
  <a href="#make-it-yours">Make It Yours</a> ·
  <a href="https://github.com/qihangzhang-272/asl-harness/blob/main/docs/asl-architecture-views.md">Architecture</a> ·
  <a href="https://github.com/qihangzhang-272/asl-harness">Blank Harness</a>
</p>

---

Agent Skills make professional capabilities portable, but a durable AI work environment needs more: where each Skill came from, which ones should remain active, which capabilities belong to each work context, how the same environment moves across Agents, and how real feedback improves future work.

Agent Skill Library is a runnable answer to those questions. It is not a collection trying to include as many projects as possible. It is a reference [ASL Environment](https://github.com/qihangzhang-272/asl-harness) with real content already organized:

- GitHub's committed version is the shared source of truth; Windows and Mac each keep one working copy;
- external capabilities carry provenance, version, and local-change records;
- Modes organize capabilities into distinct work contexts and isolate their Host projections;
- the current Agent sees only the active Mode's Skill closure;
- Git preserves every durable change, while Host projections remain rebuildable;
- after clone or fork, the repository can become your own work environment.

You can use the existing Modes immediately or treat them as a cultivated starting point: remove capabilities that do not fit, replace the writing style, add research tools, and turn recurring work into new Modes.

Modes use ASL-WEP v0.4: work patterns describe Skill collaboration, with shared capabilities listed separately. Every Skill node refers to a complete package; branches and feedback are relationships, not mandatory execution. Membership and categories live in `mode.yaml`; authored Mermaid in `MODE.md` takes precedence over YAML-generated views. Humans and Agents share the Harness CLI write gate. See [WORKSPACE.md](WORKSPACE.md) for content and the [architecture document](https://github.com/qihangzhang-272/asl-harness/blob/main/docs/asl-architecture-views.md) for verified capabilities and delivery status.

## Why This Repository Exists

Most Skill repositories optimize for discovering more capabilities. Long-term use shifts the problem from discovery to governance.

### Bookmarking is not ownership

A GitHub Star, browser bookmark, or global installation does not mean a capability has entered a personal work system. It may have no provenance record, overlap with an existing Skill, or work in only one Agent.

This repository keeps adopted capabilities as complete local Skills. Instructions, references, scripts, templates, and runtime requirements stay together. Git records local changes, while `SOURCE.md` explains the relationship to upstream.

### Context should not be re-created before every task

As the collection grows, asking an Agent to reconsider every Skill description on every task creates unnecessary recall pressure. Content creation, product analysis, private-market research, and public-market research use different materials, language, tools, and quality standards.

An ASL Mode narrows the context before native Skill discovery. A Mode may contain many capabilities, but it does not need to know what belongs to another Mode.

### A personal environment should survive a change of Agent

Models and Hosts change. Personal capabilities should not have to start over. The same Environment can generate native projections for Codex, Claude Code, and DeepSeek Harness. The Host executes the work; the repository preserves what the person has learned.

## Quick Start

### Install

```bash
git clone https://github.com/qihangzhang-272/asl-harness.git
git clone https://github.com/qihangzhang-272/agent-skill-library.git

python -m pip install -e ./asl-harness
```

### Inspect the Environment

```bash
asl-harness state \
  --workspace ./agent-skill-library

asl-harness workspace.validate \
  --workspace ./agent-skill-library
```

`state` returns a compact capability overview. `workspace.validate` checks Skills, provenance, dependencies, Modes, and directory boundaries.

### Agent management interface

Agents and ASL Workspace share the existing Harness CLI; this content Environment does not contain a second backend.

[Download the Windows content edition](https://github.com/qihangzhang-272/agent-skill-library/releases/download/app-v0.5.19/Agent-Skill-Library-0.5.19-Windows-x64.zip) · [Download for Mac (Apple Silicon)](https://github.com/qihangzhang-272/agent-skill-library/releases/download/app-v0.5.19/Agent-Skill-Library-0.5.19-macOS-arm64.zip) · [Platforms and checksums](https://github.com/qihangzhang-272/agent-skill-library/releases/tag/app-v0.5.19) · [App and CLI only](https://github.com/qihangzhang-272/asl-harness/releases/tag/app-v0.5.19). Extract everything and open `Start.cmd` on Windows or `Start.command` on Mac to enter the bundled library. Select an existing local library in Discover. Both editions share the same App; updating it never replaces locally cultivated Skills or Modes.

The Mac package is for Apple Silicon (arm64), not Intel or Universal. It is not publisher-signed or Apple-notarized; disabling system protection is not required. The bundled CLI is `ASL Workspace.app/Contents/Resources/core/asl-harness`. The public snapshot contains no personal Git history; subsequent Mode history requires local Git and repository/author configuration.

```bash
asl-harness cli.describe
asl-harness environment.catalog --workspace ./agent-skill-library
asl-harness environment.guide --workspace ./agent-skill-library
asl-harness mode.files --workspace ./agent-skill-library --mode creator-studio
asl-harness skill.files --workspace ./agent-skill-library --skill agent-reach
```

`environment.edit` accepts a JSON request through stdin. Changes must pass the shared structure, path, fingerprint and actual Mermaid rendering checks before adoption. Failure returns a nonzero exit code with repair details for the calling Agent; it does not start another model. The Windows package includes the offline renderer; a Python-only installation is not a complete rendering runtime.

For new package files or multi-file changes, prepare a complete Environment draft outside the working library, validate it, then export a fresh Mode package and preview its import. Do not edit a previously exported fingerprint manifest to bypass validation. Validated, committed and pushed changes form the shared GitHub baseline for Windows and Mac; uncommitted local edits remain drafts. Upstream repositories remain separate sources for comparison.

An ordinary Skill repository needs no Mode first: choose Organize Skills, read individual packages, drag them onto the existing canvas and save. Agents obtain the shared organization method from `cli.describe.organization` and `environment.guide`, using the user's goals and complete Skill content. Adoption and adding a node are separate; matching names do not prove matching versions. Editing Skill instructions, scripts or materials still requires explicit user consent.

See the [CLI architecture](https://github.com/qihangzhang-272/asl-harness/blob/main/docs/architecture/02g-agent-cli.md) and [current verified status](https://github.com/qihangzhang-272/asl-harness/blob/main/docs/asl-architecture-views.md#view-9--当前项目状态).

### One working library across Windows and Mac

Clone the same GitHub repository on both computers. Validate changes with Harness before committing and pushing. On the other computer, check `git status` and use `git pull --ff-only` when the worktree is clean; preserve and resolve drafts or conflicts instead of forcing an overwrite. Keep credentials, tokens and personal articles local.

Download bundles are fixed content snapshots without Git history; use a Git clone for ongoing cross-computer maintenance. This release uses App 0.5.19 / CLI 0.4.12 with content pinned to published commit `e925ac2`: 60 complete Skills, four Modes and reviewed public adoption records. Skill and Mode files are unchanged; maintenance archives, caches and actual accounts are excluded. The bundled README belongs to that historical snapshot; use this page for current downloads. Individual Mode exports still exclude root feedback and personal Profile by default.

### Activate a Mode in Codex

```bash
asl-harness host.project \
  --workspace ./agent-skill-library \
  --project /path/to/current-project \
  --mode creator-studio \
  --host-id codex-app

asl-harness host.verify \
  --workspace ./agent-skill-library \
  --project /path/to/current-project \
  --mode creator-studio \
  --host-id codex-app
```

Open the target project in Codex. It discovers the Creator Studio Skill closure under `.agents/skills/` and reads the active Mode boundary from `AGENTS.md`.

Changing `host-id` to `claude-code` or `deepseek-harness` generates the corresponding projection without copying or rewriting the formal Skills.

## What's Inside

See [WORKSPACE.md](WORKSPACE.md) for the current Skill count and Mode membership. Several Modes can use the same Skill, so each Skill directory counts once. Downloads contain a fixed snapshot that may differ from this branch.

| Capability group | Representative capabilities | Purpose |
| --- | --- | --- |
| Research and source material | real-time web research, public-account corpus research, plus archiving & topic deposition (Product Lab) | Gather real-time public facts or build reviewable research bases |
| Writing and editing | Chinese de-AI-flavor polishing, personal WeChat typography, HTML conversion | Preserve author voice and compile finished drafts into publish-ready WeChat HTML |
| Visual communication | light visual principles & Qihang IP avatar truth, webpage screenshots, direct covers, 3:4 multi-style editorial cards, optional illustrations/comics, image gen/compression, plus Product Lab diagrams/infographics | Reduce cognitive load with first-hand screenshots, restrained editorial cards, and light visuals |
| AI product analysis | mechanism, business model, data-product, and narrative analysis | Explain what an AI product is, why it may work, and what matters |
| Private-market investing | market, competition, unit economics, scorecards, valuation, DD, IC memos | Provide a complete professional surface from facts to committee material |
| Public markets | company profiles, financial models, valuation, coverage, capital-markets deliverables | Support listed-company and capital-markets research |
| Publishing and distribution | WeChat Official Account draft & image-text delivery (with synchronized X long-form prep) | Convert finished content into channel-ready artifacts |

All formal capabilities live under [`skills/`](skills/). The current human- and Agent-readable catalog is [`WORKSPACE.md`](WORKSPACE.md).

## Modes

A Mode is a broad working state, not a Domain label or fixed Workflow. It changes what the current Host can discover without dictating the order of execution.

```mermaid
flowchart TB
    POOL["Skill library"]
    CREATOR["Creator Studio"]
    PRODUCT["Product Lab"]
    INVESTMENT["Investment Desk"]
    CAPITAL["Capital Markets Desk"]
    HOST["Current Host<br/>One active Mode projection at a time"]

    POOL --> CREATOR
    POOL --> PRODUCT
    POOL --> INVESTMENT
    POOL --> CAPITAL
    CREATOR -.activate one.-> HOST
    PRODUCT -.activate one.-> HOST
    INVESTMENT -.activate one.-> HOST
    CAPITAL -.activate one.-> HOST

    classDef truth fill:#dcfce7,stroke:#16a34a,color:#14532d;
    classDef mode fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px;
    classDef host fill:#fff7ed,stroke:#ea580c,color:#7c2d12;
    class POOL truth;
    class CREATOR,PRODUCT,INVESTMENT,CAPITAL mode;
    class HOST host;
```

### Creator Studio

Built for streamlined Chinese long-form writing and WeChat Official Account publishing around the formula: strong title + opening brand GIF signature + minimalist emphasis + first-hand webpage screenshots + direct cover generation and draft delivery. Switch to Product Lab for dedicated AI product analysis or heavy research deposition.

Typical work includes:

- running real-time public research to enrich discussion and layout materials (without heavy archival ceremony);
- polishing author-led drafts invisibly with `humanizer-zh` while preserving author voice;
- curating real webpage screenshots first and generating Qihang-style covers directly with WeChat 2.35:1 / 1:1 safe-zone rules;
- compiling WeChat-compatible HTML with single-source typography, centered captions, portable no-table/caption gates, and dual-width (677px / 375px) previews;
- generating 3:4 editorial image-text cards via a multi-style preset router (starting with `magazine-editorial-d`) and enforcing card layout gates;
- submitting WeChat drafts or image-text posts via API / remote API after explicit authorization.

### Product Lab

Built for AI product experience and judgment. It retains research, archiving, product analysis, architecture-diagram, and infographic capabilities without loading the complete publishing chain by default.

It is designed to answer:

- What problem does the product actually solve?
- How does its mechanism differ from the previous approach?
- Are its business model, data, and product narrative coherent?
- Which changes have product significance, and which are merely feature updates?
- How can a complex mechanism be turned into a clear diagram and judgment?

### Investment Desk

Built for private-market research and investment-committee work. It covers facts, AI product judgment, competitive landscape, unit economics, scoring, financial models, valuation, diligence, thesis tracking, IC memos, charts, and visual reports.

The Mode does not hard-code these capabilities into a fixed order. Complete material can enter the relevant analysis directly; missing facts send the current Agent back to research.

### Capital Markets Desk

Built for listed companies, public markets, and capital-markets deliverables. It includes company profiles, financial models, valuation, public-equity coverage, pitch decks, M&A materials, financial charts, and final document quality control.

Public- and private-market Modes may share valuation or thesis-tracking Skills, but they never inherit each other's full capability surface implicitly.

## Why Modes Work Better at Scale

Agent Skills typically use progressive disclosure: a Host reads names and descriptions first, then loads full instructions after matching the task. This works well with a small collection. As a personal library grows, the first-stage candidate set itself becomes crowded.

Mode adds a durable, human-defined context boundary before native disclosure:

```text
All Skills in the Environment
        ↓  Mode selects the active work context
The active Mode's Skills and dependency closure
        ↓  Native Host progressive recall
The complete Skill needed by the current task
```

The Agent no longer needs to reconstruct the person's full set of professions and interests before every task, and similar Skills, cross-context terminology, and unrelated quality rules are less likely to interfere with recall.

Isolation occurs at the Host discovery surface: only ASL-managed Skills from the active Mode enter the target project. It is not a security sandbox; file, network, MCP, and command permissions remain the Host's responsibility.

## Make It Yours

The four Modes are not a universal answer. They demonstrate a method: start with real recurring work, define stable contexts, and allow Skills to grow around those contexts.

### Remove What You Do Not Use

If you do not perform investment research, remove the Mode and, after confirming no remaining references, remove its Skills. Harness validates dependencies and active projections to prevent broken references.

### Change a Mode's Capability Surface

Use the Harness CLI to update membership and categories in `modes/<mode-id>/mode.yaml` and Mermaid organization in `MODE.md`. Write only after validation, then update Host projections when needed. Harness resolves dependency Skills without repeating them as roots. Organize Modes by default; an Agent must obtain explicit user consent before editing Skill instructions, descriptions, scripts or material.

See the [working Creator Studio configuration](modes/creator-studio/mode.yaml) and [its companion guide](modes/creator-studio/MODE.md). ASL-WEP v0.4 uses `shared` and `workflows`. Existing Modes may keep `paradigms` in place of `workflows`. Use only one of these two keys per Mode. Desktop 0.5.19 requires the older spelling.

### Add an External Skill

Skills may come from GitHub, a marketplace, public recommendations, official sources, or another ASL Environment. Capabilities worth keeping enter the local Environment as complete Skills instead of one-off prompts injected mid-task.

Preview an import from another Environment:

```bash
asl-harness environment.sync \
  --source /path/to/source-environment \
  --target ./agent-skill-library \
  --skill skill-id \
  --mode creator-studio \
  --check
```

Remove `--check` after review. If upstream text, code, scripts, templates, or distinctive assets are adopted, retain the author and license. If only the requirement and organization idea are borrowed, implement against local contracts and official interfaces.

### Let Explicit Feedback Change the Environment

A poor artifact usually means reworking the current Case. Change a Skill only when feedback reveals a durable capability gap, and change or create a Mode only when recurring work needs a different capability boundary.

ASL does not infer preferences from clicks, duration, silence, or other ambiguous behavior. Explicit human feedback is the signal for durable evolution.

## How Skills Are Maintained

### One Active Source

Each formal Skill lives once under `skills/<skill-id>/`. When several Modes use it, each explicitly selects the same source instead of copying its directory.

### Provenance Travels with the Skill

`SOURCE.md` records the upstream repository, original version, local changes, adoption method, and license. Upstream updates can be reviewed without silently overwriting local work.

### Runtime Requirements Stay Local

When a Skill needs an MCP server, command, environment variable, or Host plugin, its own `SKILL.md` explains the check and missing-dependency behavior. Models, tools, Agents, authentication, and sandboxes already supplied by the Host are not wrapped again.

### Learning Areas Do Not Pollute Active Skills

- `candidates/` stores capability sources not yet selected for adoption;
- `trials/` isolates experiments with unresolved security, overlap, runtime, or value questions;
- `feedback/` stores explicit user feedback with potential long-term impact;
- `archive/` preserves content that has left the active surface.

None of these areas is projected to a Host as formal Mode capability.

## Host Support

| Host | Skill Projection | Mode Entry | Optional Stability Hook |
| --- | --- | --- | --- |
| Codex App | `.agents/skills/` | `AGENTS.md` | ASL Environment Host Plugin |
| Claude Code | `.claude/skills/` | `CLAUDE.md` | ASL Environment Host Plugin |
| DeepSeek Harness | `.dsh/skills/` | `AGENTS.md` / Agent Preset | Official Cordis Hook Bridge |

Projections are rebuildable Host views. MCP servers, APIs, and publishing services that require authentication continue to use native Host configuration and are never committed to the Environment.

A DeepSeek Agent Preset is exported from a local Preset already known to run:

```bash
asl-harness deepseek.preset.export \
  --workspace ./agent-skill-library \
  --mode creator-studio \
  --base-preset /path/to/known-good-preset \
  --output /path/to/.dsh/.agent-presets/asl-creator-studio
```

ASL replaces the Mode Persona and Skill surface while preserving the base model, plugins, tools, storage, and sandbox combination.

## Repository Layout

```text
agent-skill-library/
├── PROFILE.md             Concise boundaries shared across Modes
├── WORKSPACE.md           Generated human- and Agent-readable capability map
├── skills/
│   └── <skill-id>/
│       ├── SKILL.md
│       ├── SOURCE.md
│       ├── scripts/
│       ├── references/
│       └── assets/
├── modes/
│   └── <mode-id>/
│       ├── MODE.md
│       └── mode.yaml
├── candidates/
├── trials/
├── feedback/
└── archive/
```

`WORKSPACE.md` is generated from the active source of truth and is not a second hand-maintained Skill Index. The old Foundation, Orchestrator, Domain plugins, and duplicate indexes have left the active structure and remain only where historical traceability is necessary.

## Agent Skill Library and ASL Harness

| | [ASL Harness](https://github.com/qihangzhang-272/asl-harness) | Agent Skill Library |
| --- | --- | --- |
| Purpose | Blank Harness for creating and maintaining personal Environments | Filled reference Environment that can run immediately |
| Includes | CLI, constraints, Host Adapters, Hooks, and minimal examples | Skills, Modes, and provenance records |
| How to start | Build the capability library from scratch | Fork, run, then prune and cultivate |
| What drives change | Protocol, validation, or Host integration changes | Real Cases, external capabilities, and explicit user feedback |

They use the same Environment Contract. Agent Skill Library is neither a compatibility distribution nor a remote registry; it is simply an ASL instance with cultivated content.

## FAQ

<details>
<summary><strong>Do I have to use all four Modes?</strong></summary>

No. Keep one, remove three, or create entirely different Modes. A Mode should correspond to a real working state you expect to enter repeatedly.

</details>

<details>
<summary><strong>Why not install all Skills globally?</strong></summary>

A global installation makes every capability a discovery candidate. A Mode narrows the capability surface by context before the Host performs specific Skill recall, which scales better for a growing personal library.

</details>

<details>
<summary><strong>Is a Mode an automatic scheduler?</strong></summary>

No. A Mode does not execute tasks or determine Skill order. Codex, Claude Code, or DeepSeek Harness remains the only executor.

</details>

<details>
<summary><strong>Can upstream Skill updates still be tracked?</strong></summary>

Yes. Provenance and original versions live in `SOURCE.md`. An upstream update is a candidate change and never silently overwrites localized content.

</details>

<details>
<summary><strong>Is this a fixed personal profile?</strong></summary>

No. `PROFILE.md` contains only concise boundaries that must remain true across Modes. Context-specific habits, quality standards, and expertise belong in the relevant Skills and Modes.

</details>

## Documentation and Status

- [Current Capability Map](WORKSPACE.md)
- [ASL Harness](https://github.com/qihangzhang-272/asl-harness)
- [Full Architecture and Project Status](https://github.com/qihangzhang-272/asl-harness/blob/main/docs/asl-architecture-views.md)

The current Environment passes structural, provenance, dependency, and Mode validation. Dynamic migration status and three-Host acceptance evidence are maintained in the ASL architecture document so the README does not become a second stale status surface.

## Sources and Licenses

The author, version, local changes, and license of each sourced Skill are recorded in its `SOURCE.md` and in [`LICENSES/`](LICENSES/) where applicable. Check the corresponding provenance record and upstream license before using or redistributing a specific Skill.
