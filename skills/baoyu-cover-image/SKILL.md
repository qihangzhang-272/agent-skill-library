---
name: baoyu-cover-image
description: Generates article cover images directly by default using the active ASL Mode / Qihang style and WeChat 2.35:1 (central 1:1 safe zone) rule, with optional 5-dimension customization (type, palette, rendering, text, mood) when explicitly requested. Supports cinematic (2.35:1), widescreen (16:9), and square (1:1) aspects. Use when user asks to "generate cover image", "create article cover", or "make cover".
metadata:
  version: 1.117.5
  openclaw:
    homepage: https://github.com/JimLiu/baoyu-skills#baoyu-cover-image
  asl:
    requires:
      - baoyu-image-gen
---

# Cover Image Generator

Generate clean article cover images directly by default using the active ASL Mode / Qihang style and WeChat `2.35:1` (`1:1` safe zone) rules, with optional multi-dimension customization on request.

## User Input Tools

When this skill actually needs to ask the user (only for explicit custom exploration or genuine ambiguity), follow this tool-selection rule:

1. **Prefer built-in user-input tools** exposed by the current agent runtime — e.g., `AskUserQuestion`, `request_user_input`, `clarify`, `ask_user`, or any equivalent.
2. **Fallback**: if no such tool exists, emit a numbered plain-text message and ask the user to reply with the chosen number/answer for each question.
3. **Batching**: combine applicable questions into a single call when supported.

## Image Generation Tools

When this skill needs to render an image, resolve the backend in this order:

1. **Current-request override** — if the user names a specific backend in the current message, use it.
2. **Saved preference** — if `EXTEND.md` sets `preferred_image_backend` to a backend available right now, use it.
3. **Auto-select** (when the preference is `auto`, unset, or the pinned backend isn't available):
   - **Codex (`imagegen`)** — first, inspect your available-skills / tool inventory. If a skill named `imagegen` is listed, you are running inside Codex and MUST use it: invoke via the `Skill` tool with `skill: "imagegen"`, passing the saved prompt file's content (plus output path and aspect ratio per Codex `imagegen`'s own args). Codex `imagegen` is the official raster backend in that runtime and outranks any non-native skill (e.g., `baoyu-image-gen`) unless the user has explicitly pinned a different `preferred_image_backend`.
   - **Codex via `codex exec` (`codex-imagegen`)** — if the current runtime exposes no native `imagegen` skill but the `codex` CLI is on `PATH` with an active `codex login`, route through `baoyu-image-gen --provider codex-cli` (preferred), or — if baoyu-image-gen is unavailable — invoke the bundled wrapper directly. Details, parameters, and the runtime-discovery procedure live in [references/codex-imagegen.md](references/codex-imagegen.md) — load that file only when this branch is selected.
   - **Cursor (`GenerateImage`)** — if the runtime exposes a native `GenerateImage` tool, you are running inside Cursor and it outranks any non-native skill the same way Codex `imagegen` does. Two hard caveats: (a) it has no aspect-ratio parameter — state the target aspect ratio / dimensions explicitly in the prompt text passed as `description`; (b) it does not accept an output directory — it saves to a tool-managed location, so after generation copy/move the file to the skill's expected output path (e.g., `outputs/.../NN-xxx.png`). Reference images go in `reference_image_paths`.
   - **Other runtime-native tools** — if the runtime exposes a different native image tool (e.g., Hermes `image_generate`), use it the same way.
   - Otherwise, if exactly one non-native backend is installed (e.g., `baoyu-image-gen`), use it.
   - Otherwise (multiple non-native backends with no runtime-native tool), ask the user once.
4. **If none are available**, tell the user and ask how to proceed.

**⛔ Never substitute SVG, HTML, canvas, or other code-based rendering for raster image generation.** If you cannot resolve a raster backend via step 3, fall through to step 4 and ask the user — do **not** silently emit SVG, write inline `<svg>` markup, or produce HTML/CSS art as a substitute.

**⛔ Never repair rendered text by painting over a generated bitmap.** Do not use ImageMagick, Pillow, Canvas, SVG, HTML/CSS, OCR scripts, or any other programmatic overlay to cover, rewrite, erase, stroke, or replace title/subtitle text inside an already generated cover image. If text is wrong or unclear, regenerate from a corrected prompt, switch to a lower-text or no-title variant, or ask the user which imperfect candidate to keep.

Setting `preferred_image_backend: ask` forces the step-3 prompt every run regardless of available backends. Users change the pinned backend via the `## Changing Preferences` section below.

**Prompt file requirement (hard)**: write each image's full, final prompt to a standalone file under `prompts/` (naming: `NN-{type}-[slug].md`) BEFORE invoking any backend. The backend receives the prompt file (or its content); the file is the reproducibility record and lets you switch backends without regenerating prompts.

## Confirmation Policy（默认直出，关闭强制 6 维确认门禁）

Default behavior: **generate directly without a mandatory 6-dimension `AskUserQuestion` gate**.

- **Default direct-generation profile**: Follow the active ASL Mode / **启航风格**（优先继承兄弟技能 `../editorial-visual-storytelling/assets/` 的人物身份真源 `qihang-avatar-character.jpg` 以及两张随库打包的封面构图基准图：`cover-ref-scene-narrative.jpg` 场景叙事型、`cover-ref-minimal-typography.jpg` 大留白极简排版型；角色神态随文章主题自然变化、严禁面部异常蓝点/蓝痣，基准图仅用于构图与排版审美对齐，严禁照抄旧标题或旧徽标）+ **微信公众号 `2.35:1` 横幅与中央 `1:1` 核心安全区规则**（[references/wechat-cover-safety.md](references/wechat-cover-safety.md)）。
- **Zero unnecessary friction**: Do NOT stop at Step 2 to quiz the user across 6 dimensions by default. Briefly state the selected style / aspect (`2.35:1` with `1:1` safe zone) / title text / backend in the status update, write the prompt file, and generate directly.
- **When to ask dimensions**: Only invoke interactive dimension confirmation ([references/workflow/confirm-options.md](references/workflow/confirm-options.md)) when:
  1. The user explicitly asks for custom exploration or confirmation (e.g., `--confirm`, "帮我选风格", "先确认 6 维", "给几个风格方案"), OR
  2. `EXTEND.md` explicitly opts into interactive confirmation (`quick_mode: false` or `confirm_before_generate: true`), OR
  3. Critical parameters are genuinely ambiguous (e.g., conflicting target platforms/aspect ratios, unclear title text, or multiple non-native backends with no clear default).

## Options

| Option | Description |
|--------|-------------|
| `--type <name>` | hero, conceptual, typography, metaphor, scene, minimal |
| `--palette <name>` | warm, elegant, cool, dark, earth, vivid, pastel, mono, retro, duotone, macaron |
| `--rendering <name>` | flat-vector, hand-drawn, painterly, digital, pixel, chalk, screen-print |
| `--style <name>` | Preset shorthand (see [Style Presets](references/style-presets.md)) |
| `--text <level>` | none, title-only, title-subtitle, text-rich |
| `--mood <level>` | subtle, balanced, bold |
| `--font <name>` | clean, handwritten, serif, display |
| `--aspect <ratio>` | 2.35:1 (WeChat default), 16:9, 4:3, 3:2, 1:1, 3:4 |
| `--lang <code>` | Title language (zh, en, ja, etc.) |
| `--no-title` | Alias for `--text none` |
| `--confirm` | Explicitly open interactive 6-dimension confirmation before generating |
| `--quick` | Explicit alias for default direct generation |
| `--ref <files...>` | Reference images for style/composition guidance |

## Five Dimensions（按需自定义参考）

| Dimension | Values | Default |
|-----------|--------|---------|
| **Type** | hero, conceptual, typography, metaphor, scene, minimal | auto (ASL Mode / Qihang default) |
| **Palette** | warm, elegant, cool, dark, earth, vivid, pastel, mono, retro, duotone, macaron | auto (light/white editorial + cobalt accent) |
| **Rendering** | flat-vector, hand-drawn, painterly, digital, pixel, chalk, screen-print | auto (hand-drawn ink line / Qihang style) |
| **Text** | none, title-only, title-subtitle, text-rich | title-only |
| **Mood** | subtle, balanced, bold | balanced |
| **Font** | clean, handwritten, serif, display | clean |

Auto-selection rules: [references/auto-selection.md](references/auto-selection.md)

## Galleries

**Types**: hero, conceptual, typography, metaphor, scene, minimal
→ Details: [references/types.md](references/types.md)

**Palettes**: warm, elegant, cool, dark, earth, vivid, pastel, mono, retro, duotone, macaron
→ Details: [references/palettes/](references/palettes/)

**Renderings**: flat-vector, hand-drawn, painterly, digital, pixel, chalk, screen-print
→ Details: [references/renderings/](references/renderings/)

**Text Levels**: none (pure visual) | title-only (default) | title-subtitle | text-rich (with tags)
→ Details: [references/dimensions/text.md](references/dimensions/text.md)

**Mood Levels**: subtle (low contrast) | balanced (default) | bold (high contrast)
→ Details: [references/dimensions/mood.md](references/dimensions/mood.md)

**Fonts**: clean (sans-serif) | handwritten | serif | display (bold decorative)
→ Details: [references/dimensions/font.md](references/dimensions/font.md)

## File Structure

Output directory per `default_output_dir` preference:
- `same-dir`: `{article-dir}/`
- `imgs-subdir`: `{article-dir}/imgs/`
- `independent` (default): `cover-image/{topic-slug}/`

```
<output-dir>/
├── source-{slug}.{ext}    # Source files
├── refs/                  # Reference images (if provided)
│   ├── ref-01-{slug}.{ext}
│   └── ref-01-{slug}.md   # Description file
├── prompts/cover.md       # Generation prompt
└── cover.png              # Output image
```

**Slug**: 2-4 words, kebab-case. Conflict: append `-YYYYMMDD-HHMMSS`

## Workflow

### Progress Checklist

```
Cover Image Progress:
- [ ] Step 0: Check preferences (ASL Mode / Qihang default first, optional EXTEND.md)
- [ ] Step 1: Analyze content + save refs + determine output dir
- [ ] Step 2: Optional confirmation (SKIPPED by default; run only on --confirm or genuine ambiguity)
- [ ] Step 3: Create prompt (with WeChat 2.35:1 / 1:1 safe-zone rules)
- [ ] Step 4: Generate image
- [ ] Step 5: Verify full banner + 1:1 crop + completion report
```

### Flow

```
Input → [Step 0: ASL Mode / Qihang Default + Optional EXTEND.md]
        ↓
Analyze + Save Refs → [Output Dir] → [Step 2: Skip by default; ask only on --confirm / ambiguity]
                                              ↓
                                    Prompt → Generate → Verify & Report
```

### Step 0: Load Preferences (ASL Mode first, optional EXTEND.md)

Follow the active ASL Mode / Qihang visual spec as the primary source of style rules (`2.35:1` banner with central `1:1` safe zone for WeChat articles). `.baoyu-skills/.env` carries API keys and credentials only; missing `EXTEND.md` must NOT interrupt or block execution.

Check optional `EXTEND.md` in priority order — the first one found wins:

| Priority | Path | Scope |
|----------|------|-------|
| 1 | `.baoyu-skills/baoyu-cover-image/EXTEND.md` | Project |
| 2 | `${XDG_CONFIG_HOME:-$HOME/.config}/baoyu-skills/baoyu-cover-image/EXTEND.md` | XDG |
| 3 | `$HOME/.baoyu-skills/baoyu-cover-image/EXTEND.md` | User home |

| Result | Action |
|--------|--------|
| Found | Load non-conflicting overrides → Continue directly |
| Not found | Continue directly with active ASL Mode / Qihang style and `2.35:1` (`1:1` safe-zone) defaults (run [references/config/first-time-setup.md](references/config/first-time-setup.md) only if explicitly requested) |

### Step 1: Analyze Content

1. **Save reference images** (if provided; in `creator-studio`, default to `../editorial-visual-storytelling/assets/qihang-avatar-character.jpg` for avatar identity plus the matching bundled cover composition anchor from `../editorial-visual-storytelling/assets/` — `cover-ref-scene-narrative.jpg` for scene-narrative covers or `cover-ref-minimal-typography.jpg` for minimal-typography + corner-bust covers — using the cover benchmark strictly for layout/whitespace/typography guidance and never copying old titles verbatim, unless the user requests a custom/no-character cover) → [references/workflow/reference-images.md](references/workflow/reference-images.md)
2. **Save source content** (if pasted, save to `source.md`)
3. **Analyze content**: topic, tone, keywords, visual metaphors, and appropriate natural character expression
4. **Deep analyze references** ⚠️: Extract specific, concrete elements (see reference-images.md)
5. **Detect language**: Compare source, user input, EXTEND.md preference
6. **Determine output directory**: Per File Structure rules

**⚠️ People in Reference Images:**

If reference images contain **people** who should appear in the cover:

- **Model supports `--ref`** (default): Copy image to `refs/`, pass via `--ref` at generation. No description file needed — the model sees the face directly.
- **Model does NOT support `--ref`** (Jimeng, Seedream 3.0): Create `refs/ref-NN-{slug}.md` with per-character description (hair, glasses, skin tone, clothing). Embed as MUST/REQUIRED instructions in prompt text.

See [reference-images.md](references/workflow/reference-images.md) for full decision table.

### Step 2: Optional Dimension Confirmation (Skipped by Default)

- **Default**: Skip interactive 6-dimension confirmation and go straight to Step 3 using the active ASL Mode / Qihang style + WeChat `2.35:1` (`1:1` central safe zone) defaults (unless another aspect ratio was requested).
- **Only when explicitly requested (`--confirm`, custom style exploration) or genuinely ambiguous**: Use `AskUserQuestion` (see [references/workflow/confirm-options.md](references/workflow/confirm-options.md)) to resolve only the unclear choices in a single batched call.

### Step 3: Create Prompt

Save to `prompts/cover.md` (or `prompts/01-cover-[slug].md`). Template: [references/workflow/prompt-template.md](references/workflow/prompt-template.md)

**CRITICAL - References in Frontmatter**:
- Files saved to `refs/` → Add to frontmatter `references` list
- Style extracted verbally (no file) → Omit `references`, describe in body
- Before writing → Verify: `test -f refs/ref-NN-{slug}.{ext}`

**WeChat Safe-Zone Requirement**: For `2.35:1` covers, explicitly apply [references/wechat-cover-safety.md](references/wechat-cover-safety.md) so the title's identifying phrase and primary subject stay inside the central `1:1` safe area.

**Reference elements in body** MUST be detailed, prefixed with "MUST"/"REQUIRED", with integration approach.

### Step 4: Generate Image

1. **Backup existing** `cover.png` if regenerating
2. **Select backend** via the `## Image Generation Tools` rule at the top: auto-select directly; ask only if multiple non-native backends exist with no clear preference.
3. **Write the full final prompt** to `prompts/01-cover-[slug].md` (hard requirement) BEFORE invoking the backend.
4. **Process references** from prompt frontmatter:
   - `direct` usage → pass via `--ref` (use ref-capable backend)
   - `style`/`palette` → extract traits, append to prompt
5. **Generate**: Call the chosen backend with the prompt file, output path, aspect ratio.
   - **`codex-imagegen`**: see [references/codex-imagegen.md](references/codex-imagegen.md) for the invocation contract.
   - **Codex `imagegen` (native)** or other runtime-native tools / `baoyu-image-gen` skill: per `## Image Generation Tools` above.
6. On failure: auto-retry once

### Step 5: Completion Report

Verify the rendered image visually (full `2.35:1` banner, central `1:1` crop, readable title text, avatar fidelity with no stray facial blue dot/mole), then report:

```
Cover Generated!

Topic: [topic]
Style/Mode: [Qihang / ASL Mode default or custom dimensions]
Aspect: [ratio] (WeChat 1:1 safe-zone verified: yes/n.a.)
Title: [title or "visual only"]
Language: [lang] | Watermark: [enabled/disabled]
References: [N images or "extracted style" or "none"]
Location: [directory path]

Files:
✓ source-{slug}.{ext}
✓ prompts/01-cover-[slug].md
✓ cover.png
```

## Image Modification

| Action | Steps |
|--------|-------|
| **Regenerate** | Backup → Update prompt file FIRST → Regenerate |
| **Change dimension** | Backup → Update prompt with requested changes → Regenerate |

Text correction policy:

- If the title/subtitle is misspelled, garbled, hard to read, or visually weak, do not patch the bitmap with code.
- For text-correction regenerations, write a new prompt file and a new output path so the flawed candidate is preserved for comparison.
- Post-processing is limited to crop, resize, compression, or format conversion that does not alter text or the main composition.

## Composition Principles

- **Whitespace**: 40-60% breathing room
- **Visual anchor**: Main element centered or offset left
- **Characters**: Qihang hand-drawn ink avatar when using brand IP (natural expression matching the article, NO stray blue dot/mole on face); otherwise simplified silhouettes, NO realistic humans
- **Title**: Use exact title from user/source; never invent

For a WeChat Official Account `2.35:1` cover, always apply [references/wechat-cover-safety.md](references/wechat-cover-safety.md): keep the title's identifying phrase and essential subject inside the conservative central `1:1` safe area, then verify both the full banner and square crop.

## Changing Preferences

EXTEND.md lives at the path noted in **Step 0**. Three ways to change it:

- **Edit directly** — open EXTEND.md and change fields. Full schema: [references/config/preferences-schema.md](references/config/preferences-schema.md).
- **Reconfigure interactively** — delete EXTEND.md (or ask "reconfigure baoyu-cover-image preferences" / "重新配置"). The next run re-triggers first-time setup.
- **Common one-line edits**:
  - `preferred_image_backend: auto` — default; runtime-native tool wins, falls back to the only installed backend, asks only if multiple non-native are present.
  - `preferred_image_backend: codex-imagegen` — pin to Codex's built-in.
  - `preferred_image_backend: baoyu-image-gen` — pin to the baoyu-image-gen skill.
  - `preferred_image_backend: ask` — confirm backend every run.
  - `confirm_before_generate: true` — re-enable interactive 6-dimension confirmation before generation.
  - `watermark.enabled: true`, `preferred_type`, `preferred_palette`, `preferred_rendering`, `default_aspect`, `language` — customize defaults.

## References

**Dimensions**: [text.md](references/dimensions/text.md) | [mood.md](references/dimensions/mood.md) | [font.md](references/dimensions/font.md)
**Palettes**: [references/palettes/](references/palettes/)
**Renderings**: [references/renderings/](references/renderings/)
**Types**: [references/types.md](references/types.md)
**Auto-Selection**: [references/auto-selection.md](references/auto-selection.md)
**Style Presets**: [references/style-presets.md](references/style-presets.md)
**Compatibility**: [references/compatibility.md](references/compatibility.md)
**WeChat cover**: [references/wechat-cover-safety.md](references/wechat-cover-safety.md)
**Visual Elements**: [references/visual-elements.md](references/visual-elements.md)
**Workflow**: [confirm-options.md](references/workflow/confirm-options.md) | [prompt-template.md](references/workflow/prompt-template.md) | [reference-images.md](references/workflow/reference-images.md)
**Config**: [preferences-schema.md](references/config/preferences-schema.md) | [first-time-setup.md](references/config/first-time-setup.md) | [watermark-guide.md](references/config/watermark-guide.md)

## 运行依赖

- 必须有一个可用的位图生成后端：Codex 优先使用原生 `imagegen`；其他宿主使用自己的原生图像工具，或已配置 Provider 的 `baoyu-image-gen`。
- 只有选择 `codex-cli` 回退时才需要 `codex` 命令和有效登录。没有后端时保留封面 Prompt、构图和安全区说明，不用 SVG/HTML 冒充封面成品。

## 完成标准

- 完成本 Skill 正文中 Mode、Output、Handoff 或最终交付步骤声明的全部适用产物，不因它处在较大任务中而缩减。
- 执行正文已有的检查清单、视觉检查、平台兼容检查或事实检查；不适用项说明理由，失败项先在本 Skill 内返工。
- 返回用户可直接使用或交给下一个完整 Skill 的独立产物，并明确仍需用户授权的外部写入。
