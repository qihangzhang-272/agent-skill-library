import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { buildPublishPreview } from "./build-publish-preview.ts";

test("buildPublishPreview creates a read-only pre-publication QA page", () => {
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), "qihang-publish-preview-test-"));
  const inputPath = path.join(runDir, "06-final.html");
  const existingImage = path.join(runDir, "imgs", "existing.png");
  fs.mkdirSync(path.dirname(existingImage), { recursive: true });
  fs.writeFileSync(existingImage, "image", "utf-8");
  fs.writeFileSync(
    inputPath,
    [
      "<!doctype html><html><head><title>真实文章标题</title></head>",
      '<body data-layout-theme="qihang-editorial"><div id="output">',
      "<h1>原始标题</h1><h2>第一节</h2><p>原始正文</p>",
      '<img src="imgs/existing.png" data-local-path="old-location/existing.png"><img src="imgs/missing.png">',
      "</div></body></html>",
    ].join(""),
    "utf-8",
  );

  const result = buildPublishPreview({ inputPath });
  const previewHtml = fs.readFileSync(result.previewPath, "utf-8");

  assert.equal(result.previewPath, path.join(runDir, "06-final.preview.html"));
  assert.equal(result.themeDetected, true);
  assert.equal(result.headingCount, 2);
  assert.equal(result.imageCount, 2);
  assert.deepEqual(result.missingImages, [path.join(runDir, "imgs", "missing.png")]);
  assert.match(previewHtml, /data-qihang-publish-preview="true"/);
  assert.match(previewHtml, /真实文章标题 · 发布前预览/);
  assert.match(previewHtml, /原始正文/);
  assert.match(previewHtml, /data-preview-width="677"/);
  assert.match(previewHtml, /data-preview-width="375"/);
  assert.match(previewHtml, /data-qa="overflow-677"/);
  assert.match(previewHtml, /断图 1 张/);
  assert.doesNotMatch(previewHtml, /data-studio-control/);
  assert.doesNotMatch(previewHtml, /<select\b|<input\b|<button\b/i);
});

test("buildPublishPreview flags #seamless fragment and unparsed quote title even when file exists", () => {
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), "qihang-publish-preview-invalid-src-"));
  const existingGif = path.join(runDir, "imgs", "intro-signature.gif");
  fs.mkdirSync(path.dirname(existingGif), { recursive: true });
  fs.writeFileSync(existingGif, "GIF89a", "utf-8");

  const invalidInputPath = path.join(runDir, "invalid.html");
  fs.writeFileSync(
    invalidInputPath,
    [
      "<!doctype html><html><head><title>旧错回归样例</title></head>",
      '<body data-layout-theme="qihang-editorial"><div id="output">',
      "<h1>标题</h1>",
      `<img src="imgs/intro-signature.gif#seamless" data-local-path="${existingGif}">`,
      '<img src="imgs/intro-signature.gif &quot;开篇签条&quot;">',
      "</div></body></html>",
    ].join(""),
    "utf-8",
  );

  const invalidResult = buildPublishPreview({ inputPath: invalidInputPath });
  const invalidPreviewHtml = fs.readFileSync(invalidResult.previewPath, "utf-8");

  assert.equal(invalidResult.missingImages.length, 2);
  for (const item of invalidResult.missingImages) {
    assert.match(item, /改用 alt 含「开篇签条」/);
  }
  assert.match(invalidPreviewHtml, /data-state="warn"[^>]*>断图 2 张/);
  assert.match(invalidPreviewHtml, /断图 2 张/);

  const cleanInputPath = path.join(runDir, "clean.html");
  fs.writeFileSync(
    cleanInputPath,
    [
      "<!doctype html><html><head><title>干净样例</title></head>",
      '<body data-layout-theme="qihang-editorial"><div id="output">',
      "<h1>标题</h1>",
      '<img src="imgs/intro-signature.gif" alt="航的杂谈地图｜开篇签条" data-qihang-image="seamless">',
      "</div></body></html>",
    ].join(""),
    "utf-8",
  );

  const cleanResult = buildPublishPreview({ inputPath: cleanInputPath });
  const cleanPreviewHtml = fs.readFileSync(cleanResult.previewPath, "utf-8");

  assert.deepEqual(cleanResult.missingImages, []);
  assert.equal(cleanResult.tableCount, 0);
  assert.deepEqual(cleanResult.uncaptionedOrUnlinkedImages, []);
  assert.equal(cleanResult.auditPassed, true);
  assert.match(cleanPreviewHtml, /断图 0 张/);
  assert.match(cleanPreviewHtml, /表格检查：0 个（通过）/);
  assert.match(cleanPreviewHtml, /图文呼应与图注：通过/);
});

test("buildPublishPreview surfaces forbidden table and uncaptioned image pills and JSON fields", () => {
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), "qihang-publish-preview-audit-"));
  const imgFile = path.join(runDir, "diagram.png");
  fs.writeFileSync(imgFile, "png", "utf-8");

  const failingHtmlPath = path.join(runDir, "failing.html");
  fs.writeFileSync(
    failingHtmlPath,
    [
      "<!doctype html><html><head><title>反例</title></head>",
      '<body data-layout-theme="qihang-editorial"><div id="output">',
      "<h1>标题</h1><p>这是一段普通介绍正文。</p>",
      "<table><thead><tr><th>列</th></tr></thead><tbody><tr><td>值</td></tr></tbody></table>",
      '<p><img src="diagram.png" alt="架构图"></p>',
      "<p>下一段完全没有提及任何画面。</p>",
      "</div></body></html>",
    ].join(""),
    "utf-8",
  );

  const failResult = buildPublishPreview({ inputPath: failingHtmlPath });
  const failPreviewHtml = fs.readFileSync(failResult.previewPath, "utf-8");

  assert.equal(failResult.tableCount, 1);
  assert.deepEqual(failResult.uncaptionedOrUnlinkedImages, ["diagram.png"]);
  assert.equal(failResult.auditPassed, false);
  assert.match(failPreviewHtml, /检测到 1 个表格（禁止）/);
  assert.match(failPreviewHtml, /图文呼应与图注：1 张未通过/);
});
