---
name: editorial-visual-storytelling
description: >
  Light visual principles and Qihang IP avatar identity source of truth for Chinese public-account articles.
  Use before generating covers or optional on-demand illustrations/comics whenever you need 启航头像角色真源、
  轻视觉配图决策、网页实拍截图优先级、封面概念、画内文案审校或视觉验收红线. Keeps real webpage screenshots
  first and avoids heavy multi-column visual planning tables.
metadata:
  asl:
    requires:
      - humanizer-zh
      - editorial-screenshot-curation
---

# Editorial Visual Storytelling

提供公众号长文的**轻视觉原则**与**启航 IP 头像身份真源**。这个技能不直接生图，也不再要求每篇文章都写重型 `05.5-visual-plan.md` 多列规划总表；它负责把住三件事：为什么配图、优先用真实截图还是封面/按需配图、以及如何守住人物身份与验收红线。

## When To Use

- 公众号文章准备配图或制作封面，需要锁定启航原创动漫头像 + 小黑鸟 IP 身份与笔触。
- 需要判断正文某处是否值得配图、优先选用一手实拍截图还是低频按需插图。
- 需要为封面或按需配图确定干净的画内文字（`Exact text`）并避开“框套框、假流程、AI 味过重”的视觉套路。
- 需要对生成结果做打开实图的逐字与视觉验收。

## Core Rule（轻视觉原则）

**先看段落要让读者理解什么、这张图为何必须存在；如果一张图的唯一价值是把正文重新装进方框和箭头，默认不配图。**

视觉不负责证明文章“有逻辑”，而负责提供一手证据、直观场景、视觉停顿或阅读情绪。少而准胜过多而满。

## 启航 IP 头像真源与配图优先级

### 1. 网页实拍截图优先（公众号正文首选）

- 公众号长文正文配图首选**一手素材与网页实拍截图（`editorial-screenshot-curation`）**，并过 `audit-screenshot.mjs` 门禁。
- 选取带**第三方真实非自绘视觉元素且严格贴合文意**的横屏实拍证据（如官方视觉头图、产品界面、真实数据对比卡片、官方架构图/生态矩阵），严禁纯文字墙与泛官网首页。
- 原始截图、论文图、转载原图和数据证据只需忠实复用，不强行加入头像角色或做风格化改写。

### 2. 启航原生手绘墨线头像 + 小黑鸟 IP 身份真源

- 启航（航的杂谈地图）公开笔名与原创动漫头像角色是本公众号生成型视觉的默认身份资产，无需在每篇任务中重复指定。
- 进入封面或按需概念插图生产前，加载 `references/qihang-avatar-explainer-system.md`，实际查看并传入 `assets/qihang-avatar-character.jpg` 锁定人物身份与原生粗细不匀手绘墨线（年轻男性深蓝乱发、大号棱角透明框眼镜、深海军蓝猫图案上衣与白色 `?!` 标记、钴蓝笔触，小黑鸟伙伴按需出现）。
- **硬红线**：严禁人物面部出现异常蓝点或蓝痣；角色神态须跟随当前文章主题自然变化，禁止僵化复用单一表情或退化成通用“商务研究员”。原件缺失或换电脑时，按 [公开视觉参考](references/public-visual-sources.md) 恢复同一原件。
- 用户明确指定其他角色或要求无人画面时，以用户要求为准。

### 3. 下游渲染分工（轻量化直连）

- **网页实拍截图（正文首选）**：交给 `editorial-screenshot-curation`。
- **文章封面（默认直出）**：交给 `baoyu-cover-image`，标题承担识别、画面承担情绪，默认沿用启航风格与微信 `2.35:1` / 中央 `1:1` 安全区直接生成；除人物身份原件 `assets/qihang-avatar-character.jpg` 外，按版面气质直连两张随 Skill 打包的构图基准参考图（场景叙事型 `assets/cover-ref-scene-narrative.jpg`、大留白极简排版型 `assets/cover-ref-minimal-typography.jpg`，详见 [公开视觉参考](references/public-visual-sources.md)）。基准图只参考构图、留白与字阶，严禁照抄旧标题或旧徽标；不要把摘要、结论和结构全部塞进封面。
- **概念插图（低频按需）**：仅在极少数确实需要概念插图时交给 `baoyu-article-illustrator`；如采用三层小标题配图，底图保持画内零文字、零序号、零箭头，外部叠加编号与短标题条并直接替代正文对应 `###` 文字标题。
- **知识漫画（暂挂待定，独立可选）**：仅在用户明确点名启动独立漫画专题时交给 `baoyu-comic`，**严禁在常规公众号长文正文中间插入 AI 科普漫画**。

## 轻量化执行方式（去掉重型总表仪式）

不再强制为整篇文章先产出一份多列 `05.5-visual-plan.md` 总表。直接按需要给出精简要点即可交下游执行：

1. **定位置与目的**：一句话写清这张图放哪、帮读者看懂什么（补证据、给停顿、还是定封面情绪）；不需要图的段落直接跳过。
2. **定锚点与角色**：实拍图明确页面/对象；生成图明确具体场景动作、参考图（默认 `assets/qihang-avatar-character.jpg`）与小黑鸟是否出现，不把并列选项画成伪流程。
3. **定画内准确文字（`Exact text`）**：画内文字从原文和真实素材取材，具体到真实对象与动作，不写“选材/解释/判断”式空泛口号；需要语言润色时直接过 `humanizer-zh`，不要求下游生图模型二次概括。
4. **直接交接执行**：直接给出目标路径、构图/场景说明与 `Exact text` 交给下游技能执行。仅在用户明确要求多图统筹文档时，才按需参考 `references/visual-copy-contract.md`。

## 验收红线（实图打开逐张核查）

最终图片实际打开后必须逐张复核以下红线，不以正文完整代替图片自身验收：

1. **身份与画面纯净**：角色仍能被一眼认出是启航原头像（脸型、乱发、透明棱角眼镜、服装与原生墨线），**无面部异常蓝点/蓝痣**、无多余肢体、神态与文章主题匹配且不千篇一律。
2. **反 AI 味**：无“全员装框”、无生造三步/五步对称闭环、无空泛占位图；把图拿走会少一次真实证据、情境理解或阅读停顿（详细清单见 `references/visual-ai-flavor-filter.md`）。
3. **防二次概括与文字准确性**：画内文字与图注落到具体产品、材料与动作，逐字对照 `Exact text` 与原文，确认无错字、缺字、乱码、断行、无擅自添字或因果方向错误。
4. **明确返工路径**：文案空泛、概括失真或逻辑关系丢失回到内容/文案调整；错字、无关占位图、面部蓝点/蓝痣或人物身份漂移直接回到生图工具修正或重出，严禁用代码在位图上覆盖修补文字。

## 何时不该用

- 原始截图、论文图、转载原图或数据证据只需忠实复用时，直接走 `editorial-screenshot-curation` 或原图复用。
- 用户已给出完整封面或单图描述，只需立刻出图时，直接调用 `baoyu-cover-image`（或其他指定渲染技能）。

## References

- `references/qihang-avatar-explainer-system.md` - 启航头像与小黑鸟 IP 身份、动作参与、提示词要点与实图核查真源。
- `references/public-visual-sources.md` - 原头像与双封面构图基准图（`assets/cover-ref-*.jpg`）索引、校验哈希与恢复边界。
- `references/approved-wechat-ppt-prompts.md` - 已认可的启航风格配图与封面提示词参考。
- `references/visual-ai-flavor-filter.md` - 视觉 AI 味检查清单。
- `references/visual-copy-desk.md` - 画内文案与图注审校参考（按需查阅）。
- `references/visual-copy-contract.md` - 仅在用户显式需要多图统筹表时参考的契约模板。
- `references/asset-form-selection.md` - 视觉形式选择补充参考（按需查阅）。
- `references/comic-copy.md` - 独立漫画专题按需参考。
- `references/structured-visual-grammar.md` - 关系图与数据图按需参考。
- `references/source-notes.md` - 开源来源、提炼范围与许可证边界。

## 完成标准

- 给出清晰可执行的轻视觉要点、身份参考与准确 `Exact text`（无需补写重型规划总表）。
- 完成打开实图后的身份、反 AI 味与逐字核查；发现问题按返工路径修正。
- 返回可直接交由下游执行或入稿的明确产物，涉及外部写入前确认当轮授权。
