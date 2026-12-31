---
name: qihang-wechat-layout
description: Single-source “航的杂谈地图” WeChat theme compiler, editorial emphasis rules, and read-only dual-width (677px/375px) preview builder for existing HTML. Use for 公众号排版规范、个人主题真源、公众号重点标记（粗体／波浪下划线／方括号）or 既有微信 HTML 双宽只读预览. Preserve author wording; for full Markdown-to-HTML conversion or WeChat draft publishing, call `baoyu-markdown-to-html` or `baoyu-post-to-wechat`.
---

# 启航公众号排版（主题样式真源与既有 HTML 双宽预览组件）

提供“航的杂谈地图”个人公众号的**唯一主题样式真源**（`assets/qihang-editorial.json`、`assets/qihang-style-catalog.json`、`scripts/qihang-layout.ts`）、正文重点标注约定（`references/editorial-presentation.md`）以及**面向既有微信 HTML 的双宽只读质检预览器**（`scripts/build-publish-preview.ts`）。个人样式目录是配置；发布前预览是只读质检页，不是调样式工作台。

## 定位与单向依赖边界

- **组件角色**：本技能是纯下游主题样式真源与既有 HTML 双宽预览组件，不自带独立的 Markdown 解析与公众号草稿上传引擎。
- **单向依赖方向**：保持清晰单向依赖 `baoyu-markdown-to-html` / `baoyu-post-to-wechat` → `qihang-wechat-layout`；本技能不反向声明对转换或发布技能的依赖，避免形成依赖环。
- **完整业务入口**：
  - 从定稿 Markdown 转换生成带个人主题样式的正式 HTML：调用 `baoyu-markdown-to-html`（传 `--theme qihang-editorial --color "#2447D8"`）。
  - 从定稿 Markdown 或正式 HTML 提交公众号草稿箱：调用 `baoyu-post-to-wechat`（传 `--theme qihang-editorial --color "#2447D8"`）。
  - 独立使用本技能（无转换/发布技能同场时）：可完成正文重点标注审定、提供主题编译模块供外部调用，以及对**已有正式 HTML**运行 `scripts/build-publish-preview.ts` 生成 `677px / 375px` 双宽只读预览。

## When To Use

- 用户需要应用或核对“航的杂谈地图”个人公众号主题规范（`qihang-editorial`）与正文极简三件套强调规则。
- 已有正式微信 HTML，需要用 `scripts/build-publish-preview.ts` 生成 `677px / 375px` 只读质检页检查断图、主题标记、层级和横向溢出。
- `baoyu-markdown-to-html` 或 `baoyu-post-to-wechat` 渲染 `qihang-editorial` 主题时，作为共享样式真源被调用。

## Core Rule

本技能拥有视觉排版规范、样式真源与既有 HTML 双宽预览，不拥有作者观点、配图判断、Markdown 编译或草稿发布。可以在定稿原词上添加强调标记和段落分隔；不得改写句子、标题层级、引用内容、图片顺序或 `05.5-visual-plan.md`；Markdown 转 HTML 由 `baoyu-markdown-to-html` 负责，草稿发布由 `baoyu-post-to-wechat` 负责。

## How To Apply

1. **正文重点标注**：阅读 [编辑呈现约定](references/editorial-presentation.md)，在定稿 Markdown（完整公众号项目中通常是 `06-final.md`）原词上主动配齐极简强调三件套与段落虚线分隔，不等待作者逐个指定组件，并严格遵循「克制用墨原则（不做机械量化，重阅读呼吸感）」：白纸黑字占绝对主体、一屏最多亮 1–2 处、不整句/跨行大段加粗、波浪下划线全篇只留 2–3 处、三种样式不叠穿。
2. **Markdown 转正式 HTML（由转换入口执行）**：需要从 Markdown 编译正式 HTML 时，调用 `baoyu-markdown-to-html`（`--theme qihang-editorial --color "#2447D8"`）；它会自动加载本技能的 `scripts/qihang-layout.ts` 生成同名 HTML。若当前环境未投影 `baoyu-markdown-to-html`，明确提示缺口，不伪造已生成正式 HTML。
3. **HTML 门禁与双宽只读预览（本技能独立可执行）**：
   - 先对正式 HTML 运行零依赖门禁：`node scripts/audit-wechat-html.mjs <06-final.html> [--manifest <assets/manifest.json>]`，拦截 `<table>` 以及缺失上下文图注/正文解析的正文配图（未通过直接非零退出）。
   - 再运行 `bun scripts/build-publish-preview.ts --html <06-final.html> [--manifest <assets/manifest.json>]`（或直接用 Node 24+ 运行），生成同目录的 `06-final.preview.html`，只读检查 677px 与 375px 阅读宽度、断图、表格禁止、图文呼应与图注、层级和横向溢出。
4. **发布入口衔接**：预览与技术检查通过后，若用户明确授权进入草稿箱，API / 远程 API 发布优先直接将已验收的正式 HTML（如 `06-final.html`，**切勿**传入 `06-final.preview.html` 预览外壳）交给 `baoyu-post-to-wechat`（`wechat-api.ts 06-final.html`），原样复用预览所见 HTML 并自动上传本地图片与读取同目录 `.md` 元数据，避免二次渲染漂移；若从 Markdown 直接发布（如浏览器模式或未预渲染场景），则传入同一 Markdown（`--theme qihang-editorial --color "#2447D8"`）共用本技能同一份 `scripts/qihang-layout.ts`，不得另维护第二套 CSS。
5. **发布回执**：若进入草稿箱，在发布回执中记录主题、主色、图片数、预览检查和草稿结果。

## Personal Style Rule

- `assets/qihang-style-catalog.json` 是个人组件样式与默认值真源；只服务正式渲染，不向预览页提供交互控制。
- 默认发布样式：H1 刊头双线、H2 编号底线、H3 荧光底线、引用居中金句、极简强调三件套（正文钴蓝粗体、钴蓝波浪下划线、钴蓝方括号）、虚线分隔、有序列表双位编号、无序列表行内对勾、居中灰字图注（`12.5px`、`#64748B`、上边距 `6px`、下边距 `18px`）。禁用大片淡蓝高亮块堆砌；按文意搭配，不要求每篇用满组件。波浪线强调直接使用 `<span data-qihang-emphasis="wave">...</span>`（如极少数确需加粗兼容时也须外包而非内嵌进 `**...**`，以免被 `baoyu-md` 剥离）。
- **克制用墨原则（不做机械量化，重阅读呼吸感）**：详见 [编辑呈现约定](references/editorial-presentation.md)——白纸黑字占绝对主体，375px 手机屏内一屏最多亮 1–2 处，平铺叙述段允许 0 特殊排版；钴蓝粗体只点 6–15 字的关键判断短语或半句结论，绝不整句或跨行大段涂蓝；波浪下划线全篇只留给 2–3 句核心转折/金句，方括号只框真正需要拎出的专有概念，同一短语或同一短段内绝不叠穿粗体、波浪线与方括号；坚持宁缺毋滥，不设死板字数百分比指标。
- **公众号长文禁用 Markdown 表格**：不再提供或推荐表格组件，任何对比/分级信息改用编号分点段落、无序清单、对比句式或信息清晰的实拍/结构图；`scripts/audit-wechat-html.mjs` 与 `scripts/build-publish-preview.ts` 会自动拦截 `<table>`。
- **正文配图与图注呼应**：除显式无缝品牌签条外，正文配图应紧跟 10 字以上的上下文底部小字图注（Markdown 图片正下方紧跟斜体短行、`data-qihang-caption="true"` 或 `<figcaption>`），或在紧邻正文明确解析该图与论述的关联；极简博客头图（`hero_portrait_title`）强制配底部图注。
- 无缝图片规则：仅显式标注无缝/签条角色的图片免除 `1px` 边框与圆角，使用纯白 `#FFFFFF` 无缝融页——统一用 `alt` 触发，例如 `![航的杂谈地图｜开篇签条](../../../brand/intro-motion/intro-signature.gif)`（也兼容已有 HTML 的 `data-qihang-image="seamless"` / `data-seamless`）。**严禁**在本地路径后拼接 `#seamless` 或使用 `baoyu-md` 不支持的 `url "title"` 语法。**普通正文演示 `.gif` 不按后缀一刀切去框**，保持正常带框质感与完整动效。
- 可切换备选：H1 居中细线、H2 居中栏目、引用衬线大引语。
- 未确认的组件效果、主题实验、字体滑杆和间距滑杆不进入目录。
- 开篇品牌签条动效：“航的杂谈地图”文章默认在大标题下方、首段正文上方嵌入 `![航的杂谈地图｜开篇签条](../../../brand/intro-motion/intro-signature.gif)`（`900 × 240`、`20 fps`、`79` 帧、`4.65s`、`hasNetscape=false` 一次优雅定格、全帧纯白 `#FFFFFF` 无框融页）；推送微信草稿箱时经 `baoyu-post-to-wechat` 走 `material/add_material?type=image` 永久素材保帧上传，严禁转静图。

## Interface

- **独立组件输入**：已定稿 Markdown（仅做重点标注时）、或已生成的正式微信 HTML（运行 `scripts/build-publish-preview.ts` 时）、可选主色。
- **独立组件输出**：共享主题编译模块（`scripts/qihang-layout.ts`）与面向既有 HTML 的双宽只读预览页（`*.preview.html`）。
- **完整 Markdown→HTML 入口**：调用 `baoyu-markdown-to-html`（单向依赖本技能）。
- **完整发布入口**：预览检查通过后调用 `baoyu-post-to-wechat`（单向依赖本技能）。

## 何时不该用

- 正文尚未定稿：交给 `public-account-writing-style`。
- 需要判断是否配图、画面形式或画内文案：交给 `editorial-visual-storytelling`。
- 只生成封面、漫画、信息图或图解：调用对应视觉技能。
- 需要把 Markdown 编译为正式 HTML：调用 `baoyu-markdown-to-html`。
- 需要执行微信 API 或浏览器草稿发布：调用 `baoyu-post-to-wechat`。

## References

- `references/editorial-presentation.md` - 公众号排版时读取：作者已确认的重点样式、主动标记职责、成品文案与检查点。
- `references/layout-contract.md` - 主题真源、组件职责和验收标准。
- `references/publish-preview.md` - 发布前只读预览页的边界、用法和停止条件。
- `references/provenance.md` - 外部项目启发、许可证边界和独立实现说明。

## 运行依赖

- 个人主题编译模块（`scripts/qihang-layout.ts`）与既有 HTML 发布前预览脚本（`scripts/build-publish-preview.ts`）需要 `bun`，没有 Bun 时使用 `npx -y bun`。
- 从 Markdown 生成正式 HTML 属于 `baoyu-markdown-to-html` 的入口能力；进入草稿箱属于 `baoyu-post-to-wechat` 的入口能力。本技能不反向依赖它们；当这些上游入口未投影时，本技能只执行主题真源提供、重点标注与既有 HTML 双宽预览，如实报告缺口。

## 完成标准

- 只接收已经定稿的 Markdown 或已生成的正式 HTML；排版过程不得擅自改写正文、补观点或制造新事实。
- 重点标记与段落分隔已按文意安排；实际 HTML 包含所选样式，成品中没有给执行者看的制作备注。不能用“主题已加载”代替重点呈现检查。
- 正式 HTML 与发布前预览必须来自同一份样式真源，标题、引用、列表、图注、图片和重点标记均能在微信编辑器约束下稳定呈现；正文不得出现 `<table>`（通过 `scripts/audit-wechat-html.mjs` 验证）。
- 普通正文 `.gif` 保持正常边框与动效；仅显式标注无缝角色的开篇签条或纯白插图应用 `data-qihang-image="seamless"` 无框纯白样式。
- 所有本地图片已解析并可见，图片顺序、上下文图注和正文图文解析一致（`scripts/audit-wechat-html.mjs` 绿灯）；缺图时明确指出位置，不用空白装饰假装完成。
- 发布前预览必须完成可读性、溢出、图片加载、移动端节奏和微信兼容性检查；不依赖会被公众号过滤的脚本或动效维持核心表达。
- 只有用户明确授权进入草稿箱时才交由 `baoyu-post-to-wechat` 执行发布；未授权时停在可检查的 HTML 与只读预览。
- 在 Mode 内调用与独立调用执行相同标准；无法满足的项目必须说明缺口与影响，不得伪造完成。
