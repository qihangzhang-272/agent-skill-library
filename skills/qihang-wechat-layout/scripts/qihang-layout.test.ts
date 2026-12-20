import assert from "node:assert/strict";
import test from "node:test";

import { renderMarkdownDocument } from "baoyu-md";
import {
  isSeamlessQihangImage,
  loadQihangStyleCatalog,
  QIHANG_BASE_THEME,
  qihangImageStyle,
  renderQihangHtml,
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
    table: "minimal-lines",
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
      table: ["minimal-lines"],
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

test("seamless opening GIF and explicit seamless images omit border and radius on white canvas", async () => {
  assert.equal(isSeamlessQihangImage({ src: "opening-banner.gif" }), true);
  assert.equal(isSeamlessQihangImage({ src: "banner.png", alt: "开篇签条" }), true);
  assert.equal(isSeamlessQihangImage({ src: "diagram.png", seamless: true }), true);
  assert.equal(isSeamlessQihangImage({ src: "screenshot.png", alt: "产品界面截图" }), false);

  const seamlessStyle = qihangImageStyle({ src: "opening-banner.gif" });
  assert.match(seamlessStyle, /border:\s*none/);
  assert.match(seamlessStyle, /border-radius:\s*0/);
  assert.match(seamlessStyle, /background:\s*#FFFFFF/i);

  const regularStyle = qihangImageStyle({ src: "screenshot.png", alt: "产品界面截图" });
  assert.match(regularStyle, /border:\s*1px solid #D9E0EA/i);
  assert.match(regularStyle, /border-radius:\s*12px/);

  const rendered = await renderMarkdownDocument([
    "# 标题",
    "",
    '<img src="opening-banner.gif" alt="开篇签条">',
    "",
    '<img src="custom-divider.png" data-seamless="true" alt="无缝图">',
    "",
    '<img src="screenshot.png" alt="常规截图">',
  ].join("\n"), { keepTitle: true, theme: QIHANG_BASE_THEME });

  const html = await renderQihangHtml(rendered);
  const gifTag = html.match(/<img\b[^>]*src="opening-banner\.gif"[^>]*>/)?.[0] || "";
  const seamlessPngTag = html.match(/<img\b[^>]*src="custom-divider\.png"[^>]*>/)?.[0] || "";
  const regularPngTag = html.match(/<img\b[^>]*src="screenshot\.png"[^>]*>/)?.[0] || "";

  assert.match(gifTag, /data-qihang-image="seamless"/);
  assert.match(gifTag, /border:\s*none/);
  assert.match(gifTag, /border-radius:\s*0/);
  assert.match(gifTag, /background:\s*#FFFFFF/i);

  assert.match(seamlessPngTag, /data-qihang-image="seamless"/);
  assert.match(seamlessPngTag, /border:\s*none/);
  assert.match(seamlessPngTag, /border-radius:\s*0/);

  assert.doesNotMatch(regularPngTag, /data-qihang-image="seamless"/);
  assert.match(regularPngTag, /border:\s*1px solid #D9E0EA/i);
  assert.match(regularPngTag, /border-radius:\s*12px/);
});
