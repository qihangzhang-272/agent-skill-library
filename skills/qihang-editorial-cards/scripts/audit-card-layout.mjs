#!/usr/bin/env node
/**
 * Portable preset-driven layout quality gate for 3:4 (1200x1600) editorial cards.
 * Reads style rules from `presets/registry.json` + `presets/<style-id>/preset.json`.
 *
 * Checks enforced per preset:
 *   1. no-nested-cards: forbids card-inside-card outside <svg> diagrams
 *   2. no-prose-card-walls: enforces open-paper prose layout & tinted surface cap
 *   3. palette-whitelist: rejects off-palette / rainbow card fills outside the primary diagram
 *   4. no-left-accent-stripe: forbids thick left accent border stripes
 *   5. dimensions-and-overflow: enforces canvas dimensions (1200x1600) with zero overflow
 *
 * Zero external npm dependencies (Node ESM built-ins + built-in WebSocket + local Chrome/Edge CDP,
 * with graceful static fallback when no browser binary is installed).
 *
 * CLI: node scripts/audit-card-layout.mjs <card.html-or-dir> [--preset <style-id>] [--static]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(SCRIPT_DIR, "..");
const REGISTRY_PATH = path.join(SKILL_DIR, "presets", "registry.json");

export function loadRegistry() {
  return JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));
}

export function loadPresetContract(presetId) {
  const registry = loadRegistry();
  const targetId = presetId || registry.defaultPreset;
  const entry = (registry.presets || []).find((p) => p.id === targetId);
  if (!entry) {
    const known = (registry.presets || []).map((p) => p.id).join(", ");
    throw new Error(`Unknown preset "${targetId}". Registered presets: ${known || "(none)"}`);
  }
  const presetFile = path.join(
    SKILL_DIR,
    entry.presetDir,
    entry.entryFiles?.contract || "preset.json",
  );
  const contract = JSON.parse(fs.readFileSync(presetFile, "utf8"));
  return { registry, entry, contract };
}

function findBrowserExecutable() {
  const envPath = process.env.CHROME_PATH || process.env.EDGE_PATH || process.env.BROWSER_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
          path.join(process.env.LOCALAPPDATA || "", "Microsoft\\Edge\\Application\\msedge.exe"),
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          ]
        : [
            "/usr/bin/google-chrome",
            "/usr/bin/google-chrome-stable",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/usr/bin/microsoft-edge",
          ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      server.close(() => resolve(addr.port));
    });
  });
}

function httpGetJson(url, method = "GET") {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method }, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(new Error(`Invalid JSON from ${url}: ${err.message}`));
        }
      });
    });
    req.on("error", reject);
    req.end();
  });
}

async function waitForCdpReady(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const version = await httpGetJson(`http://127.0.0.1:${port}/json/version`);
      if (version?.webSocketDebuggerUrl) return version;
    } catch {
      // retry until browser starts listening
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for headless browser CDP on port ${port}`);
}

class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ws = null;
  }

  async connect() {
    if (typeof WebSocket !== "function") {
      throw new Error("Node runtime lacks built-in WebSocket (requires Node 22+).");
    }
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      const onOpen = () => {
        cleanup();
        resolve();
      };
      const onError = (err) => {
        cleanup();
        reject(err instanceof Error ? err : new Error("WebSocket connection failed"));
      };
      const cleanup = () => {
        this.ws.removeEventListener("open", onOpen);
        this.ws.removeEventListener("error", onError);
      };
      this.ws.addEventListener("open", onOpen);
      this.ws.addEventListener("error", onError);
    });

    this.ws.addEventListener("message", (event) => {
      const payload = JSON.parse(String(event.data));
      if (payload.id && this.pending.has(payload.id)) {
        const { resolve, reject } = this.pending.get(payload.id);
        this.pending.delete(payload.id);
        if (payload.error) {
          reject(new Error(payload.error.message || JSON.stringify(payload.error)));
        } else {
          resolve(payload.result);
        }
      } else if (payload.method && this.listeners.has(payload.method)) {
        for (const fn of this.listeners.get(payload.method)) {
          fn(payload.params);
        }
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
    return () => this.listeners.get(method)?.delete(fn);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // ignore close errors
    }
  }
}

function buildBrowserInspectionExpression(contract) {
  const serializedContract = JSON.stringify(contract);
  return `(() => {
    const contract = ${serializedContract};
    const canvas = contract.canvas || { width: 1200, height: 1600 };
    const rules = contract.layoutRules || {};
    const palette = contract.palette || {};

    const toHex = (r, g, b) =>
      "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

    const parseRgba = (str) => {
      if (!str || str === "transparent" || str === "none") return { r: 0, g: 0, b: 0, a: 0, hex: null };
      const m = str.match(/rgba?\\(\\s*([\\d.]+)\\s*,\\s*([\\d.]+)\\s*,\\s*([\\d.]+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)/i);
      if (!m) return { r: 0, g: 0, b: 0, a: 0, hex: null };
      const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
      const a = m[4] === undefined ? 1 : Number(m[4]);
      return { r, g, b, a, hex: toHex(r, g, b) };
    };

    const rgbToHsl = (r, g, b) => {
      const rn = r / 255, gn = g / 255, bn = b / 255;
      const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
      const l = (max + min) / 2;
      if (max === min) return { h: 0, s: 0, l };
      const d = max - min;
      const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      let h = 0;
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
      else if (max === gn) h = ((bn - rn) / d + 2) * 60;
      else h = ((rn - gn) / d + 4) * 60;
      return { h, s, l };
    };

    const hueFamily = (h, s) => {
      if (s <= (palette.maxNeutralSaturation ?? 0.14)) return "neutral";
      if (h < 15 || h >= 345) return "red";
      if (h < 38) return "orange";
      if (h < 65) return "yellow";
      if (h < 160) return "green";
      if (h < 195) return "teal";
      if (h < 255) return "blue";
      if (h < 295) return "purple";
      return "pink";
    };

    const paperSet = new Set((palette.paper || ["#ffffff"]).map((c) => c.toLowerCase()));
    const neutralSet = new Set((palette.neutralBorderOrSubtle || []).map((c) => c.toLowerCase()));
    const highlightSet = new Set((palette.highlightMarker || []).map((c) => c.toLowerCase()));

    const isPaperColor = (c) => {
      if (!c || c.a < 0.05) return true;
      if (paperSet.has(c.hex)) return true;
      return c.r >= 249 && c.g >= 249 && c.b >= 249;
    };

    const isNeutralColor = (c) => {
      if (!c || c.a < 0.05) return true;
      if (paperSet.has(c.hex) || neutralSet.has(c.hex)) return true;
      const hsl = rgbToHsl(c.r, c.g, c.b);
      return hsl.s <= (palette.maxNeutralSaturation ?? 0.14);
    };

    const isHighlightYellow = (c) => {
      if (!c || c.a < 0.05) return false;
      if (highlightSet.has(c.hex)) return true;
      const hsl = rgbToHsl(c.r, c.g, c.b);
      return hsl.h >= 40 && hsl.h <= 62 && hsl.l >= 0.65 && hsl.s >= 0.45;
    };

    const describeEl = (el) => {
      const tag = el.tagName.toLowerCase();
      const cls = typeof el.className === "string" && el.className.trim()
        ? "." + el.className.trim().split(/\\s+/).slice(0, 2).join(".")
        : "";
      const txt = (el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 28);
      return tag + cls + (txt ? ' ("' + txt + '")' : "");
    };

    const isInsideSvg = (el) => Boolean(el.closest("svg"));
    const isInsidePrimaryDiagram = (el) => {
      const d = el.closest('[data-card-role="primary-diagram"]');
      if (!d) return false;
      // Treat the primary-diagram's SVG and its immediate frame as diagram scope,
      // but still inspect HTML prose containers if someone mislabels prose as diagram.
      return Boolean(el.closest("svg")) || (el === d && Boolean(d.querySelector("svg")));
    };

    const allEls = Array.from(document.querySelectorAll("*"));
    const cardElements = new Set();
    const cardDetails = new Map();
    const leftStripeViolations = [];
    const paletteViolations = [];
    const overflowElements = [];
    let tintedAreaSum = 0;

    for (const el of allEls) {
      const tag = el.tagName.toUpperCase();
      if (["HTML", "HEAD", "META", "TITLE", "LINK", "STYLE", "SCRIPT", "NOSCRIPT", "BR", "HR"].includes(tag)) {
        continue;
      }
      if (isInsideSvg(el)) continue;

      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;

      const isRootCanvas =
        tag === "BODY" ||
        tag === "MAIN" ||
        (rect.width >= canvas.width - 30 && rect.height >= canvas.height - 30);

      // Check overflow against canvas
      if (!isRootCanvas && (rect.right > canvas.width + 2 || rect.bottom > canvas.height + 2)) {
        overflowElements.push({
          element: describeEl(el),
          right: Math.round(rect.right),
          bottom: Math.round(rect.bottom),
        });
      }

      // Check left accent stripe
      const blw = parseFloat(style.borderLeftWidth) || 0;
      const btw = parseFloat(style.borderTopWidth) || 0;
      const bbw = parseFloat(style.borderBottomWidth) || 0;
      const brw = parseFloat(style.borderRightWidth) || 0;
      const blStyle = style.borderLeftStyle;
      if (rules.forbidLeftAccentStripe !== false && blw > 1.5 && blStyle !== "none" && blw > btw + 0.5) {
        leftStripeViolations.push({
          element: describeEl(el),
          borderLeftWidth: blw,
          borderTopWidth: btw,
        });
      }

      // Count bordered sides (excluding hairlines purely on 1-2 sides)
      const sidesBordered = [
        btw >= 0.75 && style.borderTopStyle !== "none" && parseRgba(style.borderTopColor).a > 0.05,
        brw >= 0.75 && style.borderRightStyle !== "none" && parseRgba(style.borderRightColor).a > 0.05,
        bbw >= 0.75 && style.borderBottomStyle !== "none" && parseRgba(style.borderBottomColor).a > 0.05,
        blw >= 0.75 && style.borderLeftStyle !== "none" && parseRgba(style.borderLeftColor).a > 0.05,
      ].filter(Boolean).length;

      const bg = parseRgba(style.backgroundColor);
      const hasNonPaperFill = !isPaperColor(bg);
      const hasBoxShadow = style.boxShadow && style.boxShadow !== "none";

      const isInlineTextHighlight =
        style.display === "inline" &&
        sidesBordered === 0 &&
        !hasBoxShadow &&
        (tag === "SPAN" || tag === "MARK" || tag === "STRONG" || tag === "EM");

      // Check palette whitelist outside primary diagram SVG
      if (!isInsidePrimaryDiagram(el) && !isRootCanvas) {
        const isInlineHighlight =
          isInlineTextHighlight ||
          ((style.display === "inline-block") &&
            sidesBordered === 0 &&
            (tag === "MARK" || tag === "SPAN") &&
            rect.height <= 96);

        if (hasNonPaperFill) {
          const allowedFill =
            isNeutralColor(bg) || (isHighlightYellow(bg) && isInlineHighlight);
          if (!allowedFill) {
            const hsl = rgbToHsl(bg.r, bg.g, bg.b);
            paletteViolations.push({
              element: describeEl(el),
              property: "backgroundColor",
              color: bg.hex,
              hueFamily: hueFamily(hsl.h, hsl.s),
              size: Math.round(rect.width) + "x" + Math.round(rect.height),
            });
          }
        }

        if (sidesBordered >= 3) {
          const bc = parseRgba(style.borderTopColor);
          if (!isNeutralColor(bc)) {
            const hsl = rgbToHsl(bc.r, bc.g, bc.b);
            paletteViolations.push({
              element: describeEl(el),
              property: "borderColor",
              color: bc.hex,
              hueFamily: hueFamily(hsl.h, hsl.s),
              size: Math.round(rect.width) + "x" + Math.round(rect.height),
            });
          }
        }
      }

      // Classify card surface containers (excluding root canvas, inline text highlights, and tiny pills)
      const isCompactInline =
        isInlineTextHighlight ||
        ((style.display === "inline" || style.display === "inline-block") &&
          sidesBordered === 0 &&
          (tag === "SPAN" || tag === "MARK" || tag === "STRONG" || tag === "EM") &&
          rect.height <= 96);
      const isCardSized = rect.width >= 110 && rect.height >= 48 && !isRootCanvas && !isCompactInline;
      const isCardSurface = isCardSized && (sidesBordered >= 3 || hasNonPaperFill || hasBoxShadow);

      if (isCardSurface) {
        const inPrimaryDiagram = isInsidePrimaryDiagram(el);
        cardElements.add(el);
        cardDetails.set(el, {
          element: describeEl(el),
          inPrimaryDiagram,
          sidesBordered,
          bgHex: hasNonPaperFill ? bg.hex : null,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          area: rect.width * rect.height,
        });
      }
    }

    // Compute nesting depth for card surfaces
    const nestedViolations = [];
    const topLevelProseCards = [];
    for (const el of cardElements) {
      let depth = 1;
      let parent = el.parentElement;
      let ancestorCard = null;
      while (parent) {
        if (cardElements.has(parent)) {
          depth += 1;
          if (!ancestorCard) ancestorCard = cardDetails.get(parent)?.element || parent.tagName;
        }
        parent = parent.parentElement;
      }
      const info = cardDetails.get(el);
      if (depth > (rules.maxCardNestingDepth ?? 1)) {
        nestedViolations.push({
          element: info.element,
          depth,
          inside: ancestorCard,
        });
      }
      if (!info.inPrimaryDiagram && depth === 1) {
        topLevelProseCards.push(info);
        if (info.bgHex) {
          tintedAreaSum += info.area;
        }
      }
    }

    const canvasArea = canvas.width * canvas.height;
    const tintedSurfaceRatio = Number(Math.min(1, tintedAreaSum / canvasArea).toFixed(4));

    const docEl = document.documentElement;
    const body = document.body;
    const scrollWidth = Math.max(docEl.scrollWidth, body.scrollWidth);
    const scrollHeight = Math.max(docEl.scrollHeight, body.scrollHeight);

    return {
      canvas: {
        expectedWidth: canvas.width,
        expectedHeight: canvas.height,
        scrollWidth,
        scrollHeight,
        overflowElements: overflowElements.slice(0, 10),
      },
      nestedViolations,
      proseCards: topLevelProseCards,
      tintedSurfaceRatio,
      paletteViolations: paletteViolations.slice(0, 20),
      leftStripeViolations,
    };
  })()`;
}

function evaluateInspectionMetrics(fileName, metrics, contract, mode) {
  const rules = contract.layoutRules || {};
  const canvas = contract.canvas || { width: 1200, height: 1600 };

  const maxNesting = rules.maxCardNestingDepth ?? 1;
  const noNestedOk = metrics.nestedViolations.length === 0;

  const maxProseCards = rules.maxProseCardContainers ?? 0;
  const maxTintedRatio = rules.maxTintedSurfaceRatio ?? 0.22;
  const proseWallOk =
    !rules.forbidProseCardWalls ||
    (metrics.proseCards.length <= maxProseCards && metrics.tintedSurfaceRatio <= maxTintedRatio);

  const paletteOk = metrics.paletteViolations.length === 0;
  const leftStripeOk = metrics.leftStripeViolations.length === 0;
  const dimensionsOk =
    metrics.canvas.scrollWidth <= canvas.width + 2 &&
    metrics.canvas.scrollHeight <= canvas.height + 2 &&
    metrics.canvas.overflowElements.length === 0;

  const checks = {
    noNestedCards: {
      id: "no-nested-cards",
      ok: noNestedOk,
      violationCount: metrics.nestedViolations.length,
      violations: metrics.nestedViolations,
      message: noNestedOk
        ? "未检测到卡片套卡片（通过）。"
        : `禁止卡片套卡片（检测到 ${metrics.nestedViolations.length} 处嵌套深度 > ${maxNesting}），请拆平为白纸网格/细线分隔或将图解收敛为单个顶层 <svg>。`,
    },
    noProseCardWalls: {
      id: "no-prose-card-walls",
      ok: proseWallOk,
      proseCardCount: metrics.proseCards.length,
      maxAllowed: maxProseCards,
      tintedSurfaceRatio: metrics.tintedSurfaceRatio,
      maxTintedSurfaceRatio: maxTintedRatio,
      proseCards: metrics.proseCards.slice(0, 12),
      message: proseWallOk
        ? `开放白纸排版检查通过（正文外框卡片 ${metrics.proseCards.length} 个，着色面积占比 ${metrics.tintedSurfaceRatio}）。`
        : `检测到正文卡片墙（${metrics.proseCards.length} 个非图解带框/着色卡片，上限 ${maxProseCards}；着色面积占比 ${metrics.tintedSurfaceRatio}，上限 ${maxTintedRatio}）：预设 ${contract.id} 要求正文与目录直接落在纯白纸面上，改用双栏、编号与细灰横线分隔。`,
    },
    paletteWhitelist: {
      id: "palette-whitelist",
      ok: paletteOk,
      violationCount: metrics.paletteViolations.length,
      violations: metrics.paletteViolations,
      message: paletteOk
        ? "色板白名单检查通过（纸面克制，无多色彩虹卡片）。"
        : `检测到 ${metrics.paletteViolations.length} 处越界色块/彩虹卡片填色：预设 ${contract.id} 在主图解 <svg> 外部仅允许纯白纸底、中性灰线与单一暖黄荧光划词，请参照 presets/${contract.id}/tokens.css 收敛配色。`,
    },
    noLeftAccentStripe: {
      id: "no-left-accent-stripe",
      ok: leftStripeOk,
      violationCount: metrics.leftStripeViolations.length,
      violations: metrics.leftStripeViolations,
      message: leftStripeOk
        ? "未检测到左侧装饰竖条（通过）。"
        : `检测到 ${metrics.leftStripeViolations.length} 处左侧装饰竖条（No Left Accent Stripe），请移除 border-left 粗色条。`,
    },
    dimensionsAndOverflow: {
      id: "dimensions-and-overflow",
      ok: dimensionsOk,
      scrollWidth: metrics.canvas.scrollWidth,
      scrollHeight: metrics.canvas.scrollHeight,
      expectedWidth: canvas.width,
      expectedHeight: canvas.height,
      overflowElements: metrics.canvas.overflowElements,
      message: dimensionsOk
        ? `画布尺寸与零溢出通过（${metrics.canvas.scrollWidth}x${metrics.canvas.scrollHeight} <= ${canvas.width}x${canvas.height}）。`
        : `检测到画布溢出（实测 ${metrics.canvas.scrollWidth}x${metrics.canvas.scrollHeight}，目标 ${canvas.width}x${canvas.height}，越界元素 ${metrics.canvas.overflowElements.length} 个）。`,
    },
  };

  const errors = [];
  for (const check of Object.values(checks)) {
    if (!check.ok) {
      errors.push(`[${fileName}][${check.id}] ${check.message}`);
    }
  }

  return {
    file: fileName,
    mode,
    preset: contract.id,
    ok: errors.length === 0,
    checks,
    errors,
  };
}

/**
 * Static fallback parser when no headless Chromium/Edge binary is present.
 * Inspects inline styles and <style> blocks for nested card patterns, prose card walls,
 * forbidden rainbow fills, and left accent stripes.
 */
function inspectHtmlStatically(html, contract) {
  const canvas = contract.canvas || { width: 1200, height: 1600 };
  const palette = contract.palette || {};
  const paperSet = new Set((palette.paper || ["#ffffff"]).map((c) => c.toLowerCase()));
  const neutralSet = new Set((palette.neutralBorderOrSubtle || []).map((c) => c.toLowerCase()));
  const highlightSet = new Set((palette.highlightMarker || []).map((c) => c.toLowerCase()));

  // Strip <svg>...</svg> content so diagram colors do not trigger prose violations
  const htmlWithoutSvg = String(html || "").replace(/<svg\b[\s\S]*?<\/svg>/gi, "");

  // Collect class CSS declarations from <style> blocks
  const styleBlocks = [...htmlWithoutSvg.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((m) => m[1])
    .join("\n");

  const classStyles = new Map();
  for (const ruleMatch of styleBlocks.matchAll(/\.([a-zA-Z0-9_-]+)\s*\{([^}]+)\}/g)) {
    const cls = ruleMatch[1];
    const decl = ruleMatch[2];
    classStyles.set(cls, `${classStyles.get(cls) || ""};${decl}`);
  }

  const normalizeHex = (raw) => {
    const hex = raw.trim().toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(hex)) {
      return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
    }
    return /^#[0-9a-f]{6}$/.test(hex) ? hex : null;
  };

  const hexToHsl = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = 0;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
    return { h, s, l };
  };

  const isNeutralHex = (hex) => {
    if (!hex || paperSet.has(hex) || neutralSet.has(hex)) return true;
    const hsl = hexToHsl(hex);
    return hsl.s <= (palette.maxNeutralSaturation ?? 0.14);
  };

  const nestedViolations = [];
  const proseCards = [];
  const paletteViolations = [];
  const leftStripeViolations = [];

  const bodyMatch = htmlWithoutSvg.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const bodyHtml = bodyMatch ? bodyMatch[1] : htmlWithoutSvg;
  const tagRegex = /<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi;
  const stack = [];
  const voidTags = new Set(["img", "br", "hr", "input", "meta", "link"]);

  let match;
  while ((match = tagRegex.exec(bodyHtml)) !== null) {
    const isClosing = match[1] === "/";
    const tag = match[2].toLowerCase();
    const attrs = match[3] || "";
    const isSelfClosing = voidTags.has(tag) || /\/>$/.test(match[0]);

    if (isClosing) {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i].tag === tag) {
          stack.splice(i);
          break;
        }
      }
      continue;
    }

    const clsAttr = attrs.match(/\bclass\s*=\s*["']([^"']+)["']/i)?.[1] || "";
    const inlineStyle = attrs.match(/\bstyle\s*=\s*["']([^"']+)["']/i)?.[1] || "";
    const classes = clsAttr.split(/\s+/).filter(Boolean);
    const mergedCss = [
      ...classes.map((c) => classStyles.get(c) || ""),
      inlineStyle,
    ].join(";");

    const inPrimaryDiagram =
      /data-card-role=["']primary-diagram["']/i.test(attrs) ||
      stack.some((item) => item.inPrimaryDiagram);

    const hasFullBorder =
      /(?:^|;)\s*border\s*:\s*[1-9]\d*(?:\.\d+)?px\s+(?:solid|dashed|dotted)/i.test(mergedCss);
    const bgHexRaw = mergedCss.match(/(?:^|;)\s*background(?:-color)?\s*:\s*(#[0-9a-f]{3,6})\b/i)?.[1];
    const bgHex = bgHexRaw ? normalizeHex(bgHexRaw) : null;
    const hasNonPaperBg = Boolean(bgHex && !paperSet.has(bgHex));
    const hasLeftStripe =
      /(?:^|;)\s*border-left\s*:\s*(?:[2-9]|\d{2,})(?:\.\d+)?px\s+solid/i.test(mergedCss) &&
      !hasFullBorder;

    const isInline = tag === "span" || tag === "mark" || tag === "strong" || tag === "em" || tag === "a";
    const isRoot = tag === "main" || classes.some((c) => /editorial-page|canvas|page-root/i.test(c));
    const isCardSurface = !isInline && !isRoot && !inPrimaryDiagram && (hasFullBorder || hasNonPaperBg);
    const label = `${tag}${classes.length ? `.${classes.slice(0, 2).join(".")}` : ""}`;

    if (hasLeftStripe) {
      leftStripeViolations.push({ element: label, borderLeftWidth: "static>=2px" });
    }

    if (!inPrimaryDiagram && !isRoot && hasNonPaperBg && bgHex) {
      const allowedInlineHl = isInline && highlightSet.has(bgHex);
      if (!isNeutralHex(bgHex) && !allowedInlineHl) {
        paletteViolations.push({
          element: label,
          property: "backgroundColor",
          color: bgHex,
          hueFamily: "off-palette",
        });
      }
    }

    const ancestorCard = [...stack].reverse().find((item) => item.isCardSurface);
    if (isCardSurface) {
      if (ancestorCard) {
        const depth = stack.filter((item) => item.isCardSurface).length + 1;
        nestedViolations.push({ element: label, depth, inside: ancestorCard.label });
      } else {
        proseCards.push({ element: label, bgHex, inPrimaryDiagram: false });
      }
    }

    if (!isSelfClosing) {
      stack.push({ tag, label, isCardSurface, inPrimaryDiagram });
    }
  }

  return {
    canvas: {
      expectedWidth: canvas.width,
      expectedHeight: canvas.height,
      scrollWidth: canvas.width,
      scrollHeight: canvas.height,
      overflowElements: [],
    },
    nestedViolations,
    proseCards,
    tintedSurfaceRatio: Number(Math.min(1, proseCards.length * 0.1).toFixed(4)),
    paletteViolations,
    leftStripeViolations,
  };
}

function collectHtmlFiles(targetPath) {
  const abs = path.resolve(targetPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Target path not found: ${targetPath}`);
  }
  const stat = fs.statSync(abs);
  if (stat.isFile()) return [abs];
  if (stat.isDirectory()) {
    const entries = fs
      .readdirSync(abs, { withFileTypes: true })
      .filter((d) => d.isFile() && /\.html?$/i.test(d.name))
      .map((d) => path.join(abs, d.name))
      .sort();
    if (entries.length === 0) {
      throw new Error(`No .html files found in directory: ${targetPath}`);
    }
    return entries;
  }
  throw new Error(`Unsupported target path: ${targetPath}`);
}

/**
 * Audit one HTML file or a directory of card HTML files against a registered preset.
 * @param {string} targetPath
 * @param {{ preset?: string, forceStatic?: boolean }} [options]
 */
export async function auditCardLayouts(targetPath, options = {}) {
  const { contract } = loadPresetContract(options.preset);
  const files = collectHtmlFiles(targetPath);
  const browserPath = options.forceStatic ? null : findBrowserExecutable();

  let mode = browserPath ? "cdp-computed" : "static-fallback";
  const results = [];

  if (browserPath) {
    const port = await getFreePort();
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "asl-card-audit-cdp-"));
    const child = spawn(
      browserPath,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userDataDir}`,
        "about:blank",
      ],
      { stdio: "ignore" },
    );

    let session = null;
    try {
      await waitForCdpReady(port);
      let target;
      try {
        target = await httpGetJson(`http://127.0.0.1:${port}/json/new?about:blank`, "PUT");
      } catch {
        const list = await httpGetJson(`http://127.0.0.1:${port}/json/list`);
        target = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl) || list[0];
      }
      if (!target?.webSocketDebuggerUrl) {
        throw new Error("Could not acquire CDP page target WebSocket URL.");
      }

      session = new CdpSession(target.webSocketDebuggerUrl);
      await session.connect();
      await session.send("Page.enable");
      await session.send("Runtime.enable");
      await session.send("Emulation.setDeviceMetricsOverride", {
        width: contract.canvas?.width || 1200,
        height: contract.canvas?.height || 1600,
        deviceScaleFactor: 1,
        mobile: false,
      });

      const expression = buildBrowserInspectionExpression(contract);

      for (const filePath of files) {
        const loadDone = new Promise((resolve) => {
          const off = session.on("Page.loadEventFired", () => {
            off();
            resolve();
          });
          setTimeout(() => {
            off();
            resolve();
          }, 5000);
        });
        await session.send("Page.navigate", { url: pathToFileURL(filePath).href });
        await loadDone;
        await new Promise((r) => setTimeout(r, 120));

        const evalRes = await session.send("Runtime.evaluate", {
          expression,
          returnByValue: true,
        });
        if (evalRes?.exceptionDetails) {
          throw new Error(
            `DOM evaluation error on ${path.basename(filePath)}: ${evalRes.exceptionDetails.text}`,
          );
        }
        const metrics = evalRes?.result?.value;
        results.push(evaluateInspectionMetrics(path.basename(filePath), metrics, contract, mode));
      }
    } finally {
      session?.close();
      try {
        child.kill("SIGKILL");
      } catch {
        // ignore kill error
      }
      await new Promise((r) => setTimeout(r, 150));
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        // ignore temp profile cleanup warning on Windows
      }
    }
  } else {
    for (const filePath of files) {
      const html = fs.readFileSync(filePath, "utf8");
      const metrics = inspectHtmlStatically(html, contract);
      results.push(evaluateInspectionMetrics(path.basename(filePath), metrics, contract, mode));
    }
  }

  const allErrors = results.flatMap((r) => r.errors);
  return {
    ok: allErrors.length === 0,
    preset: contract.id,
    mode,
    checkedFiles: results.length,
    failedFiles: results.filter((r) => !r.ok).length,
    results,
    errors: allErrors,
  };
}

function parseCliArgs(argv) {
  let targetPath = "";
  let preset;
  let forceStatic = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--preset") {
      preset = argv[i + 1];
      i += 1;
    } else if (arg === "--static") {
      forceStatic = true;
    } else if (!arg.startsWith("--") && !targetPath) {
      targetPath = arg;
    }
  }
  return { targetPath, preset, forceStatic };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  (async () => {
    try {
      const { targetPath, preset, forceStatic } = parseCliArgs(process.argv.slice(2));
      if (!targetPath) {
        console.error(
          "Usage: node scripts/audit-card-layout.mjs <card.html-or-dir> [--preset <style-id>] [--static]",
        );
        process.exitCode = 1;
        return;
      }
      const report = await auditCardLayouts(targetPath, { preset, forceStatic });
      console.log(JSON.stringify(report, null, 2));
      process.exitCode = report.ok ? 0 : 1;
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  })();
}
