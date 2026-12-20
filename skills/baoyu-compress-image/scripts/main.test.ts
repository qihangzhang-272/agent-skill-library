import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import {
  collectFiles,
  detectCompressorSelection,
  detectImageMagickCommand,
  isAnimatedGifPath,
  isWindowsSystemConvertPath,
  SKIPPED_ANIMATED_EXTS,
  SUPPORTED_EXTS,
} from "./main.ts";

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.join(SCRIPT_DIR, "main.ts");

// Minimal valid 1x1 GIF89a header bytes
const MINIMAL_GIF = Buffer.from(
  "47494638396101000100800000ffffff0000002c00000000010001000002024401003b",
  "hex",
);

// Minimal valid 1x1 RGB PNG bytes
const MINIMAL_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de"
  + "0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082",
  "hex",
);

test("GIF is excluded from static compression formats and recognized as animated", () => {
  assert.equal(SUPPORTED_EXTS.includes(".gif"), false);
  assert.equal(SKIPPED_ANIMATED_EXTS.includes(".gif"), true);
  assert.equal(isAnimatedGifPath("opening-banner.gif"), true);
  assert.equal(isAnimatedGifPath("OPENING.GIF"), true);
  assert.equal(isAnimatedGifPath("diagram.png"), false);
});

test("Windows System32 convert.exe is rejected and compressor falls back cleanly to sharp", async () => {
  assert.equal(isWindowsSystemConvertPath("C:\\Windows\\System32\\convert.exe", "win32"), true);
  assert.equal(isWindowsSystemConvertPath("C:/WINDOWS/system32/convert.exe", "win32"), true);
  assert.equal(isWindowsSystemConvertPath("C:\\Program Files\\ImageMagick\\convert.exe", "win32"), false);

  let versionCheckedOnSystem32 = false;
  const selection = await detectCompressorSelection("webp", {
    platform: "win32",
    resolveCommandPaths: async (cmd) => {
      if (cmd === "convert") return ["C:\\Windows\\System32\\convert.exe"];
      return [];
    },
    runVersionCheck: async (cmd) => {
      if (cmd.toLowerCase().includes("system32")) {
        versionCheckedOnSystem32 = true;
      }
      return { code: 1, stdout: "", stderr: "Invalid Parameter - -version" };
    },
  });

  assert.equal(versionCheckedOnSystem32, false);
  assert.equal(selection.compressor, "sharp");
  assert.equal(selection.imageMagickCommand, undefined);

  const magickPreferred = await detectImageMagickCommand({
    platform: "win32",
    resolveCommandPaths: async (cmd) => {
      if (cmd === "magick") return ["C:\\Program Files\\ImageMagick-7.1\\magick.exe"];
      if (cmd === "convert") return ["C:\\Windows\\System32\\convert.exe"];
      return [];
    },
    runVersionCheck: async (cmd) => {
      if (cmd.endsWith("magick.exe")) {
        return { code: 0, stdout: "Version: ImageMagick 7.1.1-39 Q16-HDRI x64", stderr: "" };
      }
      return { code: 1, stdout: "", stderr: "" };
    },
  });
  assert.equal(magickPreferred, "C:\\Program Files\\ImageMagick-7.1\\magick.exe");

  const nonImConvertRejected = await detectImageMagickCommand({
    platform: "linux",
    resolveCommandPaths: async (cmd) => (cmd === "convert" ? ["/usr/local/bin/convert"] : []),
    runVersionCheck: async () => ({ code: 0, stdout: "SomeOtherTool 1.0", stderr: "" }),
  });
  assert.equal(nonImConvertRejected, null);
});

test("CLI skips single .gif file without --output and preserves exact bytes", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "baoyu-compress-gif-single-"));
  const gifPath = path.join(root, "opening-banner.gif");
  await fs.writeFile(gifPath, MINIMAL_GIF);

  const { stdout } = await execFileAsync(
    process.execPath,
    [SCRIPT_PATH, gifPath, "--json"],
    { cwd: root },
  );

  const result = JSON.parse(stdout.trim()) as {
    input: string;
    output: string;
    skipped: boolean;
    compressor: string;
    reason: string;
  };
  assert.equal(result.skipped, true);
  assert.equal(result.compressor, "skipped");
  assert.equal(result.input, gifPath);
  assert.equal(result.output, gifPath);
  assert.match(result.reason, /GIF/i);

  const afterBytes = await fs.readFile(gifPath);
  assert.deepEqual(afterBytes, MINIMAL_GIF);

  const entries = await fs.readdir(root);
  assert.deepEqual(entries, ["opening-banner.gif"]);
});

test("CLI copies uppercase .GIF byte-for-byte to explicit --output file and reports real destination", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "baoyu-compress-gif-output-"));
  const gifPath = path.join(root, "BANNER.GIF");
  const outPath = path.join(root, "dist", "OUT-BANNER.GIF");
  await fs.writeFile(gifPath, MINIMAL_GIF);

  const { stdout } = await execFileAsync(
    process.execPath,
    [SCRIPT_PATH, gifPath, "--output", outPath, "--json"],
    { cwd: root },
  );

  const result = JSON.parse(stdout.trim()) as {
    input: string;
    output: string;
    inputSize: number;
    outputSize: number;
    ratio: number;
    skipped: boolean;
    compressor: string;
    reason: string;
  };
  assert.equal(result.skipped, true);
  assert.equal(result.compressor, "skipped");
  assert.equal(result.input, gifPath);
  assert.equal(result.output, outPath);
  assert.equal(result.inputSize, MINIMAL_GIF.length);
  assert.equal(result.outputSize, MINIMAL_GIF.length);
  assert.equal(result.ratio, 1);

  const copiedBytes = await fs.readFile(outPath);
  assert.deepEqual(copiedBytes, MINIMAL_GIF);
  const originalBytes = await fs.readFile(gifPath);
  assert.deepEqual(originalBytes, MINIMAL_GIF);
});

test("directory scan and CLI handle mixed PNG + uppercase .GIF into separate --output directory", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "baoyu-compress-mixed-dir-"));
  const inputDir = path.join(root, "in");
  const outputDir = path.join(root, "out");
  await fs.mkdir(inputDir, { recursive: true });

  const pngPath = path.join(inputDir, "sample.png");
  const gifPath = path.join(inputDir, "BANNER.GIF");
  await fs.writeFile(pngPath, MINIMAL_PNG);
  await fs.writeFile(gifPath, MINIMAL_GIF);

  const collected = collectFiles(inputDir, false);
  assert.deepEqual(collected.files, [pngPath]);
  assert.deepEqual(collected.skippedGifs, [gifPath]);

  const { stdout } = await execFileAsync(
    process.execPath,
    [SCRIPT_PATH, inputDir, "--output", outputDir, "--keep", "--json"],
    { cwd: root },
  );
  const result = JSON.parse(stdout.trim()) as {
    files: Array<{ input: string; output: string; compressor: string }>;
    skipped: Array<{ input: string; output: string; skipped: boolean }>;
    failed: Array<{ input: string; error: string }>;
    summary: { totalFiles: number; skippedFiles: number; failed: number };
  };
  assert.equal(result.files.length, 1);
  assert.equal(result.files[0]?.input, pngPath);
  assert.equal(result.files[0]?.output, path.join(outputDir, "sample.webp"));
  assert.equal(result.skipped.length, 1);
  assert.equal(result.skipped[0]?.input, gifPath);
  assert.equal(result.skipped[0]?.output, path.join(outputDir, "BANNER.GIF"));
  assert.equal(result.skipped[0]?.skipped, true);
  assert.equal(result.failed.length, 0);
  assert.equal(result.summary.totalFiles, 1);
  assert.equal(result.summary.skippedFiles, 1);
  assert.equal(result.summary.failed, 0);

  const outWebpStat = await fs.stat(path.join(outputDir, "sample.webp"));
  assert.ok(outWebpStat.size > 0);
  const copiedGifBytes = await fs.readFile(path.join(outputDir, "BANNER.GIF"));
  assert.deepEqual(copiedGifBytes, MINIMAL_GIF);
});

test("batch directory exits non-zero and reports failed items in JSON when a static image fails compression", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "baoyu-compress-batch-fail-"));
  const badPngPath = path.join(root, "corrupted.png");
  const gifPath = path.join(root, "banner.gif");
  await fs.writeFile(badPngPath, Buffer.from("not-a-valid-png-payload"));
  await fs.writeFile(gifPath, MINIMAL_GIF);

  let exitCode: number | null = 0;
  let stdout = "";
  try {
    await execFileAsync(
      process.execPath,
      [SCRIPT_PATH, root, "--json"],
      { cwd: root },
    );
  } catch (err) {
    const execErr = err as { code?: number; stdout?: string };
    exitCode = execErr.code ?? null;
    stdout = execErr.stdout ?? "";
  }

  assert.notEqual(exitCode, 0);
  const result = JSON.parse(stdout.trim()) as {
    files: unknown[];
    skipped: Array<{ input: string }>;
    failed: Array<{ input: string; error: string }>;
    summary: { totalFiles: number; skippedFiles: number; failed: number };
  };
  assert.equal(result.files.length, 0);
  assert.equal(result.skipped.length, 1);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0]?.input, badPngPath);
  assert.ok((result.failed[0]?.error ?? "").length > 0);
  assert.equal(result.summary.failed, 1);
});
