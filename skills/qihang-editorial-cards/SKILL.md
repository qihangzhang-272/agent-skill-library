---
name: qihang-editorial-cards
description: Multi-style preset router and layout quality gate for 3:4 (1200x1600) WeChat image-text and social editorial knowledge cards with Qihang IP spot stickers. Use when generating 微信贴图卡片、3:4 杂志手记卡片、多风格贴图排版 or auditing HTML/SVG editorial card layouts before export. Defaults to the settled `magazine-editorial-d` preset and supports plugging in future style presets via `presets/<style-id>/` and `presets/registry.json`.
---

# 启航 3:4 编辑贴图卡片（多风格预设路由与布局门禁）

本技能负责将技术拆解、观点笔记或长文精华转为 `3:4`（`1200 × 1600`）高精度 HTML/SVG 微信贴图与社交知识卡片，并通过**多风格预设路由 + 统一规则门禁引擎（`scripts/audit-card-layout.mjs`）**把高复用风格沉淀为可执行契约，避免卡片套卡片、正文框墙和彩虹多色失控。

## 多风格预设路由架构（Style Preset Router）

`magazine-editorial-d` 只是首个定型沉淀的风格预设；后续可按内容气质继续接入更多风格，无需重写门禁脚本。

1. **读取注册表**：先读 `presets/registry.json`，按用户显式指定或 `routeSignals` 选择目标预设；未指定时默认路由到 `defaultPreset`（当前为 `magazine-editorial-d`）。
2. **加载风格真源**：读取所选预设目录下的四件套：
   - `presets/<style-id>/preset.json`：画布尺寸、布局红线、色板白名单、基准样张路径（`benchmarkImage`）与内置可复用 IP 角标清单（`bundledIpSpots`），供 `audit-card-layout.mjs` 消费。
   - `presets/<style-id>/tokens.css`：单一 CSS Token 与排版原语。
   - `presets/<style-id>/template-reference.html`：已过门禁且直连真实 IP 角标的 1:1 完整参考页。
   - `presets/<style-id>/assets/`：随 Skill 打包的基准样张（如 `benchmark-d.jpg`）与开箱即用的启航 IP 角落贴纸原件（`ip-spot-*.png`）。
3. **接入新风格（零引擎改动）**：
   - 新建 `presets/<new-style-id>/` 目录，放入 `preset.json`、`tokens.css` 与通过门禁的 `template-reference.html`。
   - 在 `presets/registry.json` 的 `presets` 数组中登记 `id`、`name`、`status`、`summary`、`routeSignals`、`presetDir`。
   - 运行 `node scripts/audit-card-layout.mjs presets/<new-style-id>/template-reference.html --preset <new-style-id>` 验证 100% 绿灯。

## 首个沉淀预设：`magazine-editorial-d`（杂志手记风 D）

以 2026-12-31 确认并随预设打包的基准样张 `presets/magazine-editorial-d/assets/benchmark-d.jpg` 为 1:1 视觉锚点（开工前先实际打开查看），核心特征如下：

- **纯白开放纸面**：画布 `1200 × 1600`，纯白纸底（`#FFFFFF`），正文、目录与拆解要点直接落在白纸上，靠双栏网格、首字下沉、编号、细灰横线与留白建立层级——**严禁**用彩色或灰底圆角框把正文包成卡片墙。
- **克制色板**：正文字体与细线使用墨黑/中性灰；页内正文仅保留**单一暖黄荧光笔标记**（`#fce373` / `#fde68a`）作重点划词；语义强调色（钴蓝、软红、浅黄）**仅允许出现在每页至多 1 个的顶层矢量 `<svg>` 示意图中**，严禁在正文或列表区铺绿/蓝/橙/米黄等多色卡片。
- **零嵌套卡片**：`<svg>` 外部严禁卡片套卡片（`maxCardNestingDepth: 1`），严禁左侧粗装饰竖条（No Left Accent Stripe）。
- **单页至多 1 个主图解 + 图注**：主图解用顶层 `<svg>` 绘制并紧跟 `图 X.X ...` 说明。
- **启航 IP 角落手绘点缀（开箱直复用）**：右上角保留启航 IP 小人角标与手绘虚线弯箭头指向主标题。预设内置 3 枚纯白底启航 IP 角标贴纸（见 `preset.json` 的 `bundledIpSpots`），默认按页轮换直接复用，无需每篇重复生图：
  - `assets/ip-spot-01-pen.png`（执笔讲解）：封面索引页、核心结论开篇页或机制讲解页。
  - `assets/ip-spot-02-inspect.png`（放大镜+小黑鸟核查）：拆解对照页、源码/证据核查页或对比分析页。
  - `assets/ip-spot-03-notes.png`（抱手记本提醒）：实战清单页、搭建顺序页、评估尺子或收尾提醒页。
  仅在主题明确需要全新动作时，再按 `editorial-visual-storytelling` 的形象真源与面部干净无蓝点红线补充生成。

## 执行流程与强制门禁

1. **确定风格与页数**：查 `presets/registry.json` 选中预设（默认 `magazine-editorial-d`），实际打开查看 `presets/<style-id>/assets/benchmark-d.jpg` 对齐版式与留白基准，再拆分每页的单一主旨、主图解与白纸排版栏位。
2. **复用内置 IP 角标（默认零等待）**：默认直接复用 `presets/<style-id>/assets/ip-spot-*.png`（按 `preset.json` 的 `bundledIpSpots` 推荐场景轮换使用，避免相邻页重复同一姿势）；仅在明确需要新姿势时再调用生图工具并严守面部无蓝点红线。
3. **编写 HTML/SVG 页面**：引入对应预设的 `tokens.css` 约束，确保单页尺寸严格 `1200 × 1600` 无溢出。
4. **交付前强制跑门禁（阻塞关）**：
   ```bash
   node scripts/audit-card-layout.mjs <card.html-or-dir> --preset magazine-editorial-d
   ```
   脚本自动调用本机无头 Chrome/Edge（CDP）读取真实计算样式与边界盒（无浏览器时降级静态检查并显式标注 `mode: "static-fallback"`），校验：
   - `no-nested-cards`（禁卡片套卡片）
   - `no-prose-card-walls`（白纸开放预设下禁正文框墙与过高着色面积）
   - `palette-whitelist`（色板白名单，拦截彩虹多色底框）
   - `no-left-accent-stripe`（禁左侧装饰竖条）
   - `dimensions-and-overflow`（`1200 × 1600` 零溢出）
   任何 FAIL 均非零退出，必须修至全绿后再导出 PNG。
5. **完整全尺寸交付契约**：导出 `1200 × 1600` 完整 PNG 与源 HTML，向作者交付**可直接查看的完整全尺寸卡片/页面入口**，严禁用裁剪缩略图遮盖真实全貌。
6. **发布衔接**：仅在当轮明确授权下交由 `baoyu-post-to-wechat` 执行微信贴图发布。

## 何时不该用

- 常规公众号长文排版与 `677px / 375px` 双宽预览：使用 `qihang-wechat-layout`。
- 公众号 2.35:1 横幅封面图：使用 `baoyu-cover-image`。
- 公众号长文正文一手网页实拍证据截图：使用 `editorial-screenshot-curation`。

## 运行依赖

- `scripts/audit-card-layout.mjs` 零第三方 npm 依赖（仅使用 Node.js 22+/24+ 原生 ESM 与内置 WebSocket）。
- 优先使用本机 Chrome / Edge（支持通过 `CHROME_PATH` 环境变量覆盖）进行真实计算样式校验；无浏览器环境时自动降级静态检查并标明模式。

## 完成标准

- 所选预设来自 `presets/registry.json`，未绕过预设契约临时拼凑多色卡片墙。
- 所有输出卡片 HTML 均已通过 `node scripts/audit-card-layout.mjs <target> --preset <style-id>`（退出码 0）。
- 每张卡片均导出完整 `1200 × 1600` 成品并交付可直接查看的全尺寸入口，不泄露本机绝对路径或隐私信息。
