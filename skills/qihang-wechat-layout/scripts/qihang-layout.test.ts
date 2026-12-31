import assert from "node:assert/strict";
import test from "node:test";

import { renderMarkdownDocument } from "baoyu-md";
import {
  isSeamlessQihangImage,
  loadQihangStyleCatalog,
  QIHANG_BASE_THEME,
  qihangImageStyle,
  renderQihangHtml,
  stripSeamlessUrlFragment,
  wrapBracketEmphasisSpans,
} from "./qihang-layout.ts";

test("personal style catalog contains only production minimalist component choices", () => {
  const catalog = loadQihangStyleCatalog();

  assert.deepEqual(Object.keys(catalog).sort(), ["components", "defaults"]);
  assert.deepEqual(catalog.defaults, {
    h1: "issue-cover",
    h2: "index-rule",
    h3: "marker-stroke",
    quote: "centered-quote",
    strong: "accent",
    wave: "cobalt-wave",
    bracket: "cobalt-bracket",
    divider: "dashed",
    "ordered-list": "leading-zero",
    "unordered-list": "soft-check",
    caption: "muted-caption",
  });
  assert.deepEqual(
    Object.fromEntries(
      catalog.components.map((component) => [
        component.id,
        component.options.map((option) => option.id),
      ]),
    ),
    {
      h1: ["issue-cover", "center-axis"],
      h2: ["index-rule", "center-section"],
      h3: ["marker-stroke"],
      quote: ["centered-quote", "serif-pull"],
      strong: ["accent"],
      wave: ["cobalt-wave"],
      bracket: ["cobalt-bracket"],
      divider: ["dashed"],
      "ordered-list": ["leading-zero"],
      "unordered-list": ["soft-check"],
      caption: ["muted-caption"],
    },
  );
});

test("minimalist emphasis trio renders inline without pale-blue highlight blocks", async () => {
  const rendered = await renderMarkdownDocument([
    "# 备课记录", "", "正文有 **关键判断**。", "",
    '先读<span data-qihang-emphasis="bracket">原始资料</span>，再组织页面。', "",
    '保留<span data-qihang-emphasis="wave">可能</span>，不把猜测改成事实。', "",
    "---", "", "最后检查正文。",
  ].join("\n"), { keepTitle: true, theme: QIHANG_BASE_THEME });
  const html = await renderQihangHtml(rendered);
  const bracket = html.match(/<span\b[^>]*data-qihang-emphasis="bracket"[^>]*>[\s\S]*?<\/span><\/span>/)?.[0]
    || html.match(/<span\b[^>]*data-qihang-emphasis="bracket"[^>]*>/)?.[0]
    || "";
  const wave = html.match(/<span\b[^>]*data-qihang-emphasis="wave"[^>]*>/)?.[0] || "";
  const divider = html.match(/<hr\b[^>]*>/)?.[0] || "";

  assert.match(html, /<strong[^>]*style="[^"]*color:\s*#2447D8/);
  assert.match(bracket, /data-qihang-emphasis="bracket"/);
  assert.match(bracket, /color:\s*#101827/);
  assert.match(html, /data-qihang-marker="bracket-open"[^>]*style="[^"]*color:\s*#2447D8[^>]*>\[<\/span>/);
  assert.match(html, /data-qihang-marker="bracket-close"[^>]*style="[^"]*color:\s*#2447D8[^>]*>\]<\/span>/);
  assert.doesNotMatch(bracket, /background-color:\s*#EEF2FF/i);
  assert.match(wave, /text-decoration-style:\s*wavy/);
  assert.match(wave, /text-decoration-color:\s*#2447D8/);
  assert.match(divider, /border-top:\s*1px dashed #2447D8/);
  assert.doesNotMatch(divider, /linear-gradient|#E98A3A/);
  assert.doesNotMatch(html, /<style\b|<script\b|var\(--/);
  const words = html.replace(/<[^>]+>/g, "");
  assert.match(words, /先读\[原始资料\]，再组织页面。/);
  assert.match(words, /保留可能，不把猜测改成事实。/);
});

test("bracket emphasis handles nested span elements without closing early and leaves ordinary brackets untouched", async () => {
  const direct = wrapBracketEmphasisSpans(
    '<p><span data-qihang-emphasis="bracket"><span>nested</span> trailing</span> and <span data-qihang-emphasis="bracket">A <span>B <span>C</span> D</span> E</span></p>',
    "[",
    "]",
  );
  assert.equal(
    direct.replace(/<[^>]+>/g, ""),
    "[nested trailing] and [A B C D E]",
  );

  const rendered = await renderMarkdownDocument([
    "# 嵌套方括号测试",
    "",
    '结论：<span data-qihang-emphasis="bracket"><span>nested</span> trailing</span>。',
    "",
    "普通对照：[官网链接](https://example.com)、数组索引 `a[0]`、脚注标记[^1]、普通中文【括号】和 ~~删除线~~。",
    "",
    '行内代码：`<span data-qihang-emphasis="bracket">code</span>`。',
    "",
    "[^1]: 脚注说明。",
  ].join("\n"), { keepTitle: true, theme: QIHANG_BASE_THEME });

  const html = await renderQihangHtml(rendered);
  const plain = html.replace(/<[^>]+>/g, "");

  assert.match(plain, /结论：\[nested trailing\]。/);
  assert.doesNotMatch(plain, /\[nested\] trailing/);
  // Only one bracket-open / bracket-close pair should be generated (not for links, footnotes, array index, or code)
  const openMarkers = html.match(/data-qihang-marker="bracket-open"/g) ?? [];
  const closeMarkers = html.match(/data-qihang-marker="bracket-close"/g) ?? [];
  assert.equal(openMarkers.length, 1);
  assert.equal(closeMarkers.length, 1);
  assert.match(html, /<a\b[^>]*href="https:\/\/example\.com"/);
  assert.match(html, /a\[0\]/);
  assert.match(html, /<del\b[^>]*>删除线<\/del>/);
});

test("ordinary body GIF keeps standard frame while explicit seamless/banner GIF omits border and radius", async () => {
  // Ordinary body GIFs without explicit seamless marker must NOT become seamless
  assert.equal(isSeamlessQihangImage({ src: "demo.gif" }), false);
  assert.equal(isSeamlessQihangImage({ src: "DEMO.GIF", alt: "功能操作录屏" }), false);
  assert.equal(isSeamlessQihangImage({ src: "https://example.com/demo.gif?v=2", alt: "界面演示" }), false);
  assert.equal(isSeamlessQihangImage({ src: "screenshot.png", alt: "产品界面截图" }), false);

  // Explicit seamless annotations must become seamless
  assert.equal(isSeamlessQihangImage({ src: "opening-banner.gif", alt: "开篇签条" }), true);
  assert.equal(isSeamlessQihangImage({ src: "opening-banner.gif", alt: "[seamless] 品牌横幅" }), true);
  assert.equal(isSeamlessQihangImage({ src: "opening-banner.gif#seamless" }), true);
  assert.equal(isSeamlessQihangImage({ src: "opening-banner.gif", title: "开篇签条" }), true);
  assert.equal(isSeamlessQihangImage({ src: "banner.png", alt: "开篇签条" }), true);
  assert.equal(isSeamlessQihangImage({ src: "diagram.png", seamless: true }), true);

  const regularGifStyle = qihangImageStyle({ src: "demo.GIF", alt: "界面演示动图" });
  assert.match(regularGifStyle, /border:\s*1px solid #D9E0EA/i);
  assert.match(regularGifStyle, /border-radius:\s*12px/);

  const seamlessStyle = qihangImageStyle({ src: "opening-banner.gif#seamless" });
  assert.match(seamlessStyle, /border:\s*none/);
  assert.match(seamlessStyle, /border-radius:\s*0/);
  assert.match(seamlessStyle, /background:\s*#FFFFFF/i);

  assert.equal(stripSeamlessUrlFragment("intro-signature.gif#seamless"), "intro-signature.gif");
  assert.equal(stripSeamlessUrlFragment("opening-banner.gif#qihang-seamless"), "opening-banner.gif");
  assert.equal(stripSeamlessUrlFragment("ordinary.png"), "ordinary.png");
  assert.equal(
    stripSeamlessUrlFragment("https://example.com/a.png#section-1"),
    "https://example.com/a.png#section-1",
  );

  const rendered = await renderMarkdownDocument([
    "# 标题",
    "",
    '<img src="opening-banner.gif" alt="开篇签条">',
    "",
    '<img src="hash-banner.gif#seamless" alt="品牌条">',
    "",
    '<img src="body-demo.GIF" alt="正文演示动图">',
    "",
    '<img src="custom-divider.png" data-seamless="true" alt="无缝图">',
    "",
    '<img src="screenshot.png" alt="常规截图">',
  ].join("\n"), { keepTitle: true, theme: QIHANG_BASE_THEME });

  const html = await renderQihangHtml(rendered);
  const bannerGifTag = html.match(/<img\b[^>]*src="opening-banner\.gif"[^>]*>/)?.[0] || "";
  const hashGifTag = html.match(/<img\b[^>]*src="hash-banner\.gif"[^>]*>/)?.[0] || "";
  const bodyDemoGifTag = html.match(/<img\b[^>]*src="body-demo\.GIF"[^>]*>/)?.[0] || "";
  const seamlessPngTag = html.match(/<img\b[^>]*src="custom-divider\.png"[^>]*>/)?.[0] || "";
  const regularPngTag = html.match(/<img\b[^>]*src="screenshot\.png"[^>]*>/)?.[0] || "";

  assert.match(bannerGifTag, /data-qihang-image="seamless"/);
  assert.match(bannerGifTag, /border:\s*none/);
  assert.match(bannerGifTag, /border-radius:\s*0/);
  assert.match(bannerGifTag, /background:\s*#FFFFFF/i);

  assert.match(hashGifTag, /data-qihang-image="seamless"/);
  assert.match(hashGifTag, /border:\s*none/);
  assert.doesNotMatch(html, /hash-banner\.gif#seamless/);

  assert.doesNotMatch(bodyDemoGifTag, /data-qihang-image="seamless"/);
  assert.match(bodyDemoGifTag, /border:\s*1px solid #D9E0EA/i);
  assert.match(bodyDemoGifTag, /border-radius:\s*12px/);

  assert.match(seamlessPngTag, /data-qihang-image="seamless"/);
  assert.match(seamlessPngTag, /border:\s*none/);
  assert.match(seamlessPngTag, /border-radius:\s*0/);

  assert.doesNotMatch(regularPngTag, /data-qihang-image="seamless"/);
  assert.match(regularPngTag, /border:\s*1px solid #D9E0EA/i);
  assert.match(regularPngTag, /border-radius:\s*12px/);
});

test("bottom image captions render centered in muted gray inline style", async () => {
  const rendered = await renderMarkdownDocument([
    "# 图注样式测试",
    "",
    "![架构示意图](diagram.png)",
    "",
    "*图 1：上下文窗口与外置会话日志解耦示意，呼应前文可恢复索引设计*",
    "",
    '<p data-qihang-caption="true">显式图注标记同样渲染为居中灰字说明</p>',
  ].join("\n"), { keepTitle: true, theme: QIHANG_BASE_THEME });

  const html = await renderQihangHtml(rendered);
  const captions = html.match(/<p\b[^>]*data-qihang-caption="true"[^>]*>[\s\S]*?<\/p>/g) ?? [];
  assert.equal(captions.length, 2);
  for (const cap of captions) {
    assert.match(cap, /color:\s*#64748B/i);
    assert.match(cap, /font-size:\s*12\.5px/i);
    assert.match(cap, /text-align:\s*center/i);
    assert.match(cap, /margin:\s*6px auto 18px/i);
  }
});
