# Creator Studio

面向公众号（**启航 / 航的杂谈地图**）、X、长内容研究、视觉表达、排版交付，以及可选漫画专题与 PPT/课件分支的长期创作工作场。

## 适合做什么

公开信息与一手素材研究、真实账号语料调研、热点选题推荐、连续作者采访、编辑判断与成稿、中文去 AI 味润色、网页实拍截图策划与视觉表达、Markdown/HTML 排版、图片压缩与公众号/X 发布准备；此外支持独立的「漫画专题 Workflow」与「PPT/课件制作 Workflow」。各项工作可按需切入，不要求每次走完全部链条。

## 资料、配置分层与品牌边界

### 1. 密钥与规范分层（消除双轨冲突）

- **凭据只放 `.env`**：`.baoyu-skills/.env` 仅承载生图 API Key 与公众号凭据（`WECHAT_APP_ID` / `WECHAT_APP_SECRET`），不进入 Git。
- **风格与业务规范归 ASL**：视觉规范、排版规则与写作边界统一以本 `MODE.md`、`PROFILE.md` 及对应责任技能（如 `qihang-wechat-layout`、`editorial-screenshot-curation`、`editorial-visual-storytelling`）为真源。
- **非阻塞执行**：下游 Baoyu 技能缺少 `EXTEND.md` 时直接遵循当前 Mode 规范与安全默认值，绝不因缺少 `EXTEND.md` 中断任务。

### 2. 公开笔名与隐私边界

- **允许公开的品牌标识**：公开笔名 **启航**、公众号品牌 **航的杂谈地图**、排版主题 `qihang-editorial` 及已确认的原创动漫头像 IP 角色均可正常对外展示与署名。
- **严格禁止泄露的私人信息**：任何公开文章、推文、图片、截图、视频、下载包与链接都不得泄露作者个人真实姓名、现实履历、所属机构、地址、私有联系方式、客户或私人材料，也不得泄露本机绝对路径、私有元数据或可反查现实身份的私有链接/账号痕迹。

### 3. 公众号配图优先级与视觉技能分流

- **首选方式（网页实拍截图）**：公众号长文正文配图优先采用对应**网页实拍截图（`editorial-screenshot-curation`）**，辅以 `editorial-visual-storytelling` 负责视觉决策、插入位置与文案契约。
- **核心视觉原子器收口**：
  1. `editorial-screenshot-curation`：网页实拍截图首选与 `audit-screenshot.mjs` 门禁（带第三方真实非自绘视觉元素，拒纯文字墙与泛官网首页）；
  2. `baoyu-cover-image`：文章封面；
  3. `baoyu-diagram`：确定性代码渲染的架构图与流程图（杜绝位图中文乱码）；
  4. `baoyu-article-illustrator`：按上游视觉计划执行三层小标题零字概念底图或按需情境插图（不重复上游决策与问卷）。
- **明确分流的独立 Workflow**：
  - `baoyu-comic`：**移出公众号长文主链**，独立划为可选的「漫画专题 Workflow」（`comic-feature`），严禁在常规公众号长文正文中间插入 AI 科普漫画。
  - `build-visual-teaching`：**移出公众号长文主链**，独立划为可选的「PPT/课件制作 Workflow」（`teaching-slides`）；其 2026-10-05 实战验收经验（先写具体对象与动作 + 逐字对照审校定稿、逐关系对照原文查二次概括）已吸收进统一视觉核查规则。
- **可选项**：`baoyu-infographic`（总览海报信息图）、`x-post-card-studio`（X 分享卡片）归为按需启用的扩展可选项。

### 4. 通用排版与视觉演进规则

1. **角色一致性与表情多样**：允许使用原创动漫头像角色与概念封面，严禁人物面部出现异常蓝点或蓝痣；角色神态须跟随文章主题自然变化，禁止僵化复用单一表情。
2. **三层小标题配图替代文字标题**：小标题配图物理拆分为「概念底图（画内零文字、零序号、零箭头）+ 左上编号标注 + 右下短标题条（<= 14 字）」三层。凡启用小标题配图的章节，配图直接替代正文对应 `###` 文字标题，严禁图片上下再重复写一遍同一小标题；仅无配图的收尾小节保留文字 `###` 标题。
3. **正文实拍与 AI 漫画边界**：严禁在正文中间生成 AI 科普漫画与纯文字墙截图。按 `editorial-screenshot-curation` 选取带**第三方真实非自绘视觉元素且严格贴合文意**的横屏实拍图（如官方视觉头图、产品界面、真实数据对比卡片、官方架构图/生态矩阵；播客或视频封面仅在文意契合、确有一手访谈时按需选用，非必选项；实锤原句每篇最多 `1` 张）。
4. **极简强调三件套与结尾规范**：正文强调统一收口为**极简三件套（钴蓝粗体、钴蓝波浪下划线、钴蓝方括号）**，下线大片淡蓝高亮块堆砌，由 `qihang-wechat-layout` 单真源编译输出；文章结尾不做卡通名片式尾卡。
5. **开篇品牌签条动效标准**：若项目启用全号通用开篇签条，默认复用 `qihang-wechat-layout/assets/intro-signature.gif`（`900 × 240`、`20 fps`、`79` 帧、`4.65s`、`hasNetscape=false` 一次优雅定格、全帧纯白 `#FFFFFF` 无框融页），置于大标题下方、首段正文上方；须通过显式无缝标注（`![开篇签条](...)`、`[seamless]`、`#seamless` URL fragment、`data-seamless` 或 `data-qihang-image="seamless"`）触发无框纯白样式，普通正文演示 `.gif` 保持正常带框质感与完整动效；压缩脚本不重编码 `.gif`（指定 `--output` 时逐字节原样复制），微信 API 与浏览器上传均豁免 `<=10MB` 的 `.gif`（API 走 `material/add_material?type=image` 永久素材保帧上传）以完整保留动效。

### 5. 排版真源与双平台交付

- 公众号排版以 `qihang-wechat-layout`（主题 `qihang-editorial`、主色 `#2447D8`、`assets/qihang-style-catalog.json`）为唯一样式真源，正式微信 HTML 与 `677px / 375px` 只读预览共用同一渲染器。
- AI 通读定稿后主动配齐极简三件套强调与虚线分隔，保留作者原词与限定，清除执行备注；公众号写入优先调用 `baoyu-post-to-wechat` 原生 API CLI。
- 作者启动发布交付时，在当轮明确授权范围内同步准备公众号与 X 完整长图文（共享同一作者确认稿与视觉身份，不自动压缩为 280 字短帖）；只有两端均完成实际发布与回看才报告同步完成。

## 技能怎么配合

1. **研究与查证**：`agent-reach`、`topic-research-deposition`、`reference-video-analysis`、`known-content-archive` 与 `wechat-account-corpus-research` 提供一手原文、截图与账号语料；区分事实与解释，不把摘要冒充原文。
2. **采访追问（原子化）**：用户选题并阅读素材后，调用重构后的纯原子技能 `interview-writer` 进行连续高质量追问，产出结构化采访问答原始稿；它只负责采访与追问，不读写外部私有画像目录，也不越界自动生成多平台成稿。
3. **编辑判断与成稿**：`public-account-writing-style` 承接编辑判断（`01.5-editorial-judgment`）、结构视角与公众号语感起草/扩充（无论输入是采访问答稿、口述还是用户大纲）。
4. **去 AI 味润色（唯一真源）**：中文语言层去 AI 味润色统一只看 `humanizer-zh`——去除空话、套话、重复与翻译腔，完整保留作者立场、常用词、事实与“可能/我觉得”等限定，已经自然的句子不改。
5. **视觉与排版交付**：按上述优先级走 `editorial-visual-storytelling` → `editorial-screenshot-curation` / 核心视觉原子器 → `qihang-wechat-layout` / `baoyu-markdown-to-html` → `677px / 375px` 只读预览验收 → 授权后经 `baoyu-post-to-wechat` 提交草稿。
6. **作者上下文边界**：跨 Mode 长期偏好留在活动 Environment 的 `PROFILE.md`，本 Mode 创作协作规范留在 `MODE.md`，具体文章的观点、问答与证据留在当前项目 Case。

## 开始前需要确认

- 本 Mode 不自动进入产品投资判断、估值或尽调。外部发布、登录、私人数据读取和破坏性覆盖必须得到当轮明确授权。
- **人机写作边界**：AI 负责研究热点、准备可读一手素材、连续追问、整理/扩充成稿、润色、视觉与排版；选题、核心观点、个人判断、亲历事实与最终拍板保留给作者。AI 不凭空捏造亲历或替作者编造立场。
- **发布质检标准**：2026-12-09 起已取消 ContentAny 20% 强制检测门禁。公众号入草稿箱与公开发布以作者终审、`677px / 375px` 排版预览质检、视觉与截图门禁及当轮明确授权为准；外部 AI 指数检测仅在作者主动要求时作为可选诊断参考（原门禁文档 `baoyu-post-to-wechat/references/contentany-gate.md` 保留为历史归档）。

## 会得到什么，如何改进

可以得到候选热点、一手可阅读素材、结构化采访问答原始稿、公众号编辑判断与成稿、去 AI 味润色稿、视觉规划与实拍/配图、单真源排版 HTML 与双宽只读预览，以及授权后的草稿/发布回执；也可独立启动漫画专题或 PPT/课件制作分支。单篇反馈与账号数据留在项目，可复用规则再沉淀回对应技能或本 Mode。

## 素材研究、作者采访与原声编辑

```mermaid
flowchart LR
skill_humanizer_zh["中文去 AI 味润色"]
skill_interview_writer["作者采访追问"]
skill_public_account_writing_style["编辑判断与公众号成稿"]
skill_reference_video_analysis["参考视频分析"]
skill_topic_research_deposition["主题研究与材料沉淀"]
skill_wechat_account_corpus_research["公众号语料研究"]
skill_reference_video_analysis -->|"视频线索与可核查材料"| skill_topic_research_deposition
skill_wechat_account_corpus_research -->|"账号表达与读者参考"| skill_public_account_writing_style
skill_topic_research_deposition -->|"作者已有大纲时补充研究材料"| skill_public_account_writing_style
skill_topic_research_deposition -->|"作者选题并阅读一手素材后进入采访追问"| skill_interview_writer
skill_interview_writer -->|"补查采访中暴露的事实缺口"| skill_topic_research_deposition
skill_interview_writer -->|"结构化采访问答原始稿"| skill_public_account_writing_style
skill_public_account_writing_style -->|"反馈待补证据"| skill_topic_research_deposition
skill_public_account_writing_style -->|"成稿统一交由 humanizer-zh 去 AI 味润色并保留原声"| skill_humanizer_zh
```

## 公众号长文配图与视觉策划

```mermaid
flowchart LR
skill_baoyu_article_illustrator["概念底图与插图"]
skill_baoyu_cover_image["封面设计"]
skill_baoyu_diagram["确定性结构图解"]
skill_baoyu_infographic["信息图（可选）"]
skill_editorial_screenshot_curation["网页实拍截图与门禁（首选）"]
skill_editorial_visual_storytelling["视觉叙事决策"]
skill_x_post_card_studio["X 分享卡片（可选）"]
skill_editorial_visual_storytelling -->|"网页实拍截图首选与丰富度门禁"| skill_editorial_screenshot_curation
skill_editorial_visual_storytelling -->|"封面视觉任务"| skill_baoyu_cover_image
skill_editorial_visual_storytelling -->|"确定性架构与流程图"| skill_baoyu_diagram
skill_editorial_visual_storytelling -->|"三层小标题零字概念底图与按需情境插图"| skill_baoyu_article_illustrator
skill_editorial_visual_storytelling -->|"可选：总览海报信息图"| skill_baoyu_infographic
skill_editorial_visual_storytelling -->|"可选：X 分享图文卡片"| skill_x_post_card_studio
```

## 已有成稿的排版与交付

```mermaid
flowchart LR
skill_baoyu_format_markdown["Markdown 整理"]
skill_baoyu_markdown_to_html["微信 HTML 转换"]
skill_baoyu_post_to_wechat["公众号草稿交付"]
skill_qihang_wechat_layout["公众号排版真源"]
skill_baoyu_format_markdown -->|"规范化的定稿正文"| skill_qihang_wechat_layout
skill_qihang_wechat_layout -->|"单真源样式与极简三件套标记"| skill_baoyu_markdown_to_html
skill_baoyu_markdown_to_html -->|"通过双宽预览质检的微信 HTML"| skill_baoyu_post_to_wechat
```

## 可选：漫画专题 Workflow

```mermaid
flowchart LR
skill_baoyu_comic["漫画专题制作（独立可选）"]
skill_editorial_visual_storytelling["视觉叙事决策"]
skill_editorial_visual_storytelling -->|"独立漫画专题分镜与文案契约"| skill_baoyu_comic
```

## 可选：PPT / 课件制作 Workflow

```mermaid
flowchart LR
skill_build_visual_teaching["PPT 与教学课件制作（独立可选）"]
skill_humanizer_zh["中文去 AI 味润色"]
skill_build_visual_teaching -->|"图内稿自然表达审校并保留具体对象与限定"| skill_humanizer_zh
```

## 通用能力

```mermaid
flowchart LR
skill_agent_reach["网络检索与读取"]
skill_baoyu_compress_image["图像压缩"]
skill_baoyu_image_gen["图像生成底座"]
skill_known_content_archive["材料归档"]
```
