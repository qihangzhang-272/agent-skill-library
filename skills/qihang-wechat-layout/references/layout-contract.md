# 启航排版契约

## 单一真源

`assets/qihang-editorial.json` 是主题 token 真源；`scripts/qihang-layout.ts` 把它编译成微信兼容的内联样式。预览和 Markdown 发布入口都必须调用该脚本，不允许各自维护一份 CSS。

`assets/qihang-style-catalog.json` 是个人组件样式与默认值真源；`scripts/qihang-layout.ts` 将默认值用于正式 HTML。目录不再生成独立效果工作台。

`scripts/build-publish-preview.ts` 只把已经生成的正式 HTML 包装为 677px 与 375px 双宽度质检页。它不编译第二套样式，也不能修改个人样式目录。

## 职责

- `qihang-wechat-layout`：正文排印、标题层级、引用、列表、代码、图注、图片外框与正式 HTML 结构门禁（禁表格、图文呼应与图注检查）。
- `editorial-visual-storytelling`：配图内容、形式、文案、位置和 Render owner。
- `baoyu-markdown-to-html`：保留成熟 Markdown、脚注、引用、Mermaid 与图片解析，并调用本主题生成预览。
- `baoyu-post-to-wechat`：调用同一主题生成微信 HTML，上传图片并保存草稿。

排版执行者按`editorial-presentation.md`在定稿原词上安排重点标记和阅读停顿；主题渲染器只消费这些标记，不能替作者补观点，也不能根据内容擅自增加卡片、金句、编号或图片。

## 视觉方向

- 暖纸米白只用于引用和解释区，不铺满整篇正文。
- 墨色深蓝承担正文与标题；钴蓝只承担主要信号；暖橙只标记人的动作或次级转折。
- H1 默认刊头双线，H2 默认编号底线，H3 使用荧光底线；备选只保留居中细线、居中栏目和衬线大引语。
- 引用默认居中金句；重点标签使用主色；有序列表使用双位编号；无序列表使用行内对勾；底部图注使用居中灰字（`12.5px`、`#64748B`、`margin: 6px auto 18px`）；公众号长文禁用 Markdown 表格（由 `scripts/audit-wechat-html.mjs` 拦截）。
- 正文重点收口为极简强调三件套（钴蓝粗体、钴蓝波浪下划线、钴蓝方括号），下线大片淡蓝高亮块；段落停顿使用钴蓝虚线。波浪线强调须用 `<span data-qihang-emphasis="wave">**...**</span>` 外包完整粗体块（勿将 `<span>` 放入 `**...**` 内以免被 `baoyu-md` 剥离）。选用语义和 Markdown 标记见 `editorial-presentation.md`，样式只由组件目录维护。
- 正文优先手机阅读，保持稳定留白，不使用负边距、外部字体、脚本和交互样式。
- 普通正文图片与常规演示 `.gif` 保持清楚、宽度稳定、圆角克制（带 `1px` 边框）；仅显式标注无缝角色的开篇签条 `.gif` 或纯白无缝图片免除边框与圆角，以纯白 `#FFFFFF` 无缝融页——统一用 `alt` 触发，如 `![航的杂谈地图｜开篇签条](../../../brand/intro-motion/intro-signature.gif)`（兼容 `data-qihang-image="seamless"` / `data-seamless`），**严禁**在本地路径后拼接 `#seamless` 或使用 `baoyu-md` 不支持的 `url "title"` 语法；图片里的内容由视觉计划决定，排版层不重写画内文字。
- 开篇品牌签条动效默认复用 `assets/intro-signature.gif`（`900 × 240`、`20 fps`、`79` 帧、`4.65s`、`hasNetscape=false` 一次定格、全帧纯白 `#FFFFFF` 无框融页，统一经 `alt` 含「开篇签条」触发无框样式），置于大标题下方、首段正文上方。

## 验收

1. `06-final.html` 含 `data-layout-theme="qihang-editorial"`。
2. HTML 中的 H2、strong、blockquote 已写入主题内联样式。
3. API dry-run 生成的发布 HTML 具有同一主题标记和关键样式。
4. 本地图片保留可上传路径，不转成 Base64 发布源。
5. 375px 移动端无横向溢出，标题、代码和长链接可换行，正文零 `<table>` 且非无缝配图通过 `scripts/audit-wechat-html.mjs` 图文呼应与图注检查。
6. 个人样式目录只包含正式可用组件，不包含实验主题、交互控制或预览卡片。
7. 发布任务生成 `06-final.preview.html`，其中没有主题、字号、间距或组件切换控件。
8. 预览发现断图、主题缺失或横向溢出时，停止发布并回到排版或资产 owner 修复。
9. 所选强调与分隔已实际渲染，正文没有制作回执或核验提醒；作者原词、主张与限定保持完整。微信粘贴后的样式保真与本地结构检查分别记录。
10. 若包含开篇品牌签条动效 `assets/intro-signature.gif`，预览须确认纯白无框融页；入微信草稿箱须经 `baoyu-post-to-wechat` 走 `material/add_material?type=image` 保帧上传，不得压平为静图。
