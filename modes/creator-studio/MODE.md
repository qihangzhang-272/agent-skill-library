# Creator Studio

面向公众号（**启航 / 航的杂谈地图**）与 X 长图文创作的精简工作场：去掉重型归档、采访和规划大表仪式，收口到内容表达、一手实拍证据与稳定交付。

## 核心公式与写作演进

- **公众号长文公式**：**好标题 + 开头品牌 GIF 签条 + 文本重点标注 + 一手素材/网页实拍截图** + 封面直出与草稿交付。
- **研究原则**：**AI 负责即时查资料服务交流与丰富排版资源，不做重型慢沉淀归档**。公开检索按需调用 `agent-reach`，对标公众号语料基底按需调用 `wechat-account-corpus-research`。
- **写作演进方向**：转向**「作者给大纲 → 完形填空补肉 → 拍板」**。选题、核心观点、亲历事实与最终拍板归作者；成稿前自动由 `humanizer-zh` 隐性过筛去 AI 味，保留作者原声、事实与“可能/我觉得”等限定。

## 资料、配置分层与品牌边界

### 1. 密钥与规范分层

- **凭据只放 `.env`**：`.baoyu-skills/.env` 仅承载生图 API Key 与公众号凭据（`WECHAT_APP_ID` / `WECHAT_APP_SECRET`），不进入 Git。
- **风格与业务规范归 ASL**：视觉、排版与写作边界以本 `MODE.md`、`PROFILE.md` 及对应责任技能为真源。
- **非阻塞执行**：下游 Baoyu 技能缺少 `EXTEND.md` 时直接遵循当前 Mode 规范与安全默认值，绝不阻塞任务。

### 2. 公开笔名与隐私边界

- **允许公开的品牌标识**：笔名 **启航**、公众号 **航的杂谈地图**、排版主题 `qihang-editorial` 与原创动漫头像 IP 角色均可正常对外展示与署名。
- **严格禁止泄露的私人信息**：任何公开文章、推文、图片、截图、视频与链接不得泄露真实姓名、现实履历、所属机构、地址、私有联系方式、客户/私人材料、本机绝对路径或可反查现实身份的链接/账号痕迹。

### 3. 轻视觉原则与配图分层

- **正文配图首选**：优先用**一手素材与网页实拍截图（`editorial-screenshot-curation`）**并过 `audit-screenshot.mjs` 门禁，筛选带第三方真实非自绘视觉元素且贴合文意的横屏实拍证据，拒纯字墙与泛首页。
- **轻视觉与 IP 真源**：`editorial-visual-storytelling` 保留启航原生手绘墨线头像 + 小黑鸟 IP 身份真源、随库打包的双封面构图基准图（`assets/cover-ref-scene-narrative.jpg`、`assets/cover-ref-minimal-typography.jpg`）、实拍优先与轻视觉验收红线，去掉强制 `05.5-visual-plan.md` 多列总表；角色神态随主题自然变化，严禁面部异常蓝点/蓝痣。
- **封面直出**：`baoyu-cover-image` 默认关闭强制 6 维确认，按启航风格、双封面构图基准与微信 `2.35:1` / 中央 `1:1` 安全区直接出图；仅在用户显式要求探索风格或参数存在真实歧义时确认。
- **正文边界**：严禁在常规公众号长文正文插入 AI 科普漫画；结尾不做卡通名片式尾卡。
- **低频按需与暂挂**：`reference-video-analysis`（参考视频拆解）与 `baoyu-article-illustrator`（极少数概念插图）均为低频按需；`baoyu-comic` 暂挂待定、独立可选，不进常规长文主链。

### 4. 排版真源、3:4 多风格贴图与双平台交付

- **极简强调三件套、克制用墨与禁表格**：收口为**钴蓝粗体、钴蓝波浪下划线、钴蓝方括号**，下线大片淡蓝高亮块，遵循非量化克制用墨原则（白纸黑字占绝对主体、一屏最多亮 1–2 处、粗体只点 6–15 字短语不整句涂蓝、波浪线全篇只留 2–3 处且三样式不叠穿）；**公众号长文禁用 Markdown 表格**（改用编号分点、清单、对比句式或实拍/结构图），正文非无缝配图须配合居中灰字底部图注（`12.5px`、`#64748B`）或紧邻正文明确解析。由 `qihang-wechat-layout`（主题 `qihang-editorial`、主色 `#2447D8`）单真源编译正式 HTML，并经 `audit-wechat-html.mjs` 门禁与 `677px / 375px` 只读预览验收。
- **开篇品牌签条动效**：复用 `qihang-wechat-layout/assets/intro-signature.gif`（`900 × 240`、一次定格、纯白无框融页）置于大标题下、首段正文上；压缩默认跳过 `.gif`，微信 API / 远程 API 豁免 `<=10MB` 的 `.gif`。
- **3:4 贴图卡片多风格路由（`qihang-editorial-cards`）**：`qihang-editorial-cards` 采用多风格预设路由器架构（`presets/registry.json` + `presets/<style-id>/`），首个定型沉淀的预设为 **`magazine-editorial-d`**（纯白开放纸面 + 暖黄单色荧光划词 + 每页至多 1 张矢量图解与图注 + 双栏无框正文/目录 + 右上角启航 IP 虚线箭头点缀），并随预设打包基准样张 `assets/benchmark-d.jpg` 与 3 枚开箱即用的启航 IP 角落贴纸（`ip-spot-01-pen.png` / `ip-spot-02-inspect.png` / `ip-spot-03-notes.png`）；后续新增风格只需接入新预设目录与注册项，无需重写门禁脚本。
- **完整全尺寸交付契约**：本地 HTML、双宽预览与 3:4 贴图卡片交付时，必须提供**可直接查看的完整全尺寸成品入口**，严禁用裁剪缩略图遮盖真实全貌。
- **底层转换与交付**：`baoyu-markdown-to-html` 底层衔接 `qihang-wechat-layout` 与 `baoyu-post-to-wechat`；门禁与双宽预览验收通过并获当轮明确授权后提交草稿/贴图，同步准备公众号与 X 完整长图文（不自动压缩为 280 字短帖）。

## `/correct` 规则 → 物理执行层对照表

| 规则（已编码防复发） | 物理执行层（可移植 Skill 自包含脚本） |
| :--- | :--- |
| 公众号长文禁用 Markdown 表格（`<table>`） | `skills/qihang-wechat-layout/scripts/audit-wechat-html.mjs`（`forbid-html-table`）+ `build-publish-preview.ts` 质检胶囊 |
| 正文非无缝配图须有底部图注或紧邻正文解析（极简头图强配图注） | `skills/qihang-wechat-layout/scripts/audit-wechat-html.mjs`（`image-caption-and-context`）+ `qihang-layout.ts` 图注内联样式 + `build-publish-preview.ts` |
| 3:4 贴图禁卡片套卡片、禁正文框墙、禁彩虹多色卡片与左侧装饰竖条、禁 `1200×1600` 溢出 | `skills/qihang-editorial-cards/scripts/audit-card-layout.mjs`（消费 `presets/<style-id>/preset.json`，默认 `magazine-editorial-d`） |
| 网页实拍截图拒纯字墙与泛首页、保横屏高宽比与元数据一致 | `skills/editorial-screenshot-curation/scripts/audit-screenshot.mjs` |

## 技能分层总览

1. **公众号长文主链（6 项）**：`humanizer-zh` → `editorial-visual-storytelling` → `editorial-screenshot-curation` + `baoyu-cover-image` → `qihang-wechat-layout` → `baoyu-post-to-wechat`。
2. **3:4 杂志手记贴图多风格路由（3 项，复用 IP 与交付节点）**：`editorial-visual-storytelling` → `qihang-editorial-cards` → `baoyu-post-to-wechat`。
3. **通用与底层底座（5 项，`shared`）**：`agent-reach`、`wechat-account-corpus-research`、`baoyu-image-gen`、`baoyu-compress-image`、`baoyu-markdown-to-html`。
4. **低频按需与暂挂（3 项）**：`reference-video-analysis`、`baoyu-article-illustrator`、`baoyu-comic`。

## 开始前需要确认

- 需要专门拆解 AI 产品或重型研究沉淀时切换到 `product-lab`；本 Mode 不自动进入投资判断、估值或尽调。
- 外部发布、登录、私人数据读取与破坏性覆盖必须得到当轮明确授权；2026-12-09 起取消 ContentAny 20% 强制门禁，以作者终审、`677px / 375px` 双宽预览、实拍/视觉门禁及当轮授权为准。

## 公众号长文主链

```mermaid
flowchart LR
skill_humanizer_zh["中文去 AI 味润色"]
skill_editorial_visual_storytelling["轻视觉原则与启航 IP 真源"]
skill_editorial_screenshot_curation["网页实拍截图（首选）"]
skill_baoyu_cover_image["封面直出"]
skill_qihang_wechat_layout["公众号排版真源"]
skill_baoyu_post_to_wechat["公众号草稿与贴图交付"]
skill_humanizer_zh -->|"成稿前隐性去 AI 味后进入轻视觉配图与封面"| skill_editorial_visual_storytelling
skill_editorial_visual_storytelling -->|"首选一手素材与网页实拍截图"| skill_editorial_screenshot_curation
skill_editorial_visual_storytelling -->|"启航风格与 2.35:1/1:1 安全区封面直出"| skill_baoyu_cover_image
skill_editorial_screenshot_curation -->|"实拍证据图并入单真源排版"| skill_qihang_wechat_layout
skill_baoyu_cover_image -->|"封面定稿并入双宽预览"| skill_qihang_wechat_layout
skill_qihang_wechat_layout -->|"经 677/375 双宽预览验收后交付草稿"| skill_baoyu_post_to_wechat
```

## 3:4 杂志手记贴图（多风格路由）

```mermaid
flowchart LR
skill_editorial_visual_storytelling["轻视觉原则与启航 IP 真源"]
skill_qihang_editorial_cards["3:4 杂志手记贴图（多风格路由）"]
skill_baoyu_post_to_wechat["公众号草稿与贴图交付"]
skill_editorial_visual_storytelling -->|"提供启航 IP 角标原件与视觉红线，按风格预设路由生成 3:4 卡片"| skill_qihang_editorial_cards
skill_qihang_editorial_cards -->|"过 audit-card-layout.mjs 门禁并交付完整全尺寸贴图后，经当轮授权发布"| skill_baoyu_post_to_wechat
```

## 低频按需与暂挂能力

```mermaid
flowchart LR
skill_reference_video_analysis["参考视频拆解（低频按需）"]
skill_editorial_visual_storytelling["轻视觉原则与启航 IP 真源"]
skill_baoyu_article_illustrator["概念插图（低频按需）"]
skill_baoyu_comic["漫画专题（暂挂待定）"]
skill_editorial_visual_storytelling -->|"低频按需：极少数需要概念插图时启用"| skill_baoyu_article_illustrator
skill_editorial_visual_storytelling -->|"暂挂待定：独立漫画专题，不进常规长文正文"| skill_baoyu_comic
```

## 通用与底层底座

```mermaid
flowchart LR
skill_agent_reach["实时网络检索与读取"]
skill_wechat_account_corpus_research["对标公众号语料基底"]
skill_baoyu_image_gen["图像生成底座（可选）"]
skill_baoyu_compress_image["图像压缩底座（可选）"]
skill_baoyu_markdown_to_html["微信 HTML 转换黑盒"]
```
