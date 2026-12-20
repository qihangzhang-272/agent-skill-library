# Asset Form Selection

本文件属于 `editorial-visual-storytelling`。是否配图、选择什么形式和交给哪个渲染技能，都是本技能负责的视觉编辑判断。

## 判断顺序

1. 用户明确指定的视觉形式。
2. **公众号长文正文首选**：能直接支撑论点的网页实拍截图或转载原图（交给 `editorial-screenshot-curation` 策划并过门禁）。
3. 需要封面、精确结构关系或无字概念小标题底图时，分别选用对应的核心视觉原子器。
4. 仅在明确启动独立专题（如漫画专题、PPT/课件、总览海报）时选用对应扩展或分流技能。
5. 没有视觉价值时选择 `none`。

## 形式与 Owner

| 内容需要 | Selected form | Render owner | 判断边界 |
| --- | --- | --- | --- |
| 网页官方视觉头图、产品界面、数据对比卡片、官方架构图/矩阵、一手原话（公众号正文首选） | webpage_screenshot / source | editorial-screenshot-curation | 带第三方真实非自绘视觉元素，过 `audit-screenshot.mjs` 门禁，拒纯字墙与泛首页。 |
| 文章识别与入口情绪 | cover | baoyu-cover-image | 不与正文视觉竞争；匿名原创角色神态贴合主题，禁面部异常蓝点/蓝痣。 |
| 递进、流程、循环、层次、对比、矩阵或组件关系 | diagram | baoyu-diagram | 确定性代码渲染（`.mmd` → SVG → PNG），一张图只回答一个问题，默认 3–5 个节点。 |
| 章节三层小标题无字概念底图、按需情境插图 | illustration | baoyu-article-illustrator | 三层小标题底图画内零文字、零序号、零箭头；按需执行，不重复上游决策。 |
| 数量、趋势或多项总览海报（可选） | infographic | baoyu-infographic | **可选项**；数据须带来源、单位与口径，不替代 `baoyu-diagram`。 |
| 独立漫画专题（仅限漫画专题 Workflow，**严禁用于公众号长文正文配图**） | comic | baoyu-comic | 仅当用户明确启动独立漫画专题时调用，不混入常规公众号长文正文。 |
| 正文已经更清楚，或没有真实锚点 | none | none | 不生成图片不是失败。 |

## 冲突处理

- 网页实拍证据已经存在或可截取：优先 `editorial-screenshot-curation`。
- 概念、模块与角色关系必须精确可读：优先确定性渲染 `baoyu-diagram`（不用位图硬画架构字）。
- 章节需要三层小标题概念底图或情境停顿：`baoyu-article-illustrator`（底图零文字）。
- 常规公众号正文遇到抽象概念：用实拍截图、确定性 `baoyu-diagram` 或无字概念底图解决，**绝不插入 AI 科普漫画**。
- 独立漫画专题任务：走 `comic-feature` Workflow 调用 `baoyu-comic`。
- PPT/课件制作任务：走 `teaching-slides` Workflow 调用 `build-visual-teaching`。
- 形式之间仍然无法明确选择：先核对段落意思、场景关系与插入位置，不因形式难选就删掉论点必需的情境。试效果时比较同一位置的具体讲述方案，并放回正文联读；候选不等于全部入稿。

## 复杂度边界

- diagram 默认 3–5 个主要节点，超过 6 个拆图。
- comic 默认 3–4 格，每格一个动作。
- single-panel explainer comic 默认 1 个中央逻辑视觉、1 个讲解角色、1 个气泡、3–5 个主标签；必要时允许少量二级标签，但不画多层框线与连线网络。
- infographic 在手机宽度下不能依靠缩小字号容纳内容。
- 每个画内文本单元优先 4–8 字，硬上限 10 个中文字符。
- 同一个插入位置只有一个 `Selected form` 和一个 `Render owner`。

## 输出要求

所有判断写入 `05.5-visual-plan.md`。当前 Host 根据 `Render owner` 调用当前 Mode 内对应技能，交接时不得自行修改形式、文案、复杂度或目标路径。
