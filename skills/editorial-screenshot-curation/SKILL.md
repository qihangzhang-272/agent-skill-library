---
name: editorial-screenshot-curation
description: >-
  Curate, capture, crop, and audit editorial webpage screenshots as visual evidence and
  reading-rhythm anchors. Use when planning, taking, cropping, or validating article
  screenshots (`type === "webpage_screenshot"`) to reject plain prose text walls and generic homepages.
---

# Editorial Screenshot Curation

截图是编辑部视觉证据与阅读节拍锚点。**网页截图除文字外必须具备第三方真实非自绘视觉元素，且严格符合正文文意**；宁缺毋滥，绝不为了凑图贴大段纯英文或泛介绍官网首页。

## 五类有效截图白名单（`archetype`）

1. `hero_portrait_title`（富视觉）：博客或深度长文首屏，必须含**人物肖像或强图形主视觉 + 文章大标题**；纯文字标题不截。
2. `data_chart_block`（富视觉）：原文/报告中的**关键数字对比卡片、增长曲线、真实产品数据界面**（如 `9x vs 60x` 增长对比区）。
3. `podcast_video_cover`（富视觉，**按文意按需选用，非必选**）：仅在正文明确引述播客或视频深度访谈时，截**播客封面 / 视频缩略图 / 嘉宾同框画面**；绝不为凑模态强塞无关播客，也不截纯文字逐字稿。
4. `case_or_diagram_visual`：引用产品能力、行业案例或机构阵营时，截原文的**产品界面、架构示意图、案例流转图或清晰 Logo 阵营矩阵**（裁掉周围大段散文）。
5. `smoking_gun_quote`：**唯一允许以文字为主的例外**，仅用于“官方条款/关键划界洞察”等不可替代的一手原话；须横屏大字号紧裁 + 克制高亮核心句，**单篇上限 `<= 1` 张**。

## 非教条第三方视觉锚点铁律与按文意选景

- **文章级门禁（`>= 3` 张生效）**：完整文章达到 `>= 3` 张截图时，须满足 **`nonQuoteCount >= 2`**（至少 `2` 张非引语视觉实图）与 **`richModalityCount >= 1`**（至少 `1` 张富视觉锚点：`hero_portrait_title`、`data_chart_block` 或契合文意按需选用的 `podcast_video_cover`）。**播客或视频封面不是必选项**，如 `1 × hero_portrait_title + 2 × case_or_diagram_visual`（0 引语 0 播客）同样合法通过；严禁通篇清一色浅白底文字，也严禁教条硬凑无关播客。`1–2` 张小清单保持向后兼容。
- **按文意选景（严禁硬塞）**：优先依据正文论点截取**官方文章视觉头图**、**产品界面 / 真实数据对比卡片**与**官方架构图 / 生态矩阵**；确有深度访谈且契合文意时再按需补入 `podcast_video_cover`；仅在确有不可替代官方原话时用至多 `1` 张 `smoking_gun_quote`。

## 四条硬驳回红线（Automatic Reject）

1. **纯字无锚点禁令**：除 `smoking_gun_quote` 外严禁纯文字墙。
2. **仅标题无图禁令**：纯文字标题不截。
3. **比例与清晰度门禁**：横屏宽幅 `1.55 <= w/h <= 2.60`（对齐 `1600 × 700` 或 `16:9`），宽度 `>= 1080px`，单图 `<= 1 MB`，无地址栏、弹窗或半截残行。
4. **严禁泛介绍官网首页充数**。

## 自检规范与可执行门禁

- 标杆正反例、组合范例与 Squint Test 规范见 [rubric-and-examples.md](./references/rubric-and-examples.md)。
- 落盘后运行门禁校验，除逐条核对尺寸、`sha256`、`archetype` 与 `visualAnchor` 外，脚本会在 JSON 结果中返回 `uniqueArchetypes`（有效模态去重升序数组）、`nonQuoteCount`（合法非引语实图数）与 `richModalityCount`（富视觉锚点数），并在 `checkedCount >= 3` 时强制校验 `non_quote_visuals`（`nonQuoteCount >= 2`）与 `rich_modality`（`richModalityCount >= 1`）：

```bash
node skills/editorial-screenshot-curation/scripts/audit-screenshot.mjs <path-to-manifest.json>
```
