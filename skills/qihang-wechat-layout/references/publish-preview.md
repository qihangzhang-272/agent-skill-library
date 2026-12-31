# 发布前只读预览

## 目的

`06-final.preview.html` 是发布前质检产物。它同时展示正式 `06-final.html` 在 677px 公众号正文宽度和 375px 手机宽度下的效果，并检查主题标记、本地断图、表格禁止、图文呼应与图注、标题与图片数量、横向溢出。

它不是排版工作台：没有主题选择、组件卡片、字号滑杆、间距滑杆或样式写回能力。正式样式只来自个人样式目录与 `qihang-layout.ts`。

## 生成

```powershell
node scripts/audit-wechat-html.mjs <06-final.html> [--manifest <assets/manifest.json>]
bun scripts/build-publish-preview.ts --html <06-final.html> [--manifest <assets/manifest.json>]
```

默认在正式 HTML 同目录生成 `06-final.preview.html`。命令返回预览路径、主题检测结果、标题数、图片数、缺失图片路径、表格数量（`tableCount`）、未通过图文呼应/图注检查的图片列表（`uncaptionedOrUnlinkedImages`）以及总门禁状态（`auditPassed`）。

## 发布闸门

- 只做 HTML 排版时，可以生成预览后交付，不进入外部发布。
- 进入公众号草稿箱前，必须生成并查看预览。
- 断图、主题缺失或任一宽度横向溢出时停止发布，修复后重新生成预览。
- 预览 `inspectImages` 会将含 `#seamless` / `#qihang-seamless` 片段或未拆解引号标题（如 `url "title"`）的本地 `src` 直接判为断图（即使磁盘文件存在），并提示改用 `alt` 含「开篇签条」触发无缝样式。
- 用户明确说“直接进草稿箱”“不用再次确认”时，该授权只免除再次询问；预览与技术检查仍必须执行。
- 验收通过后，API 发布优先直接传入正式源 `06-final.html`（复用已验收 HTML 与同目录 `.md` 元数据，避免二次渲染漂移），不要传入 `06-final.preview.html` 预览外壳。
- 草稿箱授权不包含群发授权。
