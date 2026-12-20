#!/usr/bin/env bun
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync,
} from "fs";
import { basename, dirname, extname, join, relative, resolve } from "path";
import { spawn } from "child_process";
import { fileURLToPath } from "url";

export type Compressor = "sips" | "cwebp" | "imagemagick" | "sharp";
export type Format = "webp" | "png" | "jpeg";

interface Options {
  input: string;
  output?: string;
  format: Format;
  quality: number;
  keep: boolean;
  recursive: boolean;
  json: boolean;
}

export interface Result {
  input: string;
  output: string;
  inputSize: number;
  outputSize: number;
  ratio: number;
  compressor: Compressor | "skipped";
  skipped?: boolean;
  reason?: string;
}

export interface FailedResult {
  input: string;
  error: string;
}

export interface CompressorDetectionDeps {
  platform?: NodeJS.Platform;
  resolveCommandPaths?: (cmd: string) => Promise<string[]>;
  runVersionCheck?: (cmd: string, args: string[]) => Promise<{ code: number; stdout: string; stderr: string }>;
}

export const SUPPORTED_EXTS = [".png", ".jpg", ".jpeg", ".webp", ".tiff"];
export const SKIPPED_ANIMATED_EXTS = [".gif"];

export function isAnimatedGifPath(filePath: string): boolean {
  return SKIPPED_ANIMATED_EXTS.includes(extname(filePath).toLowerCase());
}

export function isWindowsSystemConvertPath(
  resolvedPath: string,
  platform: NodeJS.Platform = process.platform,
): boolean {
  if (platform !== "win32") return false;
  const normalized = resolvedPath.trim().replace(/\//g, "\\").toLowerCase();
  return /\\windows\\(?:system32|syswow64)\\convert(?:\.exe)?$/.test(normalized);
}

export function isImageMagickVersionOutput(output: string): boolean {
  return /\bimagemagick\b/i.test(output);
}

function sameFilePath(a: string, b: string): boolean {
  const resolvedA = resolve(a);
  const resolvedB = resolve(b);
  return process.platform === "win32"
    ? resolvedA.toLowerCase() === resolvedB.toLowerCase()
    : resolvedA === resolvedB;
}

function runCmdWithOutput(
  cmd: string,
  args: string[],
): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((res) => {
    try {
      const proc = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
      let stdout = "";
      let stderr = "";
      proc.stdout?.on("data", (d) => (stdout += d.toString()));
      proc.stderr?.on("data", (d) => (stderr += d.toString()));
      proc.on("close", (code) => res({ code: code ?? 1, stdout, stderr }));
      proc.on("error", (e) => res({ code: 1, stdout, stderr: e.message }));
    } catch (e) {
      res({ code: 1, stdout: "", stderr: e instanceof Error ? e.message : String(e) });
    }
  });
}

async function defaultResolveCommandPaths(cmd: string): Promise<string[]> {
  const whichCmd = process.platform === "win32" ? "where" : "which";
  const { code, stdout } = await runCmdWithOutput(whichCmd, [cmd]);
  if (code !== 0) return [];
  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export async function detectImageMagickCommand(
  deps: CompressorDetectionDeps = {},
): Promise<string | null> {
  const platform = deps.platform ?? process.platform;
  const resolvePaths = deps.resolveCommandPaths ?? defaultResolveCommandPaths;
  const checkVersion = deps.runVersionCheck ?? runCmdWithOutput;

  const magickPaths = await resolvePaths("magick");
  for (const candidate of magickPaths) {
    const res = await checkVersion(candidate, ["-version"]);
    if (res.code === 0 && isImageMagickVersionOutput(`${res.stdout}\n${res.stderr}`)) {
      return candidate;
    }
  }

  const convertPaths = await resolvePaths("convert");
  for (const candidate of convertPaths) {
    if (isWindowsSystemConvertPath(candidate, platform)) {
      continue;
    }
    const res = await checkVersion(candidate, ["-version"]);
    if (res.code === 0 && isImageMagickVersionOutput(`${res.stdout}\n${res.stderr}`)) {
      return candidate;
    }
  }

  return null;
}

export async function detectCompressorSelection(
  format: Format,
  deps: CompressorDetectionDeps = {},
): Promise<{ compressor: Compressor; imageMagickCommand?: string }> {
  const platform = deps.platform ?? process.platform;
  const resolvePaths = deps.resolveCommandPaths ?? defaultResolveCommandPaths;

  if (format === "webp") {
    const cwebpPaths = await resolvePaths("cwebp");
    if (cwebpPaths.length > 0) return { compressor: "cwebp" };
    const magickCmd = await detectImageMagickCommand(deps);
    if (magickCmd) return { compressor: "imagemagick", imageMagickCommand: magickCmd };
    return { compressor: "sharp" };
  }

  if (platform === "darwin") return { compressor: "sips" };
  const magickCmd = await detectImageMagickCommand(deps);
  if (magickCmd) return { compressor: "imagemagick", imageMagickCommand: magickCmd };
  return { compressor: "sharp" };
}

export async function detectCompressor(
  format: Format,
  deps: CompressorDetectionDeps = {},
): Promise<Compressor> {
  const selection = await detectCompressorSelection(format, deps);
  return selection.compressor;
}

function runCmd(cmd: string, args: string[]): Promise<{ code: number; stderr: string }> {
  return new Promise((res) => {
    const proc = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    proc.stderr?.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => res({ code: code ?? 1, stderr }));
    proc.on("error", (e) => res({ code: 1, stderr: e.message }));
  });
}

async function compressWithSips(input: string, output: string, format: Format, quality: number): Promise<void> {
  const fmt = format === "jpeg" ? "jpeg" : format;
  const args = ["-s", "format", fmt, "-s", "formatOptions", String(quality), input, "--out", output];
  const { code, stderr } = await runCmd("sips", args);
  if (code !== 0) throw new Error(`sips failed: ${stderr}`);
}

async function compressWithCwebp(input: string, output: string, quality: number): Promise<void> {
  const args = ["-q", String(quality), input, "-o", output];
  const { code, stderr } = await runCmd("cwebp", args);
  if (code !== 0) throw new Error(`cwebp failed: ${stderr}`);
}

async function compressWithImagemagick(
  input: string,
  output: string,
  quality: number,
  imageMagickCommand?: string,
): Promise<void> {
  const cmd = imageMagickCommand ?? (await detectImageMagickCommand());
  if (!cmd) {
    throw new Error("ImageMagick executable (magick/convert) not available");
  }
  const args = [input, "-quality", String(quality), output];
  const { code, stderr } = await runCmd(cmd, args);
  if (code !== 0) throw new Error(`ImageMagick (${cmd}) failed: ${stderr}`);
}

async function compressWithSharp(input: string, output: string, format: Format, quality: number): Promise<void> {
  const sharp = (await import("sharp")).default;
  let pipeline = sharp(input);
  if (format === "webp") pipeline = pipeline.webp({ quality });
  else if (format === "png") pipeline = pipeline.png({ quality });
  else if (format === "jpeg") pipeline = pipeline.jpeg({ quality });
  await pipeline.toFile(output);
}

async function compress(
  compressor: Compressor,
  input: string,
  output: string,
  format: Format,
  quality: number,
  imageMagickCommand?: string,
): Promise<void> {
  switch (compressor) {
    case "sips":
      await compressWithSips(input, output, format, quality);
      break;
    case "cwebp":
      if (format !== "webp") {
        await compressWithSharp(input, output, format, quality);
      } else {
        await compressWithCwebp(input, output, quality);
      }
      break;
    case "imagemagick":
      await compressWithImagemagick(input, output, quality, imageMagickCommand);
      break;
    case "sharp":
      await compressWithSharp(input, output, format, quality);
      break;
  }
}

function getOutputPath(input: string, format: Format, keep: boolean, customOutput?: string): string {
  if (customOutput) return resolve(customOutput);
  const dir = dirname(input);
  const base = basename(input, extname(input));
  const ext = format === "jpeg" ? ".jpg" : `.${format}`;
  if (keep && extname(input).toLowerCase() === ext) {
    return join(dir, `${base}-compressed${ext}`);
  }
  return join(dir, `${base}${ext}`);
}

function getBatchStaticOutputPath(
  filePath: string,
  inputRoot: string,
  outputRoot: string,
  format: Format,
  keep: boolean,
): string {
  const relDir = relative(inputRoot, dirname(filePath));
  const targetDir = join(outputRoot, relDir);
  const base = basename(filePath, extname(filePath));
  const ext = format === "jpeg" ? ".jpg" : `.${format}`;
  let candidate = join(targetDir, `${base}${ext}`);
  if (keep && sameFilePath(candidate, filePath)) {
    candidate = join(targetDir, `${base}-compressed${ext}`);
  }
  return resolve(candidate);
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export function buildSkippedGifResult(input: string, customOutput?: string): Result {
  const absInput = resolve(input);
  const inputSize = statSync(absInput).size;

  if (!customOutput) {
    return {
      input: absInput,
      output: absInput,
      inputSize,
      outputSize: inputSize,
      ratio: 1,
      compressor: "skipped",
      skipped: true,
      reason: "animated GIF preserved untouched",
    };
  }

  const resolvedCustom = resolve(customOutput);
  const destPath = existsSync(resolvedCustom) && statSync(resolvedCustom).isDirectory()
    ? join(resolvedCustom, basename(absInput))
    : resolvedCustom;

  if (!sameFilePath(absInput, destPath)) {
    mkdirSync(dirname(destPath), { recursive: true });
    copyFileSync(absInput, destPath);
    const outputSize = statSync(destPath).size;
    return {
      input: absInput,
      output: destPath,
      inputSize,
      outputSize,
      ratio: inputSize > 0 ? outputSize / inputSize : 1,
      compressor: "skipped",
      skipped: true,
      reason: "animated GIF copied untouched",
    };
  }

  return {
    input: absInput,
    output: absInput,
    inputSize,
    outputSize: inputSize,
    ratio: 1,
    compressor: "skipped",
    skipped: true,
    reason: "animated GIF preserved untouched",
  };
}

async function processFile(
  compressor: Compressor,
  input: string,
  opts: Options,
  imageMagickCommand?: string,
  preserveSourceOriginal = false,
): Promise<Result> {
  const absInput = resolve(input);
  if (isAnimatedGifPath(absInput)) {
    return buildSkippedGifResult(absInput, opts.output);
  }

  const inputSize = statSync(absInput).size;
  const output = getOutputPath(absInput, opts.format, opts.keep, opts.output);
  mkdirSync(dirname(output), { recursive: true });
  const tempOutput = output + ".tmp";

  try {
    await compress(compressor, absInput, tempOutput, opts.format, opts.quality, imageMagickCommand);
  } catch (err) {
    if (existsSync(tempOutput)) {
      try {
        unlinkSync(tempOutput);
      } catch {
        // Ignore cleanup failure
      }
    }
    throw err;
  }

  const outputSize = statSync(tempOutput).size;

  if (!opts.keep && !preserveSourceOriginal && !sameFilePath(absInput, output)) {
    const ext = extname(absInput);
    const base = absInput.slice(0, -ext.length);
    renameSync(absInput, `${base}_original${ext}`);
  }
  renameSync(tempOutput, output);

  return {
    input: absInput,
    output,
    inputSize,
    outputSize,
    ratio: outputSize / inputSize,
    compressor,
  };
}

export function collectFiles(dir: string, recursive: boolean): { files: string[]; skippedGifs: string[] } {
  const files: string[] = [];
  const skippedGifs: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory() && recursive) {
      const sub = collectFiles(full, recursive);
      files.push(...sub.files);
      skippedGifs.push(...sub.skippedGifs);
    } else if (entry.isFile()) {
      const ext = extname(entry.name).toLowerCase();
      if (SKIPPED_ANIMATED_EXTS.includes(ext)) {
        skippedGifs.push(full);
      } else if (SUPPORTED_EXTS.includes(ext)) {
        files.push(full);
      }
    }
  }
  return { files, skippedGifs };
}

function printHelp() {
  console.log(`Usage: bun main.ts <input> [options]

Options:
  -o, --output <path>   Output file (for single file) or output directory (for directory input)
  -f, --format <fmt>    Output format: webp, png, jpeg (default: webp)
  -q, --quality <n>     Quality 0-100 (default: 80)
  -k, --keep            Keep original file
  -r, --recursive       Process directories recursively
      --json            JSON output
  -h, --help            Show help

Note:
  Animated .gif files are skipped without re-encoding. When --output points to a
  separate file or directory, .gif files are copied byte-for-byte untouched.`);
}

function parseArgs(args: string[]): Options | null {
  const opts: Options = {
    input: "",
    format: "webp",
    quality: 80,
    keep: false,
    recursive: false,
    json: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "-h" || arg === "--help") {
      printHelp();
      process.exit(0);
    } else if (arg === "-o" || arg === "--output") {
      opts.output = args[++i];
    } else if (arg === "-f" || arg === "--format") {
      const fmt = args[++i]?.toLowerCase();
      if (fmt === "webp" || fmt === "png" || fmt === "jpeg" || fmt === "jpg") {
        opts.format = fmt === "jpg" ? "jpeg" : (fmt as Format);
      } else {
        console.error(`Invalid format: ${fmt}`);
        return null;
      }
    } else if (arg === "-q" || arg === "--quality") {
      const q = parseInt(args[++i] ?? "", 10);
      if (isNaN(q) || q < 0 || q > 100) {
        console.error(`Invalid quality: ${args[i]}`);
        return null;
      }
      opts.quality = q;
    } else if (arg === "-k" || arg === "--keep") {
      opts.keep = true;
    } else if (arg === "-r" || arg === "--recursive") {
      opts.recursive = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg && !arg.startsWith("-") && !opts.input) {
      opts.input = arg;
    }
  }

  if (!opts.input) {
    console.error("Error: Input file or directory required");
    printHelp();
    return null;
  }

  return opts;
}

function isDirectEntrypoint(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return sameFilePath(entry, fileURLToPath(import.meta.url));
}

async function main() {
  const args = process.argv.slice(2);
  const opts = parseArgs(args);
  if (!opts) process.exit(1);

  const input = resolve(opts.input);
  if (!existsSync(input)) {
    console.error(`Error: ${input} not found`);
    process.exit(1);
  }

  const isDir = statSync(input).isDirectory();

  if (isDir) {
    const outputRoot = opts.output ? resolve(opts.output) : undefined;
    if (outputRoot && existsSync(outputRoot) && !statSync(outputRoot).isDirectory()) {
      console.error(`Error: Output path for directory input must be a directory: ${outputRoot}`);
      process.exit(1);
    }
    if (outputRoot) {
      mkdirSync(outputRoot, { recursive: true });
    }

    const { files, skippedGifs } = collectFiles(input, opts.recursive);
    if (files.length === 0 && skippedGifs.length === 0) {
      console.error("No supported images found");
      process.exit(1);
    }

    const selection = files.length > 0
      ? await detectCompressorSelection(opts.format)
      : { compressor: "sharp" as Compressor };
    const compressor = selection.compressor;
    const results: Result[] = [];
    const skippedResults: Result[] = [];
    const failedResults: FailedResult[] = [];

    for (const gifPath of skippedGifs) {
      try {
        const gifOutput = outputRoot
          ? join(outputRoot, relative(input, dirname(gifPath)), basename(gifPath))
          : undefined;
        const skipped = buildSkippedGifResult(gifPath, gifOutput);
        skippedResults.push(skipped);
        if (!opts.json) {
          const action = sameFilePath(skipped.input, skipped.output)
            ? `Skipped animated GIF (preserved untouched): ${skipped.input}`
            : `Copied animated GIF untouched: ${skipped.input} → ${skipped.output}`;
          console.log(action);
        }
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        failedResults.push({ input: resolve(gifPath), error: errorMessage });
        if (!opts.json) console.error(`Error copying GIF ${gifPath}: ${errorMessage}`);
      }
    }

    const preserveSourceOriginal = Boolean(outputRoot && !sameFilePath(outputRoot, input));
    for (const file of files) {
      try {
        const fileOutput = outputRoot
          ? getBatchStaticOutputPath(file, input, outputRoot, opts.format, opts.keep)
          : undefined;
        const r = await processFile(
          compressor,
          file,
          { ...opts, output: fileOutput },
          selection.imageMagickCommand,
          preserveSourceOriginal,
        );
        results.push(r);
        if (!opts.json) {
          const reduction = Math.round((1 - r.ratio) * 100);
          console.log(`${r.input} → ${r.output} (${formatSize(r.inputSize)} → ${formatSize(r.outputSize)}, ${reduction}% reduction)`);
        }
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        failedResults.push({ input: resolve(file), error: errorMessage });
        if (!opts.json) console.error(`Error processing ${file}: ${errorMessage}`);
      }
    }

    if (opts.json) {
      const totalInput = results.reduce((s, r) => s + r.inputSize, 0);
      const totalOutput = results.reduce((s, r) => s + r.outputSize, 0);
      console.log(
        JSON.stringify({
          files: results,
          skipped: skippedResults,
          failed: failedResults,
          summary: {
            totalFiles: results.length,
            skippedFiles: skippedResults.length,
            failed: failedResults.length,
            failedFiles: failedResults.length,
            totalInputSize: totalInput,
            totalOutputSize: totalOutput,
            ratio: totalInput > 0 ? totalOutput / totalInput : 0,
            compressor,
          },
        }, null, 2)
      );
    } else {
      const totalInput = results.reduce((s, r) => s + r.inputSize, 0);
      const totalOutput = results.reduce((s, r) => s + r.outputSize, 0);
      const reduction = totalInput > 0 ? Math.round((1 - totalOutput / totalInput) * 100) : 0;
      const failedSuffix = failedResults.length > 0 ? `, failed ${failedResults.length}` : "";
      console.log(
        `\nProcessed ${results.length} files, skipped ${skippedResults.length} animated GIF(s)${failedSuffix}: ` +
        `${formatSize(totalInput)} → ${formatSize(totalOutput)} (${reduction}% reduction)`
      );
    }

    if (failedResults.length > 0) {
      process.exit(1);
    }
  } else {
    if (isAnimatedGifPath(input)) {
      try {
        const skipped = buildSkippedGifResult(input, opts.output);
        if (opts.json) {
          console.log(JSON.stringify(skipped, null, 2));
        } else if (sameFilePath(skipped.input, skipped.output)) {
          console.log(`Skipped animated GIF (preserved untouched): ${skipped.input}`);
        } else {
          console.log(`Copied animated GIF untouched: ${skipped.input} → ${skipped.output}`);
        }
        return;
      } catch (e) {
        console.error(`Error: ${(e as Error).message}`);
        process.exit(1);
      }
    }

    const selection = await detectCompressorSelection(opts.format);
    try {
      const r = await processFile(selection.compressor, input, opts, selection.imageMagickCommand);
      if (opts.json) {
        console.log(JSON.stringify(r, null, 2));
      } else {
        const reduction = Math.round((1 - r.ratio) * 100);
        console.log(`${r.input} → ${r.output} (${formatSize(r.inputSize)} → ${formatSize(r.outputSize)}, ${reduction}% reduction)`);
      }
    } catch (e) {
      console.error(`Error: ${(e as Error).message}`);
      process.exit(1);
    }
  }
}

if (isDirectEntrypoint()) {
  main();
}
