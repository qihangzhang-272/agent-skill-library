# Product Lab

面向 AI 产品体验、机制拆解、商业逻辑、竞争判断和产品叙事的长期研究工作场。

## 适合做什么

产品体验研究、功能和交互拆解、用户问题与解法判断、商业模式、竞争位置、AI-native 程度、产品叙事和必要的结构图解。

## 会用到哪些资料

AI 先了解你的长期要求和可用技能，再按研究需要读取产品资料、网页、体验记录、竞品证据和历史判断。

## 技能怎么配合

可以单独检索资料或分析产品，也可以组合检索、资料整理、产品判断和图示。在本 Mode 中，`topic-research-deposition` 仅运行通用的 `product-research` / `general-research` 证据沉淀核心，不耦合公众号写作规则；需要可视化解释时优先使用确定性结构图解 `baoyu-diagram`，按需选用 `baoyu-infographic`（由共享的 `baoyu-image-gen` 底座承接生图）。

## 开始前需要确认

一次产品观察不会自动升级成投资结论、资本市场材料或公众号成稿。账号登录、付费体验、私人数据和外部写入继续使用宿主原生授权边界。

## 会得到什么，如何改进

可以得到体验笔记、机制分析、竞争判断、产品报告和说明图。反复需要的新方法补充到对应技能，工作方式改变时再调整模式。

## 体验与产品判断

```mermaid
flowchart LR
skill_ai_product_analyzer["AI 产品拆解"]
skill_known_content_archive["材料归档"]
skill_topic_research_deposition["主题研究与材料沉淀"]
skill_known_content_archive -->|"已保存的材料"| skill_topic_research_deposition
skill_topic_research_deposition -->|"体验与研究材料"| skill_ai_product_analyzer
skill_ai_product_analyzer -->|"待补体验或依据"| skill_topic_research_deposition
```

## 把产品逻辑讲清楚

```mermaid
flowchart LR
skill_ai_product_analyzer["AI 产品拆解"]
skill_baoyu_diagram["结构图解"]
skill_baoyu_infographic["信息图（可选）"]
skill_ai_product_analyzer -->|"机制与关系"| skill_baoyu_diagram
skill_ai_product_analyzer -->|"比较与重点"| skill_baoyu_infographic
```

## 通用能力

```mermaid
flowchart LR
skill_agent_reach["网络检索与读取"]
skill_baoyu_image_gen["图像生成底座"]
```
