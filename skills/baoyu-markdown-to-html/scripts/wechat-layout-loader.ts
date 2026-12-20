import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

export const QIHANG_THEME = "qihang-editorial";
export const QIHANG_BASE_THEME = "simple";
export const ASL_WECHAT_LAYOUT_ENV = "ASL_WECHAT_LAYOUT_ENTRY";

export interface QihangImageStyleOptions {
  seamless?: boolean;
  src?: string;
  alt?: string;
  title?: string;
}

export interface WechatLayoutModule {
  QIHANG_THEME: string;
  QIHANG_BASE_THEME: string;
  isQihangTheme(theme?: string): boolean;
  resolveBaoyuTheme(theme?: string): string | undefined;
  isSeamlessQihangImage?(options?: QihangImageStyleOptions): boolean;
  qihangImageStyle(options?: QihangImageStyleOptions): string;
  renderQihangHtml(
    rendered: unknown,
    options?: { accent?: string; codeTheme?: string },
  ): Promise<string>;
}

export function isQihangTheme(theme?: string): boolean {
  return theme === QIHANG_THEME;
}

export function resolveBaoyuTheme(theme?: string): string | undefined {
  return isQihangTheme(theme) ? QIHANG_BASE_THEME : theme;
}

export function resolveWechatLayoutEntry(
  scriptDir: string,
  explicitPath?: string,
): string {
  const fromArg = explicitPath?.trim();
  if (fromArg) {
    return path.resolve(fromArg);
  }

  const fromEnv = process.env[ASL_WECHAT_LAYOUT_ENV]?.trim();
  if (fromEnv) {
    return path.resolve(fromEnv);
  }

  return path.resolve(
    scriptDir,
    "..",
    "..",
    "qihang-wechat-layout",
    "scripts",
    "qihang-layout.ts",
  );
}

const moduleCache = new Map<string, Promise<WechatLayoutModule>>();

export async function loadWechatLayoutModule(
  scriptDir: string,
  explicitPath?: string,
): Promise<WechatLayoutModule> {
  const entryPath = resolveWechatLayoutEntry(scriptDir, explicitPath);
  if (!fs.existsSync(entryPath)) {
    throw new Error(
      `Missing required skill dependency 'qihang-wechat-layout' for theme '${QIHANG_THEME}'. `
      + `Resolved path not found: ${entryPath}. `
      + `Ensure 'qihang-wechat-layout' is projected alongside this skill, or pass --layout-module <path> / set ${ASL_WECHAT_LAYOUT_ENV}.`,
    );
  }

  let cached = moduleCache.get(entryPath);
  if (!cached) {
    cached = import(pathToFileURL(entryPath).href) as Promise<WechatLayoutModule>;
    moduleCache.set(entryPath, cached);
  }
  return cached;
}
