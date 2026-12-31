import assert from "node:assert/strict";
import test from "node:test";

import { auditWechatHtmlContent } from "./audit-wechat-html.mjs";

test("auditWechatHtmlContent fails on HTML table and bare body images", () => {
  const html = `<!doctype html><html><body><div id="output">
    <section class="container">
      <p><img src="intro.gif" alt="航的杂谈地图｜开篇签条" data-qihang-image="seamless"></p>
      <p>第一段正文只聊原理，未提及任何配图。</p>
      <table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>
      <p><img src="../assets/hero.png" alt="某博客头图"></p>
      <p>第二段转向另一个话题。</p>
      <p><img src="../assets/diagram.png" alt="系统架构图"></p>
      <p>第三段继续讲成本账。</p>
    </section>
  </div></body></html>`;

  const result = auditWechatHtmlContent(html, {
    manifest: {
      images: [
        { id: "hero", assetPath: "assets/hero.png", archetype: "hero_portrait_title" },
        { id: "diagram", assetPath: "assets/diagram.png", archetype: "case_or_diagram_visual" },
      ],
    },
  });

  assert.equal(result.ok, false);
  assert.equal(result.tableCount, 1);
  assert.equal(result.checks.forbidHtmlTable.ok, false);
  assert.match(result.checks.forbidHtmlTable.message, /禁用 Markdown 表格/);
  assert.equal(result.checks.imageCaptionAndContext.ok, false);
  assert.equal(result.checks.imageCaptionAndContext.seamlessSkippedCount, 1);
  assert.deepEqual(result.uncaptionedOrUnlinkedImages, [
    "../assets/hero.png",
    "../assets/diagram.png",
  ]);
});

test("auditWechatHtmlContent enforces mandatory bottom caption for hero_portrait_title even when prose mentions image", () => {
  const html = `<!doctype html><html><body><div id="output">
    <p>如下图所示，这是博客头图展示的工程理念。</p>
    <p><img src="../assets/hero.png" alt="极简博客头图"></p>
    <p>可以看到它强调了核心路径。</p>
  </div></body></html>`;

  const result = auditWechatHtmlContent(html, {
    manifest: {
      images: [
        { id: "hero", assetPath: "assets/hero.png", archetype: "hero_portrait_title" },
      ],
    },
  });

  assert.equal(result.ok, false);
  assert.deepEqual(result.uncaptionedOrUnlinkedImages, ["../assets/hero.png"]);
  assert.match(result.errors[0], /hero_portrait_title/);
});

test("auditWechatHtmlContent passes with zero tables, contextual captions, and seamless banner", () => {
  const html = `<!doctype html><html><body><div id="output">
    <p><img src="intro.gif" alt="航的杂谈地图｜开篇签条" data-qihang-image="seamless"></p>
    <p>开头引入上下文工程主题。</p>
    <p><img src="../assets/hero.png" alt="Manus 工程博客头图"></p>
    <p data-qihang-caption="true">图 1：Manus 工程博客头图，其核心实践是保持工具前缀稳定以保住 KV-Cache。</p>
    <p>接下来拆解架构图，可以看到下图中 Session 与 Harness 通过事件流解耦。</p>
    <figure>
      <img src="../assets/diagram.png" alt="Session 与 Harness 解耦架构图">
      <figcaption>图 2：Anthropic Managed Agents 官方架构图，展示完整轨迹外置后的按需装配机制。</figcaption>
    </figure>
    <p>最后一段收束结论。</p>
  </div></body></html>`;

  const result = auditWechatHtmlContent(html, {
    manifest: {
      images: [
        { id: "hero", assetPath: "assets/hero.png", archetype: "hero_portrait_title" },
        { id: "diagram", assetPath: "assets/diagram.png", archetype: "case_or_diagram_visual" },
      ],
    },
  });

  assert.equal(result.ok, true);
  assert.equal(result.tableCount, 0);
  assert.deepEqual(result.uncaptionedOrUnlinkedImages, []);
  assert.equal(result.checks.imageCaptionAndContext.seamlessSkippedCount, 1);
  assert.equal(result.checks.imageCaptionAndContext.checkedBodyImages, 2);
});
