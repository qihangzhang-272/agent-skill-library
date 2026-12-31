#!/usr/bin/env node
/**
 * Portable HTML layout gate for WeChat long-form articles.
 * Enforces:
 *   1. forbid-html-table: no <table> in rendered WeChat long-form HTML
 *   2. image-caption-and-context: every non-seamless body image must have a valid
 *      contextual bottom caption (mandatory for hero_portrait_title) or explicit
 *      adjacent visual-reference prose interpretation.
 *
 * Zero external npm dependencies (Node ESM built-ins only).
 * CLI: node scripts/audit-wechat-html.mjs <path-to-article.html> [--manifest <path-to-manifest.json>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SEAMLESS_TEXT_MARKER_REGEX = /\[seamless\]|\bseamless\b|开篇签条|品牌签条|无缝|签条/i;
const SEAMLESS_HASH_REGEX = /(?:^|[&,])(?:qihang-)?seamless(?:$|[&,=])/i;
const EXPLICIT_VISUAL_REF_REGEX =
  /(?:上图|下图|图里|图中|如图|图示|附图|看这张图|这张图|这幅图|这张截图|见图|截图里|截图中|页面截图|从图|图上|配图|如图所示|可以看到|如下示意图|官方架构图|工程图|图\s*\d)/i;
const PLACEHOLDER_CAPTION_REGEX =
  /^(?:(?:https?:\/\/\S+)|(?:[\w./\\-]+\.(?:png|jpe?g|webp|gif|svg))|(?:image|img|photo|picture|screenshot|figure|fig|图|图片|截图|配图|待补|todo|placeholder)[\s\d._-]*)$/i;

const MIN_CAPTION_VISIBLE_CHARS = 10;
const MAX_ITALIC_CAPTION_CHARS = 240;

function decodeHtml(value) {
  return String(value || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function stripTags(html) {
  return decodeHtml(String(html || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function countVisibleContentChars(text) {
  const matches = String(text || "").match(/[\u4e00-\u9fffA-Za-z0-9]/g);
  return matches ? matches.length : 0;
}

function extractAttr(tag, name) {
  const match = String(tag || "").match(
    new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"),
  );
  return match?.[1] ?? match?.[2] ?? "";
}

function hasBooleanOrTruthyAttr(tag, name) {
  return new RegExp(
    `\\b${name}(?:\\s*=\\s*["']?(?:true|1|yes|seamless)["']?)?(?=\\s|\\/?\\>|$)`,
    "i",
  ).test(String(tag || ""));
}

export function isSeamlessBodyImageTag(imgTag) {
  const qihangRole = extractAttr(imgTag, "data-qihang-image").trim().toLowerCase();
  if (qihangRole === "seamless") return true;
  if (hasBooleanOrTruthyAttr(imgTag, "data-seamless")) return true;

  const src = decodeHtml(extractAttr(imgTag, "src")).trim();
  const hashIndex = src.indexOf("#");
  if (hashIndex >= 0 && SEAMLESS_HASH_REGEX.test(src.slice(hashIndex + 1).trim())) {
    return true;
  }

  const alt = decodeHtml(extractAttr(imgTag, "alt")).trim();
  if (alt && SEAMLESS_TEXT_MARKER_REGEX.test(alt)) return true;

  const title = decodeHtml(extractAttr(imgTag, "title")).trim();
  if (title && SEAMLESS_TEXT_MARKER_REGEX.test(title)) return true;

  return false;
}

function extractArticleBodyHtml(fullHtml) {
  const html = String(fullHtml || "");
  const outputOpen = html.match(/<div\b[^>]*\bid=["']output["'][^>]*>/i);
  if (outputOpen && outputOpen.index !== undefined) {
    const start = outputOpen.index + outputOpen[0].length;
    const divRegex = /<\/?div\b[^>]*>/gi;
    divRegex.lastIndex = start;
    let depth = 1;
    let match;
    while ((match = divRegex.exec(html)) !== null) {
      if (match[0].startsWith("</")) {
        depth -= 1;
        if (depth === 0) {
          return html.slice(start, match.index);
        }
      } else if (!/\/>$/.test(match[0])) {
        depth += 1;
      }
    }
    return html.slice(start);
  }
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  return bodyMatch ? bodyMatch[1] : html;
}

function unwrapSingleRootContainer(innerHtml) {
  let current = innerHtml.trim();
  for (let pass = 0; pass < 3; pass += 1) {
    const openMatch = current.match(/^<(section|article|main|div)\b[^>]*>/i);
    if (!openMatch) break;
    const tagName = openMatch[1].toLowerCase();
    const closeTag = `</${tagName}>`;
    if (!current.toLowerCase().endsWith(closeTag)) break;

    const tagRegex = new RegExp(`<\\/?${tagName}\\b[^>]*>`, "gi");
    let depth = 0;
    let closesAtEnd = false;
    let m;
    while ((m = tagRegex.exec(current)) !== null) {
      if (m[0].startsWith("</")) {
        depth -= 1;
        if (depth === 0) {
          closesAtEnd = m.index + m[0].length === current.length;
          break;
        }
      } else if (!/\/>$/.test(m[0])) {
        depth += 1;
      }
    }
    if (!closesAtEnd) break;
    current = current.slice(openMatch[0].length, current.length - closeTag.length).trim();
  }
  return current;
}

/**
 * Parse top-level flow blocks in document order from the article body.
 */
function parseFlowBlocks(rawBodyHtml) {
  const html = unwrapSingleRootContainer(rawBodyHtml);
  const blocks = [];
  const blockTagNames = new Set([
    "figure",
    "p",
    "div",
    "section",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "blockquote",
    "ul",
    "ol",
    "table",
    "pre",
    "hr",
    "img",
  ]);
  const tokenRegex = /<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi;
  let cursor = 0;

  while (cursor < html.length) {
    tokenRegex.lastIndex = cursor;
    const open = tokenRegex.exec(html);
    if (!open) break;

    const isClosing = open[1] === "/";
    const tag = open[2].toLowerCase();
    if (isClosing || !blockTagNames.has(tag)) {
      cursor = open.index + open[0].length;
      continue;
    }

    const startIdx = open.index;
    const isVoid = tag === "hr" || tag === "img" || /\/>$/.test(open[0]);
    if (isVoid) {
      const endIdx = startIdx + open[0].length;
      blocks.push({ tag, raw: open[0], inner: "" });
      cursor = endIdx;
      continue;
    }

    const nestedRegex = new RegExp(`<(\\/?)${tag}\\b[^>]*>`, "gi");
    nestedRegex.lastIndex = startIdx + open[0].length;
    let depth = 1;
    let endIdx = html.length;
    let innerEnd = html.length;
    let m;
    while ((m = nestedRegex.exec(html)) !== null) {
      if (m[1] === "/") {
        depth -= 1;
        if (depth === 0) {
          innerEnd = m.index;
          endIdx = m.index + m[0].length;
          break;
        }
      } else if (!/\/>$/.test(m[0])) {
        depth += 1;
      }
    }

    const raw = html.slice(startIdx, endIdx);
    const inner = html.slice(startIdx + open[0].length, innerEnd);

    // If a <section> or <div> wraps multiple blocks (e.g. a table wrapper or sub-container)
    // and does NOT itself act as a standalone caption or single-image block, recurse into it.
    const isStandaloneCaption = isCaptionBlockElement(tag, raw, inner);
    const hasNestedFlowBlocks =
      (tag === "section" || tag === "div") &&
      !isStandaloneCaption &&
      /<(?:p|figure|table|h[1-6]|ul|ol|blockquote|pre|hr)\b/i.test(inner);

    if (hasNestedFlowBlocks) {
      blocks.push(...parseFlowBlocks(inner));
    } else {
      blocks.push({ tag, raw, inner });
    }
    cursor = endIdx;
  }

  return blocks;
}

function isCaptionBlockElement(tag, raw, inner) {
  if (tag === "figcaption") return true;
  if (tag !== "p" && tag !== "div") return false;
  if (/<img\b/i.test(inner)) return false;

  const openTag = raw.match(/^<[^>]+>/)?.[0] || "";
  if (/data-qihang-caption=["']true["']/i.test(openTag)) return true;

  const cls = extractAttr(openTag, "class");
  if (/\b(?:md-figcaption|figcaption|caption|img-caption|image-caption)\b/i.test(cls)) {
    return true;
  }

  const style = extractAttr(openTag, "style");
  const isSmallCenteredStyle =
    /text-align\s*:\s*center/i.test(style) &&
    /font-size\s*:\s*(?:11|12(?:\.\d+)?|13(?:\.\d+)?|14)px/i.test(style);
  if (isSmallCenteredStyle) return true;

  const trimmedInner = inner.trim();
  const isPureItalic =
    /^<(?:em|i)\b[^>]*>[\s\S]*<\/(?:em|i)>$/i.test(trimmedInner) &&
    stripTags(trimmedInner).length <= MAX_ITALIC_CAPTION_CHARS;
  if (isPureItalic) return true;

  return false;
}

function validateCaptionText(rawText) {
  const text = String(rawText || "").replace(/\s+/g, " ").trim();
  if (!text) return { valid: false, reason: "empty", text: "" };
  if (PLACEHOLDER_CAPTION_REGEX.test(text)) {
    return { valid: false, reason: "placeholder_or_filename", text };
  }
  const visibleChars = countVisibleContentChars(text);
  if (visibleChars < MIN_CAPTION_VISIBLE_CHARS) {
    return {
      valid: false,
      reason: `too_short (${visibleChars} < ${MIN_CAPTION_VISIBLE_CHARS} chars)`,
      text,
    };
  }
  return { valid: true, reason: null, text, visibleChars };
}

function loadManifestIndex(manifestPath, explicitManifest) {
  let parsed = explicitManifest || null;
  if (!parsed && manifestPath) {
    const absPath = path.resolve(manifestPath);
    if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
      throw new Error(`Manifest file not found: ${manifestPath}`);
    }
    parsed = JSON.parse(fs.readFileSync(absPath, "utf8"));
  }
  const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.images) ? parsed.images : [];
  const byBasename = new Map();
  const byId = new Map();
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    if (typeof item.assetPath === "string" && item.assetPath.trim()) {
      const base = path.basename(item.assetPath.replace(/\\/g, "/")).toLowerCase();
      byBasename.set(base, item);
    }
    if (typeof item.id === "string" && item.id.trim()) {
      byId.set(item.id.trim().toLowerCase(), item);
    }
  }
  return { byBasename, byId, loaded: Boolean(parsed) };
}

function matchManifestEntry(manifestIndex, src, localPath) {
  if (!manifestIndex.loaded) return null;
  for (const candidate of [src, localPath]) {
    if (!candidate) continue;
    const clean = decodeHtml(candidate).split(/[?#]/)[0].replace(/\\/g, "/");
    const base = path.basename(clean).toLowerCase();
    if (manifestIndex.byBasename.has(base)) {
      return manifestIndex.byBasename.get(base);
    }
    const stem = base.replace(/\.[^.]+$/, "");
    if (manifestIndex.byId.has(stem)) {
      return manifestIndex.byId.get(stem);
    }
  }
  return null;
}

function isSectionBoundary(block) {
  return !block || block.tag === "hr" || /^h[1-6]$/.test(block.tag);
}

function isProseBlock(block) {
  if (!block) return false;
  if (block.tag === "p" || block.tag === "blockquote" || block.tag === "ul" || block.tag === "ol") {
    if (/<img\b/i.test(block.raw)) return false;
    if (isCaptionBlockElement(block.tag, block.raw, block.inner)) return false;
    return countVisibleContentChars(stripTags(block.inner)) >= 6;
  }
  return false;
}

function findAdjacentProse(blocks, blockIndex, direction) {
  let cursor = blockIndex + direction;
  while (cursor >= 0 && cursor < blocks.length) {
    const candidate = blocks[cursor];
    if (isSectionBoundary(candidate)) return "";
    // Skip an immediate caption block when scanning forward for following prose
    if (direction > 0 && isCaptionBlockElement(candidate.tag, candidate.raw, candidate.inner)) {
      cursor += direction;
      continue;
    }
    if (/<img\b/i.test(candidate.raw)) return "";
    if (isProseBlock(candidate)) {
      return stripTags(candidate.inner);
    }
    cursor += direction;
  }
  return "";
}

function checkExplicitProseReference(prevProse, nextProse) {
  const matched = [];
  for (const [side, text] of [
    ["preceding", prevProse],
    ["following", nextProse],
  ]) {
    if (!text) continue;
    const refMatch = text.match(EXPLICIT_VISUAL_REF_REGEX);
    if (refMatch) {
      matched.push({ side, cue: refMatch[0], excerpt: text.slice(0, 80) });
    }
  }
  return {
    hasReference: matched.length > 0,
    matches: matched,
  };
}

/**
 * Audit rendered WeChat article HTML string.
 * @param {string} html
 * @param {{ htmlPath?: string, manifestPath?: string, manifest?: object }} [options]
 */
export function auditWechatHtmlContent(html, options = {}) {
  const bodyHtml = extractArticleBodyHtml(html);
  const manifestIndex = loadManifestIndex(options.manifestPath, options.manifest);

  // Check 1: forbid-html-table
  const tableMatches = bodyHtml.match(/<table\b/gi) || [];
  const tableCount = tableMatches.length;
  const tableCheck = {
    id: "forbid-html-table",
    ok: tableCount === 0,
    tableCount,
    message:
      tableCount === 0
        ? "未检测到 <table> 元素（通过）。"
        : `公众号长文禁用 Markdown 表格（检测到 ${tableCount} 个 <table>），请改用编号分点段落、无序清单、对比句式或信息清晰的实拍/结构图。`,
  };

  // Check 2: image-caption-and-context
  const blocks = parseFlowBlocks(bodyHtml);
  const images = [];
  const imageFailures = [];
  let seamlessCount = 0;

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    const imgTags = block.raw.match(/<img\b[^>]*>/gi);
    if (!imgTags || imgTags.length === 0) continue;

    for (const imgTag of imgTags) {
      const src = decodeHtml(extractAttr(imgTag, "src")).trim();
      const localPath = decodeHtml(extractAttr(imgTag, "data-local-path")).trim();
      const alt = decodeHtml(extractAttr(imgTag, "alt")).trim();

      if (isSeamlessBodyImageTag(imgTag)) {
        seamlessCount += 1;
        images.push({
          src,
          alt,
          seamless: true,
          skipped: true,
          ok: true,
        });
        continue;
      }

      const manifestEntry = matchManifestEntry(manifestIndex, src, localPath);
      const archetype = manifestEntry?.archetype || null;

      // 1) Look for bottom caption inside <figure><figcaption> OR immediate next sibling caption block
      let rawCaptionText = "";
      let captionSource = null;

      if (block.tag === "figure") {
        const figcaptionMatch = block.raw.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
        if (figcaptionMatch) {
          rawCaptionText = stripTags(figcaptionMatch[1]);
          captionSource = "figcaption";
        }
      }
      if (!rawCaptionText && i + 1 < blocks.length) {
        const nextBlock = blocks[i + 1];
        if (isCaptionBlockElement(nextBlock.tag, nextBlock.raw, nextBlock.inner)) {
          rawCaptionText = stripTags(nextBlock.inner);
          captionSource = nextBlock.tag;
        }
      }

      const captionEval = validateCaptionText(rawCaptionText);

      // 2) Check explicit adjacent prose visual reference/interpretation
      const prevProse = findAdjacentProse(blocks, i, -1);
      const nextProse = findAdjacentProse(blocks, i, 1);
      const proseRef = checkExplicitProseReference(prevProse, nextProse);

      // 3) Evaluate pass/fail
      const requiresCaption = archetype === "hero_portrait_title";
      let ok = true;
      let failureReason = null;
      let fixInstruction = null;

      if (requiresCaption && !captionEval.valid) {
        ok = false;
        failureReason = captionSource
          ? `hero_portrait_title 头图下方图注无效（${captionEval.reason}）`
          : "hero_portrait_title 极简头图缺少底部图注";
        fixInstruction =
          "请在该图片正下方补充 10 字以上的上下文小字图注（说明来源与本文论述的关联），或在定稿 Markdown 紧邻图片下方使用斜体图注 / data-qihang-caption=\"true\"。";
      } else if (!captionEval.valid && !proseRef.hasReference) {
        ok = false;
        failureReason = captionSource
          ? `图片下方图注无效（${captionEval.reason}），且紧邻正文未明确解析/指向该图`
          : "图片正下方无有效图注，且紧邻正文未明确提及或解析该图与论述的关联";
        fixInstruction =
          "请在该图片正下方补充 10 字以上的上下文小字图注，或在紧邻正文明确解析该图与论述的关联（例如「上图/如图/可以看到…」）。";
      }

      const entry = {
        src,
        alt,
        seamless: false,
        archetype,
        manifestMatched: Boolean(manifestEntry),
        hasValidCaption: captionEval.valid,
        captionSource,
        captionText: captionEval.text || null,
        hasExplicitProseContext: proseRef.hasReference,
        proseReferences: proseRef.matches,
        ok,
        failureReason,
        fixInstruction,
      };
      images.push(entry);

      if (!ok) {
        imageFailures.push({
          src,
          archetype,
          reason: failureReason,
          fix: fixInstruction,
        });
      }
    }
  }

  const bodyImageCount = images.filter((img) => !img.seamless).length;
  const imageContextCheck = {
    id: "image-caption-and-context",
    ok: imageFailures.length === 0,
    totalImages: images.length,
    seamlessSkippedCount: seamlessCount,
    checkedBodyImages: bodyImageCount,
    failedCount: imageFailures.length,
    failures: imageFailures,
    message:
      imageFailures.length === 0
        ? `全部 ${bodyImageCount} 张正文配图均具备有效图注或紧邻正文图文呼应（已豁免 ${seamlessCount} 张无缝签条）。`
        : `检测到 ${imageFailures.length}/${bodyImageCount} 张正文配图缺少有效图注或紧邻正文图文呼应。`,
  };

  const errors = [];
  if (!tableCheck.ok) {
    errors.push(`[forbid-html-table] ${tableCheck.message}`);
  }
  for (const failure of imageFailures) {
    errors.push(
      `[image-caption-and-context] (${failure.src || "<no-src>"}) ${failure.reason} -> ${failure.fix}`,
    );
  }

  return {
    ok: tableCheck.ok && imageContextCheck.ok,
    manifestLoaded: manifestIndex.loaded,
    tableCount,
    uncaptionedOrUnlinkedImages: imageFailures.map((f) => f.src || "<no-src>"),
    checks: {
      forbidHtmlTable: tableCheck,
      imageCaptionAndContext: imageContextCheck,
    },
    images,
    errors,
  };
}

/**
 * Audit a WeChat HTML file on disk.
 * @param {string} htmlPath
 * @param {{ manifestPath?: string }} [options]
 */
export function auditWechatHtmlFile(htmlPath, options = {}) {
  if (typeof htmlPath !== "string" || !htmlPath.trim()) {
    return {
      ok: false,
      errors: ["[input] Missing required HTML file path argument."],
      tableCount: 0,
      uncaptionedOrUnlinkedImages: [],
      checks: {},
      images: [],
    };
  }
  const absHtml = path.resolve(htmlPath);
  if (!fs.existsSync(absHtml) || !fs.statSync(absHtml).isFile()) {
    return {
      ok: false,
      errors: [`[input] HTML file not found: ${path.basename(absHtml)}`],
      tableCount: 0,
      uncaptionedOrUnlinkedImages: [],
      checks: {},
      images: [],
    };
  }
  const html = fs.readFileSync(absHtml, "utf8");
  const result = auditWechatHtmlContent(html, {
    htmlPath: absHtml,
    manifestPath: options.manifestPath,
  });
  return {
    file: path.basename(absHtml),
    ...result,
  };
}

function parseCliArgs(argv) {
  let htmlPath = "";
  let manifestPath;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--manifest") {
      manifestPath = argv[i + 1];
      i += 1;
    } else if (!arg.startsWith("--") && !htmlPath) {
      htmlPath = arg;
    }
  }
  return { htmlPath, manifestPath };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const { htmlPath, manifestPath } = parseCliArgs(process.argv.slice(2));
    if (!htmlPath) {
      console.error(
        "Usage: node scripts/audit-wechat-html.mjs <path-to-article.html> [--manifest <path-to-manifest.json>]",
      );
      process.exitCode = 1;
    } else {
      const report = auditWechatHtmlFile(htmlPath, { manifestPath });
      console.log(JSON.stringify(report, null, 2));
      process.exitCode = report.ok ? 0 : 1;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
