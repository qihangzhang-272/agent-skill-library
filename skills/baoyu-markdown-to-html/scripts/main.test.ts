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
const SCRIPT_PATH = path.join(SCRIPT_DIR, "main.ts");

async function makeTempDir(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

test("CLI forwards wrapper title and package render options", async () => {
  const root = await makeTempDir("baoyu-markdown-to-html-cli-");
  const markdownPath = path.join(root, "article.md");
  await fs.writeFile(markdownPath, "## Section\n\nParagraph with **bold** text.\n", "utf-8");

  const { stdout } = await execFileAsync(
    process.execPath,
    [
      SCRIPT_PATH,
      markdownPath,
      "--theme", "grace",
      "--color", "red",
      "--font-family", "mono",
      "--font-size", "18",
      "--keep-title",
      "--title", "Overridden",
    ],
    { cwd: SCRIPT_DIR },
  );

  const result = JSON.parse(stdout.trim()) as {
    htmlPath: string;
    title: string;
  };

  assert.equal(result.title, "Overridden");

  const html = await fs.readFile(result.htmlPath, "utf-8");
  assert.match(html, /<title>Overridden<\/title>/);
  assert.match(html, /<h2[^>]*style="[^"]*background: #A93226/);
  assert.match(html, /<strong[^>]*style="[^"]*color: #A93226/);
  assert.match(
    html,
    /<body[^>]*style="[^"]*font-family: Menlo, Monaco, 'Courier New', monospace;[^"]*font-size: 18px/,
  );
});

test("CLI renders Obsidian wikilink images with alt text and Attachments fallback", async () => {
  const root = await makeTempDir("baoyu-markdown-to-html-wikilink-cli-");
  const attachmentsDir = path.join(root, "Attachments");
  await fs.mkdir(attachmentsDir, { recursive: true });
  await fs.writeFile(path.join(root, "a.png"), "a", "utf-8");
  await fs.writeFile(path.join(attachmentsDir, "b.webp"), "b", "utf-8");

  const markdownPath = path.join(root, "article.md");
  await fs.writeFile(
    markdownPath,
    [
      "## Section",
      "",
      "![[a.png]]",
      "",
      "![[b.webp|B alt]]",
    ].join("\n"),
    "utf-8",
  );

  const { stdout } = await execFileAsync(
    process.execPath,
    [
      SCRIPT_PATH,
      markdownPath,
      "--keep-title",
    ],
    { cwd: SCRIPT_DIR },
  );

  const result = JSON.parse(stdout.trim()) as {
    contentImages: Array<{
      alt?: string;
      localPath: string;
      originalPath: string;
      placeholder: string;
    }>;
    htmlPath: string;
  };

  assert.deepEqual(
    result.contentImages.map(({ alt, localPath, originalPath, placeholder }) => ({
      alt,
      localPath,
      originalPath,
      placeholder,
    })),
    [
      {
        alt: "",
        localPath: path.join(root, "a.png"),
        originalPath: "a.png",
        placeholder: "MDTOHTMLIMGPH_1",
      },
      {
        alt: "B alt",
        localPath: path.join(attachmentsDir, "b.webp"),
        originalPath: "b.webp",
        placeholder: "MDTOHTMLIMGPH_2",
      },
    ],
  );

  const html = await fs.readFile(result.htmlPath, "utf-8");
  assert.match(html, /<img src="a\.png" data-local-path="[^"]+a\.png" alt=""/);
  assert.match(
    html,
    /<img src="b\.webp" data-local-path="[^"]+Attachments[^"]+b\.webp" alt="B alt"/,
  );
});

test("CLI renders the shared qihang editorial theme with minimalist trio and seamless GIF", async () => {
  const root = await makeTempDir("qihang-wechat-layout-preview-");
  const markdownPath = path.join(root, "article.md");
  await fs.writeFile(path.join(root, "opening-banner.gif"), "GIF89a", "utf-8");
  await fs.writeFile(path.join(root, "body-demo.GIF"), "GIF89a", "utf-8");
  await fs.writeFile(path.join(root, "figure.png"), "image", "utf-8");
  await fs.writeFile(
    markdownPath,
    [
      "# 测试标题",
      "",
      "![开篇签条](opening-banner.gif)",
      "",
      "## 一个清楚的判断",
      "",
      "正文包含 **关键判断**。",
      "",
      '<span data-qihang-emphasis="bracket">理解受众</span>，保留<span data-qihang-emphasis="wave">可能</span>。',
      "",
      "---",
      "",
      "### 一个局部判断",
      "",
      "> 引用只承担补充说明。",
      "",
      "- 列表只显示一个项目符号。",
      "",
      "1. 有序列表第一项。",
      "2. 有序列表第二项。",
      "",
      "| 元素 | 作用 |",
      "| --- | --- |",
      "| 标题 | 建立层级 |",
      "",
      "![正文演示动图](body-demo.GIF)",
      "",
      "![配图](figure.png)",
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
      "--keep-title",
    ],
    { cwd: SCRIPT_DIR },
  );

  const result = JSON.parse(stdout.trim()) as { htmlPath: string };
  const html = await fs.readFile(result.htmlPath, "utf-8");

  assert.match(html, /data-layout-theme="qihang-editorial"/);
  assert.match(html, /<h1[^>]*style="[^"]*border-top: 4px double #2447D8/);
  assert.match(html, /data-qihang-marker="h1"[^>]*>ISSUE 01<\/span>/);
  assert.match(html, /<h2[^>]*style="[^"]*border-bottom: 1px solid #D9E0EA/);
  assert.match(html, /data-qihang-marker="h2"[^>]*>01<\/span>/);
  assert.match(html, /<h3[^>]*style="[^"]*background: linear-gradient/);
  assert.match(html, /<strong[^>]*style="[^"]*color: #2447D8/);
  assert.match(html, /data-qihang-emphasis="bracket"/);
  assert.match(html, /data-qihang-marker="bracket-open"[^>]*>\[<\/span>/);
  assert.match(html, /data-qihang-marker="bracket-close"[^>]*>\]<\/span>/);
  assert.doesNotMatch(html, /data-qihang-emphasis="highlight"[^>]*background-color:\s*#EEF2FF/i);
  assert.match(html, /data-qihang-emphasis="wave"[^>]*text-decoration-style:\s*wavy/);
  assert.match(html, /<hr[^>]*border-top:\s*1px dashed #2447D8/);
  assert.match(html, /<blockquote[^>]*style="[^"]*text-align: center/);
  assert.match(html, /data-qihang-marker="ordered"[^>]*>01<\/span>/);
  assert.match(html, /data-qihang-marker="check"[^>]*>✓<\/span>/);
  assert.match(html, /<table[^>]*style="[^"]*border-top: 2px solid #2447D8/);
  assert.match(html, /<ul[^>]*style="[^"]*list-style: none/);
  assert.match(html, /<img src="opening-banner\.gif"[^>]*data-qihang-image="seamless"[^>]*border: none; border-radius: 0/);
  const bodyGifTag = html.match(/<img src="body-demo\.GIF"[^>]*>/)?.[0] || "";
  assert.doesNotMatch(bodyGifTag, /data-qihang-image="seamless"/);
  assert.match(bodyGifTag, /border: 1px solid #D9E0EA/i);
  assert.match(bodyGifTag, /border-radius: 12px/);
  assert.match(html, /<img src="figure\.png"[^>]*border-radius: 12px/);
});

test("CLI defaults citeStatus to false and supports symmetric --cite / --no-cite flags", async () => {
  const root = await makeTempDir("baoyu-markdown-to-html-cite-");
  const mdDefault = path.join(root, "default.md");
  const mdNoCite = path.join(root, "no-cite.md");
  const mdCite = path.join(root, "cite.md");
  const sample = "# 标题\n\n参考 [示例来源](https://example.com/report) 获取详情。\n";
  await fs.writeFile(mdDefault, sample, "utf-8");
  await fs.writeFile(mdNoCite, sample, "utf-8");
  await fs.writeFile(mdCite, sample, "utf-8");

  const defOut = JSON.parse(
    (await execFileAsync(process.execPath, [SCRIPT_PATH, mdDefault, "--theme", "qihang-editorial"], { cwd: SCRIPT_DIR })).stdout.trim(),
  ) as { htmlPath: string };
  const defHtml = await fs.readFile(defOut.htmlPath, "utf-8");
  assert.doesNotMatch(defHtml, /<sup>\[1\]<\/sup>/);

  const noCiteOut = JSON.parse(
    (await execFileAsync(process.execPath, [SCRIPT_PATH, mdNoCite, "--theme", "qihang-editorial", "--no-cite"], { cwd: SCRIPT_DIR })).stdout.trim(),
  ) as { htmlPath: string };
  const noCiteHtml = await fs.readFile(noCiteOut.htmlPath, "utf-8");
  assert.doesNotMatch(noCiteHtml, /<sup>\[1\]<\/sup>/);

  const citeOut = JSON.parse(
    (await execFileAsync(process.execPath, [SCRIPT_PATH, mdCite, "--theme", "qihang-editorial", "--cite"], { cwd: SCRIPT_DIR })).stdout.trim(),
  ) as { htmlPath: string };
  const citeHtml = await fs.readFile(citeOut.htmlPath, "utf-8");
  assert.match(citeHtml, /<sup>\[1\]<\/sup>/);
  assert.match(citeHtml, /https:\/\/example\.com\/report/);
});

test("CLI reports clear error when --layout-module points to missing qihang-wechat-layout", async () => {
  const root = await makeTempDir("qihang-layout-missing-");
  const markdownPath = path.join(root, "article.md");
  await fs.writeFile(markdownPath, "# 标题\n\n正文。\n", "utf-8");

  await assert.rejects(
    execFileAsync(
      process.execPath,
      [
        SCRIPT_PATH,
        markdownPath,
        "--theme", "qihang-editorial",
        "--layout-module", path.join(root, "nonexistent-layout.ts"),
      ],
      { cwd: SCRIPT_DIR },
    ),
    /Missing required skill dependency 'qihang-wechat-layout'/,
  );
});

test("CLI strips #seamless fragment from local img src and data-local-path while keeping seamless styling", async () => {
  const root = await makeTempDir("qihang-seamless-hash-strip-");
  const markdownPath = path.join(root, "article.md");
  await fs.writeFile(path.join(root, "opening-banner.gif"), "GIF89a", "utf-8");
  await fs.writeFile(
    markdownPath,
    [
      "# 标题",
      "",
      "![航的杂谈地图](opening-banner.gif#seamless)",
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
      "--keep-title",
    ],
    { cwd: SCRIPT_DIR },
  );

  const result = JSON.parse(stdout.trim()) as { htmlPath: string };
  const html = await fs.readFile(result.htmlPath, "utf-8");

  assert.match(html, /src="opening-banner\.gif"/);
  assert.match(html, /data-qihang-image="seamless"/);
  assert.match(html, /border:\s*none/);
  assert.doesNotMatch(html, /#seamless/i);
});
