# Capital Markets Desk

面向公司画像、银行家材料、卖方 M&A、公开市场覆盖、财务模型和估值的长期工作场。

## 适合做什么

公司 one-pager、交易材料、Pitch Deck、卖方 M&A 材料、公开市场覆盖报告、财务模型、估值、论点跟踪、图表包和最终金融文档质检。

## 会用到哪些资料

AI 先了解你的长期要求和可用技能，再按交付需要读取客户材料、模型、交易口径、市场数据、历史成品和模板。

## 技能怎么配合

按你要交付的材料组合技能：公司画像可以单独完成；已有审定模型，可以直接制作估值说明和图表；交易材料再按需要组合其他技能。

**与 `investment-desk` 的共享边界**：两个 Mode 共用 5 项金融底层技能（`investment-financial-model-builder`、`investment-valuation-returns`、`investment-thesis-tracking`、`investment-chart-pack`、`agent-reach`）。本 Mode 聚焦公开市场首次覆盖、投行推介（Pitch Deck）与卖方并购材料，消费已经获准的事实包与模型口径，不重复承接 `investment-desk` 的私募初筛、一票否决尽调与 IC Memo 视觉研报。

## 开始前需要确认

所有财务数字、交易口径和客户结论必须来自获准材料。缺少模板或审定输入时不伪造可交付状态；外发、交易、付费数据和登录继续要求明确授权。

## 会得到什么，如何改进

可以得到公司画像、推介材料、交易材料、覆盖报告、模型、估值和图表。模板问题在对应技能中改进；工作方式持续变化时再调整模式。


## 公司介绍与推介

```mermaid
flowchart LR
skill_financial_company_profile["公司画像"]
skill_investment_banking_pitch_deck["投行推介材料"]
skill_investment_chart_pack["投资图表"]
skill_financial_company_profile -->|"公司事实与定位"| skill_investment_banking_pitch_deck
skill_investment_chart_pack -->|"审定图表"| skill_investment_banking_pitch_deck
%% asl-layout {"nodes":{"skill_financial_company_profile":{"x":28,"y":-10.25},"skill_investment_banking_pitch_deck":{"x":491,"y":57},"skill_investment_chart_pack":{"x":68,"y":211.75}},"edges":{}}

```


## 公开市场覆盖与跟踪

```mermaid
flowchart LR
skill_public_equity_coverage_writer["公开市场覆盖"]
skill_investment_chart_pack["投资图表"]
skill_investment_financial_model_builder["财务模型"]
skill_investment_valuation_returns["估值与回报"]
skill_investment_thesis_tracking["论点跟踪"]
skill_investment_financial_model_builder -->|"预测与假设"| skill_investment_valuation_returns
skill_investment_valuation_returns -->|"估值解释"| skill_public_equity_coverage_writer
skill_investment_chart_pack -->|"研究图表"| skill_public_equity_coverage_writer
skill_public_equity_coverage_writer -->|"论点与观察项"| skill_investment_thesis_tracking
skill_investment_thesis_tracking -->|"变化后的假设"| skill_investment_financial_model_builder
```


## 卖方交易材料

```mermaid
flowchart LR
skill_financial_company_profile["公司画像"]
skill_sell_side_ma_materials["卖方并购材料"]
skill_investment_valuation_returns["估值与回报"]
skill_financial_company_profile -->|"可披露公司资料"| skill_sell_side_ma_materials
skill_investment_valuation_returns -->|"审定估值口径"| skill_sell_side_ma_materials
```


## 通用能力

```mermaid
flowchart LR
skill_agent_reach["网络检索与读取"]
skill_financial_artifact_qc["金融交付质检"]
```
