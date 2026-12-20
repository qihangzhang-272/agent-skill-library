import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import type { WechatClient, WechatResponse } from "./wechat-http.ts";
import {
  extractHtmlMeta,
  findRemainingImagePlaceholders,
  isPublishPreviewHtml,
  publishToDraft,
  resolveHtmlImageSource,
  uploadImagesInHtml,
  WechatImageUploadError,
} from "./wechat-api.ts";

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const API_SCRIPT_PATH = path.join(SCRIPT_DIR, "wechat-api.ts");
const MARKDOWN_TO_HTML_SCRIPT = path.resolve(SCRIPT_DIR, "..", "..", "baoyu-markdown-to-html", "scripts", "main.ts");
const BUILD_PREVIEW_SCRIPT = path.resolve(SCRIPT_DIR, "..", "..", "qihang-wechat-layout", "scripts", "build-publish-preview.ts");

// Minimal valid 1x1 GIF89a and 1x1 PNG buffers
const MINIMAL_GIF = Buffer.from(
  "47494638396101000100800000ffffff0000002c00000000010001000002024401003b",
  "hex",
);
const MINIMAL_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de"
  + "0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082",
  "hex",
);

function jsonResponse(payload: unknown, status = 200): WechatResponse {
  const raw = Buffer.from(JSON.stringify(payload), "utf-8");
  return {
    status,
    headers: { "content-type": "application/json" },
    json: async <T>() => payload as T,
    text: async () => raw.toString("utf-8"),
    buffer: async () => raw,
  };
}

test("uploadImagesInHtml throws structured error when WeChat rejects an image instead of leaking WECHATIMGPH_", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "wechat-api-reject-"));
  const gifPath = path.join(root, "rejected-demo.gif");
  await fs.writeFile(gifPath, MINIMAL_GIF);

  const rejectingClient: WechatClient = async () =>
    jsonResponse({ errcode: 40005, errmsg: "unsupported file type" });

  await assert.rejects(
    uploadImagesInHtml(
      "<p>WECHATIMGPH_1</p>",
      "fake-token",
      root,
      [
        {
          placeholder: "WECHATIMGPH_1",
          localPath: gifPath,
          originalPath: "rejected-demo.gif",
          alt: "演示动图",
        },
      ],
      "news",
      false,
      rejectingClient,
    ),
    (err: unknown) => {
      assert.ok(err instanceof WechatImageUploadError);
      assert.equal(err.failures.length, 1);
      assert.equal(err.failures[0]?.placeholder, "WECHATIMGPH_1");
      assert.match(err.failures[0]?.source ?? "", /rejected-demo\.gif/);
      assert.match(err.failures[0]?.reason ?? "", /40005/);
      assert.deepEqual(err.remainingPlaceholders, ["WECHATIMGPH_1"]);
      assert.match(err.message, /rejected-demo\.gif/);
      assert.match(err.message, /WECHATIMGPH_1/);
      return true;
    },
  );
});

test("uploadImagesInHtml throws with missing filename when one of multiple images does not exist", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "wechat-api-missing-"));
  const existingPath = path.join(root, "valid.png");
  const missingPath = path.join(root, "missing-diagram.png");
  await fs.writeFile(existingPath, MINIMAL_PNG);

  const okClient: WechatClient = async () =>
    jsonResponse({
      media_id: "media_ok_1",
      url: "https://mmbiz.qpic.cn/mmbiz_png/uploaded-ok/0",
    });

  await assert.rejects(
    uploadImagesInHtml(
      "<p>WECHATIMGPH_1</p><p>WECHATIMGPH_2</p>",
      "fake-token",
      root,
      [
        {
          placeholder: "WECHATIMGPH_1",
          localPath: existingPath,
          originalPath: "valid.png",
          alt: "有效图片",
        },
        {
          placeholder: "WECHATIMGPH_2",
          localPath: missingPath,
          originalPath: "missing-diagram.png",
          alt: "缺失配图",
        },
      ],
      "news",
      false,
      okClient,
    ),
    (err: unknown) => {
      assert.ok(err instanceof WechatImageUploadError);
      assert.equal(err.failures.length, 1);
      assert.match(err.failures[0]?.source ?? "", /missing-diagram\.png/);
      assert.equal(err.failures[0]?.placeholder, "WECHATIMGPH_2");
      assert.deepEqual(err.remainingPlaceholders, ["WECHATIMGPH_2"]);
      assert.match(err.message, /missing-diagram\.png/);
      return true;
    },
  );
});

test("uploadImagesInHtml and publishToDraft reject dangling WECHATIMGPH_ placeholders before calling draft API", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "wechat-api-dangling-"));
  let draftApiCalled = false;
  const spyClient: WechatClient = async (url) => {
    if (url.includes("/draft/add")) draftApiCalled = true;
    return jsonResponse({ media_id: "draft_should_not_exist" });
  };

  assert.deepEqual(
    findRemainingImagePlaceholders("<p>WECHATIMGPH_3 and WECHATIMGPH_12 and WECHATIMGPH_3</p>"),
    ["WECHATIMGPH_3", "WECHATIMGPH_12"],
  );

  await assert.rejects(
    uploadImagesInHtml("<p>WECHATIMGPH_9</p>", "fake-token", root, [], "news", false, spyClient),
    (err: unknown) => {
      assert.ok(err instanceof WechatImageUploadError);
      assert.deepEqual(err.remainingPlaceholders, ["WECHATIMGPH_9"]);
      return true;
    },
  );

  await assert.rejects(
    publishToDraft(
      {
        title: "Test",
        content: "<p>Broken WECHATIMGPH_9</p>",
        thumbMediaId: "thumb_123",
        articleType: "news",
      },
      "fake-token",
      spyClient,
    ),
    (err: unknown) => {
      assert.ok(err instanceof WechatImageUploadError);
      assert.deepEqual(err.remainingPlaceholders, ["WECHATIMGPH_9"]);
      return true;
    },
  );
  assert.equal(draftApiCalled, false);
});

test("uploadImagesInHtml preserves HTML-escaped alt text on successful replacement", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "wechat-api-alt-"));
  const pngPath = path.join(root, "chart.png");
  const gifPath = path.join(root, "opening-banner.gif");
  await fs.writeFile(pngPath, MINIMAL_PNG);
  await fs.writeFile(gifPath, MINIMAL_GIF);

  let uploadCount = 0;
  const okClient: WechatClient = async () => {
    uploadCount += 1;
    return jsonResponse({
      media_id: `media_${uploadCount}`,
      url: `http://mmbiz.qpic.cn/mmbiz_png/img_${uploadCount}/0`,
    });
  };

  const result = await uploadImagesInHtml(
    "<p>WECHATIMGPH_1</p><p>WECHATIMGPH_2</p>",
    "fake-token",
    root,
    [
      {
        placeholder: "WECHATIMGPH_1",
        localPath: gifPath,
        originalPath: "opening-banner.gif",
        alt: '开篇签条 "航的杂谈地图" & <2026>',
      },
      {
        placeholder: "WECHATIMGPH_2",
        localPath: pngPath,
        originalPath: "chart.png",
        alt: '对比图 "A" < "B" & C',
      },
    ],
    "news",
    false,
    okClient,
  );

  assert.equal(findRemainingImagePlaceholders(result.html).length, 0);
  assert.match(
    result.html,
    /<img src="https:\/\/mmbiz\.qpic\.cn\/mmbiz_png\/img_1\/0" alt="开篇签条 &quot;航的杂谈地图&quot; &amp; &lt;2026&gt;"/,
  );
  assert.match(
    result.html,
    /<img src="https:\/\/mmbiz\.qpic\.cn\/mmbiz_png\/img_2\/0" alt="对比图 &quot;A&quot; &lt; &quot;B&quot; &amp; C"/,
  );
});

test("uploadImagesInHtml with qihang-editorial keeps ordinary GIF framed and styles explicit seamless GIF borderless", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "wechat-api-qihang-gif-"));
  const bannerPath = path.join(root, "opening-banner.gif");
  const demoPath = path.join(root, "body-demo.GIF");
  await fs.writeFile(bannerPath, MINIMAL_GIF);
  await fs.writeFile(demoPath, MINIMAL_GIF);

  let uploadCount = 0;
  const okClient: WechatClient = async () => {
    uploadCount += 1;
    return jsonResponse({
      media_id: `media_qh_${uploadCount}`,
      url: `https://mmbiz.qpic.cn/mmbiz_gif/qh_${uploadCount}/0`,
    });
  };

  const result = await uploadImagesInHtml(
    "<p>WECHATIMGPH_1</p><p>WECHATIMGPH_2</p>",
    "fake-token",
    root,
    [
      {
        placeholder: "WECHATIMGPH_1",
        localPath: bannerPath,
        originalPath: "opening-banner.gif#seamless",
        alt: "品牌横幅",
      },
      {
        placeholder: "WECHATIMGPH_2",
        localPath: demoPath,
        originalPath: "body-demo.GIF",
        alt: "正文演示动图",
      },
    ],
    "news",
    false,
    okClient,
    "qihang-editorial",
  );

  const bannerTag = result.html.match(/<img src="https:\/\/mmbiz\.qpic\.cn\/mmbiz_gif\/qh_1\/0"[^>]*>/)?.[0] || "";
  const demoTag = result.html.match(/<img src="https:\/\/mmbiz\.qpic\.cn\/mmbiz_gif\/qh_2\/0"[^>]*>/)?.[0] || "";

  assert.match(bannerTag, /alt="品牌横幅"/);
  assert.match(bannerTag, /data-qihang-image="seamless"/);
  assert.match(bannerTag, /border:\s*none/);

  assert.match(demoTag, /alt="正文演示动图"/);
  assert.doesNotMatch(demoTag, /data-qihang-image="seamless"/);
  assert.match(demoTag, /border:\s*1px solid #D9E0EA/i);
});

test("wechat-api reuses previewed 06-final.html verbatim with decoded metadata and rejects 06-final.preview.html", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "wechat-api-html-reuse-"));
  const imgDir = path.join(root, "R&D");
  await fs.mkdir(imgDir, { recursive: true });
  const bannerPath = path.join(imgDir, "opening-banner.gif");
  const chartPath = path.join(imgDir, "chart.png");
  await fs.writeFile(bannerPath, MINIMAL_GIF);
  await fs.writeFile(chartPath, MINIMAL_PNG);

  const mdPath = path.join(root, "06-final.md");
  await fs.writeFile(
    mdPath,
    [
      "---",
      'title: "草稿原标题"',
      "author: 启航",
      "sourceUrl: https://example.com/origin",
      "---",
      "",
      "# 正式标题",
      "",
      "![开篇签条](R&D/opening-banner.gif)",
      "",
      "这是一段足够长的正式正文段落，包含 [参考文档](https://example.com/docs) 与核心配图，用来验证本地预览与草稿箱的元数据一致性。",
      "",
      "![架构对比](R&D/chart.png)",
    ].join("\n"),
    "utf-8",
  );

  // Render preview HTML with options that md-to-wechat does not have (--keep-title, --title override, --cite)
  const converted = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [
        MARKDOWN_TO_HTML_SCRIPT,
        mdPath,
        "--theme", "qihang-editorial",
        "--color", "#2447D8",
        "--keep-title",
        "--cite",
        "--title", "预览 & 发布的标题",
      ],
      { cwd: root },
    )).stdout.trim(),
  ) as { htmlPath: string };

  const preview = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [BUILD_PREVIEW_SCRIPT, "--html", converted.htmlPath],
      { cwd: root },
    )).stdout.trim(),
  ) as { previewPath: string };

  // 1. Passing formal 06-final.html preserves overridden decoded title, author, auto-description, and sibling sourceUrl
  const dryRun = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [API_SCRIPT_PATH, converted.htmlPath, "--dry-run"],
      { cwd: root },
    )).stdout.trim(),
  ) as { title: string; author?: string; digest?: string; sourceUrl?: string; htmlPath: string };

  assert.equal(dryRun.title, "预览 & 发布的标题");
  assert.equal(dryRun.author, "启航");
  assert.ok((dryRun.digest || "").length > 0);
  assert.equal(dryRun.sourceUrl, "https://example.com/origin");
  assert.equal(dryRun.htmlPath, converted.htmlPath);

  // 2. Passing read-only 06-final.preview.html must be rejected
  assert.equal(isPublishPreviewHtml(await fs.readFile(preview.previewPath, "utf-8")), true);
  await assert.rejects(
    execFileAsync(process.execPath, [API_SCRIPT_PATH, preview.previewPath, "--dry-run"], { cwd: root }),
    /Refusing to publish read-only preview wrapper/,
  );

  // 3. uploadImagesInHtml on pre-rendered HTML decodes &amp; paths, preserves seamless/framed styles, and falls back from stale data-local-path to relative src
  const renderedHtml = await fs.readFile(converted.htmlPath, "utf-8");
  const movedHtml = renderedHtml.replace(
    /data-local-path="[^"]*chart\.png"/,
    'data-local-path="/nonexistent/old-location/chart.png"',
  );

  let uploadCount = 0;
  const okClient: WechatClient = async () => {
    uploadCount += 1;
    return jsonResponse({
      media_id: `media_html_${uploadCount}`,
      url: `https://mmbiz.qpic.cn/mmbiz_png/reused_${uploadCount}/0`,
    });
  };

  const uploaded = await uploadImagesInHtml(movedHtml, "fake-token", root, [], "news", false, okClient);
  assert.equal(uploadCount, 2);
  assert.doesNotMatch(uploaded.html, /data-local-path=/);
  assert.match(uploaded.html, /<img src="https:\/\/mmbiz\.qpic\.cn\/mmbiz_png\/reused_1\/0"[^>]*data-qihang-image="seamless"[^>]*border:\s*none/);
  assert.match(uploaded.html, /<img src="https:\/\/mmbiz\.qpic\.cn\/mmbiz_png\/reused_2\/0"[^>]*border:\s*1px solid #D9E0EA/i);
  assert.match(uploaded.html, /<sup>\[1\]<\/sup>/);
  assert.match(uploaded.html, /<h1\b[^>]*>/);

  // Direct helper assertions
  const meta = extractHtmlMeta(
    '<html><head><title>A &amp; B</title><meta content="作者 &quot;甲&quot;" name="author"><meta name="description" content="摘要 &lt;1&gt;"></head><body></body></html>',
  );
  assert.deepEqual(meta, { title: "A & B", author: '作者 "甲"', description: "摘要 <1>" });
  assert.equal(
    resolveHtmlImageSource("R&amp;D/chart.png", "/missing/R&amp;D/chart.png", root),
    "R&D/chart.png",
  );
});
