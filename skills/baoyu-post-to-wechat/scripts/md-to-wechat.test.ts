import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.join(SCRIPT_DIR, "md-to-wechat.ts");
const API_SCRIPT_PATH = path.join(SCRIPT_DIR, "wechat-api.ts");
const PREVIEW_SCRIPT_PATH = path.resolve(SCRIPT_DIR, "..", "..", "baoyu-markdown-to-html", "scripts", "main.ts");

test("publishing renderer uses the shared qihang editorial theme with minimalist trio", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "qihang-wechat-layout-publish-"));
  const markdownPath = path.join(root, "article.md");
  await fs.writeFile(
    markdownPath,
    [
      "---",
      "title: 发布测试",
      "---",
      "",
      "# 发布测试",
      "",
      "## 从预览到草稿箱",
      "",
      "正文包含 **同一套排版**。",
      "",
      '<span data-qihang-emphasis="bracket">理解受众</span>，保留<span data-qihang-emphasis="wave">可能</span>。',
      "",
      "---",
    ].join("\n"),
    "utf-8",
  );

  const { stdout } = await execFileAsync(
    process.execPath,
    [
      SCRIPT_PATH,
      markdownPath,
      "--theme", "qihang-editorial",
      "--color", "#2447D8",
    ],
    { cwd: SCRIPT_DIR },
  );
  const result = JSON.parse(stdout.trim()) as { htmlPath: string };
  const html = await fs.readFile(result.htmlPath, "utf-8");

  assert.match(html, /data-layout-theme="qihang-editorial"/);
  assert.match(html, /<h2[^>]*style="[^"]*border-bottom: 1px solid #D9E0EA/);
  assert.match(html, /data-qihang-marker="h2"[^>]*>01<\/span>/);
  assert.match(html, /<strong[^>]*style="[^"]*color: #2447D8/);
  assert.match(html, /data-qihang-emphasis="bracket"/);
  assert.match(html, /data-qihang-marker="bracket-open"[^>]*>\[<\/span>/);
  assert.match(html, /data-qihang-marker="bracket-close"[^>]*>\]<\/span>/);
  assert.match(html, /data-qihang-emphasis="wave"[^>]*text-decoration-style:\s*wavy/);
  assert.match(html, /<hr[^>]*border-top:\s*1px dashed #2447D8/);
});

test("API dry-run inherits the project qihang theme and supports explicit ASL_WECHAT_LAYOUT_ENTRY", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "qihang-wechat-layout-api-"));
  const configDir = path.join(root, ".baoyu-skills", "baoyu-post-to-wechat");
  const markdownPath = path.join(root, "article.md");
  const explicitLayoutPath = path.resolve(
    SCRIPT_DIR,
    "..",
    "..",
    "qihang-wechat-layout",
    "scripts",
    "qihang-layout.ts",
  );
  await fs.mkdir(configDir, { recursive: true });
  await fs.writeFile(
    path.join(configDir, "EXTEND.md"),
    [
      "---",
      "default_theme: qihang-editorial",
      'default_color: "#2447D8"',
      "---",
    ].join("\n"),
    "utf-8",
  );
  await fs.writeFile(
    markdownPath,
    [
      "---",
      "title: API 预览测试",
      "---",
      "",
      "## 默认主题",
      "",
      "正文包含 **统一排版**。",
      "",
      '<span data-qihang-emphasis="bracket">理解受众</span>，保留<span data-qihang-emphasis="wave">可能</span>。',
      "",
      "---",
    ].join("\n"),
    "utf-8",
  );

  const { stdout } = await execFileAsync(
    process.execPath,
    [API_SCRIPT_PATH, markdownPath, "--dry-run"],
    {
      cwd: root,
      env: {
        ...process.env,
        ASL_WECHAT_LAYOUT_ENTRY: explicitLayoutPath,
      },
    },
  );
  const result = JSON.parse(stdout.trim()) as { htmlPath: string };
  const html = await fs.readFile(result.htmlPath, "utf-8");

  assert.match(html, /data-layout-theme="qihang-editorial"/);
  assert.match(html, /<strong[^>]*style="[^"]*color: #2447D8/);
  assert.match(html, /data-qihang-emphasis="bracket"/);
  assert.match(html, /data-qihang-marker="bracket-open"[^>]*>\[<\/span>/);
  assert.match(html, /data-qihang-emphasis="wave"[^>]*text-decoration-style:\s*wavy/);
  assert.match(html, /<hr[^>]*border-top:\s*1px dashed #2447D8/);
});

test("preview converter and publishing pipeline share identical citeStatus default and --cite behavior", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "qihang-cite-parity-"));
  const markdownPath = path.join(root, "article.md");
  await fs.writeFile(
    markdownPath,
    [
      "---",
      "title: 引用一致性验证",
      "---",
      "",
      "# 引用一致性验证",
      "",
      "正文引用一个外部链接：[官方文档](https://example.com/docs)。",
    ].join("\n"),
    "utf-8",
  );

  // 1. Default behavior: both preview (baoyu-markdown-to-html) and publish (md-to-wechat + wechat-api) default citeStatus=false
  const previewDefault = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [PREVIEW_SCRIPT_PATH, markdownPath, "--theme", "qihang-editorial"],
      { cwd: root },
    )).stdout.trim(),
  ) as { htmlPath: string };
  const previewDefaultHtml = await fs.readFile(previewDefault.htmlPath, "utf-8");

  const mdToWechatDefault = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [SCRIPT_PATH, markdownPath, "--theme", "qihang-editorial"],
      { cwd: root },
    )).stdout.trim(),
  ) as { htmlPath: string };
  const mdToWechatDefaultHtml = await fs.readFile(mdToWechatDefault.htmlPath, "utf-8");

  const apiDefault = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [API_SCRIPT_PATH, markdownPath, "--theme", "qihang-editorial", "--dry-run"],
      { cwd: root },
    )).stdout.trim(),
  ) as { htmlPath: string };
  const apiDefaultHtml = await fs.readFile(apiDefault.htmlPath, "utf-8");

  for (const html of [previewDefaultHtml, mdToWechatDefaultHtml, apiDefaultHtml]) {
    assert.doesNotMatch(html, /<sup>\[1\]<\/sup>/);
    assert.match(html, /<a\b[^>]*href="https:\/\/example\.com\/docs"/);
  }

  // 2. Explicit --cite: both preview and API dry-run enable bottom citations consistently
  const previewCite = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [PREVIEW_SCRIPT_PATH, markdownPath, "--theme", "qihang-editorial", "--cite"],
      { cwd: root },
    )).stdout.trim(),
  ) as { htmlPath: string };
  const previewCiteHtml = await fs.readFile(previewCite.htmlPath, "utf-8");

  const apiCite = JSON.parse(
    (await execFileAsync(
      process.execPath,
      [API_SCRIPT_PATH, markdownPath, "--theme", "qihang-editorial", "--cite", "--dry-run"],
      { cwd: root },
    )).stdout.trim(),
  ) as { htmlPath: string };
  const apiCiteHtml = await fs.readFile(apiCite.htmlPath, "utf-8");

  for (const html of [previewCiteHtml, apiCiteHtml]) {
    assert.match(html, /<sup>\[1\]<\/sup>/);
    assert.match(html, /https:\/\/example\.com\/docs/);
  }
});
