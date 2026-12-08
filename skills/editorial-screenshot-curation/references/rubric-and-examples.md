# 有效截图标杆正反例与非教条视觉门禁规范

## 5 类标杆正例（Pass Benchmarks）

1. `hero_portrait_title`（富视觉）：**《The Next Era of Notion》首屏**——人物肖像与文章大标题同框，一眼交代主角与主题，避免纯文字首屏的单调。
2. `data_chart_block`（富视觉）：**`9x vs 60x` 增长对比卡片/图表区**——用超大核心数字与趋势对比图直接承载论据，读者无需通读长段英文。
3. `podcast_video_cover`（富视觉，**按文意按需选用，非必选**）：**Every Podcast（Ivan Zhao）播客访谈封面/嘉宾画面**——仅在正文确有深度访谈引用时呈现节目视觉身份，严禁强塞无关播客或用纯文字逐字稿截图替代。
4. `case_or_diagram_visual`：**Foundation Capital Context Graph 架构示意图/产品界面或清晰 Logo 阵营矩阵**——紧裁界面、结构图或阵营 Logo 块，裁净周围大段散文。
5. `smoking_gun_quote`：**开放生产资料 vs 锁死私人记忆的官方原文划界核心洞察句**——横屏大字号紧裁 + 克制高亮聚焦核心句，**单篇上限 `<= 1` 张**。

## 非教条第三方视觉锚点铁律与组合范例

核心铁律：**网页截图除文字外必须具备第三方真实非自绘视觉元素，且严格符合正文文意**。**播客或视频封面不是必选项**，绝不为凑齐模态硬塞无关播客，也严禁通篇清一色浅白底文字或无富视觉锚点。当完整文章截图数量 `>= 3` 张时，必须同时满足：
- **非引语视觉实图**：`nonQuoteCount >= 2`（合法且非 `smoking_gun_quote` 的截图不少于 2 张，触发 `non_quote_visuals` 检查）。
- **富视觉锚点**：`richModalityCount >= 1`（至少含 1 张 `hero_portrait_title`、`data_chart_block` 或按文意按需选用的 `podcast_video_cover`，触发 `rich_modality` 检查）。
- **小清单兼容**：`1–2` 张截图不触发文章级门禁，保留轻量局部校验兼容性。

**组合正反例**：
- **0 引语 0 播客正例（Pass）**：`1 × hero_portrait_title`（官方文章视觉头图）+ `2 × case_or_diagram_visual`（真实产品界面 + 官方架构图）→ `nonQuoteCount === 3`、`richModalityCount === 1`，完全符合文意且不硬凑引语或播客，**PASS**。
- **混合多证据正例（Pass）**：`data_chart_block`（增长对比卡片）+ `case_or_diagram_visual`（生态矩阵/架构图）+ `smoking_gun_quote`（1 张核心划界句）→ `nonQuoteCount === 2`、`richModalityCount === 1`，**PASS**。
- **缺富视觉锚点反例（Reject）**：`2 × case_or_diagram_visual` + `1 × smoking_gun_quote` → 全篇只有浅白底图表与文字，缺少富视觉锚点（`nonQuoteCount === 2`、`richModalityCount === 0`），触发 `rich_modality` 驳回。
- **引语过量反例（Reject）**：`1 × hero_portrait_title` + `2 × smoking_gun_quote` → `nonQuoteCount === 1`（`< 2`）且 `smokingGunCount === 2`，同时触发 `non_quote_visuals` 与 `smoking_gun_quote` 驳回。

## 4 类单图硬驳回反例（Reject）

1. **纯文字标题**：仅包含大号文字标题与日期署名、缺少人物肖像或强主视觉的文章首屏。
2. **竖屏整页英文墙**：如 `1472 × 2580` 细长竖图或满屏英文散文段落，手机阅读压缩失真且打断节拍。
3. **泛介绍官网首页**：仅展示通用营销标语与顶部导航、无法直接印证正文论点的官网首页。
4. **带污染边缘的全屏截屏**：包含浏览器地址栏、标签页、Cookie/登录弹窗或上下半截残行文字。

## Squint Test（眯眼节奏自检）与门禁字段

- **Squint Test**：将截图缩至手机屏宽（约 `375px`）眯眼看 2 秒。若画面只剩密麻灰字而看不到主视觉、核心数字或图形锚点，直接判为无效并重裁或舍弃。
- **聚焦标注规范**：仅在 `smoking_gun_quote` 或关键数据区，用 **1 处**细框或轻度淡色高亮标出核心句/核心数字；禁止多色涂鸦或遮挡原文。
- **Manifest 输出字段**：`audit-screenshot.mjs` 要求每条 `type === "webpage_screenshot"` 填写合法 `archetype` 与 `visualAnchor`，并在输出中统计 `uniqueArchetypes`、`nonQuoteCount` 与 `richModalityCount`，当 `>= 3` 张时强制执行 `non_quote_visuals`（`nonQuoteCount >= 2`）与 `rich_modality`（`richModalityCount >= 1`）门禁。
