#!/usr/bin/env node
/**
 * Anti-text-wall and metadata integrity auditor for webpage_screenshot entries in manifest.json.
 * Zero external dependencies (Node ESM built-ins only).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const VALID_ARCHETYPES = new Set([
  "hero_portrait_title",
  "data_chart_block",
  "podcast_video_cover",
  "case_or_diagram_visual",
  "smoking_gun_quote",
]);

export const RICH_MEDIA_ARCHETYPES = new Set([
  "hero_portrait_title",
  "podcast_video_cover",
  "data_chart_block",
]);

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MIN_ASPECT_RATIO = 1.55;
const MAX_ASPECT_RATIO = 2.6;
const MIN_WIDTH_PX = 1080;
const MAX_FILE_BYTES = 1048576;
const MIN_VISUAL_ANCHOR_CHARS = 6;
const MAX_SMOKING_GUN_QUOTES = 1;
const MIN_SCREENSHOTS_FOR_VISUAL_GATE = 3;
const MIN_NON_QUOTE_VISUALS = 2;
const MIN_RICH_MODALITIES = 1;
const SHA256_HEX_RE = /^[0-9a-f]{64}$/i;
const HTTPS_URL_RE = /^https:\/\/\S+$/i;

/**
 * Parse width and height from a PNG buffer's signature and IHDR chunk.
 * @param {Buffer} buf
 * @returns {{ width: number, height: number }}
 */
export function parsePngDimensions(buf) {
  if (!Buffer.isBuffer(buf)) {
    throw new TypeError("PNG input must be a Buffer");
  }
  if (buf.length < 24) {
    throw new Error(`Invalid PNG: buffer too short (${buf.length} < 24 bytes)`);
  }
  if (!buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("Invalid PNG: missing 8-byte PNG signature");
  }
  if (buf.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("Invalid PNG: first chunk must be IHDR");
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width <= 0 || height <= 0) {
    throw new Error(`Invalid PNG: non-positive IHDR dimensions ${width}x${height}`);
  }
  return { width, height };
}

function isWithinDirectory(rootDir, targetPath) {
  const rel = path.relative(rootDir, targetPath);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function sanitizeManifestDisplayPath(manifestPath) {
  if (typeof manifestPath !== "string" || manifestPath.trim() === "") {
    return null;
  }
  const absTarget = path.resolve(manifestPath);
  const relFromCwd = path.relative(process.cwd(), absTarget);
  if (relFromCwd && !relFromCwd.startsWith("..") && !path.isAbsolute(relFromCwd)) {
    return relFromCwd.replace(/\\/g, "/");
  }
  const relFromTmp = path.relative(path.resolve(os.tmpdir()), absTarget);
  if (relFromTmp && !relFromTmp.startsWith("..") && !path.isAbsolute(relFromTmp)) {
    return `temp/${relFromTmp.replace(/\\/g, "/")}`;
  }
  const parentName = path.basename(path.dirname(absTarget));
  const baseName = path.basename(absTarget);
  return parentName ? `${parentName}/${baseName}` : baseName;
}

function resolveSafeAssetPath(manifestDir, rawAssetPath) {
  if (typeof rawAssetPath !== "string" || rawAssetPath.trim() === "") {
    return { ok: false, error: "assetPath is missing or empty" };
  }
  const trimmed = rawAssetPath.trim();
  const normalized = trimmed.replace(/\\/g, "/");
  if (path.isAbsolute(trimmed) || /^[A-Za-z]:/.test(trimmed) || normalized.startsWith("/")) {
    return { ok: false, error: `assetPath must be a relative path (got "${trimmed}")` };
  }

  const isAssetsDir = path.basename(manifestDir) === "assets";
  const allowedRoot = isAssetsDir ? path.dirname(manifestDir) : manifestDir;
  const candidateDirs = isAssetsDir ? [manifestDir, path.dirname(manifestDir)] : [manifestDir];

  let escapedRoot = false;
  for (const baseDir of candidateDirs) {
    const candidate = path.resolve(baseDir, trimmed);
    if (!isWithinDirectory(allowedRoot, candidate)) {
      escapedRoot = true;
      continue;
    }
    if (fs.existsSync(candidate)) {
      const stat = fs.statSync(candidate);
      if (!stat.isFile()) {
        return { ok: false, error: `assetPath "${trimmed}" is not a regular file` };
      }
      return { ok: true, resolvedPath: candidate };
    }
  }

  if (escapedRoot) {
    return { ok: false, error: `assetPath "${trimmed}" escapes allowed article directory` };
  }
  return { ok: false, error: `asset file not found for assetPath "${trimmed}"` };
}

function formatEntryError(entryId, rule, detail) {
  return `[${entryId}] ${rule}: ${detail}`;
}

function auditScreenshotEntry(entry, index, manifestDir) {
  const entryId =
    typeof entry?.id === "string" && entry.id.trim() !== "" ? entry.id.trim() : `entry#${index}`;
  const assetPath = typeof entry?.assetPath === "string" ? entry.assetPath.trim() : null;
  const errors = [];
  const pushErr = (rule, detail) => errors.push(formatEntryError(entryId, rule, detail));

  let actualDimensions = null;
  let ratio = null;
  let fileSize = null;
  let sha256Valid = false;

  // Rule 1 & 2 & 3: File existence, PNG signature + IHDR, SHA-256, landscape ratio, width & byte cap
  const pathCheck = resolveSafeAssetPath(manifestDir, entry?.assetPath);
  if (!pathCheck.ok) {
    pushErr("asset_path", pathCheck.error);
  } else {
    const buf = fs.readFileSync(pathCheck.resolvedPath);
    fileSize = buf.length;
    if (fileSize <= 0 || fileSize > MAX_FILE_BYTES) {
      pushErr(
        "file_size",
        `fileSize ${fileSize} bytes outside allowed range (1..${MAX_FILE_BYTES} bytes / 1 MB)`
      );
    }

    const actualSha256 = crypto.createHash("sha256").update(buf).digest("hex");
    const declaredSha256 = typeof entry?.sha256 === "string" ? entry.sha256.trim() : "";
    if (!SHA256_HEX_RE.test(declaredSha256)) {
      pushErr("sha256", "missing or invalid 64-char hex sha256");
    } else if (actualSha256.toLowerCase() !== declaredSha256.toLowerCase()) {
      pushErr("sha256", `sha256 mismatch (declared=${declaredSha256.toLowerCase()}, actual=${actualSha256})`);
    } else {
      sha256Valid = true;
    }

    try {
      actualDimensions = parsePngDimensions(buf);
      const declaredW = entry?.dimensions?.width;
      const declaredH = entry?.dimensions?.height;
      if (!Number.isInteger(declaredW) || !Number.isInteger(declaredH)) {
        pushErr("dimensions", "entry.dimensions.width and height must be integers");
      } else if (declaredW !== actualDimensions.width || declaredH !== actualDimensions.height) {
        pushErr(
          "dimensions",
          `dimensions mismatch (declared=${declaredW}x${declaredH}, actual=${actualDimensions.width}x${actualDimensions.height})`
        );
      }

      const rawRatio = actualDimensions.width / actualDimensions.height;
      ratio = Number(rawRatio.toFixed(4));
      if (rawRatio < MIN_ASPECT_RATIO || rawRatio > MAX_ASPECT_RATIO) {
        pushErr(
          "aspect_ratio",
          `landscape ratio ${ratio} (${actualDimensions.width}x${actualDimensions.height}) outside [${MIN_ASPECT_RATIO}, ${MAX_ASPECT_RATIO}]`
        );
      }

      if (actualDimensions.width < MIN_WIDTH_PX) {
        pushErr("min_width", `width ${actualDimensions.width}px < ${MIN_WIDTH_PX}px minimum`);
      }
    } catch (err) {
      pushErr("png_ihdr", err.message);
    }
  }

  // Rule 4: Metadata completeness and validity
  if (entry?.httpStatus !== 200) {
    pushErr("http_status", `httpStatus must be 200 (got ${JSON.stringify(entry?.httpStatus ?? null)})`);
  }

  const sourceUrl = typeof entry?.sourceUrl === "string" ? entry.sourceUrl.trim() : "";
  if (!HTTPS_URL_RE.test(sourceUrl)) {
    pushErr("source_url", "sourceUrl must be a valid https:// URL");
  }

  if (!VALID_ARCHETYPES.has(entry?.archetype)) {
    pushErr(
      "archetype",
      `invalid archetype ${JSON.stringify(entry?.archetype ?? null)}; expected one of ${[...VALID_ARCHETYPES].join(", ")}`
    );
  }

  const visualAnchor = typeof entry?.visualAnchor === "string" ? entry.visualAnchor.trim() : "";
  if (visualAnchor.length < MIN_VISUAL_ANCHOR_CHARS) {
    pushErr(
      "visual_anchor",
      `visualAnchor must have at least ${MIN_VISUAL_ANCHOR_CHARS} non-whitespace characters`
    );
  }

  return {
    id: entryId,
    assetPath,
    archetype: typeof entry?.archetype === "string" ? entry.archetype : null,
    dimensions: actualDimensions,
    ratio,
    fileSize,
    sha256Valid,
    httpStatus: entry?.httpStatus ?? null,
    sourceUrl: sourceUrl || null,
    visualAnchor: visualAnchor || null,
    ok: errors.length === 0,
    errors,
  };
}

function makeManifestError(manifestPath, error) {
  return {
    ok: false,
    manifestPath,
    checkedCount: 0,
    smokingGunCount: 0,
    uniqueArchetypes: [],
    nonQuoteCount: 0,
    richModalityCount: 0,
    entries: [],
    errors: [error],
  };
}

/**
 * Audit all `type === "webpage_screenshot"` entries in a manifest.json file.
 * @param {string} manifestPath
 */
export function auditScreenshotManifest(manifestPath) {
  const displayPath = sanitizeManifestDisplayPath(manifestPath);
  if (typeof manifestPath !== "string" || manifestPath.trim() === "") {
    return makeManifestError(displayPath, "[manifest] input: manifestPath argument is required");
  }

  const absManifest = path.resolve(manifestPath);
  if (!fs.existsSync(absManifest) || !fs.statSync(absManifest).isFile()) {
    return makeManifestError(displayPath, `[manifest] missing: manifest file not found (${displayPath})`);
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(absManifest, "utf8"));
  } catch (err) {
    return makeManifestError(displayPath, `[manifest] json_parse: invalid JSON (${err.message})`);
  }

  const rawItems = Array.isArray(parsed) ? parsed : parsed?.images;
  if (!Array.isArray(rawItems)) {
    return makeManifestError(
      displayPath,
      '[manifest] schema: expected an array or object with an "images" array'
    );
  }

  const manifestDir = path.dirname(absManifest);
  const screenshotEntries = rawItems.filter((item) => item && item.type === "webpage_screenshot");

  const entries = [];
  const errors = [];
  const uniqueArchetypeSet = new Set();
  let smokingGunCount = 0;
  let nonQuoteCount = 0;
  let richModalityCount = 0;

  screenshotEntries.forEach((item, index) => {
    if (VALID_ARCHETYPES.has(item.archetype)) {
      uniqueArchetypeSet.add(item.archetype);
      if (item.archetype !== "smoking_gun_quote") {
        nonQuoteCount += 1;
      }
    }
    if (RICH_MEDIA_ARCHETYPES.has(item.archetype)) {
      richModalityCount += 1;
    }
    if (item.archetype === "smoking_gun_quote") {
      smokingGunCount += 1;
    }
    const audited = auditScreenshotEntry(item, index, manifestDir);
    entries.push(audited);
    errors.push(...audited.errors);
  });

  const uniqueArchetypes = [...uniqueArchetypeSet].sort();

  // Rule 5: Max 1 smoking_gun_quote per article
  if (smokingGunCount > MAX_SMOKING_GUN_QUOTES) {
    errors.push(
      `[manifest] smoking_gun_quote: count ${smokingGunCount} exceeds per-article limit (<= ${MAX_SMOKING_GUN_QUOTES})`
    );
  }

  // Rule 6: Non-dogmatic article-level third-party visual anchor gate (>= 3 screenshots)
  if (screenshotEntries.length >= MIN_SCREENSHOTS_FOR_VISUAL_GATE) {
    if (nonQuoteCount < MIN_NON_QUOTE_VISUALS) {
      errors.push(
        `[manifest] non_quote_visuals: full article with >= 3 screenshots must include >= 2 non-quote visual screenshots (found ${nonQuoteCount})`
      );
    }
    if (richModalityCount < MIN_RICH_MODALITIES) {
      errors.push(
        "[manifest] rich_modality: full article with >= 3 screenshots must include >= 1 rich third-party visual anchor (hero_portrait_title, data_chart_block, or optional podcast_video_cover matching article meaning)"
      );
    }
  }

  return {
    ok: errors.length === 0,
    manifestPath: displayPath,
    checkedCount: screenshotEntries.length,
    smokingGunCount,
    uniqueArchetypes,
    nonQuoteCount,
    richModalityCount,
    entries,
    errors,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const targetArg = process.argv[2];
  const summary = auditScreenshotManifest(targetArg);
  console.log(JSON.stringify(summary, null, 2));
  process.exitCode = summary.ok ? 0 : 1;
}
